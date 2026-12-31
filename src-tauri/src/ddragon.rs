//! Static game data from Riot Data Dragon (champions, items, runes, summoner spells and their
//! icons), downloaded once per patch and kept in the app data folder so the app works offline.
//!
//! The UI reads the files through the `dd` URI scheme: `dd://localhost/<version>/<file>`
//! (`http://dd.localhost/...` on Windows).

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::Duration;

use futures_util::{stream, StreamExt};
use serde::Serialize;
use serde_json::Value;

use crate::journal::Journal;

const CDN: &str = "https://ddragon.leagueoflegends.com";
const TIMEOUT: Duration = Duration::from_secs(20);
const PARALLEL_DOWNLOADS: usize = 12;
const RETRY_WHEN_OFFLINE: Duration = Duration::from_secs(60);
/// Written last in a version folder: a folder without it is an interrupted download.
/// Its name changes when the list of files changes, so older caches are downloaded again.
const COMPLETE_MARKER: &str = "complete-3";
/// Markers of older file lists, removed once a version is complete again.
const OLD_MARKERS: [&str; 2] = ["complete", "complete-2"];
/// Data of the patch before, kept inside the new version folder to compare (PLAN phase 6).
const PREVIOUS_DIR: &str = "previous";
const PREVIOUS_FILES: [&str; 3] = ["champion.json", "item.json", "runesReforged.json"];
/// While the app stays open, a new patch is looked for this often.
pub const RECHECK_EVERY: Duration = Duration::from_secs(4 * 60 * 60);
/// Stat shard icons: not listed in runesReforged.json.
const SHARD_ICONS: [&str; 7] = [
    "StatModsAdaptiveForceIcon.png",
    "StatModsAttackSpeedIcon.png",
    "StatModsCDRScalingIcon.png",
    "StatModsMovementSpeedIcon.png",
    "StatModsHealthScalingIcon.png",
    "StatModsHealthPlusIcon.png",
    "StatModsTenacityIcon.png",
];

#[derive(Debug, Clone, PartialEq, Serialize)]
#[serde(tag = "state", rename_all = "camelCase")]
pub enum DdStatus {
    /// Checking for a new patch, or downloading one (`done` of `total` files).
    Loading { done: usize, total: usize },
    /// Data ready. `checked` is false when the latest version could not be checked (offline).
    Ready { version: String, checked: bool },
    /// No usable data, with a message key for the UI (`fromBackend` in src/lib/i18n.svelte.ts).
    Error { message: String },
}

pub struct DataDragon {
    root: PathBuf,
    status: Mutex<DdStatus>,
    busy: AtomicBool,
    journal: std::sync::Arc<Journal>,
    on_change: Box<dyn Fn(&DdStatus) + Send + Sync>,
}

impl DataDragon {
    pub fn new(
        root: PathBuf,
        journal: std::sync::Arc<Journal>,
        on_change: impl Fn(&DdStatus) + Send + Sync + 'static,
    ) -> Self {
        Self {
            root,
            status: Mutex::new(DdStatus::Loading { done: 0, total: 0 }),
            busy: AtomicBool::new(false),
            journal,
            on_change: Box::new(on_change),
        }
    }

    pub fn status(&self) -> DdStatus {
        self.status.lock().unwrap().clone()
    }

    fn set_status(&self, status: DdStatus) {
        {
            let mut current = self.status.lock().unwrap();
            if *current == status {
                return;
            }
            *current = status.clone();
        }
        (self.on_change)(&status);
    }

    /// Checks for a new patch until data is available. Does nothing if a check already runs.
    pub async fn update(&self) {
        if self.busy.swap(true, Ordering::SeqCst) {
            return;
        }
        loop {
            match self.check().await {
                Ok(()) => break,
                Err(error) => {
                    self.journal.note(&format!("data dragon: {error}"));
                    if let Some(version) = self.cached_version() {
                        self.set_status(DdStatus::Ready {
                            version,
                            checked: false,
                        });
                        break;
                    }
                    self.set_status(DdStatus::Error {
                        message: "backend.ddragon.downloadFailed".into(),
                    });
                    tokio::time::sleep(RETRY_WHEN_OFFLINE).await;
                }
            }
        }
        self.busy.store(false, Ordering::SeqCst);
    }

