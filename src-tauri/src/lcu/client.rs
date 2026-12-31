//! HTTPS and WebSocket access to the local client API.

use std::fmt;
use std::time::Duration;

use base64::{engine::general_purpose::STANDARD, Engine};
use futures_util::{SinkExt, StreamExt};
use serde_json::Value;
use tokio::net::TcpStream;
use tokio_tungstenite::tungstenite::{self, client::IntoClientRequest, Message};
use tokio_tungstenite::{Connector, MaybeTlsStream, WebSocketStream};

use super::credentials::Credentials;

const HOST: &str = "127.0.0.1";
/// The certificate authority of the League client ("LoL Game Engineering Certificate
/// Authority", Riot Games, valid until 2043). The same for every install: it signs the
/// certificate the client presents for `127.0.0.1`, so the connection is checked against it alone.
const RIOT_CA: &[u8] = include_bytes!("riotgames.pem");
const TIMEOUT: Duration = Duration::from_secs(5);

#[derive(Debug)]
pub enum LcuError {
    /// Nobody answers: the client is closed, or still opening.
    Offline(String),
    /// The client answers, but not as expected.
    Unexpected(String),
}

impl fmt::Display for LcuError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Offline(detail) => write!(f, "offline: {detail}"),
            Self::Unexpected(detail) => write!(f, "unexpected: {detail}"),
        }
    }
}

#[derive(Debug, PartialEq)]
pub struct LcuEvent {
    pub uri: String,
    pub event_type: String,
    pub data: Value,
}

pub struct LcuClient {
    http: reqwest::Client,
    credentials: Credentials,
}

/// The certificates trusted for the client: Riot's authority only, never the system's. In
/// development builds, also the fake client's own certificate (`dev/mock-lcu.mjs` writes it next
/// to its lockfile, in the folder given by `LOL_HELPER_LEAGUE_DIR`).
fn trusted() -> Vec<Vec<u8>> {
    #[allow(unused_mut)]
    let mut pems = vec![RIOT_CA.to_vec()];
    #[cfg(debug_assertions)]
    if let Some(dir) = std::env::var_os(super::credentials::LEAGUE_DIR_ENV) {
        if let Ok(pem) = std::fs::read(std::path::Path::new(&dir).join("cert.pem")) {
            pems.push(pem);
        }
    }
    pems
}

/// The HTTP client for the League client: only `pems` are trusted, never the system's
/// certificates; no proxy, no redirect.
fn http_client(pems: &[Vec<u8>]) -> Result<reqwest::Client, LcuError> {
    let unexpected = |e: &dyn fmt::Display| LcuError::Unexpected(e.to_string());
    let certs = pems
        .iter()
        .map(|pem| reqwest::Certificate::from_pem(pem))
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| unexpected(&e))?;
    reqwest::Client::builder()
        .tls_certs_only(certs)
        .no_proxy()
        .redirect(reqwest::redirect::Policy::none())
        .timeout(TIMEOUT)
        .build()
        .map_err(|e| unexpected(&e))
}

/// The TLS connector of the WebSocket, with the same trust as `http_client`.
fn tls_connector(pems: &[Vec<u8>]) -> Result<native_tls::TlsConnector, native_tls::Error> {
    let mut tls = native_tls::TlsConnector::builder();
    tls.disable_built_in_roots(true);
    for pem in pems {
        tls.add_root_certificate(native_tls::Certificate::from_pem(pem)?);
    }
    tls.build()
}

impl LcuClient {
    pub fn new(credentials: Credentials) -> Result<Self, LcuError> {
        let http = http_client(&trusted())?;
        Ok(Self { http, credentials })
    }

