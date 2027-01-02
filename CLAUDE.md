# lol_helper — project brief for Claude Code

## What this is
A personal **Windows desktop companion for League of Legends** (EUW). During champion select it reads the live draft from the local League client, applies the user's **own hand-written rules** (not internet stats) and recommends:

- which champion to pick from the user's pool,
- summoner spells,
- a rune page,
- an item build,
- situational item adjustments and matchup/game-plan tips.

One button then pushes the chosen rune page, item set and spells into the client. Internet sources (U.GG, OP.GG, Lolalytics, OneTricks) are shown **side by side** for comparison, by opening their pages in an embedded window. The app never scrapes them.

The rules model was designed and validated in a web prototype, the "Grimoire de builds" page. Its full source is in `private/web-version.html`. It is the **behavioural reference**: when in doubt about how something should work, check what the prototype does.

## Current status
- Web prototype: done and validated by the user. Reference only, not part of this repo's build.
- Desktop app: Phases 0 to 7 done (confirmed by the user with the real client; the Flash key set to D was not tried yet). Phase 6 was confirmed on the current patch (new champion added, check recorded); the comparison with a previous patch will first run for real at the next Riot patch. Phase 8 (starter data, guide import format and shared packs) is done. Phase 9 is done: the name Scrybe, the new identifier with the data copied from the old folder, the Arena look on every screen, keyboard shortcuts, an accessibility pass and the new icon are done. Phase 10 (French and English) is done and confirmed by the user with the real client. Phase 11 (help in the app: getting started, demo draft, guided tours, "?" explanations, the guide in an Aide tab) is done and confirmed by the user with the real client. Phase 12 (documentation: user guide, developer docs in `docs/dev/`, `docs/SECURITY.md`, `docs/DECISIONS.md`, docs checked by `dev/docs.test.ts`) is done and reviewed by the user. Security fixes after phase 12 (certificate pinning, Sources window navigation, command permissions, download limits) are done. Phase 13: CI on GitHub (checks, audits) and the Windows MSIX package built and smoke-tested on a GitHub Windows runner are done (`docs/dev/RELEASE.md`); the Microsoft Partner Center account exists, the name Scrybe is reserved and the identity variables are set on GitHub (the reservation lapses after three months unused); the product is registered on the Riot Developer Portal with status Approved (`docs/dev/RIOT-REGISTRATION.md`). Phase 14, audit: the findings are fixed (`docs/dev/AUDIT.md`), and the end of a custom game and a cancelled champion select are confirmed by the user with the real client. Phase 15 in progress: import help in the app and public repository done; `v0.9.0` certified by the Store (direct link only, texts in `docs/dev/STORE.md`), installed by the user with Smart App Control on and their data imported (January 2027). Since then, on `develop` for `0.9.1`: easier lane swaps, suggested bans, "Renvoyer", incomplete rune pages, extra items for the draft, news window and copy reminder. Next: the user's test of these with the real client, the changes declared on the Riot portal, `0.9.1` in the Store, then friends (15), version 1.0 (16) and the optional public release (17). Still to observe with the real client: client closed during a game, an incomplete rune page.

## Documents
| File | Content |
|---|---|
| `docs/PLAN.md` | Phased plan, each phase with acceptance criteria. **Follow it in order.** |
| `docs/SPEC.md` | Functional spec: data model, rules engine, pick scoring, lane guessing, mappings to the client. |
| `docs/SECURITY.md` | Security model: what the app reads and writes, network, windows, known limitations. |
| `docs/DECISIONS.md` | Decision log. |
| `docs/dev/` | Developer docs: architecture, setup, testing, conventions, extending, release. |
| `docs/LCU.md` | The local client API (LCU): connection, endpoints, payloads, pitfalls. |
| `docs/user/GUIDE.fr.md` | User guide (French). |
| `private/import-web.json` | The user's current data exported from the prototype (tags, rules, sets, pool). Import once, then the app owns its data. |
| `private/import-yorick-guide.json` | Yorick guide by Kampsycho, converted to the app's model and validated by the user. Import after `import-web.json` (SPEC §2). Never shipped to others. |
| `data/starter/` | Starter pack and example packs offered at first launch (`npm run starter` regenerates them). |
| `docs/import/` | Public guide import format (French doc, conversion prompt, example, JSON Schema). |
| `data/champions-base.json` | Default lanes and tags for 172 champions (hand-written, user-editable). |
| `private/web-version.html` | Prototype source (single HTML file, vanilla JS). |

The `private/` folder is ignored by Git: the user's own data, a third-party guide and the prototype. Never commit it, never copy its content into the repository. The tests use invented data in the same formats (`fixtures/import-*-sample.json`).

## Repository
Public: `https://github.com/Yithriagg/scrybe`, MIT license. **Everything committed is visible to everyone**: no personal data, no third-party guide, no player name, and commits use GitHub's noreply address (set in each checkout). The earlier history is in the private archive `Yithriagg/lol_helper`: never push it here.

