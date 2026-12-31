mod ddragon;
mod journal;
mod lcu;
mod migrate;
mod sources;
mod store;

use std::sync::Arc;
use std::time::Duration;

use tauri::{Emitter, Manager, State, WindowEvent};

use ddragon::{DataDragon, DdStatus};
use journal::Journal;
use lcu::champ_select::ChampSelect;
use lcu::{LcuStatus, Watcher};
use store::{Backup, Store};

/// Event sent to the UI every time the client status changes.
const STATUS_EVENT: &str = "lcu-status";
/// Event sent to the UI every time the champion select changes (`null` when it ends).
const SELECT_EVENT: &str = "champ-select";
/// Event sent to the UI while game data is checked or downloaded.
const DD_EVENT: &str = "ddragon-status";
/// Event sent to the UI when the window is about to close: it saves, then calls `ready_to_close`.
const CLOSING_EVENT: &str = "closing";
const CLOSE_WAIT: Duration = Duration::from_secs(2);
const MAIN: &str = "main";

#[tauri::command]
fn lcu_status(watcher: State<'_, Arc<Watcher>>) -> LcuStatus {
    watcher.status()
}

#[tauri::command]
fn ddragon_status(dd: State<'_, Arc<DataDragon>>) -> DdStatus {
    dd.status()
}

/// Looks for a new patch now (also done at every start).
#[tauri::command]
fn ddragon_refresh(dd: State<'_, Arc<DataDragon>>) {
    let dd = dd.inner().clone();
    tauri::async_runtime::spawn(async move { dd.update().await });
}

/// The League client's language (`fr_FR`…), to start the interface in it.
#[tauri::command]
fn client_locale(watcher: State<'_, Arc<Watcher>>) -> Option<String> {
    watcher.locale()
}

#[tauri::command]
fn champ_select(watcher: State<'_, Arc<Watcher>>) -> Option<ChampSelect> {
    watcher.champ_select()
}

#[tauri::command]
fn load_user_data(store: State<'_, Arc<Store>>) -> Result<Option<serde_json::Value>, String> {
    store.load().map_err(|e| e.to_string())
}

#[tauri::command]
fn save_user_data(store: State<'_, Arc<Store>>, data: serde_json::Value) -> Result<(), String> {
    store.save(&data).map_err(|e| e.to_string())
}

/// Backs up the current data now, for example before an import. Returns the backup name.
#[tauri::command]
fn backup_user_data(
    store: State<'_, Arc<Store>>,
    reason: String,
) -> Result<Option<String>, String> {
    let reason: String = reason
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '-')
        .collect();
    store.backup(&reason).map_err(|e| e.to_string())
}

#[tauri::command]
fn list_backups(store: State<'_, Arc<Store>>) -> Result<Vec<Backup>, String> {
    store.backups().map_err(|e| e.to_string())
}

#[tauri::command]
fn restore_backup(store: State<'_, Arc<Store>>, name: String) -> Result<serde_json::Value, String> {
    store.restore(&name).map_err(|e| e.to_string())
}

/// Opens an internet source page in the "Sources" window (SPEC §8). Async: creating a
/// window from a synchronous command can deadlock on Windows.
#[tauri::command]
async fn open_source(app: tauri::AppHandle, url: String, title: String) -> Result<(), String> {
    sources::open(&app, &url, &title)
}

/// Saves a copy of the user's data in the downloads folder and returns its path.
#[tauri::command]
fn export_user_data(app: tauri::AppHandle, store: State<'_, Arc<Store>>) -> Result<String, String> {
    let path = store.export(&downloads(&app)?).map_err(|e| e.to_string())?;
    Ok(path.display().to_string())
}

/// Saves an exported pack (PLAN phase 8) in the downloads folder and returns its path.
#[tauri::command]
fn save_pack(app: tauri::AppHandle, file_name: String, content: String) -> Result<String, String> {
    let name = pack_file_name(&file_name)?;
    if content.len() > 10 * 1024 * 1024 {
        return Err("backend.file.tooBig".into());
    }
    let path = downloads(&app)?.join(name);
    std::fs::write(&path, content).map_err(|e| e.to_string())?;
    Ok(path.display().to_string())
}

/// A plain `.json` file name: letters, digits, `-`, `_` and `.` only, never a path.
fn pack_file_name(name: &str) -> Result<String, String> {
    let ok = name.ends_with(".json")
        && name.len() <= 100
        && !name.starts_with('.')
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || "-_.".contains(c));
    if ok {
        Ok(name.to_owned())
    } else {
        Err(format!("backend.file.badName|name={}", key_param(name)))
    }
}

/// A value for a message key with parameters (`key|name=value`, read by `fromBackend` in
/// src/lib/i18n.svelte.ts): `|` would cut the message, so it becomes `/`.
pub(crate) fn key_param(value: &str) -> String {
    value.replace('|', "/")
}

/// The downloads folder, or the home folder when there is none (the case in WSL).
fn downloads(app: &tauri::AppHandle) -> Result<std::path::PathBuf, String> {
    app.path()
        .download_dir()
        .or_else(|_| app.path().home_dir())
        .map_err(|e| e.to_string())
}

/// Saves the journal in the user's downloads folder and returns its path.
#[tauri::command]
fn export_journal(
    app: tauri::AppHandle,
    journal: State<'_, Arc<Journal>>,
) -> Result<String, String> {
    let path = journal
        .export(&downloads(&app)?)
        .map_err(|e| e.to_string())?;
    Ok(path.display().to_string())
}

/// "Appliquer dans le client": only after a click, only the app's own page, sets and spells.
#[tauri::command]
async fn apply_to_client(
    journal: State<'_, Arc<Journal>>,
    request: lcu::push::PushRequest,
) -> Result<lcu::push::PushReport, String> {
    lcu::push::apply(&journal, request).await
}

