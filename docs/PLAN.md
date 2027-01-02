# Plan

Work in order. At the end of each phase: give the user a short **French** test checklist and wait for confirmation that it works with the real client before moving on.

## Phase 0: Setup and framework choice
- Dev environment: isolated in WSL2 (see `CLAUDE.md`, "Development environment"), with Rust stable, Node.js LTS and the Tauri Linux prerequisites.
- Frontend framework: **Svelte 5 + TypeScript** (decided with the user).
- Scaffold the Tauri app, TypeScript strict, lint and format, a test runner for the frontend logic, and `cargo test` for Rust.
- Folder layout proposal: `src-tauri/` (Rust: LCU module, storage, Data Dragon cache), `src/` (UI), `src/engine/` (pure rules engine), `fixtures/`, `data/`, `docs/`.
- App window titled "lol_helper", French UI shell with empty tabs: Draft, Champions et tags, Règles, Runes et builds, Paramètres.

✅ **Done when**: `npm run tauri dev` opens the app on the user's PC (from WSL2), and a release build starts. The Windows `.exe` is postponed until the packaging decision (Smart App Control, see `CLAUDE.md`).

## Phase 1: Connection to the client
- Find the client (process args, lockfile fallback), connect over HTTPS and WebSocket with the scoped certificate handling from `LCU.md`.
- Show the status in the UI: client fermé / connecté, and the current gameflow phase, live.
- Handle client start and stop and reconnect automatically.
- Debug log: record LCU events to a local log file, with an "Exporter le journal" button (names and PUUIDs masked).

✅ **Done when**: opening and closing the client, entering a lobby and starting a custom game all update the status correctly, and the exported log is readable and sanitized.

## Phase 2: Live draft
- Download and cache Data Dragon (champions, items, runes and summoner spells, French locale) **with icons**, so that everything is ready for the Phase 3 import. Map `championId` to champion. The draft board shows champion icons and French names.
- Subscribe to the champ select session. Fill the draft board live: allies by `assignedPosition` (or guessing in blind/custom), enemies by lane guessing, bans, hover intent.
- Drag and drop (plus tap-to-swap) to fix enemy lanes, with the `manual` flag (see `SPEC.md` §3).
- Save a few real sanitized sessions as fixtures.

✅ **Done when**: in a custom game, then in a normal draft game, the board shows the right champions in real time, own lanes correct, enemy lanes guessed and fixable.

## Phase 3: User data in the app
- Local storage (JSON files in the app data folder) with automatic backup and a manual export.
- One-time import of `private/import-web.json` and `data/champions-base.json`, with name → Data Dragon id mapping and a report of anything unmapped (SPEC §1).
- Then import `private/import-yorick-guide.json` (SPEC §2, notes on the imported data). Sets with `review` show an "À vérifier" badge the user can clear; the source of each rule and set is visible in the editors.
- Screens: Champions et tags, Règles, Runes et builds (structured editors), Mon pool, Paramètres (Flash key).
- Validate build item ids against item.json and flag unknown or free-text entries.
- Rule and set texts that mention items or runes by English name: propose a version with the official French names at import. **The user validates before anything is replaced.**
- Items, runes, rune trees, shards and summoner spells are shown everywhere with their **French names and icons** (SPEC §9), including in the editors (rune picker like the client, item autocomplete with icons).

✅ **Done when**: the user finds all their prototype data in the app, can edit everything, and edits survive a restart.

## Phase 4: Recommendations
- Port the rules engine as a pure module (SPEC §4 to §6), with unit tests that reproduce prototype results on fixture drafts. For example: Yorick vs Darius with the sample draft and only `import-web.json` gives Conquérant – duel, Tank frontline, Flash + TP. With the Yorick guide imported, the same draft gives Embrasement + Fantôme and the guide's Darius runes and build.
- One ordering change from the prototype: champion rules beat global rules at equal priority (SPEC §5).
- Draft screen: alerts, pick suggestions, recommendations with "why" for each.
- Early draft: rules can trigger on an incomplete draft (for example "no allied frontline" with no ally picked). Keep the prototype behaviour, then mark these results as provisional in the UI.

