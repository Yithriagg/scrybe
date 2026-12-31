//! Everything that talks to the local League client. Writes only happen in `push`, on a click.

pub mod champ_select;
mod client;
mod credentials;
pub mod push;

use std::sync::{Arc, Mutex};
use std::time::Duration;

use serde::Serialize;
use serde_json::Value;

use crate::journal::Journal;
use champ_select::ChampSelect;
use client::{LcuClient, LcuError};

const PHASE_URI: &str = "/lol-gameflow/v1/gameflow-phase";
const PHASE_TOPIC: &str = "OnJsonApiEvent_lol-gameflow_v1_gameflow-phase";
const SESSION_URI: &str = "/lol-champ-select/v1/session";
const SESSION_TOPIC: &str = "OnJsonApiEvent_lol-champ-select_v1_session";

const POLL_INTERVAL: Duration = Duration::from_secs(2);
/// Re-reads the phase when no event arrives, to catch a dead connection or a missed event.
const HEARTBEAT: Duration = Duration::from_secs(15);
/// The API answers errors for a while when the client starts: only report lasting ones.
const FAILURES_BEFORE_ERROR: u32 = 15;

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "state", rename_all = "camelCase")]
pub enum LcuStatus {
    Closed,
    Connecting,
    Connected { phase: String },
    Error,
}

const LOCALE_URI: &str = "/riotclient/region-locale";

/// `{"locale": "fr_FR", "region": "EUW", …}` → `fr_FR`.
fn locale_of(region: &serde_json::Value) -> Option<String> {
    region
        .get("locale")
        .and_then(|l| l.as_str())
        .filter(|l| !l.is_empty())
        .map(str::to_owned)
}

fn is_champ_select(status: &LcuStatus) -> bool {
    matches!(status, LcuStatus::Connected { phase } if phase == "ChampSelect")
}

type Callback<T> = Box<dyn Fn(&T) + Send + Sync>;

/// Follows the client for the whole life of the app.
pub struct Watcher {
    status: Mutex<LcuStatus>,
    select: Mutex<Option<ChampSelect>>,
    /// The client's language, for example `fr_FR`, read at each connection (PLAN phase 10).
    locale: Mutex<Option<String>>,
    journal: Arc<Journal>,
    on_status: Callback<LcuStatus>,
    on_select: Callback<Option<ChampSelect>>,
}

impl Watcher {
    pub fn new(
        journal: Arc<Journal>,
        on_status: impl Fn(&LcuStatus) + Send + Sync + 'static,
        on_select: impl Fn(&Option<ChampSelect>) + Send + Sync + 'static,
    ) -> Self {
        Self {
            status: Mutex::new(LcuStatus::Closed),
            select: Mutex::new(None),
            locale: Mutex::new(None),
            journal,
            on_status: Box::new(on_status),
            on_select: Box::new(on_select),
        }
    }

    pub fn status(&self) -> LcuStatus {
        self.status.lock().unwrap().clone()
    }

    /// The language of the last connected client, if known.
    pub fn locale(&self) -> Option<String> {
        self.locale.lock().unwrap().clone()
    }

    /// The current champion select, if any.
    pub fn champ_select(&self) -> Option<ChampSelect> {
        self.select.lock().unwrap().clone()
    }

    fn set_select(&self, select: Option<ChampSelect>) {
        {
            let mut current = self.select.lock().unwrap();
            if *current == select {
                return;
            }
            *current = select.clone();
        }
        (self.on_select)(&select);
    }

    /// Reads a session payload. A shape the app does not understand is logged and ignored.
    fn read_session(&self, session: Option<&Value>) {
        match session.map(champ_select::parse) {
            None => self.set_select(None),
            Some(Ok(select)) => self.set_select(Some(select)),
            Some(Err(error)) => self
                .journal
                .note(&format!("champ select not understood: {error}")),
        }
    }

    fn set_status(&self, status: LcuStatus) {
        {
            let mut current = self.status.lock().unwrap();
            if *current == status {
                return;
            }
            *current = status.clone();
        }
        self.journal.note(&format!("status: {status:?}"));
        if !is_champ_select(&status) {
            self.set_select(None);
        }
        (self.on_status)(&status);
    }

