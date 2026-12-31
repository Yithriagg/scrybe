# Decision log

Decisions made with the user, taken from [CLAUDE.md](../CLAUDE.md) ("Decisions already made with the user", "Development environment") and [PLAN.md](PLAN.md). A decision changes only with the user's agreement; when one does, update its entry here and in `CLAUDE.md`.

## Windows desktop app with Tauri
- **When / what**: 2026. Windows 11, EUW server. Desktop app built with Tauri 2 (Rust backend, web frontend).
- **Why**: the League client and the user are on Windows; Tauri gives a small native app with a Rust side for the client API.
- **Applied in**: `src-tauri/`, [ARCHITECTURE.md](dev/ARCHITECTURE.md).

## Svelte 5 and TypeScript, plain Vite
- **When / what**: 2026, phase 0. Svelte 5 + TypeScript (strict), built with Vite, no SvelteKit.
- **Why**: chosen with the user; a light framework for a single-window app with no routing or server.
- **Applied in**: `src/`, `vite.config.ts`, `package.json`.

## Isolated development in WSL2
- **When / what**: 2026. All development, npm, cargo and builds run in WSL2 (Ubuntu 24.04, user `dev`); Windows drives are not mounted, except the League folder, read-only.
- **Why**: keeps the Windows PC clean and Smart App Control on; nothing unsigned is built or run on Windows.
- **Applied in**: `CLAUDE.md` ("Development environment"), [SETUP.md](dev/SETUP.md).

## Local JSON storage with backups
- **When / what**: 2026. User data in one JSON file in the app data folder, a backup at each start (30 kept) and before risky changes. No SQLite.
- **Why**: simple, readable, easy to export and restore; the data is small.
- **Applied in**: `src-tauri/src/store.rs`, [SPEC.md](SPEC.md) §2.

## The app owns its data
- **When / what**: 2026. Standalone app, no sync with the web prototype. One-time import of `private/import-web.json`, then everything is edited in the app.
- **Why**: one source of truth; the prototype was only for designing the rules model.
- **Applied in**: `src/engine/importData.ts`, [SPEC.md](SPEC.md) §2.

## Local client API (LCU) only
- **When / what**: 2026. Read the draft from the local League client API on `127.0.0.1`. No Riot developer API key.
- **Why**: everything needed is in the local client; no key, no account, no data leaves the PC.
- **Applied in**: `src-tauri/src/lcu/`, [LCU.md](LCU.md).

## Push to the client is manual
- **When / what**: 2026. Runes, item set and spells are sent only when the user clicks.
- **Why**: the user stays in control; no automation in the client.
- **Applied in**: `src-tauri/src/lcu/push.rs`, [SPEC.md](SPEC.md) §7, [SECURITY.md](SECURITY.md).

## A dedicated "Grimoire" rune page
- **When / what**: 2026. The app writes one page named "Grimoire", reused if it exists. With no free slot, the user chooses which page to replace. No other page is deleted or changed without confirmation.
- **Why**: never lose a page the user made.
- **Applied in**: `rune_action` in `src-tauri/src/lcu/push.rs`.

## Only the app's own item sets
- **When / what**: 2026. The app creates or replaces only sets titled `Grimoire – …`; the user's other sets are written back unchanged.
- **Why**: the client replaces the whole collection at once, so ownership must be explicit.
- **Applied in**: `merge_item_sets` in `src-tauri/src/lcu/push.rs`.

## Flash on F by default
- **When / what**: 2026. Flash goes on F (spell2), D or F in "Paramètres".
- **Why**: the user's habit, configurable for others.
- **Applied in**: `spellSlots` in `src/engine/recommend.ts`, `settings.flashKey`.

## Internet sources in an embedded window, no scraping
- **When / what**: 2026, verified December 2026 (phase 7). U.GG, OP.GG, Lolalytics and OneTricks open in a "Sources" window with the champion, opponent and the role set in the draft; a warning for off-role or rare matchups.
- **Why**: "simple and safe": compare with the sites without scraping them.
- **Applied in**: `src/engine/sources.ts`, `src-tauri/src/sources.rs`, [SPEC.md](SPEC.md) §8.

## Exportable debug journal, identities masked
- **When / what**: 2026. The app records what it receives from the client; summoner names and PUUIDs are masked before writing; the user exports it.
- **Why**: the user cannot share their screen, so the journal is the main debugging channel.
- **Applied in**: `src-tauri/src/journal.rs`, [SECURITY.md](SECURITY.md).