✅ **Done when**: for the same draft, the app gives the same recommendations as the web prototype, live during champion select.

## Phase 5: Push to client
- "Appliquer dans le client" button and per-part buttons (runes, items, spells), following SPEC §7 and LCU §3.
- The dedicated "Grimoire" rune page, the item sets prefixed `Grimoire – `, spells with the Flash key setting.
- Confirmation dialogs for anything destructive (page slots full).

✅ **Done when**: in a custom game, one click sets the runes, item set and spells correctly, and nothing else of the user's is modified.

## Phase 6: Automatic patch data
- Detect new Data Dragon versions, refresh the cache (data and icons).
- Flag new champions without tags (propose defaults from Riot tags for the user to validate), removed or changed items in builds, and changed rune ids.

✅ **Done when**: switching to a new version shows correct warnings and nothing breaks.

## Phase 7: Internet sources
- Embedded window with U.GG, OP.GG, Lolalytics and OneTricks pages for the current matchup (SPEC §8), using the corrected lanes, with the off-role warning.
- Verify each URL pattern.

✅ **Done when**: each source opens on the right page for the current draft, including off-role cases.

## Phase 8: Starter data, guide import format and shared packs
Lets other players start without the user's prototype, and lets anyone bring in a guide of their choice (decided with the user, December 2026).

**Starter data.** First launch offers three choices instead of the prototype import:
1. **Pack de départ**: the 22 tags, the lanes and tags of every champion (`champions-base.json` plus the champions added since, such as Locke), the general rules (champion `*`, 17 today) and their sets. Empty pool.
2. **Exemples**, to tick: the user's rules and sets for Yorick, Dr. Mundo, Nasus and Gnar, to show how rules are written.
3. **Importer un guide ou un pack** (see below).

Starter files are built from the user's data by a script, without the pool, settings, backups or anything personal, and reviewed by the user before they are committed. The user's own path stays: `private/import-web.json` and `private/import-yorick-guide.json` remain importable as today. **The Yorick guide by Kampsycho is the user's own choice and stays theirs**: it is not shipped in the starter data.

