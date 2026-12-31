//! The user's data (tags, champions, rules, sets, pool, settings), kept as one JSON document in
//! the app data folder. The schema lives in the UI (src/lib/model.ts): this side only checks that
//! it is a JSON object of our format, writes it safely and keeps backups.

use std::fs;
use std::io::{self, Write};
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use chrono::Local;
use serde::Serialize;
use serde_json::Value;

pub const FORMAT: &str = "lol-helper-data";
const FILE: &str = "user-data.json";
const BACKUPS: &str = "backups";
/// Automatic backups kept; older ones are deleted.
const KEEP_BACKUPS: usize = 30;
/// Reason of the copy of a file that cannot be read (shown without a restore button).
const DAMAGED: &str = "illisible";

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Backup {
    pub name: String,
    pub bytes: u64,
}

pub struct Store {
    dir: PathBuf,
    /// Serializes writes: saves arrive from the UI while a backup may be running.
    lock: Mutex<()>,
}

impl Store {
    pub fn new(dir: PathBuf) -> Self {
        Self {
            dir,
            lock: Mutex::new(()),
        }
    }

    fn file(&self) -> PathBuf {
        self.dir.join(FILE)
    }

    /// The saved data, or `None` before the first import.
    pub fn load(&self) -> io::Result<Option<Value>> {
        match fs::read(self.file()) {
            Ok(bytes) => serde_json::from_slice(&bytes)
                .map(Some)
                .map_err(|e| io::Error::new(io::ErrorKind::InvalidData, e)),
            Err(e) if e.kind() == io::ErrorKind::NotFound => Ok(None),
            Err(e) => Err(e),
        }
    }

    /// Replaces the saved data, without ever leaving a half-written file (`write_whole`).
    pub fn save(&self, data: &Value) -> io::Result<()> {
        check(data)?;
        let _guard = self.lock.lock().unwrap();
        fs::create_dir_all(&self.dir)?;
        write_whole(&self.file(), &serde_json::to_vec_pretty(data)?)
    }

    /// Copies the current data into the backups folder, unless the newest backup is identical.
    /// Called at every start and before an import or a restore.
    pub fn backup(&self, reason: &str) -> io::Result<Option<String>> {
        let _guard = self.lock.lock().unwrap();
        let current = match fs::read(self.file()) {
            Ok(bytes) => bytes,
            Err(e) if e.kind() == io::ErrorKind::NotFound => return Ok(None),
            // Locked or unreadable: never let the caller replace a file that was not copied.
            Err(e) => return Err(e),
        };
        let dir = self.dir.join(BACKUPS);
        fs::create_dir_all(&dir)?;
        let mut names = backup_names(&dir)?;
        if let Some(last) = names.last() {
            if fs::read(dir.join(last)).ok().as_deref() == Some(current.as_slice()) {
                return Ok(None);
            }
        }
        // A damaged file is kept too, under a name that says so: it may be repaired by hand.
        let readable = serde_json::from_slice(&current).is_ok_and(|data| check(&data).is_ok());
        let reason = if readable { reason } else { DAMAGED };
        let name = format!("{}-{reason}.json", Local::now().format("%Y-%m-%d_%H-%M-%S"));
        write_whole(&dir.join(&name), &current)?;
        names.push(name.clone());
        while names.len() > KEEP_BACKUPS {
            fs::remove_file(dir.join(names.remove(0)))?;
        }
        Ok(Some(name))
    }

    /// Backups, newest first.
    pub fn backups(&self) -> io::Result<Vec<Backup>> {
        let dir = self.dir.join(BACKUPS);
        let mut list = Vec::new();
        for name in backup_names(&dir)?.into_iter().rev() {
            let bytes = fs::metadata(dir.join(&name))?.len();
            list.push(Backup { name, bytes });
        }
        Ok(list)
    }

    /// Puts a backup back as the current data. The current data is backed up first.
    pub fn restore(&self, name: &str) -> io::Result<Value> {
        if !safe_name(name) {
            return Err(io::Error::new(
                io::ErrorKind::InvalidInput,
                "invalid backup name",
            ));
        }
        let data: Value = serde_json::from_slice(&fs::read(self.dir.join(BACKUPS).join(name))?)
            .map_err(|e| io::Error::new(io::ErrorKind::InvalidData, e))?;
        check(&data)?;
        self.backup("avant-restauration")?;
        self.save(&data)?;
        Ok(data)
    }