/// Set by the UI once its last changes are saved, after `CLOSING_EVENT`.
#[derive(Default)]
struct Closing(tokio::sync::Notify);

#[tauri::command]
fn ready_to_close(closing: State<'_, Closing>) {
    closing.0.notify_one();
}

/// Closes the app once the UI has saved its last changes (they wait a moment before each save).
/// A UI that does not answer never keeps the app open. The "Sources" window closes with it.
fn close(app: &tauri::AppHandle) {
    emit(app, CLOSING_EVENT, &());
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        let answer = tokio::time::timeout(CLOSE_WAIT, app.state::<Closing>().0.notified()).await;
        if answer.is_err() {
            app.state::<Arc<Journal>>()
                .note("closed without an answer from the interface");
        }
        app.exit(0);
    });
}

fn emit<T: serde::Serialize + Clone>(app: &tauri::AppHandle, event: &str, payload: &T) {
    if let Err(error) = app.emit(event, payload.clone()) {
        eprintln!("emit {event}: {error}");
    }
}

pub fn run() {
    let builder = tauri::Builder::default();
    // Two copies would overwrite each other's data: a second start shows the first window.
    // Windows only: the development setup starts several copies side by side for tests.
    #[cfg(windows)]
    let builder = builder.plugin(tauri_plugin_single_instance::init(|app, _, _| {
        if let Some(window) = app.get_webview_window(MAIN) {
            let _ = window.unminimize();
            let _ = window.set_focus();
        }
    }));
    builder
        .manage(Closing::default())
        // Cached Data Dragon files for the UI (see ddragon.rs).
        .register_asynchronous_uri_scheme_protocol("dd", |ctx, request, responder| {
            let dd = ctx.app_handle().state::<Arc<DataDragon>>().inner().clone();
            let path = request.uri().path().to_owned();
            tauri::async_runtime::spawn_blocking(move || {
                let response = match dd.file(&path) {
                    Some((bytes, mime)) => tauri::http::Response::builder()
                        .header("Content-Type", mime)
                        // The UI page has another origin (the dev server, or tauri://localhost).
                        .header("Access-Control-Allow-Origin", "*")
                        .header("Cache-Control", "max-age=31536000, immutable")
                        .body(bytes),
                    None => tauri::http::Response::builder()
                        .status(404)
                        .body(Vec::new()),
                };
                responder.respond(response.expect("valid response"));
            });
        })
        .setup(|app| {
            let journal = Arc::new(Journal::open(app.path().app_log_dir()?)?);
            journal.note(&format!("Scrybe {} started", env!("CARGO_PKG_VERSION")));
            // Before anything reads the data folder: bring the data of lol_helper (old name).
            match migrate::run(&app.path().app_data_dir()?) {
                Ok(migrate::Migration::Copied(folders)) => journal.note(&format!(
                    "data copied from {} ({})",
                    migrate::OLD_IDENTIFIER,
                    folders.join(", ")
                )),
                Ok(migrate::Migration::Skipped) => {}
                Err(error) => journal.note(&format!("data migration failed: {error}")),
            }
            let (status_handle, select_handle) = (app.handle().clone(), app.handle().clone());
            let watcher = Arc::new(Watcher::new(
                journal.clone(),
                move |status| emit(&status_handle, STATUS_EVENT, status),
                move |select| emit(&select_handle, SELECT_EVENT, select),
            ));
            let dd_handle = app.handle().clone();
            let dd = Arc::new(DataDragon::new(
                app.path().app_data_dir()?.join("ddragon"),
                journal.clone(),
                move |status| emit(&dd_handle, DD_EVENT, status),
            ));
            app.manage(dd.clone());
            tauri::async_runtime::spawn(async move {
                loop {
                    dd.update().await;
                    tokio::time::sleep(ddragon::RECHECK_EVERY).await;
                }
            });
            let store = Arc::new(Store::new(app.path().app_data_dir()?.join("data")));
            match store.backup("demarrage") {
                Ok(Some(name)) => journal.note(&format!("backup {name}")),
                Ok(None) => {}
                Err(error) => journal.note(&format!("backup failed: {error}")),
            }
            app.manage(store);
            app.manage(journal);
            app.manage(watcher.clone());
            tauri::async_runtime::spawn(async move { watcher.run().await });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            lcu_status,
            champ_select,
            client_locale,
            ddragon_status,
            ddragon_refresh,
            load_user_data,
            save_user_data,
            backup_user_data,
            list_backups,
            restore_backup,
            export_user_data,
            export_journal,
            apply_to_client,
            open_source,
            save_pack,
            ready_to_close
        ])
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                if window.label() == MAIN {
                    api.prevent_close();
                    close(window.app_handle());
                }
            }
        })
        .run(tauri::generate_context!())
        .expect("failed to start Scrybe");
}

#[cfg(test)]
mod tests {
    #[test]
    fn pack_files_stay_in_the_downloads_folder() {
        assert!(super::pack_file_name("lol-helper-yorick.json").is_ok());
        for bad in [
            "../x.json",
            "a/b.json",
            ".json",
            "x.exe",
            "x json.json",
            "C:\\x.json",
        ] {
            assert!(super::pack_file_name(bad).is_err(), "{bad}");
        }
        assert_eq!(
            super::pack_file_name("a|b.exe"),
            Err("backend.file.badName|name=a/b.exe".into())
        );
    }

    #[test]
    fn main_window_is_titled_scrybe() {
        let config: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).expect("valid JSON");
        assert_eq!(config["app"]["windows"][0]["title"], "Scrybe");
    }
}
