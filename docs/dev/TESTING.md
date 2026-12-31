# Testing

Run everything inside WSL, in `/home/dev/code/lol_helper` (see [SETUP.md](SETUP.md)).

## Commands

| Command | What it does |
|---|---|
| `npm run lint` | ESLint (`eslint.config.js`) and `prettier --check .`. |
| `npm run format` | Rewrites files with Prettier. |
| `npm run check` | `svelte-check`: TypeScript and Svelte type checks (strict). |
| `npm test` | Vitest, once: `src/**/*.test.ts` and `dev/docs.test.ts` (`vite.config.ts`). |
| `npm run test:watch` | Vitest in watch mode. |
| `cd src-tauri && cargo fmt` | Formats the Rust code (`cargo fmt --check` to only check). |
| `cd src-tauri && cargo clippy --all-targets` | Rust lints, tests included. |
| `cd src-tauri && cargo test` | Rust unit tests. |

Run all of them before a commit. The Rust ones matter most: on `develop`, GitHub only runs the npm ones. It runs all of them on `main` and on pull requests, and builds and smoke-tests the Windows package for tags (see [RELEASE.md](RELEASE.md)).

## Frontend test suites

Pure logic, in `src/engine/`:

| File | Covers |
|---|---|
| `draft.test.ts` | Lane guessing, building the board from a champ select (positions, overrides, supposed enemies, blind pick), draft progress. |
| `rules.test.ts` | Team stats (tag counts, damage shares), rule context and every condition, matching order. |
| `recommend.test.ts` | Recommendations on the web prototype's sample draft (Yorick vs Darius) with invented rules in the prototype's format, then with an invented guide; alerts; pick scoring; Flash key slots; alternatives (`choose`). |
| `push.test.ts` | What a push sends: rune page, item set, spells, and the problems that block them. |
| `sources.test.ts` | Source URL slugs per site, off-role and rare matchup warnings. |
| `patch.test.ts` | Patch reports (new champions, removed or changed items and runes), marking sets "À vérifier", default tags for a new champion. |
| `importData.test.ts` | One-time imports: the prototype's format, `data/champions-base.json` and the older guide format, with invented data (`fixtures/import-*-sample.json`). |
| `pack.test.ts` | Pack reading and validation, merging, items edited by the user, export, validation against `docs/import/pack.schema.json` (with Ajv), and that the starter data and the documentation example import cleanly. |

App helpers, in `src/lib/`:

| File | Covers |
|---|---|
| `demo.test.ts` | The demo draft built from the user's pool. |
| `lcu.test.ts` | Client status labels. |
| `markdown.test.ts` | The in-app Markdown renderer for the user guide: escaping, inline formatting, blocks, the real guides, search. |
| `tabs.test.ts` | Tabs from the URL hash, Ctrl + 1 to 7 shortcuts. |

Documentation, in `dev/docs.test.ts`: every relative Markdown link in the repository points to an existing file (links inside code spans are not checked), and the French and English user guides have the same headings and use only what `src/lib/markdown.ts` can render.

## Guard tests

These read the source as text and fail when a rule of the project is broken:

- **`src/lib/hardcoded.test.ts`**: no interface text written in the code. In Svelte markup, any visible text or text attribute; in TypeScript, any string with French-only characters (`é`, `à`, `«`…). Names that are the same in every language (Scrybe, Grimoire, U.GG, Ctrl…) are allowed. A line that holds a stored value or a French game name can opt out with an `i18n-ignore` comment.
- **`src/lib/i18n.test.ts`**: French and English catalogs have the same keys and the same placeholders, no empty message, every plural uses `{count}`, every key starts with its area (`common.`, `draft.`, `edit.`, `imports.`, `settings.`, `backend.`, `help.`); plus `t`, `pickLang`, `fromBackend` and tag group names.
- **`src/lib/backendKeys.test.ts`**: every `"backend.…"` key written in a Rust file under `src-tauri/src` exists in the catalogs, and nested reasons are translated.
- **`src/lib/help.test.ts`**: every guided tour step has a title and a text, every `data-tour` anchor in `src/lib/tours.ts` exists in some `.svelte` file, every getting-started step has its texts, and the steps the app can tick by itself.

## Rust tests

Unit tests sit at the bottom of each file (`#[cfg(test)] mod tests`). They cover: lockfile and process argument parsing (`lcu/credentials.rs`), WebSocket event parsing (`lcu/client.rs`), champ select parsing on payloads like the fixtures (`lcu/champ_select.rs`), the client language (`lcu/mod.rs`), rune page and item set decisions, never touching the user's pages and sets (`lcu/push.rs`), masking in the journal (`journal.rs`), store checks and backup names (`store.rs`), the one-time migration (`migrate.rs`), allowed source hosts (`sources.rs`), safe Data Dragon paths (`ddragon.rs`), pack file names and the window title (`lib.rs`).

