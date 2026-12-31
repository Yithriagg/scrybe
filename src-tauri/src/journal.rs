//! Debug journal: what the app received from the client, one line per message.
//!
//! Player identities and secrets are masked **before** anything is written to disk.

use std::collections::HashMap;
use std::fs::{self, File, OpenOptions};
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::sync::{LazyLock, Mutex};

use chrono::Local;
use regex::{Captures, Regex};
use serde_json::Value;

/// Above this size, the journal becomes `previous` and a new one starts.
const MAX_BYTES: u64 = 10 * 1024 * 1024;

pub struct Journal {
    dir: PathBuf,
    inner: Mutex<Inner>,
}

struct Inner {
    file: File,
    masker: Masker,
}

impl Journal {
    pub fn open(dir: PathBuf) -> io::Result<Self> {
        fs::create_dir_all(&dir)?;
        let file = open_append(&dir)?;
        Ok(Self {
            dir,
            inner: Mutex::new(Inner {
                file,
                masker: Masker::default(),
            }),
        })
    }

    /// Writes an app message. It may quote an error: ids and the user's folder are masked.
    pub fn note(&self, message: &str) {
        self.write("APP", |masker| hide_home(&masker.mask_text(message), &HOME));
    }

    /// Writes data received from the client.
    pub fn record(&self, kind: &str, uri: &str, data: &Value) {
        self.write(kind, |masker| {
            let uri = masker.mask_text(uri);
            format!("{uri} {}", masker.mask(data))
        });
    }

    // Logging must never break the app: write errors are only printed.
    fn write(&self, kind: &str, message: impl FnOnce(&mut Masker) -> String) {
        let mut inner = self.inner.lock().unwrap();
        let message = message(&mut inner.masker);
        let time = Local::now().format("%Y-%m-%d %H:%M:%S%.3f");
        let result = self
            .rotate_if_full(&mut inner)
            .and_then(|()| writeln!(inner.file, "{time} [{kind}] {message}"));
        if let Err(error) = result {
            eprintln!("journal: {error}");
        }
    }

    fn rotate_if_full(&self, inner: &mut Inner) -> io::Result<()> {
        if inner.file.metadata()?.len() < MAX_BYTES {
            return Ok(());
        }
        // Copy then truncate: renaming a file that is still open fails on Windows.
        fs::copy(current_path(&self.dir), previous_path(&self.dir))?;
        inner.file.set_len(0)
    }

    /// Copies the journal into `target_dir` and returns the new file.
    pub fn export(&self, target_dir: &Path) -> io::Result<PathBuf> {
        let _guard = self.inner.lock().unwrap();
        fs::create_dir_all(target_dir)?;
        let name = format!(
            "scrybe-journal-{}.log",
            Local::now().format("%Y-%m-%d-%H%M%S")
        );
        let path = target_dir.join(name);
        let mut output = File::create(&path)?;
        writeln!(
            output,
            "Scrybe {} ({})",
            env!("CARGO_PKG_VERSION"),
            std::env::consts::OS
        )?;
        for source in [previous_path(&self.dir), current_path(&self.dir)] {
            if source.exists() {
                io::copy(&mut File::open(source)?, &mut output)?;
            }
        }
        Ok(path)
    }
}

fn current_path(dir: &Path) -> PathBuf {
    dir.join("journal.log")
}

fn previous_path(dir: &Path) -> PathBuf {
    dir.join("journal-previous.log")
}

fn open_append(dir: &Path) -> io::Result<File> {
    OpenOptions::new()
        .create(true)
        .append(true)
        .open(current_path(dir))
}

/// Replaces identities with stable labels, so that the same player stays recognisable
/// within one run of the app without being identifiable.
#[derive(Default)]
struct Masker {
    labels: HashMap<String, String>,
}

static UUID: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}").unwrap()
});

/// The user's home folder, whose name is often the person's own.
static HOME: LazyLock<Option<String>> = LazyLock::new(|| {
    std::env::home_dir()
        .map(|dir| dir.display().to_string())
        .filter(|dir| dir.len() > 3)
});

fn hide_home(text: &str, home: &Option<String>) -> String {
    match home {
        Some(home) => text.replace(home.as_str(), "<home>"),
        None => text.to_owned(),
    }
}

impl Masker {
    fn mask(&mut self, value: &Value) -> Value {
        match value {
            Value::Object(fields) => fields
                .iter()
                .map(|(key, value)| {
                    let masked = match label_for(key) {
                        Some(label) => self.mask_all(label, value),
                        None => self.mask(value),
                    };
                    (key.clone(), masked)
                })
                .collect(),
            Value::Array(items) => items.iter().map(|item| self.mask(item)).collect(),
            Value::String(text) => self.mask_text(text).into(),
            other => other.clone(),
        }
    }