    /// Writes a copy of the current data into `target` (the downloads folder) and returns its path.
    pub fn export(&self, target: &Path) -> io::Result<PathBuf> {
        let data = fs::read(self.file())?;
        let path = target.join(format!(
            "scrybe-donnees-{}.json",
            Local::now().format("%Y-%m-%d_%H-%M-%S")
        ));
        fs::write(&path, data)?;
        Ok(path)
    }
}

/// Writes a file through a temporary one, flushed to the disk before it takes the final name: a
/// crash or a power cut leaves either the old content or the new one.
fn write_whole(path: &Path, bytes: &[u8]) -> io::Result<()> {
    let mut temp = path.as_os_str().to_owned();
    temp.push(".tmp");
    let mut file = fs::File::create(&temp)?;
    file.write_all(bytes)?;
    file.sync_all()?;
    drop(file);
    fs::rename(temp, path)
}

fn check(data: &Value) -> io::Result<()> {
    if data["format"].as_str() == Some(FORMAT) {
        Ok(())
    } else {
        Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "not Scrybe data",
        ))
    }
}

fn safe_name(name: &str) -> bool {
    name.ends_with(".json")
        && !name.starts_with('.')
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || "._-".contains(c))
}

/// Backup file names, oldest first (names start with a sortable timestamp).
fn backup_names(dir: &Path) -> io::Result<Vec<String>> {
    let mut names: Vec<String> = match fs::read_dir(dir) {
        Ok(entries) => entries
            .flatten()
            .filter_map(|e| e.file_name().into_string().ok())
            .filter(|n| safe_name(n))
            .collect(),
        Err(e) if e.kind() == io::ErrorKind::NotFound => Vec::new(),
        Err(e) => return Err(e),
    };
    names.sort();
    Ok(names)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn store(name: &str) -> Store {
        let dir =
            std::env::temp_dir().join(format!("lol_helper_store_{name}_{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        Store::new(dir)
    }

    #[test]
    fn saves_and_loads() {
        let s = store("save");
        assert!(s.load().unwrap().is_none());
        let data = json!({ "format": FORMAT, "rules": [1, 2] });
        s.save(&data).unwrap();
        assert_eq!(s.load().unwrap(), Some(data));
        assert!(
            s.save(&json!({ "rules": [] })).is_err(),
            "foreign documents are refused"
        );
    }

    #[test]
    fn backs_up_only_changes_and_restores() {
        let s = store("backup");
        assert_eq!(
            s.backup("demarrage").unwrap(),
            None,
            "nothing to back up yet"
        );
        s.save(&json!({ "format": FORMAT, "v": 1 })).unwrap();
        let first = s.backup("demarrage").unwrap().unwrap();
        assert_eq!(
            s.backup("demarrage").unwrap(),
            None,
            "same content: no new backup"
        );
        s.save(&json!({ "format": FORMAT, "v": 2 })).unwrap();
        let restored = s.restore(&first).unwrap();
        assert_eq!(restored["v"], 1);
        assert_eq!(s.load().unwrap().unwrap()["v"], 1);
        // The v2 data was backed up before the restore.
        assert_eq!(s.backups().unwrap().len(), 2);
        assert!(s.restore("../user-data.json").is_err());
    }

    #[test]
    fn keeps_a_damaged_file_apart() {
        let s = store("damaged");
        s.save(&json!({ "format": FORMAT, "v": 1 })).unwrap();
        s.backup("demarrage").unwrap();
        fs::write(s.file(), b"{\"format\": \"lol-hel").unwrap();
        assert!(s.load().is_err());
        let name = s.backup("avant-depart").unwrap().unwrap();
        assert!(name.ends_with("-illisible.json"), "{name}");
        assert!(
            s.restore(&name).is_err(),
            "a damaged copy is never restored"
        );
        assert_eq!(s.backups().unwrap().len(), 2);
    }

    #[test]
    fn refuses_to_skip_a_backup_it_cannot_make() {
        let s = store("unreadable");
        // A folder in place of the file: reading it fails, and not because it is missing.
        fs::create_dir_all(s.file()).unwrap();
        assert!(s.backup("avant-import").is_err());
    }
}