    /// Reads a resource. `None` when it does not exist (for example no champion select).
    pub async fn get(&self, path: &str) -> Result<Option<Value>, LcuError> {
        let url = format!("https://{HOST}:{}{path}", self.credentials.port);
        let response = self
            .http
            .get(url)
            .basic_auth("riot", Some(&self.credentials.token))
            .send()
            .await
            .map_err(|e| {
                if e.is_connect() || e.is_timeout() {
                    LcuError::Offline(e.to_string())
                } else {
                    LcuError::Unexpected(e.to_string())
                }
            })?;
        match response.status() {
            reqwest::StatusCode::NOT_FOUND => Ok(None),
            status if status.is_success() => response
                .json()
                .await
                .map(Some)
                .map_err(|e| LcuError::Unexpected(format!("GET {path}: {e}"))),
            status => Err(LcuError::Unexpected(format!("GET {path}: HTTP {status}"))),
        }
    }

    /// Writes a resource (POST, PUT, PATCH, DELETE). Returns the response body, if any.
    pub async fn send(
        &self,
        method: reqwest::Method,
        path: &str,
        body: &Value,
    ) -> Result<Option<Value>, LcuError> {
        let url = format!("https://{HOST}:{}{path}", self.credentials.port);
        let response = self
            .http
            .request(method.clone(), url)
            .basic_auth("riot", Some(&self.credentials.token))
            .json(body)
            .send()
            .await
            .map_err(|e| {
                if e.is_connect() || e.is_timeout() {
                    LcuError::Offline(e.to_string())
                } else {
                    LcuError::Unexpected(e.to_string())
                }
            })?;
        let status = response.status();
        let text = response.text().await.unwrap_or_default();
        if !status.is_success() {
            // The client explains refusals in a JSON `message`: keep it for the journal.
            let message = serde_json::from_str::<Value>(&text)
                .ok()
                .and_then(|v| v["message"].as_str().map(str::to_owned))
                .unwrap_or_default();
            return Err(LcuError::Unexpected(format!(
                "{method} {path}: HTTP {status} {message}"
            )));
        }
        Ok(serde_json::from_str(&text).ok())
    }

    /// Opens the event stream and subscribes to the given WAMP topics.
    pub async fn subscribe(&self, topics: &[&str]) -> Result<EventStream, LcuError> {
        let unexpected = |e: &dyn fmt::Display| LcuError::Unexpected(format!("WebSocket: {e}"));
        let mut request = format!("wss://{HOST}:{}/", self.credentials.port)
            .into_client_request()
            .map_err(|e| unexpected(&e))?;
        let auth = STANDARD.encode(format!("riot:{}", self.credentials.token));
        let auth = format!("Basic {auth}").parse();
        request
            .headers_mut()
            .insert("Authorization", auth.map_err(|e| unexpected(&e))?);

        // Same trust as above: Riot's authority only, and the host name is checked.
        let tls = tls_connector(&trusted()).map_err(|e| unexpected(&e))?;
        let connection = tokio_tungstenite::connect_async_tls_with_config(
            request,
            None,
            false,
            Some(Connector::NativeTls(tls)),
        );
        let (mut socket, _) = tokio::time::timeout(TIMEOUT, connection)
            .await
            .map_err(|_| LcuError::Offline("WebSocket timeout".into()))?
            .map_err(|e| match e {
                tungstenite::Error::Io(e) => LcuError::Offline(e.to_string()),
                e => unexpected(&e),
            })?;
        for topic in topics {
            let message = serde_json::json!([5, topic]).to_string();
            socket
                .send(Message::text(message))
                .await
                .map_err(|e| unexpected(&e))?;
        }
        Ok(EventStream(socket))
    }
}

pub struct EventStream(WebSocketStream<MaybeTlsStream<TcpStream>>);

impl EventStream {
    /// Waits for the next event. `None` when the connection is closed.
    pub async fn next(&mut self) -> Option<LcuEvent> {
        loop {
            match self.0.next().await? {
                Ok(Message::Text(text)) => {
                    if let Some(event) = parse_event(&text) {
                        return Some(event);
                    }
                }
                Ok(Message::Close(_)) | Err(_) => return None,
                Ok(_) => {}
            }
        }
    }
}

