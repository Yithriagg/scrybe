//! Finds the running League client and its local API credentials.

use std::fmt;
use std::path::{Path, PathBuf};

use sysinfo::{ProcessRefreshKind, ProcessesToUpdate, System, UpdateKind};

/// Overrides the League install folder (tests, non-default installs).
pub(super) const LEAGUE_DIR_ENV: &str = "LOL_HELPER_LEAGUE_DIR";
const CLIENT_PROCESS: &str = "LeagueClientUx.exe";

#[derive(Clone, PartialEq, Eq)]
pub struct Credentials {
    pub port: u16,
    pub token: String,
}

// Keeps the token out of any log or panic message.
impl fmt::Debug for Credentials {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.debug_struct("Credentials")
            .field("port", &self.port)
            .finish_non_exhaustive()
    }
}

/// Returns `None` when the client is closed. Blocking: reads processes and files.
pub fn find() -> Option<Credentials> {
    if std::env::var_os(LEAGUE_DIR_ENV).is_none() && cfg!(windows) {
        if let Some(found) = from_process() {
            return Some(found);
        }
    }
    from_lockfile(&league_dir())
}

fn league_dir() -> PathBuf {
    if let Some(dir) = std::env::var_os(LEAGUE_DIR_ENV) {
        return dir.into();
    }
    if cfg!(windows) {
        PathBuf::from(r"C:\Riot Games\League of Legends")
    } else {
        // Read-only mount of the Windows install folder in WSL2 (see CLAUDE.md).
        PathBuf::from("/mnt/lol")
    }
}

fn from_process() -> Option<Credentials> {
    let mut system = System::new().ok()?;
    system.refresh_processes_specifics(
        ProcessesToUpdate::All,
        true,
        ProcessRefreshKind::nothing().with_cmd(UpdateKind::Always),
    );
    let found = system
        .processes()
        .values()
        .filter(|process| process.name().eq_ignore_ascii_case(CLIENT_PROCESS))
        .find_map(|process| parse_args(process.cmd().iter().filter_map(|arg| arg.to_str())));
    found
}

fn parse_args<'a>(args: impl Iterator<Item = &'a str>) -> Option<Credentials> {
    let (mut port, mut token) = (None, None);
    for arg in args {
        if let Some(value) = arg.strip_prefix("--app-port=") {
            port = value.parse().ok();
        } else if let Some(value) = arg.strip_prefix("--remoting-auth-token=") {
            token = Some(value.to_owned());
        }
    }
    Some(Credentials {
        port: port?,
        token: token.filter(|token| !token.is_empty())?,
    })
}

fn from_lockfile(dir: &Path) -> Option<Credentials> {
    parse_lockfile(&std::fs::read_to_string(dir.join("lockfile")).ok()?)
}

/// Format: `LeagueClient:<pid>:<port>:<password>:<protocol>`.
fn parse_lockfile(content: &str) -> Option<Credentials> {
    let fields: Vec<&str> = content.trim().split(':').collect();
    let [_, _, port, token, _] = fields[..] else {
        return None;
    };
    if token.is_empty() {
        return None;
    }
    Some(Credentials {
        port: port.parse().ok()?,
        token: token.to_owned(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn expected() -> Option<Credentials> {
        Some(Credentials {
            port: 50123,
            token: "s3cret".into(),
        })
    }

    #[test]
    fn reads_the_lockfile() {
        assert_eq!(
            parse_lockfile("LeagueClient:1234:50123:s3cret:https"),
            expected()
        );
    }

    #[test]
    fn rejects_an_incomplete_lockfile() {
        for content in ["", "LeagueClient:1234", "LeagueClient:1:port:x:https"] {
            assert_eq!(parse_lockfile(content), None, "{content}");
        }
        assert_eq!(parse_lockfile("LeagueClient:1:50123::https"), None);
    }

    #[test]
    fn reads_the_process_arguments() {
        let args = [
            "LeagueClientUx.exe",
            "--remoting-auth-token=s3cret",
            "--app-port=50123",
        ];
        assert_eq!(parse_args(args.into_iter()), expected());
        assert_eq!(parse_args(["--app-port=50123"].into_iter()), None);
    }

    #[test]
    fn debug_output_hides_the_token() {
        assert!(!format!("{:?}", expected()).contains("s3cret"));
    }
}
