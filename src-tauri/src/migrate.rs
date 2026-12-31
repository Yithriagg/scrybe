//! Moves the user's data from the folder of the app's old identifier (PLAN phase 9: the app was
//! renamed from lol_helper to Scrybe, so the identifier changed and with it the data folder).
//!
//! Copies, never moves: the old folder stays untouched as a safety copy. Runs once: a marker in
//! the new app folder says it was done, so deleting the new `data` folder later (to see the
//! first launch again) does not bring the old data back.

use std::fs;
use std::io;
use std::path::Path;

/// The identifier the app had before it was renamed.
pub const OLD_IDENTIFIER: &str = "com.lolhelper.desktop";
const MARKER: &str = "migrated-from-lol-helper.txt";
/// Folders copied from the old app folder: the user's data with its backups, and the Data Dragon
/// cache (so that nothing has to be downloaded again).
const FOLDERS: [&str; 2] = ["data", "ddragon"];

#[derive(Debug, PartialEq, Eq)]
pub enum Migration {
    /// Nothing to do: already done, no old data, or the new folder already has data.
    Skipped,
    /// The listed folders were copied.
    Copied(Vec<&'static str>),
}

/// `new_dir` is the app data folder of the current identifier; the old one is its sibling.
pub fn run(new_dir: &Path) -> io::Result<Migration> {
    let Some(parent) = new_dir.parent() else {
        return Ok(Migration::Skipped);
    };
    let old_dir = parent.join(OLD_IDENTIFIER);
    if old_dir == new_dir
        || new_dir.join(MARKER).exists()
        || !old_dir.join("data").join("user-data.json").is_file()
        || new_dir.join("data").join("user-data.json").exists()
    {
        return Ok(Migration::Skipped);
    }
    let mut copied = Vec::new();
    for folder in FOLDERS {
        let from = old_dir.join(folder);
        if from.is_dir() {
            copy_dir(&from, &new_dir.join(folder))?;
            copied.push(folder);
        }
    }
    fs::write(
        new_dir.join(MARKER),
        format!(
            "Data copied from {} (the app's former name, lol_helper). That folder was left as it was.\n",
            old_dir.display()
        ),
    )?;
    Ok(Migration::Copied(copied))
}

fn copy_dir(from: &Path, to: &Path) -> io::Result<()> {
    fs::create_dir_all(to)?;
    for entry in fs::read_dir(from)? {
        let entry = entry?;
        let kind = entry.file_type()?;
        let target = to.join(entry.file_name());
        if kind.is_dir() {
            copy_dir(&entry.path(), &target)?;
        } else if kind.is_file() && !target.exists() {
            fs::copy(entry.path(), &target)?;
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> std::path::PathBuf {
        let dir =
            std::env::temp_dir().join(format!("scrybe_migrate_{name}_{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    fn old_app(root: &Path) {
        let old = root.join(OLD_IDENTIFIER);
        fs::create_dir_all(old.join("data/backups")).unwrap();
        fs::create_dir_all(old.join("ddragon/16.24.1")).unwrap();
        fs::write(
            old.join("data/user-data.json"),
            "{\"format\":\"lol-helper-data\"}",
        )
        .unwrap();
        fs::write(old.join("data/backups/b.json"), "{}").unwrap();
        fs::write(old.join("ddragon/16.24.1/champion.json"), "{}").unwrap();
    }

    #[test]
    fn copies_the_old_data_once_and_keeps_the_old_folder() {
        let root = temp("once");
        old_app(&root);
        let new = root.join("com.scrybe.desktop");
        assert_eq!(
            run(&new).unwrap(),
            Migration::Copied(vec!["data", "ddragon"])
        );
        assert_eq!(
            fs::read_to_string(new.join("data/user-data.json")).unwrap(),
            "{\"format\":\"lol-helper-data\"}"
        );
        assert!(new.join("data/backups/b.json").is_file());
        assert!(new.join("ddragon/16.24.1/champion.json").is_file());
        assert!(root
            .join(OLD_IDENTIFIER)
            .join("data/user-data.json")
            .is_file());
        // The user deletes the new data folder to see the first launch again: no second copy.
        fs::remove_dir_all(new.join("data")).unwrap();
        assert_eq!(run(&new).unwrap(), Migration::Skipped);
        assert!(!new.join("data").exists());
        fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn never_overwrites_data_already_in_the_new_folder() {
        let root = temp("keep");
        old_app(&root);
        let new = root.join("com.scrybe.desktop");
        fs::create_dir_all(new.join("data")).unwrap();
        fs::write(new.join("data/user-data.json"), "new").unwrap();
        assert_eq!(run(&new).unwrap(), Migration::Skipped);
        assert_eq!(
            fs::read_to_string(new.join("data/user-data.json")).unwrap(),
            "new"
        );
        fs::remove_dir_all(&root).unwrap();
    }

    #[test]
    fn does_nothing_without_old_data() {
        let root = temp("none");
        assert_eq!(
            run(&root.join("com.scrybe.desktop")).unwrap(),
            Migration::Skipped
        );
        fs::remove_dir_all(&root).unwrap();
    }
}