## Decisions already made with the user
- **Platform**: Windows 11, EUW. Desktop app built with **Tauri** (Rust backend + web frontend).
- **Frontend framework**: **Svelte 5 + TypeScript** (plain Vite, no SvelteKit), chosen with the user.
- **Storage**: local **JSON files** in the app data folder, with automatic backup (no SQLite).
- **Data ownership**: the app is standalone. **No sync** with the web prototype. One-time import of `private/import-web.json`, then everything (tags, champions, rules, sets, pool, settings) is edited **inside the app** and stored locally.
- **Client API**: use the local **LCU API** (see `docs/LCU.md`). No Riot developer API key is needed for the core features.
- **Push to client is manual**: a button, never automatic.
- **Rune page**: a dedicated page named **"Grimoire"**. Reuse it if it exists. If no free page slot, **ask the user** which page to replace. Never delete or modify any other page without explicit confirmation.
- **Item sets**: only create or replace sets owned by the app (title prefix `Grimoire – `). Never touch the user's other sets.
- **Summoner spells**: Flash goes on **F** by default (spell2), configurable in settings (D or F).
- **Internet suggestions**: the "simple and safe" option. Open the source pages in an embedded window with the right champion, opponent and role. No scraping. Always pass the role actually set in the draft (the opponent may be off-role, for example Lee Sin top), and warn when a matchup is rare or off-role.
- **Debug log**: an "export log" action that saves what the app received from the client, with **summoner names and PUUIDs masked**. The user cannot share their screen with the assistant, so this log is the main debugging channel.
- **Scope of client interaction**: champion select and pre-game only. Nothing during the game itself until the first stable version; in-game features are in the backlog for after it (`docs/PLAN.md`, Later).

- **Distribution: Microsoft Store** (decided with the user, December 2026). Signing and safety are a priority for the user. The Store reviews the app and signs the MSIX package, so Smart App Control (on, and staying on) should accept it, for the user and for other players. The Windows package is built on GitHub Actions Windows runners, never on the user's PC. The user owns the Microsoft developer account. Plan: phases 13 to 17.
- **Other players** start from a starter pack (tags, champions, general rules) with the user's champion rules as optional examples. **Guides**: a public, documented import format (file + JSON Schema + conversion prompt in `docs/import/`) lets anyone convert any guide with an AI outside the app, then import it with validation, report and preview. The Yorick guide by Kampsycho is the user's own import and is not shipped to others. Plan: phase 8.
- **Languages**: French and English for the interface, game names, shipped content, help and user docs, put in order before distribution (decided with the user, December 2026). Plan: phase 10.
- **Name and interface** (decided with the user, December 2026): the app will be called **Scrybe**, signature « ton coach de draft », and gets the "Arène dynamique" interface (esports broadcast look, near black with a lime accent, Barlow Condensed). "lol_helper" is the working name until the switch. Plan: phase 9.
- **Riot registration**: the product is registered on the Riot Developer Portal by the user before anyone else installs it, and changes to what it does in the client go through the portal. Plan: phase 13.

## Development environment
Development is **isolated in WSL2** (user's decision). Never run npm, cargo or the app's build directly on Windows.

- Distribution `Ubuntu-24.04`, user `dev` (no sudo; use `wsl -u root` for system packages). Repository: `/home/dev/code/lol_helper`.
- Windows drives and Windows programs are not reachable from Linux (`/etc/wsl.conf`). The only exception is the League install folder, mounted **read-only** on `/mnt/lol` (`/etc/fstab`).
- Mirrored networking (`%USERPROFILE%\.wslconfig`) lets Linux reach the League client on `127.0.0.1`. Verified: lockfile plus `GET /lol-gameflow/v1/gameflow-phase`.
- The app window opens on the Windows desktop through WSLg.
- Debug journal: `~/.local/share/com.scrybe.desktop/logs/journal.log`. Exported copies go to the downloads folder, or the home folder when there is none (the case in WSL).
- `LOL_HELPER_LEAGUE_DIR` overrides the League install folder, for example to test against the fake client: `node dev/mock-lcu.mjs [--blind]` writes its lockfile there.
- Data Dragon cache: `~/.local/share/com.scrybe.desktop/ddragon/<version>/`, served to the UI through the `dd` URI scheme.
- User data: `~/.local/share/com.scrybe.desktop/data/user-data.json`, backups in `data/backups/` (one at each start, 30 kept). Delete the `data` folder to see the first-launch import again.
- To run the app without opening a window on the Windows desktop (UI checks): `Xvfb :77`, then `GDK_BACKEND=x11 DISPLAY=:77` with `WAYLAND_DISPLAY` unset. Without `GDK_BACKEND=x11`, GTK still finds WSLg's Wayland socket.
- Commands: `npm run tauri dev`, `npm run tauri build`, `npm run lint`, `npm run check`, `npm test`, and in `src-tauri/`: `cargo fmt`, `cargo clippy --all-targets`, `cargo test`.

## Languages
- **Code, comments, commit messages, technical docs**: English.
- **User interface text and user docs**: **French** today. Phase 10 adds **English**: from then on, interface text goes through the message catalogs (French and English), never hard-coded, and user docs exist in both languages. The user's own content is never translated automatically.

## How to work on this project
- Work **phase by phase** (`docs/PLAN.md`). At the end of each phase, stop and give the user a short test checklist. Do not start the next phase until they confirm it works with the real client.
- The real League client is only on the user's machine. Test LCU code against it. Also record sanitized real payloads as **fixtures** (`fixtures/*.json`) so the rules engine, lane guessing and UI can be developed and unit-tested without the client.
- LCU endpoints are **undocumented and can change with client patches**. Keep all LCU access in one isolated module, validate responses defensively, and fail with clear French messages in the UI.
- Keep the rules engine **pure and unit-tested** (input: draft plus data; output: recommendations). Port the prototype logic faithfully first, then improve only with the user's agreement.
- Ask the user before adding dependencies with a large footprint, or before changing the data model in a way that breaks `private/import-web.json`.
- Static game data (champions, items, runes) comes from **Riot Data Dragon** and is cached locally, refreshed when a new version appears.
