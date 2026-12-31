# Conventions

## Languages

| What | Language |
|---|---|
| Code, identifiers, comments, commit messages, technical docs (`README.md`, `docs/dev/`, `docs/SPEC.md`, `docs/LCU.md`…), the debug journal | English |
| Interface text | French and English, always through the message catalogs in `src/locales/`, never written in the code |
| User docs (`docs/user/`), import docs (`docs/import/`), starter packs (`data/starter/`) | French and English, kept in step |
| The user's own content (tags, rules, texts, imported guides) | Never translated: it stays in the language it was written in |

French is the reference language: a message is written in French first. Use the official Riot terms of each language (as in the client: Saut éclair / Flash, Fragments / Shards) and the app's own words (Grimoire, tags, règles, « À vérifier »).

## Adding a message

1. Pick the area: `common`, `draft`, `edit`, `imports`, `settings`, `backend` or `help` (the key prefix is checked by `src/lib/i18n.test.ts`). Help texts are split across `help.ts`, `helpScreens.ts` and `helpPage.ts`.
2. Add the key to `src/locales/fr/<area>.ts`:
   ```ts
   'draft.recos.skippedItems': 'Objets ignorés : {items}',
   ```
3. Add the same key to `src/locales/en/<area>.ts`. Its type is `Record<keyof typeof fr, Message>`, so `npm run check` fails until it exists.
4. Use it: `t('draft.recos.skippedItems', { items: names })`, imported from `src/lib/i18n.svelte.ts`. In markup: `{t('…')}`.

Rules:

- **Placeholders** are `{name}` and must be the same in both languages. Numbers passed as numbers are formatted for the language (`1,5` in French).
- **Plurals**: write `{ one: '…', other: '…' }` and pass `count`. Both forms must contain `{count}`. French treats 0 and 1 as "one" (`Intl.PluralRules`).
- **Label maps** that are read like objects use `labels({ id: 'key' })` (see `LANE_LABELS`, `KIND_LABELS` in `src/lib/model.ts`), so they follow the language.
- **Messages from Rust**: Rust returns a key, or `key|name=value|…`, never a sentence. Build parameter values with `key_param` (`src-tauri/src/lib.rs`), which replaces `|`. A value can itself be a key (`backend.push.runesFailed|reason=backend.reason.offline`): `fromBackend` translates it too. Add the keys under `backend.` in both catalogs; `src/lib/backendKeys.test.ts` checks every key found in the Rust files.
- **Not interface text** (a stored value, a French game name in data): add a `// i18n-ignore: <why>` comment on the line so `src/lib/hardcoded.test.ts` skips it.
- Generated text (explanations of rules, import and patch reports) goes through `t` too, in `src/engine`.

## Formatting and lint

- Prettier (`.prettierrc`): single quotes, 100 columns, `prettier-plugin-svelte`. Markdown, `data/`, `fixtures/` and `reference/` are not formatted (`.prettierignore`).
- ESLint (`eslint.config.js`): JavaScript, typescript-eslint and eslint-plugin-svelte recommended rules, Prettier compatible.
- TypeScript is `strict` (`tsconfig.json`).
- Rust: `cargo fmt` and `cargo clippy --all-targets` with no warning.
- Commands: [TESTING.md](TESTING.md#commands).

## Svelte 5 style

- Runes only: `$state`, `$derived`, `$effect`, `$props`, `$bindable`; snippets with `{@render}`; event attributes such as `onclick={…}`. No `export let`, no `on:` directives, no `svelte/store`.
- Shared state lives in `src/lib/*.svelte.ts` as a class with `$state` fields, exported as one instance (`export const draft = new DraftStore()`). Derived values are `$derived` fields.
- Business logic goes in `src/engine` as pure functions with tests; components call them. A view never calls Tauri directly when a store already wraps the command.
- Transitions use Svelte's built-in transitions with durations from `src/lib/motion.ts`, which respects the system's "reduce motion" setting.
- Every interactive element is reachable with the keyboard and labelled for screen readers; nothing is told by colour alone.

## Rust side

- **All League client access is in `src-tauri/src/lcu/`.** No other module talks to the client. Writes happen only in `lcu/push.rs`, after a click.
- **Validate defensively.** LCU payloads are undocumented and change with patches: read each field with a default (`int`, `text` helpers in `champ_select.rs`), treat a shape you don't understand as "log it in the journal and ignore it", never panic on client data.
- Keep decisions as pure functions with tests (`rune_action`, `merge_item_sets`), separate from the calls.
- Never log a token, a summoner name or a PUUID: `Credentials` has a hand-written `Debug`, the journal masks before writing.
- Errors shown to the user are message keys (see above), so they appear in French or English with what to do next.

## Safety rules for the client

Decided with the user (see [CLAUDE.md](../../CLAUDE.md) and [LCU.md](../LCU.md#5-safety-rules)):

- **Push is manual**: a button, never automatic. Nothing is written while a game is starting or running.
- **Rune page**: only the page named "Grimoire". Reuse it if it exists. If there is no free slot, ask the user which page to replace. Never delete or change another page without explicit confirmation.
- **Item sets**: only sets whose title starts with `Grimoire – `. The user's other sets are written back unchanged.
- **Summoner spells**: Flash on F by default, D or F in the settings.
- **Scope**: champion select and pre-game only. No in-game feature before the first stable version.
- **Internet sources**: opened in the "Sources" window, never scraped. Pass the role actually set in the draft and warn when the matchup is off-role or rare.
- A new kind of write to the client is a change of what the app does: agree it with the user, and after the Riot registration (phase 13) declare it on the product's page.

## Data and dependencies

- Ask the user before adding a dependency with a large footprint (npm or crate), or a library for something small (the i18n layer, tours and Markdown renderer are our own for that reason).
- Ask before changing the data model in a way that breaks `private/import-web.json` or existing `user-data.json` files. The pack format (`lol-helper-pack`) is public and versioned: keep old files importing.
- Static game data comes from Data Dragon at run time; nothing from Riot is committed except test fixtures.

## Commits

- Work on `develop` (see [RELEASE.md](RELEASE.md#branches)).
- Subject: imperative, plain English, says what changes for the user, with the phase in parentheses when it closes one. Examples from the history:
  - `Add help in the app and getting started (phase 11)`
  - `Explain blind pick in the draft and allow supposed enemies`
  - `Plan in-game features for after the first stable version`
- Body: a short bullet list of the main changes, wrapped at about 72 columns.
- One phase or one topic per commit. Commit only when the user asks; at the end of a phase, the user tests with the real client first.