    async fn check(&self) -> Result<(), String> {
        let cached = self.cached_version();
        if cached.is_none() {
            self.set_status(DdStatus::Loading { done: 0, total: 0 });
        }
        let http = reqwest::Client::builder()
            .timeout(TIMEOUT)
            .user_agent(concat!("Scrybe/", env!("CARGO_PKG_VERSION")))
            .build()
            .map_err(|e| e.to_string())?;
        let versions = get_json(&http, &format!("{CDN}/api/versions.json")).await?;
        let latest = versions[0]
            .as_str()
            .filter(|v| safe_segment(v))
            .ok_or("versions.json without a version")?
            .to_owned();
        if cached.as_deref() != Some(latest.as_str()) {
            self.download(&http, &latest, cached.as_deref()).await?;
            self.journal
                .note(&format!("data dragon {latest} downloaded"));
        }
        self.set_status(DdStatus::Ready {
            version: latest,
            checked: true,
        });
        Ok(())
    }

    /// The newest complete version on disk.
    fn cached_version(&self) -> Option<String> {
        let mut versions: Vec<String> = fs::read_dir(&self.root)
            .ok()?
            .flatten()
            .filter(|entry| entry.path().join(COMPLETE_MARKER).exists())
            .filter_map(|entry| entry.file_name().into_string().ok())
            .collect();
        versions.sort_by_key(|v| {
            v.split('.')
                .map(|n| n.parse::<u32>().unwrap_or(0))
                .collect::<Vec<_>>()
        });
        versions.pop()
    }

    async fn download(
        &self,
        http: &reqwest::Client,
        version: &str,
        previous: Option<&str>,
    ) -> Result<(), String> {
        let target = self.root.join(version);
        let data = format!("{CDN}/cdn/{version}/data");
        let files = vec![
            (
                format!("{data}/fr_FR/champion.json"),
                "champion.json".to_owned(),
            ),
            (
                format!("{data}/en_US/champion.json"),
                "champion_en.json".to_owned(),
            ),
            (format!("{data}/fr_FR/item.json"), "item.json".to_owned()),
            // English names, to find them in texts written in the prototype.
            (format!("{data}/en_US/item.json"), "item_en.json".to_owned()),
            (
                format!("{data}/en_US/runesReforged.json"),
                "runesReforged_en.json".to_owned(),
            ),
            (
                format!("{data}/fr_FR/runesReforged.json"),
                "runesReforged.json".to_owned(),
            ),
            (
                format!("{data}/fr_FR/summoner.json"),
                "summoner.json".to_owned(),
            ),
            // English names for the English interface (PLAN phase 10).
            (
                format!("{data}/en_US/summoner.json"),
                "summoner_en.json".to_owned(),
            ),
        ];
        self.set_status(DdStatus::Loading {
            done: 0,
            total: files.len(),
        });
        for (url, name) in &files {
            let bytes = get_bytes(http, url).await?;
            write(&target.join(name), &bytes)?;
        }
        let read = |name: &str| -> Result<Value, String> {
            serde_json::from_slice(&fs::read(target.join(name)).map_err(|e| e.to_string())?)
                .map_err(|e| format!("{name}: {e}"))
        };
        let icons = icon_list(
            version,
            &read("champion.json")?,
            &read("item.json")?,
            &read("runesReforged.json")?,
            &read("summoner.json")?,
        );
        let total = files.len() + icons.len();
        let mut done = files.len();
        let mut missing = 0;
        let mut results = stream::iter(icons)
            .map(|(url, path)| async move { (get_bytes(http, &url).await, path) })
            .buffer_unordered(PARALLEL_DOWNLOADS);
        while let Some((result, path)) = results.next().await {
            match result {
                Ok(bytes) => write(&target.join(&path), &bytes)?,
                // An icon Riot does not serve is not worth failing the patch for.
                Err(error) => {
                    missing += 1;
                    self.journal
                        .note(&format!("data dragon icon {path}: {error}"));
                }
            }
            done += 1;
            if done % 20 == 0 || done == total {
                self.set_status(DdStatus::Loading { done, total });
            }
        }
        if missing > 20 {
            return Err(format!("{missing} icons failed"));
        }
        if let Some(previous) = previous {
            self.keep_previous(previous, &target);
        }
        write(&target.join(COMPLETE_MARKER), version.as_bytes())?;
        // Markers of an older file list, if this version was downloaded before.
        for old in OLD_MARKERS {
            let _ = fs::remove_file(target.join(old));
        }
        // Old patches are no longer needed once the new one is complete.
        for entry in fs::read_dir(&self.root)
            .map_err(|e| e.to_string())?
            .flatten()
        {
            if entry.file_name() != version {
                let _ = fs::remove_dir_all(entry.path());
            }
        }
        Ok(())
    }