/// Format: `[8, "<topic>", { "uri", "eventType", "data" }]`. Anything else is ignored.
fn parse_event(text: &str) -> Option<LcuEvent> {
    let mut message: Value = serde_json::from_str(text).ok()?;
    if message.get(0)?.as_u64() != Some(8) {
        return None;
    }
    let payload = message.get_mut(2)?;
    Some(LcuEvent {
        uri: payload.get("uri")?.as_str()?.to_owned(),
        event_type: payload.get("eventType")?.as_str()?.to_owned(),
        data: payload.get_mut("data").map(Value::take).unwrap_or_default(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn trusts_riot_authority_only() {
        assert!(native_tls::Certificate::from_pem(super::RIOT_CA).is_ok());
        assert!(reqwest::Certificate::from_pem(super::RIOT_CA).is_ok());
        assert!(std::str::from_utf8(super::RIOT_CA)
            .unwrap()
            .starts_with("-----BEGIN CERTIFICATE-----"));
    }

    /// A one-request HTTPS server on 127.0.0.1 with the given identity; returns its port.
    fn tls_server(p12: &'static [u8]) -> u16 {
        use std::io::{Read, Write};
        let identity = native_tls::Identity::from_pkcs12(p12, "test").unwrap();
        let acceptor = native_tls::TlsAcceptor::new(identity).unwrap();
        let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        std::thread::spawn(move || {
            for stream in listener.incoming().flatten() {
                if let Ok(mut tls) = acceptor.accept(stream) {
                    let mut buffer = [0; 2048];
                    let _ = tls.read(&mut buffer);
                    let _ = tls.write_all(
                        b"HTTP/1.1 200 OK\r\ncontent-type: application/json\r\ncontent-length: 6\r\nconnection: close\r\n\r\n\"None\"",
                    );
                }
            }
        });
        port
    }

    const TEST_CA: &[u8] = include_bytes!("testdata/ca.pem");

    /// Like the League client: a v1 authority signs the server's certificate. Checked on Linux
    /// (OpenSSL) and on the Windows CI runner (SChannel).
    #[tokio::test]
    async fn accepts_a_server_signed_by_the_authority_only() {
        let http = super::http_client(&[TEST_CA.to_vec()]).unwrap();
        let good = tls_server(include_bytes!("testdata/leaf.p12"));
        let answer = http
            .get(format!(
                "https://127.0.0.1:{good}/lol-gameflow/v1/gameflow-phase"
            ))
            .send()
            .await
            .expect("the authority's certificate is accepted");
        assert_eq!(answer.text().await.unwrap(), "\"None\"");

        let bad = tls_server(include_bytes!("testdata/impostor.p12"));
        assert!(http
            .get(format!("https://127.0.0.1:{bad}/"))
            .send()
            .await
            .is_err());
    }

    #[test]
    fn websocket_connector_has_the_same_trust() {
        let tls = super::tls_connector(&[TEST_CA.to_vec()]).unwrap();
        let connect = |port: u16| {
            let stream = std::net::TcpStream::connect(("127.0.0.1", port)).unwrap();
            tls.connect("127.0.0.1", stream).map(|_| ())
        };
        assert!(connect(tls_server(include_bytes!("testdata/leaf.p12"))).is_ok());
        assert!(connect(tls_server(include_bytes!("testdata/impostor.p12"))).is_err());
    }

    /// Against the real client, when it runs (`cargo test -- --ignored live`).
    #[tokio::test]
    #[ignore]
    async fn live_client_passes_the_check() {
        let credentials = super::super::credentials::find().expect("League client running");
        let client = super::LcuClient::new(credentials).unwrap();
        assert!(client.get("/lol-gameflow/v1/gameflow-phase").await.is_ok());
    }

    #[test]
    fn parses_an_event() {
        let text = r#"[8,"topic",{"uri":"/a","eventType":"Update","data":"Lobby"}]"#;
        assert_eq!(
            parse_event(text),
            Some(LcuEvent {
                uri: "/a".into(),
                event_type: "Update".into(),
                data: "Lobby".into(),
            })
        );
    }

    #[test]
    fn ignores_other_messages() {
        for text in [
            "",
            "[]",
            "{}",
            "[0,\"hello\"]",
            "[8,\"topic\"]",
            "[8,\"t\",{}]",
        ] {
            assert_eq!(parse_event(text), None, "{text}");
        }
    }
}
