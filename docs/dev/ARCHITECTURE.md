# Architecture

Scrybe is a [Tauri 2](https://tauri.app) app: a Rust backend process and a web interface (Svelte 5 + TypeScript, plain Vite) in the system webview. Rust talks to the League client, Data Dragon and the disk. The interface holds the user's data model, the rules engine and every screen.

```
 League client (LCU)            Riot Data Dragon CDN
 127.0.0.1:<port>               ddragon.leagueoflegends.com
   |  HTTPS + WebSocket (WAMP)    |  HTTPS, once per patch
   v                              v
 +------------------------- Rust backend (src-tauri/src) -------------------------+
 | lcu/ (watcher, champ select, push)   ddragon.rs (cache)   store.rs (user data) |
 | journal.rs (debug log)   sources.rs (Sources window)   migrate.rs (old folder) |
 +-------------------------------------------------------------------------------+
   |  Tauri commands (invoke) and events (listen)     |  dd:// URI scheme (files)
   v                                                  v
 +--------------------------- Webview UI (src/) ------------------------------+
 | src/lib (reactive stores, i18n, helpers)  -->  src/engine (pure functions) |
 | src/views, src/components (screens)           src/locales (fr, en)         |
 +-----------------------------------------------------------------------------+
```

A second window, "Sources", shows the internet source pages. It has no capability, so pages loaded there cannot call the app's commands (`src-tauri/src/sources.rs`, `src-tauri/capabilities/default.json` grants `core:default` to the `main` window only). See [SECURITY.md](../SECURITY.md).

## Rust backend (`src-tauri/src`)

| File | Role |
|---|---|
| `main.rs` | Entry point, calls `lol_helper_lib::run()`. |
| `lib.rs` | Builds the Tauri app: registers the `dd` URI scheme, creates the shared state in `setup` (journal, migration, LCU watcher, Data Dragon, store, start-up backup), declares the commands and the event names. Also the helpers `key_param` (message parameters) and `pack_file_name`. |
| `lcu/mod.rs` | `Watcher`: follows the client for the life of the app. Polls for credentials every 2 s while closed, then reads the gameflow phase, subscribes to the phase and champ select WebSocket topics, re-reads the phase every 15 s as a heartbeat, reads the client language from `/riotclient/region-locale`. Emits status and champ select changes. Writes only happen in `push`. |
| `lcu/credentials.rs` | Finds the client: `LeagueClientUx.exe` process arguments on Windows, else the `lockfile` in the League folder (`LOL_HELPER_LEAGUE_DIR` overrides it). The token never appears in logs (`Debug` is hand-written). |
| `lcu/client.rs` | HTTPS (`get`, `send`) and WebSocket (`subscribe`, `next`) access to `127.0.0.1`, checked against Riot's local certificate authority only (`riotgames.pem`), no proxy, no redirect. Errors are `Offline` or `Unexpected`. |
| `lcu/champ_select.rs` | Parses the champ select session into `ChampSelect` (seats, bans, timer, custom game flag). Every field is read defensively; player identities are never copied. |
| `lcu/push.rs` | "Apply in client": the "Grimoire" rune page (`PAGE_NAME`), the app's item sets (`ITEM_SET_PREFIX = "Grimoire – "`), summoner spells. Decisions are pure functions (`rune_action`, `merge_item_sets`…) with tests; `apply` does the calls and refuses everything while a game is starting or running. |
| `ddragon.rs` | Data Dragon: finds the latest version, downloads champions, items, runes, summoner spells (fr_FR and en_US) and their icons into the cache, keeps the previous patch's data in `previous/` to compare (phase 6), rechecks every 4 hours. Serves cached files to the `dd` scheme. |
| `store.rs` | The user's data as one JSON document (`user-data.json`, format `lol-helper-data`), written safely, with backups (one per start, 30 kept), restore and export. The schema lives in the UI (`src/lib/model.ts`). |
| `migrate.rs` | Copies `data` and `ddragon` from the old identifier's folder (`com.lolhelper.desktop`) once, at start, and leaves the old folder untouched. |
| `sources.rs` | Opens or reuses the "Sources" window, only on `https` pages of `u.gg`, `op.gg`, `lolalytics.com`, `www.onetricks.gg`; keeps it on those sites (`may_navigate`) and never opens new windows. |
| `journal.rs` | Debug journal: one line per message received from the client, with summoner names, PUUIDs and secrets masked before writing. Rotates at 10 MB. `export` copies it to the downloads folder. |

### Commands (UI → Rust, `invoke`)

Declared in `tauri::generate_handler!` in `src-tauri/src/lib.rs`.

| Command | Called from | Does |
|---|---|---|
| `lcu_status` | `src/lib/lcuStatus.svelte.ts` | Current client status. |
| `champ_select` | `src/lib/draft.svelte.ts` | Current champ select, or `null`. |
| `client_locale` | `src/App.svelte` | The client language (`fr_FR`…), to choose the interface language. |
| `ddragon_status` | `src/lib/gameData.svelte.ts` | Data Dragon cache status and version. |
| `ddragon_refresh` | `src/lib/gameData.svelte.ts` | Looks for a new patch now. |
| `load_user_data` / `save_user_data` | `src/lib/userData.svelte.ts` | Read and write `user-data.json`. |
| `backup_user_data` | `PackImport.svelte`, `ImportView.svelte`, `PacksSettings.svelte`, `patch.svelte.ts` | Backup before an import, a pack removal or a patch change. |
| `list_backups` / `restore_backup` / `export_user_data` | `src/views/SettingsView.svelte` | Backups and data export. |
| `export_journal` | `SettingsView.svelte`, `HelpGuide.svelte` | Copies the journal to the downloads folder. |
| `ready_to_close` | `src/lib/userData.svelte.ts` | Answers the `closing` event once the last change is saved; the app then exits (2 s at most). |
| `save_pack` | `src/views/PacksSettings.svelte` | Writes an exported pack (plain `.json` name, 10 MB max) to the downloads folder. |
| `open_source` | `src/views/DraftSources.svelte` | Opens a source page in the "Sources" window. |
| `apply_to_client` | `src/lib/push.svelte.ts` | Pushes runes, item set and spells. Returns a `PushReport`. |

### Events (Rust → UI, `listen`)

| Event | Payload | Listener |
|---|---|---|
| `lcu-status` | `LcuStatus` (`closed`, `connecting`, `connected` with `phase`, `error`) | `src/lib/lcuStatus.svelte.ts` |
| `champ-select` | `ChampSelect` or `null` when it ends | `src/lib/draft.svelte.ts` |
| `ddragon-status` | `DdStatus` | `src/lib/gameData.svelte.ts` |

Each store listens first, then reads the current value with the matching command, so no change is lost in between. TypeScript types that mirror Rust structs say so in a comment (for example `/** Mirrors Seat in src-tauri/src/lcu/champ_select.rs. */`).

Errors and messages from Rust are message keys, optionally with parameters: `backend.push.unreachable|reason=…`. The UI translates them with `fromBackend` (see [i18n](#i18n)).

## Frontend (`src`)

| Folder | Content |
|---|---|
| `src/engine/` | The rules engine and other pure logic: `draft.ts` (board from the champ select, lane guessing, progress), `rules.ts` (conditions, matching), `recommend.ts` (alerts, pick scoring, recommendations, alternatives), `bans.ts` (suggested bans), `situational.ts` (extra items for the draft), `news.ts` (changes per version), `copyReminder.ts` (when to ask for an exported copy), `push.ts` (what a push sends), `sources.ts` (source URLs, role warnings), `patch.ts` (patch comparison), `importData.ts` (prototype and guide imports), `pack.ts` (pack format: read, validate, merge, export), `userData.ts` (check of the whole data document), `stage.ts` (game running, over or cancelled after the draft). Each has a `.test.ts`. |
| `src/lib/` | Reactive stores (`*.svelte.ts`: `userData`, `draft`, `gameData`, `lcu`, `push`, `patch`, `onboarding`, `tour`), the data model `model.ts`, the i18n layer `i18n.svelte.ts`, and helpers: `describe.ts` (condition texts), `tabs.ts`, `tours.ts`, `demo.ts`, `markdown.ts` (renders the user guide in the Help tab), `motion.ts`, `lcu.ts`. |
| `src/views/` | One file per screen or screen part: `DraftView` (with `DraftRecos`, `DraftPicks`, `DraftAnalysis`, `DraftSources`), `PoolView`, `ChampionsView`, `RulesView`, `SetsView`, `SettingsView` (with `PacksSettings`), `HelpView` (with `HelpGuide`), `ImportView` (first launch), `PatchBanner`, `StatusBadge`, `EmptyView`. |
| `src/components/` | Shared components and editors: `RuleEditor`, `RuneEditor`, `BuildEditor`, `SetDetail`, `Picker`, `ChampIcon`, `Dialog`, `HelpTip`, `Tour`, `GettingStarted`, `PackImport`, `Backups`. |
| `src/locales/` | Message catalogs: `fr/<area>.ts` and `en/<area>.ts`, assembled by `fr.ts` and `en.ts`. |
| `src/App.svelte` | Shell: navigation tabs (URL hash, Ctrl + 1 to 7), language choice, start of the stores, first-launch screen, guided tour. |

**Engine purity.** `src/engine` never imports Tauri, Svelte components or stores: its inputs are the draft, the user's data and Data Dragon data passed as arguments. It does import `t` from `src/lib/i18n.svelte.ts`, so that explanations and import reports follow the interface language, and types and constants from `src/lib/model.ts`. That is why tests run through Vitest with the Svelte plugin (`vite.config.ts`).

## Data flow of a champion select

1. `Watcher` (`lcu/mod.rs`) is subscribed to `OnJsonApiEvent_lol-champ-select_v1_session`. Each event is recorded in the journal (masked), parsed by `champ_select::parse` into `ChampSelect` and, if it changed, emitted as `champ-select`.
2. `draft` (`src/lib/draft.svelte.ts`) keeps the select and derives the `board` with `buildBoard` (`src/engine/draft.ts`): allies by assigned position or lane guessing, enemies by lane guessing, user overrides (drag and drop) and supposed enemies in blind pick. It derives `lanes`, a `LaneDraft` of Data Dragon ids per lane.
3. `DraftView.svelte` calls `recommend(draft.lanes, data.champions, data.rules)`, `analyse` and `rankPool` (`src/engine/recommend.ts`). `recommend` builds the rule `context` and runs `matching` (`src/engine/rules.ts`), then splits the winners by kind.
4. `DraftRecos.svelte` picks the shown rule per kind with `choose` (the user may pick an alternative), and explains each with `conditionText` (`src/lib/describe.ts`).
5. On a click on "Apply in client", `DraftRecos.svelte` builds the request with `runePage`, `itemSet` and `spells` (`src/engine/push.ts`) and calls `push.send`, which invokes `apply_to_client`.
6. `lcu/push.rs` checks the gameflow phase, then updates or creates the "Grimoire" page (or returns `needSlot` with the editable pages so the user chooses one to replace), merges the app's item set into the item set collection without touching other sets, and sets the spells during champ select. Each part returns a message key.

The demo draft (`src/lib/demo.ts`) feeds step 2 with `fixtures/champ-select-draft-synthetic.json`; every push is refused while it is shown.

## Where data lives

App identifier: `com.scrybe.desktop` (`src-tauri/tauri.conf.json`). In WSL (Linux paths, `$XDG_DATA_HOME` defaults to `~/.local/share`):

| Path under `~/.local/share/com.scrybe.desktop/` | Content |
|---|---|
| `data/user-data.json` | Tags, champions, rules, sets, pool, settings, imports. |
| `data/backups/` | One backup at each start (30 kept), plus named backups before imports (`avant-import`…). |
| `ddragon/<version>/` | Data Dragon cache: JSON files, icons, `previous/` data of the patch before, a `complete-3` marker written last. |
| `logs/journal.log` | Debug journal (and `previous` after rotation). |
| `migrated-from-lol-helper.txt` | Marker of the one-time copy from `com.lolhelper.desktop`. |

Exports (journal, data, packs) go to the downloads folder, or the home folder when there is none (the case in WSL). On Windows these folders will be Tauri's app data and log folders for the same identifier; that is first tried in phase 13.

## Data Dragon and the `dd` scheme

`DataDragon::file` serves cached files, with a path check on every segment. The UI builds addresses with `DD_BASE` (`src/lib/gameData.svelte.ts`): `dd://localhost/<version>/<file>` on Linux, `http://dd.localhost/<version>/<file>` on Windows, where custom schemes are exposed over http. The CSP in `tauri.conf.json` allows only `self`, `ipc:` and `dd:` origins. The app works offline once a version is cached. Game names are stored as ids in user data, so switching language costs nothing.

## i18n

`src/lib/i18n.svelte.ts` is our own small module (no library):

- `t(key, params?, lang?)`: the message in the current language, with `{name}` placeholders (numbers formatted for the language) and plurals `{ one, other }` chosen by `params.count` through `Intl.PluralRules`. Falls back to French, then to the key.
- `i18n.lang` is reactive state: any component or `$derived` that calls `t` updates when the language changes, without restart.
- `pickLang`: the start language from the user's setting, else the client's language, else the system's, else French (`src/App.svelte`).
- `fromBackend(raw)`: translates `key|name=value|…` strings from Rust; a value that is itself a key is translated too.
- `labels(keys)`: an object of getters, for label maps such as `LANE_LABELS` in `model.ts`.

The French catalog is the reference: `MessageKey` is `keyof typeof fr`, and the English catalog is typed `Record<keyof typeof fr, Message>`, so a missing English key is a type error. The user's own content (tags, rules, texts, imported guides) never goes through `t`. How to add a message: [CONVENTIONS.md](CONVENTIONS.md#adding-a-message).
