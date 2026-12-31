# Development setup

Development is isolated in WSL2. Never run npm, cargo or the app's build directly on Windows.

**Why.** Smart App Control is on on the user's Windows PC and stays on. It blocks unsigned programs, which includes anything a local build would produce, and installing toolchains on Windows would widen what runs on the host. So all tools and builds live in a Linux distribution that cannot reach the Windows drives, and the future Windows package is built on GitHub Actions (see [RELEASE.md](RELEASE.md)).

## The WSL2 distribution as configured

| Item | Value |
|---|---|
| Distribution | `Ubuntu-24.04` |
| User | `dev` (uid 1000), **no sudo**. For system packages: `wsl -d Ubuntu-24.04 -u root`. |
| Repository | `/home/dev/code/lol_helper`. This is the source of truth; a Windows checkout, if any, is only a copy. |
| Windows drives | Not mounted, and Windows programs cannot be started from Linux (`/etc/wsl.conf`). |
| League folder | Mounted **read-only** on `/mnt/lol` (`/etc/fstab`), the only Windows path visible. |
| Network | Mirrored networking, so Linux reaches the League client on `127.0.0.1`. |
| Window | The app window opens on the Windows desktop through WSLg. |

`/etc/wsl.conf`:

```ini
[boot]
systemd=true

# Isolation: no access to Windows drives, no launching of Windows programs.
[automount]
enabled=false
mountFsTab=true

[interop]
enabled=false
appendWindowsPath=false

[user]
default=dev
```

`/etc/fstab` (one line; `\134` is `\` and `\040` a space):

```
C:\134Riot\040Games\134League\040of\040Legends /mnt/lol drvfs ro,noexec,nosuid,nodev,nofail 0 0
```

`%USERPROFILE%\.wslconfig` on Windows:

```ini
[wsl2]
# Lets Linux reach the League client on 127.0.0.1
networkingMode=mirrored
```

Run `wsl --shutdown` from PowerShell after changing `.wslconfig` or `wsl.conf`.

Check the connection to a running client (the lockfile holds `name:pid:port:password:protocol`):

```bash
IFS=: read -r _ _ port pass _ < /mnt/lol/lockfile
curl -sk -u "riot:$pass" "https://127.0.0.1:$port/lol-gameflow/v1/gameflow-phase"
```

## Prerequisites

Versions installed today, as a reference (the project does not pin them: there is no `engines` field and no `.nvmrc`):

| Tool | Version in use | Notes |
|---|---|---|
| Node.js | 26.15.0 (npm 11.21.3) | Installed for user `dev` (loaded by a login shell, hence `bash -lc`). |
| Rust | 1.100.1 stable, via `rustup` in `~/.cargo` | Edition 2021 (`src-tauri/Cargo.toml`). |
| Tauri Linux libraries | `libwebkit2gtk-4.1-dev`, `libgtk-3-dev`, `libsoup-3.0-dev`, `librsvg2-dev`, `libayatana-appindicator3-dev`, `libssl-dev`, `build-essential` | Tauri 2 prerequisites for Debian/Ubuntu. |
| `openssl` | 3.0 | The fake client generates its certificate with it. |
| `xvfb` | | Headless runs for UI checks ([TESTING.md](TESTING.md#running-the-app-headless)). |
| ImageMagick (`convert`) | | Only for `npm run icons` (`dev/icons.sh`). |

System packages, as root:

```bash
apt install build-essential curl wget file libssl-dev libwebkit2gtk-4.1-dev libgtk-3-dev \
  libsoup-3.0-dev librsvg2-dev libayatana-appindicator3-dev openssl xvfb
```

Then as `dev`: install Rust with `rustup` (stable), install Node.js, and in the repository run `npm install`. Cargo fetches the Rust crates at the first build.

## Running the app

From PowerShell:

```powershell
wsl -d Ubuntu-24.04 --cd /home/dev/code/lol_helper -- bash -lc "npm run tauri dev"
```

`npm run tauri dev` starts Vite on port 1420 (`vite.config.ts`, `devUrl` in `src-tauri/tauri.conf.json`), builds the Rust side and opens the window. Frontend changes reload live; Rust changes rebuild the app.

`npm run tauri build` makes a release binary in `src-tauri/target/release/`. Bundling is off (`"bundle": { "active": false }`): there is no installer yet.

## Environment variables

| Variable | Effect |
|---|---|
| `LOL_HELPER_LEAGUE_DIR` | League install folder to read the `lockfile` from, instead of the default. Used to point the app at the fake client (`node dev/mock-lcu.mjs` writes its lockfile there). When set, the Windows process lookup is skipped (`src-tauri/src/lcu/credentials.rs`). |
| `XDG_DATA_HOME` | Standard Linux data folder (default `~/.local/share`). Pointing it elsewhere gives the app a separate profile: data, Data Dragon cache and journal. See [TESTING.md](TESTING.md#testing-with-a-copy-of-the-data). |
| `MOCK_LOCALE` | Language reported by the fake client, for example `en_GB` (default `fr_FR`). |
| `STARTER_FROM` | Source data file for `npm run starter` (default: the user's `user-data.json`). |
| `GDK_BACKEND`, `DISPLAY`, `WAYLAND_DISPLAY` | For headless runs on Xvfb (see TESTING). |

## Logs and data

All under `~/.local/share/com.scrybe.desktop/` (see [ARCHITECTURE.md](ARCHITECTURE.md#where-data-lives)):

- Debug journal: `logs/journal.log`. "Exporter le journal" (Settings or Help) writes a masked copy to the downloads folder, or the home folder in WSL.
- User data: `data/user-data.json`, backups in `data/backups/` (one at each start, 30 kept).
- Data Dragon cache: `ddragon/<version>/`.
- Delete the `data` folder to see the first-launch screen again (the one-time migration from `com.lolhelper.desktop` will not run again: its marker stays).