    /// Masks every value below a sensitive key. Empty values are kept: "no player here"
    /// is useful when debugging, and reveals nothing.
    fn mask_all(&mut self, label: &str, value: &Value) -> Value {
        match value {
            Value::Object(fields) => fields
                .iter()
                .map(|(key, value)| (key.clone(), self.mask_all(label, value)))
                .collect(),
            Value::Array(items) => items
                .iter()
                .map(|item| self.mask_all(label, item))
                .collect(),
            Value::String(text) if !text.is_empty() => self.label(label, text).into(),
            Value::Number(number) if number.as_f64() != Some(0.0) => {
                self.label(label, &number.to_string()).into()
            }
            other => other.clone(),
        }
    }

    /// Masks the UUIDs (PUUID format) found anywhere in a text.
    fn mask_text(&mut self, text: &str) -> String {
        UUID.replace_all(text, |found: &Captures| self.label("uuid", &found[0]))
            .into_owned()
    }

    fn label(&mut self, label: &str, value: &str) -> String {
        let next = self.labels.len() + 1;
        self.labels
            .entry(format!("{label}:{value}"))
            .or_insert_with(|| format!("<{label}-{next}>"))
            .clone()
    }
}

/// Matches on parts of key names, so that variants added by a client patch
/// (for example `obfuscatedPuuid`) are covered too.
fn label_for(key: &str) -> Option<&'static str> {
    const SENSITIVE: [(&str, &str); 15] = [
        ("puuid", "puuid"),
        ("summonerid", "summoner"),
        ("accountid", "account"),
        ("playerid", "player"),
        ("summonername", "name"),
        ("gamename", "name"),
        ("displayname", "name"),
        ("internalname", "name"),
        ("playeralias", "name"),
        ("tagline", "tag"),
        // A match id leads to the players through the public match history.
        ("gameid", "game"),
        ("jwt", "secret"),
        ("token", "secret"),
        ("password", "secret"),
        ("chat", "chat"),
    ];
    let key = key.to_ascii_lowercase();
    SENSITIVE
        .iter()
        .find(|(part, _)| key.contains(part))
        .map(|(_, label)| *label)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    const PUUID: &str = "0a1b2c3d-1111-2222-3333-444455556666";

    #[test]
    fn masks_identities_and_keeps_the_draft() {
        let session = json!({
            "localPlayerCellId": 0,
            "gameId": 8070001234u64,
            "chatDetails": { "mucJwtDto": { "jwt": "abc.def" }, "multiUserChatPassword": "pw" },
            "myTeam": [{
                "cellId": 0, "championId": 83, "assignedPosition": "top",
                "gameName": "Toto", "tagLine": "EUW", "puuid": PUUID,
                "summonerId": 123456, "obfuscatedPuuid": "", "obfuscatedSummonerId": 0
            }]
        });
        let masked = Masker::default().mask(&session);
        let text = masked.to_string();
        for secret in [
            "Toto",
            "EUW",
            PUUID,
            "123456",
            "abc.def",
            "pw",
            "8070001234",
        ] {
            assert!(!text.contains(secret), "{secret} leaked in {text}");
        }
        let player = &masked["myTeam"][0];
        assert_eq!(player["championId"], 83);
        assert_eq!(player["assignedPosition"], "top");
        assert_eq!(player["obfuscatedPuuid"], "");
        assert_eq!(player["obfuscatedSummonerId"], 0);
    }

    #[test]
    fn masks_uuids_anywhere_with_stable_labels() {
        let mut masker = Masker::default();
        let first = masker.mask_text(&format!("/players/{PUUID}/x"));
        assert!(!first.contains(PUUID));
        assert_eq!(first, masker.mask_text(&format!("/players/{PUUID}/x")));
    }

    #[test]
    fn exports_previous_and_current_journals() {
        let dir = std::env::temp_dir().join(format!("lol_helper-test-{}", std::process::id()));
        let journal = Journal::open(dir.clone()).unwrap();
        fs::write(previous_path(&dir), "older\n").unwrap();
        journal.record("Update", "/phase", &json!("Lobby"));
        let exported = fs::read_to_string(journal.export(&dir.join("out")).unwrap()).unwrap();
        fs::remove_dir_all(&dir).unwrap();
        assert!(exported.starts_with("Scrybe "));
        assert!(exported.contains("older\n"));
        assert!(exported.contains("[Update] /phase \"Lobby\""));
    }

    #[test]
    fn hides_the_home_folder() {
        let home = Some(r"C:\Users\Someone".to_owned());
        assert_eq!(
            super::hide_home(r"C:\Users\Someone\AppData\x.json: disk full", &home),
            r"<home>\AppData\x.json: disk full"
        );
        assert_eq!(super::hide_home("nothing", &None), "nothing");
    }
}