## Champion select and pre-game only
- **When / what**: 2026; in-game features confirmed for after the first stable version in December 2026.
- **Why**: Riot's rules and a narrower scope until the app is stable.
- **Applied in**: `IN_GAME` in `src-tauri/src/lcu/push.rs`, [PLAN.md](PLAN.md) ("Later").

## Champion rules beat global rules at equal priority
- **When / what**: 30 December 2026. A change from the prototype's ordering: priority, then champion rules before `*` rules, then more conditions.
- **Why**: a champion's own rules should win over generic ones.
- **Applied in**: `matching` in `src/engine/rules.ts`, [SPEC.md](SPEC.md) §5.

## Starter pack and a public guide import format
- **When / what**: December 2026, phase 8. Other players start from a starter pack (with optional examples); anyone converts a guide with an AI outside the app and imports it with validation, report and preview. The user's Yorick guide is not shipped.
- **Why**: let others use the app without the user's personal data or third-party content.
- **Applied in**: `data/starter/`, `src/engine/pack.ts`, [docs/import/](import/README.en.md).

## Name Scrybe and the "Arène dynamique" interface
- **When / what**: December 2026, phase 9. The app is Scrybe, « ton coach de draft »; identifier `com.scrybe.desktop` with a one-time data copy; esports broadcast look (near black, lime accent, Barlow Condensed); icon: a near-black Y on a lime square.
- **Why**: a friendlier name without Riot trademarks, and a screen readable at a glance under time pressure.
- **Applied in**: `src-tauri/tauri.conf.json`, `src-tauri/src/migrate.rs`, `src/app.css`, [SPEC.md](SPEC.md) §9.

## French and English
- **When / what**: December 2026, phase 10. Interface, game names, shipped content, help and user docs in French and English; the user's own content is never translated.
- **Why**: to share the app beyond French players, done once before help and docs are written.
- **Applied in**: `src/lib/i18n.svelte.ts`, `src/locales/`, [SPEC.md](SPEC.md) §9.

## Distribution through the Microsoft Store
- **When / what**: December 2026, phases 13 to 17. MSIX built on GitHub Actions Windows runners, signed by the Store; the user owns the developer account.
- **Why**: signing and safety: Smart App Control stays on, for the user and other players.
- **Applied in**: [PLAN.md](PLAN.md) phases 13 to 17, [SECURITY.md](SECURITY.md).

## Riot Developer Portal registration
- **When / what**: 2026, phase 13. The user registers the product before anyone else installs it; changes to what it does in the client go through the portal.
- **Why**: Riot's developer policies require it for League Client API apps.
- **Applied in**: [PLAN.md](PLAN.md) phase 13, [dev/RIOT-REGISTRATION.md](dev/RIOT-REGISTRATION.md).

## Public repository for the code, docs and issues
- **When / what**: December 2026, for phase 15. The code becomes public, readable by everyone, with issues open, under a free license (MIT proposed): reuse and forks are welcome. It starts from a new history, without the user's data or the Yorick guide by Kampsycho. Its link is the support contact in the Store.
- **Why**: people can check the code and report problems in one place, and no personal address is published. A new history, because the current one keeps the removed files and an email address.
- **Applied in**: [PLAN.md](PLAN.md) phase 15, [SECURITY.md](SECURITY.md).

## Single copy of the app (Windows)
- **When / what**: December 2026, phase 14. `tauri-plugin-single-instance`, Tauri's own small plugin, compiled on Windows only: a second start shows the first window.
- **Why**: two copies would overwrite each other's data. Development in WSL keeps the right to run several copies for tests.
- **Applied in**: `src-tauri/src/lib.rs`, checked by `dev/msix/smoke.ps1`.

## MSIX made with MakeAppx, on GitHub runners
- **When / what**: December 2026, phase 13. The package is packed by MakeAppx from the Windows SDK already on the GitHub runner, with a manifest template in `dev/msix/`, rather than with the winapp CLI (an extra tool to install, and no documented unsigned output). A full trust desktop app (`runFullTrust`), like the unpackaged one. Release packages only from tags on `main`; test packages on `develop` when the packaging changes.
- **Why**: fewer tools in the supply chain, and an unsigned package for the Store; a throwaway test-signed copy is enough to install it on the runner.
- **Applied in**: [dev/RELEASE.md](dev/RELEASE.md), `.github/workflows/`, `dev/msix/`.