    /// Copies the data files of the patch being replaced into `<new>/previous/`, so that the UI
    /// can tell what changed in the items and runes of the user's builds (PLAN phase 6).
    fn keep_previous(&self, previous: &str, target: &Path) {
        let from = self.root.join(previous);
        let to = target.join(PREVIOUS_DIR);
        let copied = PREVIOUS_FILES.iter().try_for_each(|name| {
            fs::read(from.join(name))
                .map_err(|e| e.to_string())
                .and_then(|bytes| write(&to.join(name), &bytes))
        });
        match copied.and_then(|()| {
            write(
                &to.join("version.json"),
                Value::from(previous).to_string().as_bytes(),
            )
        }) {
            Ok(()) => self
                .journal
                .note(&format!("data dragon: kept {previous} to compare")),
            // Without it the UI only checks the builds against the new patch.
            Err(error) => self.journal.note(&format!(
                "data dragon: previous {previous} not kept: {error}"
            )),
        }
    }

    /// Serves a cached file to the UI. `path` is the URL path, for example
    /// `/16.24.1/img/champion/Yorick.png`. Only files inside the cache are reachable.
    pub fn file(&self, path: &str) -> Option<(Vec<u8>, &'static str)> {
        let segments: Vec<&str> = path.trim_start_matches('/').split('/').collect();
        if segments.len() < 2 || !segments.iter().all(|s| safe_segment(s)) {
            return None;
        }
        let file = segments.iter().fold(self.root.clone(), |p, s| p.join(s));
        let mime = match Path::new(segments[segments.len() - 1])
            .extension()?
            .to_str()?
        {
            "json" => "application/json",
            "png" => "image/png",
            _ => return None,
        };
        Some((fs::read(file).ok()?, mime))
    }
}

/// A path segment made only of safe characters, never `.` or `..`.
fn safe_segment(segment: &str) -> bool {
    !segment.is_empty()
        && segment.chars().any(|c| c != '.')
        && segment
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || "._-".contains(c))
}

/// Items the app can show, as in the prototype (SPEC §1).
fn shown_item(id: &str, item: &Value) -> bool {
    id.parse::<u32>().is_ok_and(|n| n < 10000)
        && item["maps"]["11"].as_bool() == Some(true)
        && item["gold"]["purchasable"].as_bool() == Some(true)
        && item["inStore"].as_bool() != Some(false)
        && item.get("requiredChampion").is_none()
        && item.get("requiredAlly").is_none()
        && !item["tags"]
            .as_array()
            .is_some_and(|t| t.iter().any(|t| t == "Trinket"))
}

/// (url, path in the cache) of every icon to download.
fn icon_list(
    version: &str,
    champions: &Value,
    items: &Value,
    runes: &Value,
    spells: &Value,
) -> Vec<(String, String)> {
    let mut icons = Vec::new();
    let mut add = |url: String, path: String| {
        if path.split('/').all(safe_segment) {
            icons.push((url, path));
        }
    };
    let image = |v: &Value| v["image"]["full"].as_str().map(str::to_owned);
    for (kind, data, keep) in [
        ("champion", champions, None),
        ("item", items, Some(shown_item as fn(&str, &Value) -> bool)),
        ("spell", spells, None),
    ] {
        for (id, entry) in data["data"].as_object().into_iter().flatten() {
            if keep.is_some_and(|keep| !keep(id, entry)) {
                continue;
            }
            if let Some(file) = image(entry) {
                add(
                    format!("{CDN}/cdn/{version}/img/{kind}/{file}"),
                    format!("img/{kind}/{file}"),
                );
            }
        }
    }
    let mut rune_icons: Vec<String> = SHARD_ICONS
        .iter()
        .map(|f| format!("perk-images/StatMods/{f}"))
        .collect();
    for tree in runes.as_array().into_iter().flatten() {
        rune_icons.extend(tree["icon"].as_str().map(str::to_owned));
        for slot in tree["slots"].as_array().into_iter().flatten() {
            for rune in slot["runes"].as_array().into_iter().flatten() {
                rune_icons.extend(rune["icon"].as_str().map(str::to_owned));
            }
        }
    }
    for icon in rune_icons {
        add(format!("{CDN}/cdn/img/{icon}"), format!("img/{icon}"));
    }
    icons
}

