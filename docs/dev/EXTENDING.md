# Extending Scrybe

Recipes for the most common changes, with every file to touch, in order. The examples use real code paths. Changing what rules can express, or what the app writes to the client, is a decision for the user: agree on it before building (see [CONVENTIONS.md](CONVENTIONS.md#data-and-dependencies)).

## Add a rule condition

Worked example: an `a_has` condition, "my team includes one of these champions", the symmetric of the existing `e_has` (listed in [PLAN.md](../PLAN.md), Later, as a possible extension). Follow how `e_has` flows through the code.

1. **Model**: `src/lib/model.ts`
   - Add `'a_has'` to the `ConditionType` union.
   - Add its fields to `CONDITION_FIELDS`: `a_has: ['ids']`. Fields are picked from the `Condition` interface (`tag`, `ids`, `lane`, `op`, `n`, `dmg`). Add a new field to `Condition` only if none fits.
   - Add its label key to `CONDITION_LABELS`: `a_has: 'common.condition.a_has'`. `CONDITION_TYPES` is built from these two maps.
2. **Engine**: `src/engine/rules.ts`, `conditionHolds`. Add a `case`, next to `e_has`:
   ```ts
   case 'a_has':
     return x.allies.some((id) => (c.ids ?? []).includes(id));
   ```
   `x.allies` excludes the user and the candidate (see `context`). If the condition needs data that `Context` does not hold, add it in `context()` and in `TeamStats`/`Context`.
3. **Description** ("why" in the draft and the rules list): `src/lib/describe.ts`, `conditionText`. Add a `case` that calls `t('draft.cond.aHas', { champions: champs(t('draft.cond.orSeparator')) })`.
4. **Catalogs**, French first, then English:
   - `src/locales/fr/common.ts` and `src/locales/en/common.ts`: `'common.condition.a_has'` (the label in the editor's type list).
   - `src/locales/fr/draft.ts` and `src/locales/en/draft.ts`: `'draft.cond.aHas'`, with the same `{champions}` placeholder.
5. **Editor**: `src/components/RuleEditor.svelte` shows a field input for each entry of `CONDITION_TYPES[c.t].fields` (`lane`, `tag`, `dmg`, `op`, `n`, `ids`), and `setType` fills defaults. A condition made of existing fields needs no change. A new field needs a new `{#if … .fields.includes('…')}` block and a default in `setType`. If the "?" help on conditions should mention it, update `help.screen.conditions` in `src/locales/{fr,en}/help*.ts`.
6. **Pack format** (import and export): `src/engine/pack.ts`
   - Add the public name to `PackConditionType` (`'alliesInclude'`) and map it in `COND_IN` (`alliesInclude: 'a_has'`). `COND_OUT` is derived for export.
   - In `condition()`, add the validation of its fields: here, extend the `ct === 'opp_is' || ct === 'e_has'` branch that resolves `champions` names to ids. `conditionOut()` handles existing fields already.
7. **Public docs of the format**, in both languages:
   - `docs/import/pack.schema.json`: add `"alliesInclude"` to the condition `type` enum, and to the `if`/`then` that requires `champions` (`"enum": ["opponentIs", "enemiesInclude"]`).
   - `docs/import/FORMAT.fr.md` and `docs/import/FORMAT.en.md`: a row in the Conditions table.
   - `docs/import/PROMPT.fr.md` and `docs/import/PROMPT.en.md` if they list the conditions.
8. **Spec**: the Conditions table of [SPEC.md](../SPEC.md) §5.
9. **Tests**:
   - `src/engine/rules.test.ts` ("context and conditions"): true and false cases, empty draft.
   - `src/engine/pack.test.ts`: the condition reads from a pack (by name), round-trips through `exportPack`, and a pack using it validates against the schema.
   - The guard tests catch a missing catalog key or placeholder (`src/lib/i18n.test.ts`).
10. **User guides**: the conditions section of `docs/user/GUIDE.fr.md` and `docs/user/GUIDE.en.md` (same headings in both, checked by `dev/docs.test.ts`).

The web prototype import (`src/engine/importData.ts`) copies `t` as it is, so it needs no change for a new type.

## Add a rule kind

A kind decides what a rule produces. Existing kinds (`RuleKind` in `src/lib/model.ts`): `runes`, `build`, `sorts` (one winner each, shown with alternatives), `item`, `conseil` (all shown), `pick` (only used in pick scoring). Worked example: `conseil` ("tip", public name `tip`), which carries a `text`.

1. **Model**: `src/lib/model.ts`
   - Add the kind to `RuleKind`, and its label key to `KIND_LABELS` (`common.kind.<kind>`). The order of `KIND_LABELS` is the order in the editor and the rules filter (`src/views/RulesView.svelte`).
   - If it needs its own data, add an optional field to `Rule` (as `spells` for `sorts`, `bonus` for `pick`) with a comment.
2. **Engine**: `src/engine/recommend.ts`
   - `Recommendations` and `recommend()`: add a list, `of('<kind>')`, as `tips: of('conseil')`.
   - If one rule wins and alternatives are shown, make sure `effectOf` tells apart two rules with the same effect.
   - A kind used elsewhere (like `pick` in `scorePick`/`rankPool`) is filtered there instead.
3. **Draft screen**: `src/views/DraftRecos.svelte`. One-winner kinds use `choose(recos.<list>, draft.picked(me, '<kind>'))` (add the kind to `PickKind` in `src/lib/draft.svelte.ts` if the user can pick an alternative). Text kinds are listed like `recos.items` and `recos.tips` in the "items / plan" group.
4. **Editor**: `src/components/RuleEditor.svelte`
   - `setKind()`: set defaults for the kind's own field and delete the fields of other kinds.
   - The kind-specific block (`{#if r.kind === 'runes' || r.kind === 'build'} … {:else if r.kind === 'sorts' …} … {:else if r.kind === 'pick'}`).
   - `save()`: clean up empty fields.
   - Help: `help.screen.kind` in the help catalogs.
5. **Push** (only if the kind is sent to the client, which needs the user's agreement and, after phase 13, a declaration on the Riot Developer Portal): `src/engine/push.ts` builds the request, `src-tauri/src/lcu/push.rs` sends it (mirror the struct in `PushRequest`), `src/lib/push.svelte.ts` mirrors the report. See [Add an LCU endpoint](#add-an-lcu-endpoint).
6. **Catalogs**: `common.kind.<kind>` and any new message in `src/locales/fr/*.ts`, then `src/locales/en/*.ts`.
7. **Pack format**: `src/engine/pack.ts`
   - `PackKind` and `KIND_IN` (`tip: 'conseil'`); `KIND_OUT` is derived.
   - In `readPack`, the per-kind checks of a rule (as `if ((kind === 'item' || kind === 'conseil') && !text(r.text))` skips a tip without text, with an `imports.pack.*` message).
   - `exportPack`: write the kind's own field.
8. **Public docs**: `docs/import/pack.schema.json` (the `kind` enum, and an `if`/`then` for required fields, as `"enum": ["item", "tip"]` requires `text`), `docs/import/FORMAT.{fr,en}.md` (the "Depending on `kind`" table), `docs/import/PROMPT.{fr,en}.md`.
9. **Spec**: [SPEC.md](../SPEC.md) §2 (data model) and §5 ("By kind").
10. **Tests**: `src/engine/recommend.test.ts` (the kind lands in its list, ordering), `src/engine/pack.test.ts` (read, reject when its field is missing, export round-trip, schema), `src/engine/push.test.ts` and Rust tests in `lcu/push.rs` if pushed.
11. **Starter data** if the starter pack should use it: regenerate with `npm run starter` and update `dev/starter/en-texts.json` ([TESTING.md](TESTING.md)).
12. **User guides**: `docs/user/GUIDE.fr.md` and `docs/user/GUIDE.en.md`.

## Add a screen (tab)

1. **Tab list**: `src/lib/tabs.ts`, add `{ id, label }` to `TABS`. The position sets the Ctrl + number shortcut (`tabFromShortcut` reads digits 1 to 9). Update `src/lib/tabs.test.ts` if the order of existing tabs changes.
2. **View**: create `src/views/<Name>View.svelte`. Use `EmptyView` for empty and loading states, `HelpTip` for "?" explanations, and stores from `src/lib/`.
3. **Shell**: `src/App.svelte`, import the view and add an `{:else if current === '<id>'}` branch to the chain inside `<main>`. The last branch is a bare `{:else}` that shows `SetsView`, so a tab without its own branch shows the sets. Place the branch by need: `settings` and `help` come before the first-launch check and work without user data; the others come after it, so `ImportView` is shown until there is data.
4. **Catalogs**: the tab label (`common.tab.<id>`) and every text of the view, in `src/locales/fr/<area>.ts` then `src/locales/en/<area>.ts`.
5. **Guided tour** (optional): in `src/lib/tours.ts`, add `<id>: ['<id>-first', '<id>-second'].map(step)` to `TOURS`. Put `data-tour="<id>-first"` on the elements to highlight. `step()` derives the keys `help.tour.<id>.first.title` and `.text` (the first `-` becomes `.`): add them to `src/locales/{fr,en}/help.ts`. `src/lib/help.test.ts` checks the keys and the anchors. A tab in `TOURS` gets the "?" tour button in the header and a line in the Help tab.
6. **Docs**: a section in both user guides, and in [ARCHITECTURE.md](ARCHITECTURE.md#frontend-src).
7. Check the screen at small and large window sizes, in French and English, with the keyboard only.

## Add an LCU endpoint

All client access stays in `src-tauri/src/lcu/` ([CONVENTIONS.md](CONVENTIONS.md#rust-side)).

1. **Check it first** against the real client (the user's machine), for example with `curl` from WSL ([SETUP.md](SETUP.md#the-wsl2-distribution-as-configured)). LCU endpoints are undocumented and change with patches.
2. **Document it** in [LCU.md](../LCU.md) §3: method, path, the fields used, what was observed and when.
3. **Constant and call**: add the path as a `const` in the module that uses it (`lcu/mod.rs` for reads followed by the `Watcher`, `lcu/push.rs` for writes). Use `LcuClient::get` (returns `Ok(None)` on 404) or `LcuClient::send`. For live updates, add the WebSocket topic (`OnJsonApiEvent_<path with _>`) to the `subscribe` list in `Watcher::follow` and handle its `uri` in the event loop.
4. **Parse defensively** in a pure function (as `champ_select::parse` or `locale_of`), returning only the fields the app needs, never player identities. Record what was received with `journal.record` (it masks names, PUUIDs and secrets).
5. **Writes**: only in `lcu/push.rs`, behind the user's click, refused while in game (`IN_GAME`). Keep the decision pure and tested, as `rune_action` and `merge_item_sets`. Never touch an object the app does not own.
6. **Expose it**: a `#[tauri::command]` in `src-tauri/src/lib.rs`, added to `generate_handler!`, or an event emitted from the `Watcher` callbacks. Mirror the Rust struct in TypeScript with a `/** Mirrors … */` comment, and wrap the call in a store in `src/lib/`.
7. **Messages**: errors as `backend.*` keys in both catalogs (checked by `src/lib/backendKeys.test.ts`).
8. **Fixture**: save a sanitized real payload in `fixtures/` and test the parser on it (Rust tests or a TypeScript test).
9. **Fake client**: in `dev/mock-lcu.mjs`, answer the path in the request handler (`if (url === '…') return send(200, …)`), and `publish(uri, 'Update', data)` for events, so the app can be tried without the game.
10. **Security model**: update [SECURITY.md](../SECURITY.md) if the app reads or writes something new. After phase 13, a change of what the app does in the client is declared on the Riot Developer Portal ([RELEASE.md](RELEASE.md)).