**Guide import format** (one public, versioned format, a file and not a network API):
- The idea: anyone takes a guide in any format (PDF, web page, video notes, their own notes), has it converted **outside the app** by an AI of their choice following the import documentation, then imports the resulting file into the app. The Yorick guide is the first example of this path.
- `docs/import/` (French, written to be given as is to an AI and read by a human):
  - the format: tags, rune pages, builds, rules (conditions, priorities, kinds), sources; what each field means for the recommendations;
  - a **JSON Schema** file, so an AI or an editor can check the file before import;
  - a ready-to-use **conversion prompt** and one or two short worked examples (taken from the user's general rules, not from the Kampsycho guide);
  - the rules of thumb learned on the Yorick guide: keep the source page on every item, mark doubtful items "À vérifier", one rule per situation, do not invent what the guide does not say.
- To make AI conversion easy, the file may name champions, items, runes and spells **by their French or English names** instead of ids; the app resolves them with Data Dragon at import.
- In the app, import is always: read the file, **validate** it (schema, unknown names, invalid rune pages, items no longer sold, conflicts with existing rules and sets), show a **French report and a preview**, let the user choose what to do with the champion's existing rules (keep and add, or replace), back up, then import. Nothing is imported silently.
- Safety: an imported file is data only (no code, no links followed, texts shown as plain text), with a size limit; imported items keep their `source` and can be filtered and removed as a group.
- The current `grimoire-guide-import` v1 file keeps importing (it becomes version 1 of this format, or is migrated); `private/import-web.json` is not broken.

**Pack champion.** Export the rules and sets of one champion (or of a whole imported guide) in the same format, so players can share them; importing it goes through the same validation and preview.

✅ **Done when**: a fresh install can start from the starter pack, with or without the examples; a guide converted by an AI from the documentation alone imports with a clear report; a pack exported by one user imports cleanly for another; the user's Yorick guide still imports as before.

## Phase 9: New name and modern interface
Before distribution, the app gets a friendlier name and a more modern, more dynamic interface (decided with the user, December 2026). Placed before the languages phase, so that new texts go into the catalogs once, and before the help phase, whose guided tour and screenshots depend on the final screens.

**Name.** Chosen by the user (December 2026): **Scrybe**, with the signature **« ton coach de draft »** (English: "your draft coach"), shown with the logo wherever it appears. "lol_helper" stays the working name until the switch.
- Before the switch: the user checks in Partner Center that the name is free and reserves it; a last search for conflicts (Store, GitHub, domain if wanted).
- **Riot's rules**: Riot restricts the use of its trademarks by third-party apps (to check against its current developer terms). No "League", "LoL", "Riot" or champion names in the app name, logo or icon, and at most "pour League of Legends" in the description. Checked again at the Riot registration (phase 13).
- The name and signature applied everywhere: window title, interface, icon and logo, Riot disclaimer, Store listing, docs, repository name if the user wants. The app identifier changes too (`com.lolhelper.desktop` → `com.scrybe.desktop`): at first launch the data and the Data Dragon cache are copied into the new folder, once, and the old folder is kept as it was (SPEC §2).
- The rune page name "Grimoire" and the item set prefix `Grimoire – ` are decisions already made: they change only if the user decides so, and the app then still recognizes its old page and sets.

**Interface and experience.**
- Direction chosen by the user from three mockups (December 2026): **C, Arène dynamique**, an esports broadcast look: near black, electric lime accent with orange for the enemy side, Barlow Condensed headings in capitals, the matchup as a large "YORICK VS DARIUS" title, the timer at the centre of a banner of both teams, recommendation tiles that arrive one after the other, a large push button with a keyboard shortcut. Mockups: the "Directions de design – écran de draft" canvas (claude.ai artifact, private to the user). Fonts are bundled with the app (no network at runtime). Icon chosen by the user from four options on the same canvas: the "Y inversé", a near-black Y on a lime square.
- A small design system in the code: design tokens (colours, spacing, radii, shadows, type scale), shared components (buttons, cards, badges, dialogs, tabs, fields), light and dark themes if chosen.
- More dynamic: transitions and animations with Svelte's built-in transitions (no new library without asking), for example picks appearing live in the draft, recommendations sliding in, a clear "envoyé au client" feedback; all of them respect "reduce motion".
- Screens reviewed one by one, the draft screen first (it is the one used under time pressure: the recommendation readable in a glance, the push button obvious), then the pool, champions and tags, rules, runes and builds, settings, import and welcome.
- Navigation and window: resizable layout from a small window next to the client to full screen, keyboard shortcuts, empty and loading states, error messages that say what to do.
- Accessibility: contrast, visible keyboard focus, labels for screen readers, nothing told by colour alone.
- Performance stays as today or better (launch time, draft updates).

**Checks.**
- Screenshots of every screen before and after, at the usual window sizes, reviewed with the user.
- The existing tests still pass; the user tests a real draft with the new interface before the phase is closed.

✅ **Done when**: the user has chosen the name and it is applied everywhere without losing any data; every screen uses the new design; a real draft with the new interface is confirmed by the user.

## Phase 10: Languages and translations
Before anyone else installs the app, every text it shows or ships is put in order, in **French and English** (decided with the user, December 2026). Placed before the help and documentation phases so that they are written once, in both languages, instead of translated afterwards.

**Inventory** (first step): list every place where language matters and who writes it.
- Interface text: screens, buttons, dialogs, empty screens, alerts, French error messages from the Rust side and the LCU module, import and patch reports, internet source warnings.
- Generated text: recommendation explanations ("why"), rule condition labels, dates and numbers.
- Game names: champions, items, runes, trees, shards, spells (Data Dragon has both `fr_FR` and `en_US`; the app stores ids, so a switch costs nothing).
- Shipped content: starter pack (tag labels, general rule names and texts), example packs, import documentation and conversion prompt, demo draft (phase 11), in-app help and user docs (phases 11 and 12), Store listing, Riot disclaimer and privacy statement.
- User content: the user's own tags, rules, texts and imported guides. **Never translated automatically**: it belongs to the user and stays in the language they wrote it in.

**Language layer.**
- One message catalog per language (`fr`, `en`) with keys, plurals and formats through `Intl`; no user-facing string left in the code. A small module of our own, or a library if it is clearly better (ask the user before adding one).
- Language setting in "Paramètres": follows the League client language (or Windows) at first launch, French or English, changeable at any time without restart. Game names follow it.
- Glossary per language with the official Riot terms (as in the game client: Saut éclair / Flash, Fragments / Shards…) and the app's own words (Grimoire, tags, règles, À vérifier), so the two languages stay consistent.
- The format stays as it is: the pack format already accepts French or English names. Packs and starter files gain an optional `language` field. The starter pack ships in both languages; the import doc and prompt get an English version (`FORMAT.en.md`, `PROMPT.en.md`).
- Log, code, identifiers and technical docs stay in English.

**Checks.**
- A test that every key exists in both catalogs and that placeholders match; a lint rule against hard-coded user-facing strings.
- Every screen reviewed in English at the usual window sizes (longer or shorter labels, truncation).
- The user proofreads the French; the English is proofread by the user, or a test player, before phase 15.

✅ **Done when**: the whole app, its starter content and its import docs work in French and in English, switching language in "Paramètres" changes every interface text and game name, and the user's own content is untouched.

## Phase 11: Help in the app and getting started
A new player must get from install to a first recommendation without outside help (decided with the user, December 2026). All text in French and English, through the language layer of phase 10.
- **Premiers pas** (getting started): on first launch, after the data choice of phase 8, a short guided path with a visible checklist: check the connection to the client (or why it fails), add the champions of the pool, check their lanes and tags, choose the Flash key, then try a draft. Each step can be skipped; the checklist can be reopened from "Paramètres".
- **Mode démo**: a recorded draft (from `fixtures/`) to try the draft screen, the recommendations and the sources without the client and without writing anything to it.
- **Visite guidée** (interactive tour): step by step highlights of each screen (draft, pool, champions et tags, règles, runes et builds), started from the checklist or from a "?" in each tab. Built in the app (ask the user before adding a library for it).
- **Aide contextuelle**: short "?" explanations next to the concepts that need one (tags, rule conditions, priority, rule kinds, "Provisoire", "À vérifier", the "Grimoire" page and item sets, blind pick, off-role warnings), and empty screens that say what to do next.
- **Page d'aide** in the app: the user guide (`docs/user/GUIDE.fr.md`, and its English version) shown inside the app, with a search, and a link to export the journal when something goes wrong.

✅ **Done when**: someone who has never seen the app, starting from a fresh install, reaches a first recommendation and a first push to the client with only the in-app help (checked with the user, then with a test player in phase 15).

## Phase 12: Documentation
Complete and up to date before anyone else installs the app.
- **User** (French and English, `docs/user/`): install from the Store, first steps, each screen, writing good rules (a cookbook of common situations), importing a guide (links to the import format of phase 8, in both languages), sharing packs, privacy and what the app changes in the client, FAQ and troubleshooting (journal export).
- **Developer** (English): `README.md` and `docs/dev/`: architecture (Tauri, Svelte, modules, pure engine), WSL setup, commands, tests, fixtures and the fake client, coding and language rules, how to add a rule kind or a condition, the release process (CI, Store).
- **Technical** (English): SPEC, LCU and data model reference kept in sync with the code; the guide import format and its JSON Schema (phase 8); a **security model**: what the app reads and writes, network access, the sources window isolation, signing and supply chain, how to report a problem; a short decision log taken from the decisions in `CLAUDE.md`.
- Docs are checked in CI (format, links), and each later phase updates them.

✅ **Done when**: a developer can set up, test and build from the docs alone; the user has reviewed the user docs; the in-app help links to them.

## Phase 13: Signed Windows build
Distribution goes through the **Microsoft Store**, which reviews the app and signs it (decided with the user, December 2026: signing and safety are a priority). Smart App Control stays on.
- Build the Windows package on **GitHub Actions Windows runners**, never on the user's PC. Package as MSIX (Microsoft's winapp CLI has a Tauri guide; Tauri itself only makes EXE and MSI). The package is uploaded unsigned; the Store re-signs it.
- First run on real Windows instead of WSL: League install folder and lockfile, app data folder, WebView2, the "Sources" window, the MSIX container (file access, `127.0.0.1` LCU access).
- Supply chain: builds only from tagged commits on `main`, lockfiles committed, dependency audit (`cargo audit`, `npm audit`) in CI, no secret in the repository, minimal app permissions.
- App side: Riot disclaimer, readily visible ("Scrybe isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.", with its French version), a short privacy statement (no account, nothing sent, data stays on the PC).
- **Riot registration** (Riot's developer policies, May 2025: "All products must be registered in, and audited by Riot Games through the Developer Portal", including League Client API apps). Before anyone but the user installs the app (phase 15):
  - the user registers the product on the Riot Developer Portal with their own Riot account (the assistant never handles its credentials), as a League Client API app; the assistant prepares the description: what the app reads (champion select, pre-game), what it writes (the "Grimoire" rune page, `Grimoire – ` item sets, summoner spells, always on a click), no automation, no in-game feature, no hidden information, no MMR or ranking, no monetization, data stays on the PC;
  - wait for the product status (Acknowledged or Approved) before phase 15;
  - every later new feature or change of what the app does in the client goes through the product's page on the portal (noted in the release process of phase 12).
- The user creates and owns the Microsoft Partner Center account (developer account); the assistant never handles its credentials.

✅ **Done when**: a tag produces an MSIX package in CI, and it installs and runs on a Windows test machine; the product is registered on the Riot Developer Portal and its status allows sharing it.

## Phase 14: Audit before the first Store build
Decided with the user, December 2026: look at security, performance and robustness before anyone installs the app. Does not wait for the accounts of phase 13. Findings are listed and ranked; the user chooses what is fixed now and what stays a documented limitation.
- **Security**
  - Full review of the code by a reviewer that did not write it, against `docs/SECURITY.md`.
  - Known limitations looked at again: a full data copy checked only by its `format` (validate it before it replaces the data), item sets written as a whole collection (compare the content of the user's other sets, not only their count), ownership of the "Grimoire" page and sets by name.
  - npm audit findings fixed (2 moderate, development tools only), `cargo audit` warnings read.
  - `docs/SECURITY.md` brought up to date with the Windows build.
- **Performance**: measure first, fix only what the numbers justify.
  - Start time, memory, processor use when idle (client closed, client open, in draft), time from a draft event to updated recommendations, with the user's real data and with a large imported pack.
  - Known candidates: the search for the client every 2 seconds while it is closed, the draft timer, the size of the backups.
  - The figures are written in `docs/dev/`, so later versions can be compared.
- **Robustness**
  - Moving the user's data from the WSL version to the Store version: export, import, everything there.
  - Uninstalling: check what Windows deletes with the package (data and backups), and tell the user in the app and the guides.
  - Damaged data file, full disk, no internet at first launch, client closed during a draft, client restarted.
  - Cases never seen with the real client: end of game, client close and reopen, a normal draft, Flash on D.

✅ **Done when**: every finding is fixed or written down as an accepted limitation, the performance figures are recorded, and the user has tested the result with the real client.

## Phase 15: Restricted Store test
- Before the first submission (decided with the user, December 2026):
  - The code, docs and issues move to a **public GitHub repository with a new history** (others can read it and open issues, not push). The current repository becomes a private archive. Before opening it:
    - Taken out and kept on the user's PC: `private/import-web.json`, `private/import-yorick-guide.json` (guide by Kampsycho), `private/web-version.html`. Done: they are in `private/`, ignored by Git, and the tests use invented data (`fixtures/import-*-sample.json`).
    - Commits use GitHub's noreply address. `CLAUDE.md` and the docs are read again for personal details.
    - A free license (the user agrees to reuse and forks; MIT proposed), privacy policy written, issue templates, private vulnerability reports turned on, workflows from outside contributors run only after approval, the Store identity variables set again.
    - Its link is the support contact of the Store listing (Partner Center, submission, Properties, Support info).
    - Done on 31 December 2026: https://github.com/Yithriagg/scrybe. The private archive is `Yithriagg/lol_helper`; nothing is pushed there any more.
  - To decide: a second public repository with ready-made packs. A guide written by someone else goes there only with its author's permission.
  - The guide import documentation inside the app (Aide tab: how to, one button that copies the request, format and example for the AI, example to save). Done.
- Publish with restricted visibility: a public audience, but the app cannot be found, only opened with its direct link (chosen by the user). `0.9.0` sent for certification on 31 December 2026. The user tries it first. Certified; installed by the user from the Store without a warning, data imported (January 2027). `0.9.1` follows with the feedback of the first real games, and goes to the friends.
- Short test checklist on the user's PC, Smart App Control on: installs from the Store without warning, Smart App Control lets it run, connection to the client, a full draft, push to client, sources window, patch check, data kept after an update.
- Then a few friends, with the direct link, with the starter pack, once the Riot registration of phase 13 allows it. Collect feedback through the exported journal.

✅ **Done when**: the user and the test players install and update the app from the Store with Smart App Control on, and nothing breaks.

## Phase 16: Version 1.0
Freeze a stable version once the restricted test is conclusive. No new feature.
- Fixes from the test feedback, tested again through the Store.
- Version numbers: `v0.9.0` for the first Store build (phase 15), `v1.0.0` here. Each is a tag on `main`; a GitHub release goes with it.
- `CHANGELOG.md`, and the licences of the bundled components (fonts, npm and Rust dependencies) shown or shipped with the app.
- The user decides whether the repository stays private or becomes public, and under which licence. If it stays private, the privacy page needs a public address elsewhere, should the Store ask for one.

✅ **Done when**: `v1.0.0` is tagged, installed from the Store by the user and the test players, and used for a few real drafts without a problem.

## Phase 17: Public release (optional, the user decides)
- Riot's audit of the registered product (phase 13) confirmed for a public release before any public listing (Riot's rules: no hidden information, no automation, no ads in Riot properties, names masked in ranked champion select, no MMR or ranking calculators).
- French and English Store listings, screenshots in both languages, age rating, privacy statement.
- Updates through the Store.

✅ **Done when**: Riot has approved and the app is publicly listed.

## Later (not planned yet)
Post-game summary (which rules were used, win or loss), more champions in the pool, an "Ouvrir dans mon navigateur" button next to each source (useful once the app runs on Windows; needs the opener plugin).

Model extensions found while importing the Yorick guide (December 2026), each to be agreed with the user before it is built:
- A `skills` rule kind (skill order per matchup, for example "3 points en W au niveau 5"). Today it is in tips and build texts.
- Rune modifiers: a rule that swaps only the Resolve flex runes or the shards of the chosen page. It would bring the guide's 69 pages down to about 12.
- An `a_has` condition (named allies), symmetric to `e_has`.
- A rune page linked to a build, and a "Premier retour" item list pushed as its own block in the item set.
- Not possible from the draft, stays as tips: ahead or behind, enemy items and spells, in-game timings.

In-game features (decided with the user, December 2026): **after the first stable version**, not before. Until then the app stays on champion select and pre-game. Ideas to agree on then:
- Read the real enemies at the loading screen (the in-game Live Client Data API on `127.0.0.1:2999`), which matters most in blind pick, and refresh the item and tip recommendations from them. Runes can no longer change at that point.
- Use enemy items and spells, ahead or behind, and timings, which are tips today.
- An overlay on the game is a separate question (Riot's rules on third-party overlays to check first).