/// The largest file accepted from the CDN. The biggest today, `item.json`, is under 1 MB.
const MAX_FILE: usize = 8 * 1024 * 1024;

async fn get_bytes(http: &reqwest::Client, url: &str) -> Result<Vec<u8>, String> {
    let mut response = http.get(url).send().await.map_err(|e| e.to_string())?;
    if !response.status().is_success() {
        return Err(format!("{url}: HTTP {}", response.status()));
    }
    let too_big = || format!("{url}: larger than {MAX_FILE} bytes");
    if response
        .content_length()
        .is_some_and(|n| n > MAX_FILE as u64)
    {
        return Err(too_big());
    }
    // Read by chunks, so that a file without a length cannot fill the memory.
    let mut bytes = Vec::new();
    while let Some(chunk) = response.chunk().await.map_err(|e| e.to_string())? {
        if bytes.len() + chunk.len() > MAX_FILE {
            return Err(too_big());
        }
        bytes.extend_from_slice(&chunk);
    }
    Ok(bytes)
}

async fn get_json(http: &reqwest::Client, url: &str) -> Result<Value, String> {
    serde_json::from_slice(&get_bytes(http, url).await?).map_err(|e| format!("{url}: {e}"))
}

fn write(path: &Path, bytes: &[u8]) -> Result<(), String> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    fs::write(path, bytes).map_err(|e| {
        // The name only: the full path holds the Windows user name, and this goes to the journal.
        let name = path.file_name().unwrap_or_default().to_string_lossy();
        format!("{name}: {e}")
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn paths_cannot_leave_the_cache() {
        for bad in ["..", ".", "", "a/b", "a\\b", "%2e%2e", "x y"] {
            assert!(!safe_segment(bad), "{bad:?}");
        }
        assert!(
            safe_segment("16.24.1") && safe_segment("Yorick.png") && safe_segment("perk-images")
        );
        let dd = DataDragon::new(
            std::env::temp_dir().join("lol_helper_dd_test"),
            test_journal(),
            |_| {},
        );
        assert!(dd.file("/../../etc/passwd").is_none());
        assert!(dd.file("/16.24.1/../../x.json").is_none());
        assert!(dd.file("/16.24.1/script.js").is_none());
    }

    #[test]
    fn keeps_only_shop_items_and_lists_icons() {
        let items = json!({ "data": {
            "3078": { "image": { "full": "3078.png" }, "maps": { "11": true }, "gold": { "purchasable": true }, "tags": [] },
            "3340": { "image": { "full": "3340.png" }, "maps": { "11": true }, "gold": { "purchasable": true }, "tags": ["Trinket"] },
            "3599": { "image": { "full": "3599.png" }, "maps": { "11": true }, "gold": { "purchasable": true }, "requiredChampion": "Kalista" },
            "223078": { "image": { "full": "223078.png" }, "maps": { "11": true }, "gold": { "purchasable": true } }
        }});
        let champions = json!({ "data": { "Yorick": { "image": { "full": "Yorick.png" } } } });
        let runes = json!([{ "icon": "perk-images/Styles/7204_Resolve.png", "slots": [{ "runes": [{ "icon": "perk-images/Styles/Resolve/GraspOfTheUndying/GraspOfTheUndying.png" }] }] }]);
        let spells =
            json!({ "data": { "SummonerFlash": { "image": { "full": "SummonerFlash.png" } } } });
        let paths: Vec<String> = icon_list("16.24.1", &champions, &items, &runes, &spells)
            .into_iter()
            .map(|(_, p)| p)
            .collect();
        assert!(paths.contains(&"img/item/3078.png".to_owned()));
        assert!(!paths
            .iter()
            .any(|p| p.contains("3340") || p.contains("3599") || p.contains("223078")));
        assert!(paths.contains(&"img/champion/Yorick.png".to_owned()));
        assert!(paths.contains(&"img/spell/SummonerFlash.png".to_owned()));
        assert!(paths.contains(
            &"img/perk-images/Styles/Resolve/GraspOfTheUndying/GraspOfTheUndying.png".to_owned()
        ));
        assert!(paths.contains(&"img/perk-images/StatMods/StatModsTenacityIcon.png".to_owned()));
    }

    fn test_journal() -> std::sync::Arc<Journal> {
        std::sync::Arc::new(
            Journal::open(std::env::temp_dir().join("lol_helper_dd_journal")).unwrap(),
        )
    }
}
