/// The app's own commands are declared here, so that a window may call only those its capability
/// lists (`capabilities/default.json`: the main window). The "Sources" window has no capability:
/// the external pages it shows cannot call any of them.
const COMMANDS: &[&str] = &[
    "lcu_status",
    "champ_select",
    "client_locale",
    "ddragon_status",
    "ddragon_refresh",
    "load_user_data",
    "save_user_data",
    "backup_user_data",
    "list_backups",
    "restore_backup",
    "export_user_data",
    "export_journal",
    "apply_to_client",
    "open_source",
    "save_pack",
    "ready_to_close",
];

fn main() {
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(COMMANDS)),
    )
    .expect("failed to read the Tauri configuration");
}
