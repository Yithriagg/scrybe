# Security model

What Scrybe reads, what it writes, where it connects, and how its windows are isolated. Every statement here was checked against the code; file names are given so it can be checked again. Weak points are listed under [Known limitations](#known-limitations), not left out.

Scrybe is a Tauri 2 app: a Rust process (`src-tauri/src/`) and a web interface (`src/`) shown in a WebView. The interface talks to Rust only through the commands registered in `src-tauri/src/lib.rs`. See [ARCHITECTURE.md](dev/ARCHITECTURE.md) for the overall layout.

## Summary

- Talks to the League client only on `127.0.0.1`, through its local API (LCU). No Riot API key, no Riot account login.
- Writes to the client **only when the user clicks** "Envoyer au client" (or Ctrl + Entrée): its own rune page "Grimoire", its own item sets titled `Grimoire – …`, and the summoner spells. Never deletes anything in the client.
- Only other network access: Riot's Data Dragon CDN for game data, and the source sites (U.GG, OP.GG, Lolalytics, OneTricks) when the user opens them in the "Sources" window.
- No telemetry, no analytics, no account, no update check of its own, no crash reporting. Data stays on the PC.
- Champion select and pre-game only. Nothing during the game.

## What the app reads

### The League client credentials
`src-tauri/src/lcu/credentials.rs`, polled every 2 seconds while the client is closed:
- On Windows, the command line of the `LeagueClientUx.exe` process (`--app-port`, `--remoting-auth-token`), read with `sysinfo`.
- Otherwise, or when that fails, the lockfile: `C:\Riot Games\League of Legends\lockfile` on Windows, `/mnt/lol/lockfile` in the WSL development setup (a read-only mount). `LOL_HELPER_LEAGUE_DIR` overrides the folder.
- The token is kept in memory only. Its `Debug` output hides it, and it is never written to the journal.

### The local client API (LCU)
All calls go to `https://127.0.0.1:<port>` with HTTP Basic auth (`riot` / token). Reads are in `src-tauri/src/lcu/mod.rs`, writes and the reads they need in `src-tauri/src/lcu/push.rs`. The complete list:

| Method | Path | When |
|---|---|---|
| WebSocket | `wss://127.0.0.1:<port>/`, topics `OnJsonApiEvent_lol-gameflow_v1_gameflow-phase` and `OnJsonApiEvent_lol-champ-select_v1_session` | While the client runs |
| GET | `/lol-gameflow/v1/gameflow-phase` | At connection, every 15 s without events, when a draft event comes outside champion select, before each push |
| GET | `/riotclient/region-locale` | At connection (only `locale` is used, for the interface language) |
| GET | `/lol-champ-select/v1/session` | During champion select: at connection, when no draft is known yet, and after a spells push to check it |
| GET | `/lol-perks/v1/pages`, `/lol-perks/v1/inventory`, `/lol-perks/v1/currentpage` | Rune push |
| POST | `/lol-perks/v1/pages` | Rune push, when no "Grimoire" page exists and a slot is free |
| PUT | `/lol-perks/v1/pages/{id}`, `/lol-perks/v1/currentpage` | Rune push |
| GET | `/lol-summoner/v1/current-summoner` | Item set push (only `summonerId` is read) |
| GET, PUT | `/lol-item-sets/v1/item-sets/{summonerId}/sets` | Item set push |
| PATCH | `/lol-champ-select/v1/session/my-selection` | Spells push, only during champion select |

No `DELETE` is ever sent. Endpoint details: [LCU.md](LCU.md).

From the champion select session the app reads only draft fields (cells, champion ids, intents, assigned positions, spells, pick and ban actions, timer, blind flag, queue). Player identities are present in the payload but not used; they are masked before the payload is written to the journal (below).

### Local files
- The user's data `user-data.json` and its backups (below).
- The Data Dragon cache.
- The guide shown in the Aide tab is bundled into the app at build time (`docs/user/GUIDE.fr.md`, `GUIDE.en.md`), not read from disk.
- A file the user picks to import (pack, guide, prototype export or full copy of the data), through the WebView's file input. The app never opens other files on its own.

## What the app writes in the client

Only on a click: "Envoyer au client", Ctrl + Entrée, or a per-part button. `push::apply` (`src-tauri/src/lcu/push.rs`) first reads the gameflow phase and refuses everything during `GameStart`, `InProgress`, `Reconnect` and `WaitingForStats`. The interface also refuses every push while the demo draft is shown. Each part is applied on its own and read back afterwards.

**Rune page "Grimoire"** (`rune_action`, `page_body`):
- Only pages with `isEditable: true` are considered; preset pages are never touched or offered.
- If an editable page is named exactly `Grimoire`, it is updated (`PUT /lol-perks/v1/pages/{id}`).
- Otherwise, if the editable pages are fewer than `ownedPageCount`, a new page is created (`POST`).
- Otherwise nothing is written: the interface lists the editable pages and the user chooses one. Only that page, and only if it is still editable, is then updated in place: renamed "Grimoire", its content replaced. It is never deleted.
- The page must have 9 perk ids. It is made current, then `GET /lol-perks/v1/currentpage` must show the name "Grimoire" and the same perks.

**Item sets `Grimoire – …`** (`merge_item_sets`, `is_ours_for`):
- The client only accepts the whole collection, so the app reads it, removes the sets that are **ours for this champion** (title starting with `Grimoire – ` **and** the champion key in `associatedChampions`), adds the new set, and writes the collection back. Every other set is copied unchanged.
- A title that does not start with `Grimoire – ` is refused in Rust, whatever the interface sends.
- After the PUT, the collection is read again: our set must be there and the titles of the user's other sets must be unchanged, else the part is reported as failed.
- The set has a stable `uid` per champion, so there is one Scrybe set per champion.

**Summoner spells**: `PATCH /lol-champ-select/v1/session/my-selection` with `spell1Id` and `spell2Id`, only while the phase is `ChampSelect`, then the session is read again to check the user's seat.

The app does not pick, ban, accept queues, chat, or do anything else in the client.

## What the app writes on disk

Folders come from Tauri's path resolver for the identifier `com.scrybe.desktop` (on Windows the data folder is under `%APPDATA%`, the log folder under `%LOCALAPPDATA%`; in WSL both are under `~/.local/share/com.scrybe.desktop/`).

| Path | Content | Written by |
|---|---|---|
| `<app data>/data/user-data.json` | Tags, champions, rules, sets, pool, settings, import records. Written to a `.tmp` file, flushed to the disk, then renamed. Refused unless `format` is `lol-helper-data`. | `store.rs` |
| `<app data>/data/backups/*.json` | A copy at each start and before an import, the starter pack, a restore, a pack removal or a patch check that marks sets. Skipped when identical to the newest. The 30 newest are kept. A file that cannot be read is kept too, named `…-illisible.json`. When the copy fails, nothing is replaced. | `store.rs` |
| `<app data>/ddragon/<version>/` | Data Dragon JSON files and icons, `previous/` (the replaced patch's data files), marker `complete-3`. Older versions are deleted once a new one is complete. | `ddragon.rs` |
| `<app data>/migrated-from-lol-helper.txt` | Marker of the one-time copy of `data/` and `ddragon/` from the old identifier `com.lolhelper.desktop`. The old folder is never modified. | `migrate.rs` |
| `<app log>/journal.log`, `journal-previous.log` | Debug journal; rotated at 10 MB (one previous file kept). | `journal.rs` |
| Downloads folder (home folder when there is none) | Only on the user's request: journal export, data export, pack export. | `lib.rs` |

File names coming from the interface are checked: backup names (`restore_backup`) and pack export names (`save_pack`) accept only letters, digits, `-`, `_` and `.`, must end in `.json` and cannot start with a dot, so they cannot leave their folder. The backup reason is reduced to letters, digits and `-`. A pack export is limited to 10 MB.

## Network access

Every outgoing connection in the code:

| Destination | Code | TLS |
|---|---|---|
| `https://127.0.0.1:<port>` and `wss://127.0.0.1:<port>/` (League client) | `src-tauri/src/lcu/client.rs` | Checked against **Riot's local certificate authority only** ("LoL Game Engineering Certificate Authority", valid until 2043, embedded as `src-tauri/src/lcu/riotgames.pem`), never the system's: `reqwest` with `tls_certs_only`, and a `native-tls` connector with `disable_built_in_roots` for the WebSocket. The client's certificate names `127.0.0.1`, and the host name is checked. No proxy, no redirects, 5 s timeout. Development builds also trust the fake client's own certificate, read from the `LOL_HELPER_LEAGUE_DIR` folder (`dev/mock-lcu.mjs`); release builds do not. |
| `https://ddragon.leagueoflegends.com` (`/api/versions.json`, `/cdn/<version>/data/{fr_FR,en_US}/…`, `/cdn/<version>/img/…`, `/cdn/img/…`) | `src-tauri/src/ddragon.rs` | Normal certificate checks (`native-tls`, the system's store). User agent `Scrybe/<version>`. Checked at start, every 4 hours and on "refresh"; retried every minute while no version is cached yet. |
| `https://u.gg`, `https://op.gg`, `https://lolalytics.com`, `https://www.onetricks.gg` | The "Sources" window (`src-tauri/src/sources.rs`), only when the user clicks a link | Handled by the WebView, like a browser. |

The interface itself makes no internet request: its Content Security Policy (`src-tauri/tauri.conf.json`) allows only `'self'`, the IPC channel and the `dd` scheme for connections and images, and fonts are bundled (`@fontsource`). Searched in the code: no telemetry, no analytics, no Riot API key, no account, no other host.

## Windows and isolation

**Main window** (label `main`):
- Capability `src-tauri/capabilities/default.json`: `core:default` and the app's own commands, one permission each (`allow-lcu-status`…), for `main` only. The commands are declared in `src-tauri/build.rs` (`AppManifest::commands`), so a window may call only the commands its capability lists. No shell, file system, opener or HTTP plugin is installed; the only plugin, `tauri-plugin-single-instance` (Windows), offers no command: a second start shows the window already open.
- CSP: `default-src 'self'; connect-src 'self' ipc: http://ipc.localhost dd: http://dd.localhost; img-src 'self' data: dd: http://dd.localhost; font-src 'self' data:; style-src 'self' 'unsafe-inline'`. Scripts only from the app; inline styles are allowed.
- User content (rules, texts, pack content) is shown through Svelte text bindings, which escape it. The only raw HTML is the in-app guide (`src/views/HelpGuide.svelte`), rendered by `src/lib/markdown.ts`, which escapes all text first and never produces links (an external address is shown as text, so the app window cannot be navigated away).

**"Sources" window** (label `sources`, `src-tauri/src/sources.rs`):
- Opened only by the `open_source` command, with an address checked in Rust: `https` scheme, no port, no user name, host exactly one of `u.gg`, `op.gg`, `lolalytics.com`, `www.onetricks.gg`. The same list is in `src/engine/sources.ts`.
- Links and redirects inside those pages may only go to `https` pages of the same sites or their subdomains (`may_navigate`, through `on_navigation`); any other address is refused and noted in the journal (host only). A request for a new window never opens one: an allowed address opens in the same window (`on_new_window`). On Windows (WebView2) the check applies to the page itself; on Linux (WebKitGTK, development only) it also applies to the frames inside the page, so ads and some banners do not load there.
- It has **no capability**. In Tauri 2.13.1 (the version in `Cargo.lock`), any IPC call from a remote origin is rejected unless a capability with `remote` URLs allows it, and this applies to the app's own commands too (`tauri/src/webview/mod.rs`, the ACL check on `!is_local`). So these pages cannot call the app's commands or listen to its events; and since the app's commands are declared in `build.rs`, even a capability given to another window would have to list them one by one.
- Downloads are cancelled (`on_download`) and permission requests (camera, position, notifications…) are denied (`on_permission_request`).
- The app never reads these pages (no scraping, no script injection). Cookie banners and the sites' own content are left to the user.

**The `dd` URI scheme** (`lib.rs`, `DataDragon::file` in `ddragon.rs`): serves the Data Dragon cache to the interface (`dd://localhost/<version>/<file>`, `http://dd.localhost/...` on Windows). Each path segment must pass `safe_segment` (only ASCII letters, digits, `.`, `_`, `-`, not empty and not only dots), there must be at least two segments, and only `.json` and `.png` files are served, with a fixed content type. `..`, `%2e%2e`, backslashes and absolute paths are refused (tested in `paths_cannot_leave_the_cache`). Responses carry `Access-Control-Allow-Origin: *`; the content is public Riot data.

## The debug journal

`src-tauri/src/journal.rs`. It records the client status, the champion select payloads received (initial GET and every event of the two topics), the bodies of the writes sent to the client, Data Dragon downloads, backups and errors. It is meant to be exported by the user to report a problem, so identities are masked **before** anything is written:
- Any JSON field whose name contains `puuid`, `summonerid`, `accountid`, `playerid`, `summonername`, `gamename`, `displayname`, `internalname`, `playeralias`, `tagline`, `gameid`, `jwt`, `token`, `password` or `chat` (case ignored, so variants like `obfuscatedPuuid` are covered) has every non-empty value below it replaced by a label such as `<puuid-3>` or `<name-1>`. Labels are stable within one run, so the same player stays recognisable without being identifiable. Empty strings and zeros are kept.
- Any UUID (the PUUID format) found in any string or URI is replaced the same way.
- In the item sets path written to the journal, including in error notes (`Session::get_as`, `Session::fail`), the summoner id is replaced by `<summoner>`.
- Free-text app notes (`Journal::note`), which may quote an error, have their UUIDs masked and the user's home folder replaced by `<home>`. In a refusal quoted from the client, numbers of 7 digits or more are replaced too. A name written in free text by the client would not be recognised.
- For an item set write, only Scrybe's own set and the number of other sets are recorded, never the user's own sets.

The export copies the previous and current journal to the downloads folder with a header line (version and OS).

## Imports

- **Packs and guides** (`lol-helper-pack`): read by `readPack` in `src/engine/pack.ts`, which checks the format, version, pack id, title, every field's type, and resolves names to Data Dragon ids; unresolvable rules and sets are skipped and listed; rune pages are checked against the current patch. Limits: 5 MB per file (checked before reading), 5000 rules and sets, texts cut at 4000 characters, tag codes at 8. The JSON Schema `docs/import/pack.schema.json` documents the same format for authors and AI tools; the app does not run it at import (the tests check the examples against it with `ajv`, a development dependency).
- The user sees a report and a preview and confirms; the current data is backed up first.
- A pack is data only: no code is executed, links in it are never followed, its texts are shown as plain text.
- The older formats (prototype export `grimoire-web-export`, guide `grimoire-guide-import`) go through `src/engine/importData.ts`.
- A **full copy of the data** (`lol-helper-data`) replaces the current data after a backup. `checkUserData` (`src/engine/userData.ts`) checks every entry first, as it does at each start and when a backup is restored: unusable entries are left out and counted in a message, missing or repeated ids are replaced.
- When the data file cannot be read, or a screen fails, a recovery screen lists the backups. The welcome screen, which replaces the data, is never shown in that case.

## Build, signing and supply chain

**Today**: development and builds run inside WSL2 (Ubuntu 24.04), isolated from Windows, never with npm or cargo on Windows. The Windows package (MSIX, unsigned) is built and smoke-tested on GitHub Actions Windows runners, never on the user's PC. CI runs a dependency audit (`npm audit` on every push, `cargo audit` on `main` and pull requests); the workflows have read access only and use no secret. Smart App Control stays on on the user's PC.

**Planned** (`docs/PLAN.md`, phases 13 to 17):
- Release packages built from tagged commits on `main` only (the workflow already refuses any other tag).
- The package uploaded unsigned, reviewed and signed by the Microsoft Store, so Smart App Control can accept it.
- The user owns the Microsoft Partner Center account; the assistant never handles its credentials.

**Dependencies.** `package-lock.json` and `src-tauri/Cargo.lock` are committed and pin every version. Runtime dependencies:
- Interface (`package.json`): `@tauri-apps/api`, `@fontsource/barlow`, `@fontsource/barlow-condensed`. Everything else is a development dependency (Svelte, Vite, TypeScript, ESLint, Prettier, Vitest, ajv, the Tauri CLI) and Svelte compiles to plain JavaScript at build time.
- Rust (`src-tauri/Cargo.toml`): `tauri` 2, `reqwest` (native-tls, json; no default features), `tokio`, `tokio-tungstenite` (native-tls), `native-tls`, `futures-util`, `serde`, `serde_json`, `sysinfo` (process list), `regex` (journal masking), `chrono`, `base64`; on Windows only, `tauri-plugin-single-instance`.
- Adding a dependency with a large footprint is asked to the user first (`CLAUDE.md`).

## Riot policies

- Scope: champion select and pre-game only. No automation of picks, bans or queue accept, no in-game feature, no overlay, no hidden information, no MMR or ranking.
- The product is registered on the Riot Developer Portal by the user, as a League Client API app (status Approved, December 2026); later changes to what it does in the client go through the portal.
- The Riot disclaimer is shown in "Paramètres → À propos".

## Reporting a problem

The code moves to a public GitHub repository in phase 15, before anyone else installs the app. Security problems are reported there through its private form ("Security" tab, "Report a vulnerability"), never as a public issue. Its address goes here and in the Store listing as the support contact. For ordinary bugs, attach the exported journal (names and PUUIDs are masked).

## Known limitations

- **Rune page and item set ownership is by name.** A page the user named "Grimoire" themselves, or a set of their own titled `Grimoire – …` for the same champion, is treated as the app's and replaced without asking.
- **Item sets are written as a whole collection.** A set changed in the client between the app's GET and PUT (a fraction of a second) would be overwritten. The read-back checks the titles of the other sets, not their content.
- **Uninstalling the Store version deletes the data and its backups** with the package folder (Windows' behaviour). The settings and the guides say so and ask to export a copy first.
- **Unsaved changes**: an edit is saved within half a second, and before the window closes. A crash or a forced stop in between loses that last edit only.
- **Data Dragon downloads** rely on HTTPS only (no checksum: Riot publishes none). Each file is limited to 8 MB (`MAX_FILE` in `ddragon.rs`, read by chunks), the largest today being under 1 MB.
- The MSIX package was installed and started on a GitHub Windows runner (app data in the package container, game data download), without a League client. The connection to the client from the package, and the "Sources" window, are checked on the user's PC in phase 15.
- The trust of the client's certificate is tested on Windows (SChannel) and Linux against a local server shaped like the client's, and on Linux against the real client; against the real client on Windows, in phase 15.