## Fixtures

`fixtures/` holds data for tests and the demo, never personal data:

| File | Content |
|---|---|
| `champ-select-custom-solo.json` | A real champ select session from a custom game with one player per team, sanitized: names, PUUIDs and summoner ids replaced by placeholders such as `<name-6>`, as the journal masks them. |
| `champ-select-draft-synthetic.json` | A synthetic 5 v 5 draft built from the real custom-game shape (its `_note` says so). Used by the demo draft and by `dev/mock-lcu.mjs`. Not recorded from the client. |
| `ddragon-names.json` | Names and keys only, from Data Dragon 16.24.1, French and English, for import and recommendation tests. |
| `ddragon-pack.json` | Data Dragon 16.24.1 limited to the fields the pack import uses. |

A real normal or ranked draft is still to be recorded ([LCU.md](../LCU.md)). When you record a payload from the client, mask summoner names, game names, PUUIDs and summoner ids before saving it; the exported journal is already masked.

## The fake client

`dev/mock-lcu.mjs` replays a champion select so the app can be tried without the game. It writes a `lockfile` and a self-signed certificate for `127.0.0.1` (with `openssl`; development builds of the app trust it because it sits in the `LOL_HELPER_LEAGUE_DIR` folder, release builds never do), serves the HTTPS endpoints the app reads and the WAMP WebSocket events, and applies writes (rune pages, item sets, spells) to its fake state and prints them.

```bash
node dev/mock-lcu.mjs [--blind] [--step 3] [--slots 3] [--game] [--miss-end] [--from InProgress]
```

| Option | Effect |
|---|---|
| `--blind` | Blind pick in a custom game: no positions, enemy champions hidden. |
| `--step <s>` | Seconds between draft steps (default 3). |
| `--slots <n>` | How many editable rune pages fit; the fake user already has 2, so `--slots 2` tests a full inventory and the "which page to replace" dialog. Default 3. |
| `--game` | Goes on after the draft: game, end of game, lobby, then a second champion select that is cancelled. Sends one late draft event on purpose. |
| `--miss-end` | With `--game`: no event for the end of the game, which the app must find by itself (up to 15 s, so use `--step 8`). |
| `--from InProgress` | With `--game`: starts during the game, like a client restarted in the middle of it. |
| `MOCK_LOCALE=en_GB` | The client language (default `fr_FR`). |

The lockfile goes to `$LOL_HELPER_LEAGUE_DIR`, or `<tmp>/fake-lol` when unset. Start the app with the same variable:

```bash
LOL_HELPER_LEAGUE_DIR=~/fake-lol node dev/mock-lcu.mjs     # terminal 1
LOL_HELPER_LEAGUE_DIR=~/fake-lol npm run tauri dev         # terminal 2
```

## Running the app headless

For UI checks without opening a window on the Windows desktop, run it on a virtual X display. Without `GDK_BACKEND=x11`, GTK still finds WSLg's Wayland socket.

```bash
Xvfb :77 &
env -u WAYLAND_DISPLAY GDK_BACKEND=x11 DISPLAY=:77 npm run tauri dev
```

Screenshots can then be taken from display `:77` (for example with ImageMagick `import -window root -display :77 shot.png`).

## Testing with a copy of the data

To test against real data without touching the user's own profile, give the app a separate `XDG_DATA_HOME` with a copy of the data:

```bash
mkdir -p ~/scrybe-test/com.scrybe.desktop
cp -r ~/.local/share/com.scrybe.desktop/data ~/scrybe-test/com.scrybe.desktop/
cp -r ~/.local/share/com.scrybe.desktop/ddragon ~/scrybe-test/com.scrybe.desktop/   # avoids a download
XDG_DATA_HOME=~/scrybe-test npm run tauri dev
```

Leave out the `data` copy to see the first launch. The journal of this profile is in `~/scrybe-test/com.scrybe.desktop/logs/`. Combine with `LOL_HELPER_LEAGUE_DIR` to use the fake client. Only one Vite dev server can run at a time (port 1420 is fixed), so stop another `tauri dev` first.

## The demo draft

In the Draft tab, with no champion select going on, "Essayer une draft de démo" / "Try a demo draft" (also started by the getting-started checklist and the draft tour) shows `fixtures/champ-select-draft-synthetic.json` with the user on the first champion of their pool, on its first lane (`src/lib/demo.ts`). Recommendations and sources work; every push is refused while it is shown, and a real champion select replaces it.
