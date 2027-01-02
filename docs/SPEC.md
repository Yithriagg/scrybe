# Functional specification

This spec describes the behaviour validated in the web prototype (`private/web-version.html`; the `private/` folder is only on the maintainer's PC, never in the repository). The desktop app must reproduce it first, then extend it as described in `PLAN.md`.

Types below are TypeScript-style for clarity. The storage format is free, but the import of `private/import-web.json` must be supported.

---

## 1. Static game data (Riot Data Dragon)

Fetched by the app and cached locally. Refresh when `versions.json` shows a newer version than the cached one: checked at start, then every 4 hours while the app is open.

**New patch** (PLAN phase 6, `src/engine/patch.ts`): when a new version is downloaded, the data files of the replaced one (`champion.json`, `item.json`, `runesReforged.json`) are kept in `<version>/previous/`. Once per version (`gameVersion` in the user data), the app checks the user's sets against the new patch:
- a build item that no longer exists or is no longer sold, a rune no longer in its tree or row, two secondary runes now on the same row, an invalid shard: the set is marked "À vérifier" with the reason (after the start-up backup);
- items of the builds renamed or repriced: listed once, for information, nothing marked;
- champions of the patch missing from the user's data: proposed with lanes and tags derived from Riot's classes and attack/magic ratings, added only when the user validates;
- champion ids used in the user's data that the patch does not know: listed.

| Data | URL (`{v}` = latest version; each data file in `fr_FR` and `en_US`) | Used for |
|---|---|---|
| Versions | `https://ddragon.leagueoflegends.com/api/versions.json` | Detect a new patch |
| Champions | `/cdn/{v}/data/{locale}/champion.json` | `key` (numeric id used by the LCU), `id` (for example `DrMundo`), localized name, Riot tags. Detect new champions. |
| Items | `/cdn/{v}/data/{locale}/item.json` | Item ids, names, gold, depth, tags |
| Runes | `/cdn/{v}/data/{locale}/runesReforged.json` | Trees (styles), slots, rune ids and names |
| Summoner spells | `/cdn/{v}/data/{locale}/summoner.json` | Spell ids, names, icons |
| Icons | `/cdn/{v}/img/champion/{file}`, `/cdn/{v}/img/item/{file}` (shown items only), `/cdn/{v}/img/spell/{file}`, `/cdn/img/{rune.icon}`, and the 7 stat shard icons under `/cdn/img/perk-images/StatMods/` | UI |

As built (`src-tauri/src/ddragon.rs`): the French files are stored under their own name (`champion.json`), the English ones with an `_en` suffix (`champion_en.json`). Everything goes to `<app data>/ddragon/<version>/`, a version counts only once its `complete-3` marker is written, and older versions are deleted then. The UI reads the cache through the `dd` URI scheme (`dd://localhost/<version>/<file>`, `http://dd.localhost/...` on Windows), which serves only `.json` and `.png` files inside the cache.

**Item filter**, as in the prototype: `id < 10000`, `maps["11"] === true`, `gold.purchasable === true`, `inStore !== false`, no `requiredChampion`, no `requiredAlly`, tags exclude `Trinket`. Ids of 6 digits or more are Arena or other modes.

**Stat shards** are not in `runesReforged.json`:

| Row | Options (id: name) |
|---|---|
| 1 (offense) | 5008 Adaptive force · 5005 Attack speed · 5007 Ability haste |
| 2 (flex) | 5008 Adaptive force · 5010 Move speed · 5001 Health scaling |
| 3 (defense) | 5011 Health · 5013 Tenacity and slow resist · 5001 Health scaling |

Verify these ids against the live client (`GET /lol-perks/v1/perks`) during Phase 5.

**Summoner spell ids**: Flash 4, Teleport 12, Ignite 14, Ghost 6, Exhaust 3, Heal 7, Barrier 21, Cleanse 1, Smite 11. Verify against `summoner.json` from Data Dragon.

### Champion identity
The prototype keys champions by **English display name** (for example `"Dr. Mundo"`, `"Wukong"`, `"Nunu & Willump"`). The app should key champions internally by **Data Dragon `id`** (for example `DrMundo`, `MonkeyKing`, `Nunu`) and map the LCU's numeric `championId` through champion.json `key`.

When importing `private/import-web.json` and `data/champions-base.json`, map English names to ids using the `en_US` champion.json. Report any name that does not map (in French, in the UI) instead of dropping it silently. This applies to rule condition names (`names` field) too.

---

## 2. User data model

```ts
type Lane = 'top' | 'jungle' | 'mid' | 'bot' | 'support';

interface TagDef { c: string; l: string; g: string }   // code, French label, group
// Default groups: 'Dégâts', 'Classe', 'Rôle', 'Profil'. Users can add, rename and delete tags.
// Damage tags (group 'Dégâts') are fixed codes: AD, AP, HY (hybrid).

interface ChampionData {        // per champion; defaults from data/champions-base.json, user-editable
  lanes: Lane[];                // ordered by preference: lanes[0] = main lane
  tags: string[];               // tag codes
  custom?: boolean;             // added by the user
}

interface PoolEntry { name: string; lvl: 'main' | 'conf' | 'dep' }   // main / confortable / dépannage

type ConditionType =
  | 'me_tag' | 'my_lane'
  | 'opp_is' | 'opp_tag' | 'opp_nottag'
  | 'e_has' | 'e_count' | 'a_count' | 'e_dmg' | 'a_dmg';

interface Condition {
  t: ConditionType;
  tag?: string;                 // me_tag, opp_tag, opp_nottag, e_count, a_count
  names?: string;               // opp_is, e_has: comma-separated champion names
  lane?: Lane;                  // my_lane
  op?: '>=' | '<=' | '=';       // e_count, a_count, e_dmg, a_dmg
  n?: number;                   // count, or percentage for *_dmg
  dmg?: 'AD' | 'AP';            // e_dmg, a_dmg
}

type RuleKind = 'runes' | 'build' | 'sorts' | 'item' | 'conseil' | 'pick';

interface Rule {
  id: string;
  name: string;
  champ: string;                // champion name, or '*' for all champions
  prio: number;                 // higher wins
  conds: Condition[];           // ALL must be true; empty list = default rule
  kind: RuleKind;
  set?: string;                 // runes/build: id of a RuneSet/BuildSet
  spells?: [number, number];    // sorts: two summoner spell ids
  items?: string[];             // item (app only): item ids added to the build; [] = reviewed, none; absent = never reviewed
  bonus?: number;               // pick: score bonus (can be negative)
  text?: string;                // explanation / item advice / tip (French, user-written)
  source?: string;              // where the rule comes from, e.g. "Guide Yorick de Kampsycho, p. 152" (shown in the editor)
}

interface RuneSet {
  id: string; kind: 'runes'; champ: string; name: string; desc?: string;
  p: number;                    // primary style id (8000, 8100, 8200, 8300, 8400)
  key: number;                  // keystone (primary slot 0)
  pr: [number, number, number]; // primary slots 1-3, one rune each
  s: number;                    // secondary style id (≠ p)
  sr: [number, number];         // 2 runes from secondary slots 1-3, on DIFFERENT rows
  sh: [number, number, number]; // stat shards, one per row
}

interface BuildSet {
  id: string; kind: 'build'; champ: string; name: string; desc?: string; sorts?: string; // skill order, free text
  items: { start: string[]; core: string[]; boots: string[]; sit: string[] };
  // Each entry is a numeric item id as a string ("3078") OR free text (an item not recognized).
  // Free-text entries cannot be pushed to the client: show them as warnings.
}

// RuneSet and BuildSet also accept two optional fields:
//   source?: string   where the set comes from (as for rules)
//   review?: string   why the set must be checked by the user (French). Show a "À vérifier" badge until the user clears it.
//                     A rune page with review may be incomplete (sr with fewer than 2 runes): recommend it, and push it with a warning (§7).

interface Settings {
  flashKey: 'D' | 'F';          // default 'F'
  lang?: 'fr' | 'en';           // app only (phase 10): absent until the user picks a language
  onboarding?: { done: string[]; hidden: boolean; skipped?: string[] };   // app only (phase 11), §9
  seenVersion?: string;         // app only: last version whose news was read, §9
  copy?: { last?: string; content?: string; remindAt: string; off?: boolean };   // app only: exported copy and its reminder, §9
}
```

### As stored in the app
The import files above use champion **names**. The app stores **ids** instead (SPEC §9), in one document (`src/lib/model.ts`, saved by `src-tauri/src/store.rs` as `user-data.json` in the app data folder):

- **Data folder**: `<data dir>/com.scrybe.desktop/` (the app identifier). Until phase 9 the app was lol_helper with the identifier `com.lolhelper.desktop`. At start, before anything reads the data, `src-tauri/src/migrate.rs` copies `data/` (with its backups) and the `ddragon/` cache from the old folder, once (marker file `migrated-from-lol-helper.txt`), only if the new folder has no data yet. The old folder is left untouched as a safety copy. The stored format name `lol-helper-data` and the pack format `lol-helper-pack` keep their names, so existing files stay valid.

- `{ format: 'lol-helper-data', version: 1, tags, champions, rules, sets, pool, settings, imports, gameVersion? }`. `gameVersion` is the last patch the sets were checked against (§1, phase 6). `store.rs` only checks `format` before saving; the shape is owned by `model.ts`.
- `champions` is keyed by Data Dragon id (`DrMundo`, `MonkeyKing`). `custom` is replaced by `edited` (true once the user changed the defaults). A champion missing from `champions-base.json` can be added from the Data Dragon list.
- `Rule.champ`, `RuneSet.champ`, `BuildSet.champ` and `PoolEntry.champ` hold Data Dragon ids (or `'*'`). `PoolEntry` is `{ champ, lvl }`.
- `opp_is` and `e_has` conditions hold `ids: string[]` instead of the comma-separated `names`.
- A prototype set in the old text format is kept as `{ …, legacy: true, raw }` and shown as "À refaire" until the user rebuilds it.
- `imports` records when each one-time import was done (`web`, `guide`: ISO dates), and `imports.packs` the packs imported (`title`, `author?`, `source?`, `at`), by pack id.
- `settings` holds `flashKey`, and once set, `lang` and `onboarding` (see the `Settings` type above).
- `origin` on a rule or a set is the id of the pack it came from. It lets the app re-import (replace the previous import of the same pack), export or remove a pack. Automatic changes (tag renames, patch checks) keep the origin; an item the user changes in an editor, and any copy made with "Dupliquer", becomes the user's own (`ownIfChanged`, `ownCopy`), so removing the pack keeps it.
- The import (`src/engine/importData.ts`) maps every name through the English Data Dragon names (case and punctuation ignored), reports unmapped names, unknown item ids and legacy sets, and proposes French names for items and runes written in English in rule texts and set descriptions. The user ticks which proposals to apply.

### Packs and guides (phase 8)
- Public format `lol-helper-pack` version 1, documented in French in `docs/import/` (`FORMAT.fr.md`, `PROMPT.fr.md`, `exemple-guide.json`) with the JSON Schema `docs/import/pack.schema.json` (draft-07). Anyone converts a guide with an AI outside the app, then imports the file.
- Names (French or English, accents and case ignored) or Riot ids are accepted for champions, items, runes, trees and spells. Shop items win over other items of the same name, Summoner's Rift spells over other modes. Unknown items are kept as text with a warning; unresolvable rules and sets are skipped and listed. Rune pages are checked like patch checks and marked "À vérifier" when invalid.
- Code: `src/engine/pack.ts` (`makeLookup`, `readPack`, `mergePack`, `removePack`, `exportPack`), UI `src/components/PackImport.svelte` (preview per champion, optional replacement of the user's rules for a champion, backup before saving) and `src/views/PacksSettings.svelte`.
- Merge: tags added when missing; champions added only when missing (never overwrite the user's); sets and rules get new ids and `origin`; re-importing a pack id removes its previous items first. Export writes the same format (`save_pack` command, downloads folder), with ids.
- Limits: 5 MB per file, 5000 items, 4000 characters per text. A pack is data only; the app never follows links found in it.
- Starter data in `data/starter/`: `depart.json` (tags, 173 champions, general rules) and `exemple-*.json` (the user's own champion rules, as optional examples). Regenerated from the user's data by `npm run starter` (`dev/starter/build.ts`), which leaves out third-party content (anything with a Kampsycho source or origin) and the pool. The welcome screen offers them at first launch; the prototype export and any guide are imported as files.

### Notes on the imported data
- `private/import-web.json` contains 22 tags, 64 rules, 25 sets (11 rune pages, 14 builds) and a pool of 4 champions (Yorick main, Dr. Mundo conf, Nasus dep, Gnar dep). `ov` (champion overrides) is empty: the defaults are in `champions-base.json`.
- Rune sets are already structured with real ids.
- Item ids in builds were written from memory and **are not verified**. One entry is free text (`"Bastionbreaker"`). On import, validate every id against item.json and list unknown ones for the user.
- Some old prototype sets may carry legacy text fields (`k`, `r1`, `r2`, `f`, `dep`, `core` as string, `sit` as string). Treat a rune set without `key` and a build without `items` as legacy and ask the user to redo it.
- `private/import-yorick-guide.json` (format `grimoire-guide-import`, version 1) holds the Yorick guide by Kampsycho, validated by the user on 30 Dec 2026: 2 new tags (`TP` Tank PV, `AA` Auto-attaques, group Profil), 195 sets (69 rune pages, 126 builds) and 429 rules, all for Yorick, with `source` on every item and `review` on 155 sets. Import it right after `import-web.json`, in this order: add `tags`, delete the rules listed in `removeRules` (the user's 25 old Yorick rules; their sets stay), then add `sets` and `rules`. Spells in it never include Flash: the author does not take it, and the user chose to follow him. `champions-base.json` already carries the `TP` and `AA` tags.
- Tag code changes in the prototype propagate to champion data and rule conditions. Deleting a tag removes it from champions. Keep this behaviour.

---

## 3. Draft model

```ts
interface Draft {
  ally:  (string | null)[5];    // champion per lane index: 0 top, 1 jungle, 2 mid, 3 bot, 4 support
  enemy: (string | null)[5];
  me: number;                   // lane index of the user (from LCU assignedPosition in the app)
  manual: boolean;              // true once the user has re-ordered enemy lanes by hand
}
```

- **Allies**: in ranked or normal draft, the LCU gives `assignedPosition` for the user's team. Use it. In blind or custom games it is empty: fall back to lane guessing.
- **Enemies**: the LCU does not give enemy positions. Use **lane guessing** (below) and let the user fix it by **drag and drop** (plus a tap-to-swap alternative). After a manual change, set `manual = true` and stop auto-guessing until reset.
- In the app (`src/engine/draft.ts`), a manual swap freezes every champion already shown in that column on its lane. A champion picked later is still guessed, among the free lanes only. Allies can be swapped the same way (useful in blind and custom games, where they are guessed too). Manual changes are dropped when a new champion select starts.
- While a slot is being moved, the possible slots are dashed, the other team is dimmed and the slot under the pointer says what will happen. The move follows the champion's seat, not its lane: a new pick can make the app guess the lanes again meanwhile. Once every enemy is known, the app asks to **confirm the lane opponent**, until the user confirms or swaps enemy lanes (not in blind pick).
- **Blind pick** (`hasSimultaneousPicks` in the session): the client never reveals enemy champions during champion select. The enemy column says so, and the user can set **supposed enemies** by hand, one per lane (a champion picker; drag to move). They are marked "supposé", count as enemies for the rules and the recommendations, are never sent to the client, and are dropped when a new champion select starts. Outside blind pick they are ignored.
- The user's lane opponent is `enemy[me]`.
- A champion can appear only once in the draft.
- Bans should be shown (new in the app). Rules don't use them yet.
- Hovered but not locked champions (`championPickIntent`) can be shown as "intent" and used for a preview, clearly marked.
- The time left in the current phase (`timer.adjustedTimeLeftInPhase`, `ChampSelect.timeLeftMs`) drives a countdown at the centre of the board. The UI counts down locally from each session update.

### Lane guessing
Brute-force all 120 permutations of the 5 lanes over the picked enemies. Score of champion `c` on lane `L` = `[6, 3, 2, 1, 1][c.lanes.indexOf(L)]`, or 0 if `L` is not in its lanes. Keep the permutation with the highest total. Ties go to the first found, which is deterministic. Works with fewer than 5 picked champions.

---

## 4. Composition analysis

For a list of champions:
- `count[tag]` = number of champions with that tag.
- **Damage profile**: each champion has a weight: 1 if it has CA, MG or AS; else 0.8 if BR or JG; else 0.4 if TK or EN; else 0.7. AD adds the weight to `ad`, AP to `ap`, HY adds half to each. Percentages are `round(ad / (ad + ap) * 100)` and the AP equivalent.

Context used by rules (`ctx`):
- `me`: the user's champion, or the pool candidate being scored.
- `opp`: `enemy[me]`.
- `myLane`.
- `allies`: ally champions **excluding the user's slot and the candidate**.
- `enemies`: all picked enemies.
- `A` = analysis of allies, `E` = analysis of enemies, `AT` = analysis of the whole ally team (display only).

**Displayed alerts** (French), shown in the UI, not rules:
- Allies: no frontline (FL = 0); no engage (EG = 0); ≥ 3 champions and AP < 25 % ("presque tout AD"); ≥ 3 and AD < 25 %; ≥ 2 carries (CA) and no peel (PE).
- Enemies: AP ≥ 60 % (magic resist); AD ≥ 70 % (armor); HL ≥ 2 (anti-heal); CC ≥ 3 (tenacity); SH ≥ 2 (anti-shield); AS ≥ 2; FL ≤ 1 with ≥ 4 champions ("compo à punir").

---

## 5. Rules engine

### Conditions

| `t` | Label (FR) | True when |
|---|---|---|
| `me_tag` | Mon champion a le tag… | `me` has `tag` |
| `my_lane` | Ma lane est… | `myLane === lane` |
| `opp_is` | Adversaire de lane est… | `opp` is set and is in `names` |
| `opp_tag` | Adversaire de lane a le tag… | `opp` is set and has `tag` |
| `opp_nottag` | Adversaire de lane n'a pas le tag… | `opp` is set and does not have `tag` |
| `e_has` | L'équipe en face contient… | any enemy is in `names` |
| `e_count` | Nb d'ennemis avec le tag… | `E.count[tag] op n` |
| `a_count` | Nb d'alliés (hors moi) avec le tag… | `A.count[tag] op n` |
| `e_dmg` | Part de dégâts ennemis (%) | at least 1 enemy and `E.ad` or `E.ap` `op n` |
| `a_dmg` | Part de dégâts alliés hors moi (%) | at least 1 ally and `A.ad` or `A.ap` `op n` |

Name comparison is case-insensitive and ignores non-alphanumeric characters. Opponent conditions are **false** when the opponent is unknown.

In the app (`src/engine/rules.ts`), `opp_is` and `e_has` compare Data Dragon ids (`ids`, resolved from names at import), and no rule applies while the user's champion (or the pool candidate) is unknown.

### Matching and selection
1. A rule applies if `champ === '*'` or `champ === me`, **and** all its conditions are true. No conditions means always true.
2. Sort the applicable rules by `prio` descending, then **champion rules before global (`*`) rules**, then by **number of conditions** descending (more specific wins ties). The champion-before-global step is a change from the prototype, decided with the user (30 Dec 2026), so that a champion's own rules beat the generic ones at equal priority.
3. By kind:
   - `sorts`, `runes`, `build`: the **first** rule wins. The others are shown as "Aussi possible".
   - `item`, `conseil`: **all** are shown, in sorted order.
   - `pick`: used only in pick scoring (section 6).
   - **Extra items** (`src/engine/situational.ts`, agreed with the user, January 2027): `item` rules that hold `items` also add them to the chosen build, which is never changed. Rules about the teams (`e_has`, `e_count`, `a_count`, `e_dmg`, `a_dmg`) come first, the champion's before the general ones. A general rule is left out when a rule of the champion that applies has the same subject (same condition type, tag or damage, and comparison). At most three rules with something new; an item is listed once, marked when it is already in the start, core or boots, and hidden when no longer sold.
   - Older rules only name items in their text. The "Règles" tab finds those names (both languages) and the user ticks them once; items the text seems to advise against, and those of rules that do not depend on the draft, are not ticked.
4. Every recommendation shows **why**: the rule name and its conditions in French.
5. If no rule of a kind applies, show a hint to add a default rule (no conditions) for that champion.
6. In the app (`src/engine/recommend.ts`), summoner spells are shown on their keys: Flash on the Flash key from the settings, the other spell on the other key; without Flash the rule's order is kept.
7. **Provisional results**: rules run on whatever the draft shows, hovers and intents included, like the prototype. Until the user's champion and every ally are locked and every enemy is revealed (`progress` in `src/engine/draft.ts`), the analysis, picks and recommendations carry a "Provisoire" badge and say what is missing. Supposed enemies (blind pick) never make the draft complete.

---

## 6. Pick suggestions ("Quel champion jouer ?")

For each pool entry, compute a score with `ctx(candidate)`:

| Component | Value |
|---|---|
| Mastery | main +3, conf +1.5, dep 0 |
| Lane fit | `myLane` not in candidate lanes: −3; in lanes but not first: −1 |
| Missing frontline (only if ≥ 1 ally, like the two rows below) | allies FL = 0 and candidate FL: +2 |
| Missing engage | allies EG = 0 and candidate EG: +1 |
| Damage balance | allies AD ≥ 70 % and candidate AP (or HY) and not AD: +1.5 · allies AP ≥ 70 % and candidate AD (or HY) and not AP: +1.5 · allies AD ≥ 70 % and candidate AD and not HY: −1 |
| User pick rules | sum of `bonus` of applicable `pick` rules (with `me` = candidate) |

In the app (`scorePick` in `src/engine/recommend.ts`), the lane fit is skipped while the user's lane is unknown (the prototype always knew it). A pool champion missing from the user's champion data scores −99. Equal scores keep the pool order.

Round to 0.1. Sort descending. Show each component as a labelled chip (+/−), so the user sees why.

"Best pick overall" = links to the opponent's counters pages (section 8). No scraping.

Champions that are banned, picked by the enemy or locked by an ally stay in the list with their score, small and grey. The best one still available is highlighted. A champion an ally only hovers still counts as available.

**Suggested bans** (`src/engine/bans.ts`): from the intents until someone has picked, and never in blind pick, the app lists up to five lane opponents, hardest first.
- Only `pick` rules with a condition on the lane opponent (`opp_is`, `opp_tag`, `opp_nottag`) count, evaluated with each champion that plays the user's lane as the opponent. The heaviest malus and the heaviest bonus are added: two rules saying the same thing do not add up, unlike in the pick score.
- With a declared or hovered champion, the list protects that champion; otherwise it is the average over the pool, weighted by mastery (main 4, conf 2.5, dep 1). Ties go to the opponents that also trouble the rest of the pool, then to those whose main lane it is.
- Left out: champions already banned, wanted by an ally, or being protected. Display only: the user bans in the client.

---

## 7. Pushing to the client (Phase 5)

All through a single **"Appliquer dans le client"** button. Each part (runes, items, spells) can also be applied on its own.

- **Rune page** → LCU perk page:
  - `name: "Grimoire"`, `primaryStyleId: p`, `subStyleId: s`;
  - `selectedPerkIds: [key, pr[0], pr[1], pr[2], sr[0], sr[1], sh[0], sh[1], sh[2]]`, `current: true`.
  - Reuse the existing "Grimoire" page (update it) if present. Otherwise create it. If the page limit is reached, ask the user which page to replace.
- **Item set** → an LCU item set titled `Grimoire – {build name}`, `associatedChampions: [championKey]`, `associatedMaps: [11]`. Blocks in this order, titled in the interface language: "Départ", "Core", "Bottes", "Situationnels" in French, "Starting items", "Core", "Boots", "Situational" in English. Extra items (§5) get one block per rule, titled with the rule name, before "Situationnels", without the items already in the build. Empty blocks are left out. Free-text entries are skipped, with a warning. Replace only sets whose title starts with `Grimoire – ` for that champion.
- **Spells** → `spell1Id` (D) and `spell2Id` (F). If one of the two spells is Flash (4), put it on the key configured in settings (default F). The other spell takes the other key.
- After applying, re-read the client state and confirm in the UI what was applied.

As built (`src/engine/push.ts` builds the request, `src-tauri/src/lcu/push.rs` talks to the client):
- What is sent is what the card shows: the user can pick an "Aussi possible" alternative for spells, runes and build (alternatives with the same effect are shown once). The pick lasts until the user's champion changes or a new champion select starts.
- Each part is applied on its own: one failing does not stop the others. Nothing is written while a game is starting or running (gameflow phase `GameStart`, `InProgress`, `Reconnect` or `WaitingForStats`, read at each push); spells only during champion select. While the demo draft is shown (§9), every push is refused in the UI.
- Rune page: always 9 perk ids. A page that lacks runes or shards is sent with 0 in their place and a warning, so that the user finishes it in the client; it is refused without its two trees and its keystone. Not yet confirmed with the real client. The first **editable** page named exactly "Grimoire" is reused. Otherwise a page is created, unless the editable pages already reach `ownedPageCount` (`GET /lol-perks/v1/inventory`): then the UI asks which page to replace. After writing, the page is made current and `GET /lol-perks/v1/currentpage` must show the name "Grimoire" and the same perks (for an incomplete page, the same runes, wherever the client puts the gaps), else the part is reported as failed.
- Full page inventory: the user picks one of their editable pages; it is **updated in place** (renamed "Grimoire", content replaced), never deleted. Preset pages are never offered. The app never deletes a rune page.
- Item sets: the whole collection is read, our set for that champion is replaced (stable `uid` per champion), every other set is written back unchanged, then the collection is read again to check that our set is there and the count of other sets is unchanged. The title must start with `Grimoire – ` (checked again in Rust).
- Spells: `PATCH /lol-champ-select/v1/session/my-selection`, then the session is read again to check the user's seat shows both spells.
- Writes are recorded in the journal, with the summoner id masked in the item set path.

The app remembers what it sent during the draft. When the recommendation for a part already sent changes while champion select is live, it says so and offers to send that part again (always on a click).

---

## 8. Internet sources (simple option)

Open in an embedded window (Tauri webview window). The app's own slug is lower-case alphanumeric, except `Nunu & Willump` → `nunu` and `Renata Glasc` → `renata`. Role mapping for U.GG and OP.GG: top, jungle, mid, adc, support. For Lolalytics: top, jungle, middle, bottom, support.

| Source | URL pattern used in the prototype |
|---|---|
| U.GG build (matchup) | `https://u.gg/lol/champions/{me}/build/{role}?opp={opp}` |
| OP.GG build (matchup) | `https://op.gg/lol/champions/{me}/build/{role}?target_champion={opp}` |
| Lolalytics matchup | `https://lolalytics.com/lol/{me}/vs/{opp}/build/?lane={lane}` |
| U.GG counters (me) | `https://u.gg/lol/champions/{me}/counter` |
| OneTricks | `https://www.onetricks.gg/champions/builds/{DataDragonId}` (no role or matchup filter) |
| Opponent counters (best pick overall) | `https://u.gg/lol/champions/{opp}/counter?role={role}` and `https://lolalytics.com/lol/{opp}/counters/?lane={lane}` |

Verified in Phase 7 (December 2026), with the pages opened in the app's "Sources" window. Differences with the prototype:
- **OP.GG** takes the Data Dragon id in lower case (`monkeyking`, `drmundo`), not the name slug: `/wukong/` falls back to the tier list.
- **Lolalytics** takes the name slug (`wukong`; `/monkeyking/` is a 404). Without a known opponent: `https://lolalytics.com/lol/{me}/build/?lane={lane}`.
- **U.GG counters (me)** gets `?role={role}` too.
- U.GG and OneTricks refuse automated requests (bot check); they were checked in the window itself.

As built (`src/engine/sources.ts`, `src-tauri/src/sources.rs`): one "Sources" window, reused at each click and titled with the site and matchup. It only opens https pages of u.gg, op.gg, lolalytics.com and www.onetricks.gg (checked in Rust), and has no capability, so the pages cannot call the app. The card "Comparer avec internet" sits under "Quel champion jouer ?": the matchup (U.GG, OP.GG, Lolalytics), the user's champion (U.GG counters, OneTricks) and the best pick against the opponent (U.GG, Lolalytics). Cookie banners of these sites are left to the user.

**Role check**: always build URLs from the lanes as set in the draft (after the user's corrections), not from the champions' usual roles. If the opponent is on one of its non-main lanes, for example Lee Sin top, show a French warning that the matchup is uncommon and its stats are less reliable. As built, with the user's lanes for each champion: a softer warning when the lane is a secondary one, a stronger one when it is not among them; the user's own champion is checked the same way; nothing when the lanes are unknown.

---

## 9. UI (French and English), screens from the prototype

**Languages (phase 10).** The interface exists in French and English.
- `src/lib/i18n.svelte.ts`: the current language (`i18n.lang`, reactive), `t(key, params)` with `{name}` placeholders formatted for the language and plural messages `{ one, other }` chosen with `Intl.PluralRules` from `params.count`, `labels()` for maps read like objects (`LANE_LABELS.top`), `fromBackend()` for Rust messages.
- Catalogs: `src/locales/fr/<area>.ts` and `src/locales/en/<area>.ts`, one pair per area (`common`, `draft`, `edit`, `imports`, `settings`, `backend`), keys prefixed by their area. French is the reference; the English type is `Record<keyof typeof fr, Message>`, so a missing key fails the type check, and `src/lib/i18n.test.ts` checks keys and placeholders in both languages.
- The engine calls `t` too: explanations and reports follow the language. Tests run in French by default.
- Rust sends message keys, `key|name=value|…`, a value that is itself a key being translated too (`backend.*`).
- Game names: each champion, item, rune, shard and spell carries `nameFr` and `nameEn` (Data Dragon `fr_FR` and `en_US`, shards from `SHARDS`); `name` follows the language. Stored data keeps ids only, so switching costs nothing.
- Never translated: the user's own content (tags, rules, texts, set names, packs), stored values (tag group names, "Grimoire", "Grimoire – "), the debug log.
- The language is `settings.lang`; until the user picks one, it follows the League client (`/riotclient/region-locale`), else Windows, else French.
- Packs have an optional `language`; the starter pack and examples ship in both languages (`data/starter/*.en.json`, built from `dev/starter/en-texts.json`), and so do the import docs (`docs/import/*.en.md`, `example-guide.en.json`) and the user guide (`docs/user/GUIDE.en.md`).

**Game names and icons** (the prototype had neither icons nor official names everywhere):
- Every champion, item, rune, rune tree, stat shard and summoner spell is displayed with its **official French name** (Data Dragon `fr_FR`) **and its icon**. That covers the draft board, pick list, recommendations, editors, autocomplete and item sets.
- Icons are downloaded with the Data Dragon data and **cached locally**, refreshed on a new version, so the UI works offline and does not hit the CDN at every render.
- Internally, always store **ids** (champion id, item id, rune id, spell id), never display names, so a renamed item or a locale change never breaks user data.
- Free-text build entries (unrecognized items) show a placeholder icon and a warning.

1. **Draft**: two columns (Mon équipe / En face) × 5 lanes, a star on the user's slot, drag and drop to fix enemy lanes, an alerts panel, a pick suggestions card, a recommendations card (Sorts → Runes → Build → Items et ajustements → Conseils → Comparer avec internet).

**Tabs**, in order (`src/lib/tabs.ts`, Ctrl + 1 to 7): Draft, Mon pool, Champions et tags, Règles, Runes et builds, Paramètres, Aide. The numbered list below follows the prototype's screens, not the tab order.

**Look (phase 9, direction "Arène dynamique")**: tokens in `src/app.css` (dark only: near black, lime accent `--accent`, blue allies, orange enemies, square corners), Barlow and Barlow Condensed bundled through `@fontsource`. The draft screen puts the countdown between both teams, the recommendations in the wide column ("CHAMPION VS ADVERSAIRE" title, tiles for spells, runes and build, "Plan de jeu"), and the pick list, composition analysis and sources in the side column. "Envoyer au client" sends everything; **Ctrl + Entrée** does the same, except while typing or with a dialog open, and the button shows "Envoyé ✓" when every part worked. Animations are Svelte transitions whose durations go through `motion()` (`src/lib/motion.ts`), which returns 0 when Windows asks to reduce motion; CSS animations are cut by a global rule. **Icon** (chosen by the user, December 2026): the Y of the logo, near black on a lime rounded square. Source `src-tauri/icons/scrybe.svg`; `npm run icons` (`dev/icons.sh`, ImageMagick plus `tauri icon`) regenerates the desktop sizes, `icon.ico`, the Windows Store logos and `public/favicon.png`. **Ctrl + 1 to 7** open the tabs in order (`tabFromShortcut` in `src/lib/tabs.ts`), except with a dialog open; a "Aller au contenu" link appears on the first Tab press. Draft slots have a screen reader label with side, lane, champion, "toi" and the pick state. Text colours keep a contrast of at least 5.7:1 on every panel. "Paramètres → À propos" shows the name, version and Riot's disclaimer (English text, as Riot gives it, plus a French translation).
2. **Champions et tags**: tag manager, champion table (search, filter by tag), editor (lanes in order, tag checkboxes), add custom champion, reset to default.
3. **Règles**: list (filter by champion, badge when the rule applies to the current draft), editor (name, champion, priority, condition rows, effect kind with set, spells or bonus fields, text, live "applies to current draft" indicator), duplicate, delete with confirmation.
4. **Runes et builds**: list. The rune editor works like the client (tree, keystone, rows, secondary with 2 runes on different rows, shards). The build editor has the 4 item lists with autocomplete, reorder and remove.
5. **Mon pool**: add, remove, mastery level.
6. **Paramètres** (new in the app; the client connection status is in the header): sections "Préférences" (language, Flash key), "Guides et packs" (import a guide, a pack, the prototype export or a full copy of the data; export or remove a pack), "Mes données" (export a copy, restore a backup), "Données du jeu" (Data Dragon version and refresh), "Journal de débogage" (export) and "À propos".
   - **Nouveautés** (`src/engine/news.ts`): a window lists the changes since the last version read, once after an update, never during a champion select nor for a new user. Data without `seenVersion` comes from 0.9.0. "Voir les nouveautés" shows them again.
   - **Copy reminder** (`src/engine/copyReminder.ts`): uninstalling the Store version deletes the data, so a banner asks for an exported copy 7 days after the first launch, then 30 days after each export, only if the data has changed (fingerprint). It can be put off for 7 days or turned off.
7. **Aide** (phase 11), the seventh tab:
   - **Premiers pas**: a checklist of five steps (client connected, pool, lanes and tags, Flash key, a first draft), stored in `settings.onboarding = { done, hidden, skipped? }`. The client, pool and draft steps tick themselves (`doneByItself`); every step can be skipped. A fresh start from the starter pack turns it on and shows it on the draft tab; data made before phase 11 has no `onboarding`, so the checklist stays hidden until "Revoir les premiers pas" (Aide or Paramètres).
   - **Démo**: `draft.startDemo()` shows the recorded draft of `fixtures/champ-select-draft-synthetic.json` (`src/lib/demo.ts`), with the user on the first champion of their pool and its first lane. Every push is refused while it is shown, and a real champion select replaces it.
   - **Visites guidées**: `src/lib/tours.ts` lists, per tab, the elements to highlight by their `data-tour` attribute; `Tour.svelte` dims the rest and explains each one (arrows, Escape). Started from the "?" in the header (the open tab), from the Aide tab or from the checklist. Built in the app, no library.
   - **Aide contextuelle**: `HelpTip.svelte`, a "?" that opens a short explanation (keys `help.tip.*` and `help.screen.*`).
   - **Guide**: `docs/user/GUIDE.fr.md` or `GUIDE.en.md` shown in the app with a search (`src/lib/markdown.ts`), and the journal export.