    pub async fn run(&self) {
        let mut failures = 0;
        let mut last_error = String::new();
        loop {
            let found = tauri::async_runtime::spawn_blocking(credentials::find).await;
            let Some(credentials) = found.ok().flatten() else {
                failures = 0;
                self.set_status(LcuStatus::Closed);
                tokio::time::sleep(POLL_INTERVAL).await;
                continue;
            };
            match self.follow(credentials).await {
                Ok(()) => {
                    failures = 0;
                    last_error.clear();
                    self.journal.note("connection closed by the client");
                }
                Err(error) => {
                    // The same failure repeats at every attempt: log it once.
                    let text = error.to_string();
                    if text != last_error {
                        self.journal.note(&text);
                        last_error = text;
                    }
                    match error {
                        // Also covers a lockfile left behind by a crash.
                        LcuError::Offline(_) => {
                            failures = 0;
                            self.set_status(LcuStatus::Closed);
                        }
                        LcuError::Unexpected(_) => {
                            failures += 1;
                            self.set_status(if failures < FAILURES_BEFORE_ERROR {
                                LcuStatus::Connecting
                            } else {
                                LcuStatus::Error
                            });
                        }
                    }
                }
            }
            tokio::time::sleep(POLL_INTERVAL).await;
        }
    }

    /// Follows one client session. `Ok` when an established connection ends.
    async fn follow(&self, credentials: credentials::Credentials) -> Result<(), LcuError> {
        let client = LcuClient::new(credentials)?;
        // Subscribe before reading the current state, so that no change is lost in between.
        let mut events = client.subscribe(&[PHASE_TOPIC, SESSION_TOPIC]).await?;
        self.read_phase(&client).await?;
        // Optional: an old or busy client without this endpoint only loses the language hint.
        if let Ok(Some(region)) = client.get(LOCALE_URI).await {
            *self.locale.lock().unwrap() = locale_of(&region);
        }
        self.catch_up(&client).await?;
        loop {
            match tokio::time::timeout(HEARTBEAT, events.next()).await {
                Ok(Some(event)) => {
                    self.journal
                        .record(&event.event_type, &event.uri, &event.data);
                    if event.uri == PHASE_URI {
                        self.set_phase(&event.data);
                        if self.catch_up(&client).await.is_err() {
                            return Ok(());
                        }
                    } else if event.uri == SESSION_URI {
                        if event.event_type == "Delete" {
                            self.read_session(None);
                            continue;
                        }
                        // The two topics are not ordered: a session can come just before the
                        // champion select phase, or late, once the game is starting. The client
                        // itself says which one it is, so that a late one never revives the draft.
                        if !self.in_champ_select() && self.read_phase(&client).await.is_err() {
                            return Ok(());
                        }
                        if self.in_champ_select() {
                            self.read_session(Some(&event.data));
                        }
                    }
                }
                Ok(None) => return Ok(()),
                Err(_) => {
                    if self.read_phase(&client).await.is_err()
                        || self.catch_up(&client).await.is_err()
                    {
                        return Ok(());
                    }
                }
            }
        }
    }

    fn in_champ_select(&self) -> bool {
        is_champ_select(&self.status.lock().unwrap())
    }

    /// Reads the draft when champion select is on and none is known. Seen with the real client: the
    /// session comes first, then a late `ReadyCheck` that clears it, then `ChampSelect`. Without
    /// this, the draft stays empty until someone does something.
    async fn catch_up(&self, client: &LcuClient) -> Result<(), LcuError> {
        if !self.in_champ_select() || self.select.lock().unwrap().is_some() {
            return Ok(());
        }
        let session = client.get(SESSION_URI).await?;
        if let Some(session) = &session {
            self.journal.record("GET", SESSION_URI, session);
        }
        self.read_session(session.as_ref());
        Ok(())
    }

    async fn read_phase(&self, client: &LcuClient) -> Result<(), LcuError> {
        let phase = client
            .get(PHASE_URI)
            .await?
            .ok_or_else(|| LcuError::Unexpected("gameflow is not ready".into()))?;
        self.set_phase(&phase);
        Ok(())
    }

    fn set_phase(&self, data: &Value) {
        let phase = data.as_str().unwrap_or("None").to_owned();
        self.set_status(LcuStatus::Connected { phase });
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn reads_the_client_locale() {
        let region = serde_json::json!({ "locale": "fr_FR", "region": "EUW" });
        assert_eq!(super::locale_of(&region).as_deref(), Some("fr_FR"));
        assert_eq!(super::locale_of(&serde_json::json!({ "locale": "" })), None);
        assert_eq!(super::locale_of(&serde_json::json!({})), None);
    }
}
