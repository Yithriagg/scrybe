# Scrybe import format (`lol-helper-pack`, version 1)

_Version française : [FORMAT.fr.md](FORMAT.fr.md)._

This document describes the file an AI (or a person) must produce to import a guide into Scrybe. It is written to be given as is to an AI. The schema [`pack.schema.json`](pack.schema.json) says the same thing in a form that can be checked.

## 1. How the app uses a pack

- During champion select, the app knows: **my champion**, **my lane**, **my lane opponent**, the **4 allies** and the **5 enemies**, with their **tags** (Tank, Mage, Poke…).
- A **rule** says: "for this champion, when these conditions are true, recommend this".
- For each type of recommendation (runes, build, summoner spells), **the applicable rule with the highest priority wins**. At equal priority, a champion's rule comes before a general rule, then the one with the most conditions. The other applicable rules are offered as alternatives.
- `item` and `tip` rules are all shown when they apply.
- `pick` rules add a bonus (or a penalty) to a champion's score in "Which champion to play?".
- What the app **does not know**: being ahead or behind, enemy items and spells, game time. That advice becomes `tip` rules (with no condition, or with the draft conditions that come closest).

## 2. File structure

A single JSON object, encoded in UTF-8:

```json
{
  "format": "lol-helper-pack",
  "version": 1,
  "id": "nasus-example-guide",
  "title": "Nasus guide (example)",
  "author": "Name of the guide's author",
  "source": "Title or address of the original guide",
  "description": "What the pack contains, in one or two sentences.",
  "patch": "16.24",
  "language": "en",
  "tags": [],
  "champions": {},
  "runePages": [],
  "builds": [],
  "rules": []
}
```

| Field | Required | Content |
|---|---|---|
| `format` | yes | always `"lol-helper-pack"` |
| `version` | yes | always `1` |
| `id` | yes | stable pack identifier: lower case letters, digits and hyphens (`"nasus-example-guide"`). Importing a pack with the same `id` again **replaces** the previous import. |
| `title` | yes | displayed title |
| `author`, `source`, `description`, `patch` | no | guide author, origin, summary, patch of the guide |
| `language` | no | language of the pack's texts: `"fr"` or `"en"` |
| `tags` | no | new tags used by the pack (see §4) |
| `champions` | no | lanes and tags suggested for champions (see §5) |
| `runePages`, `builds` | no | rune pages and builds (§6, §7) |
| `rules` | no | the rules (§8) |

## 3. Names and identifiers

Wherever a champion, item, rune, rune path or summoner spell is expected, you can write **its official name in English or in French**, or its **Riot identifier** (a number). The app matches it with Riot's official data and reports what it doesn't recognize.

- Champions: `"Lee Sin"`, `"Wukong"`, `"Dr. Mundo"`… `"*"` means **every champion** (a general rule or page).
- Items: `"Black Cleaver"` or `"Couperet noir"` or `3071`.
- Paths: `"Precision"`/`"Précision"`, `"Domination"`, `"Sorcery"`/`"Sorcellerie"`, `"Resolve"`/`"Volonté"`, `"Inspiration"`.
- Shards: `"Adaptive Force"`/`"Force adaptative"`, `"Attack Speed"`/`"Vitesse d'attaque"`, `"Ability Haste"`/`"Accélération de compétence"`, `"Move Speed"`/`"Vitesse de déplacement"`, `"Health Scaling"`/`"PV croissants"`, `"Health"`/`"PV"`, `"Tenacity and Slow Resist"`/`"Ténacité et résistance aux ralentissements"`.
- Summoner spells: `"Flash"`/`"Saut éclair"`, `"Teleport"`/`"Téléportation"`, `"Ignite"`/`"Embrasement"`, `"Ghost"`/`"Fantôme"`, `"Exhaust"`/`"Fatigue"`, `"Heal"`/`"Soins"`, `"Barrier"`/`"Barrière"`, `"Cleanse"`/`"Purge"`, `"Smite"`/`"Châtiment"`.

Don't invent names: if the guide mentions an item you don't recognize, write it as is. It will be kept as text and reported.

## 4. Tags

Tags describe champions. The existing ones (codes to use in conditions):

| Group | Codes |
|---|---|
| Damage | `AD`, `AP`, `HY` (hybrid) |
| Class | `TK` tank, `BR` bruiser, `JG` juggernaut, `AS` assassin, `MG` mage, `CA` carry, `EN` enchanter |
| Role | `FL` frontline, `EG` engage, `PE` peel, `CC` heavy CC, `PK` poke, `SP` split-push |
| Profile | `HL` healing / sustain, `SH` shields, `RG` ranged, `MB` mobile, `ET` strong early, `LT` late scaling, `TP` health tank, `AA` auto-attacks |

Use these codes as much as possible. If the guide reasons with a category that doesn't exist, add it in `tags`:

```json
"tags": [{ "code": "DU", "label": "Duelist", "group": "Profil" }]
```

and give that tag to the champions concerned in `champions` (§5). A code: 1 to 8 letters or digits. The built-in groups keep their stored names `"Dégâts"`, `"Classe"`, `"Rôle"` and `"Profil"` (Damage, Class, Role, Profile), whatever the language of the pack.

## 5. Champions (optional)

```json
"champions": {
  "Fiora": { "lanes": ["top"], "tags": ["AD", "BR", "DU", "MB"] }
}
```

- `lanes`: among `top`, `jungle`, `mid`, `bot`, `support`, the most played first.
- These values are used **only for champions the user doesn't have yet**: they never replace the user's own.

## 6. Rune pages

```json
{
  "id": "grasp-default",
  "champion": "Nasus",
  "name": "Grasp – default",
  "description": "Why this page, in one or two sentences.",
  "primaryTree": "Resolve",
  "keystone": "Grasp of the Undying",
  "primaryRunes": ["Demolish", "Second Wind", "Overgrowth"],
  "secondaryTree": "Precision",
  "secondaryRunes": ["Triumph", "Legend: Alacrity"],
  "shards": ["Ability Haste", "Health Scaling", "Health"],
  "source": "p. 12",
  "review": "The guide hesitates between Overgrowth and Revitalize."
}
```

- `id`: unique identifier in the pack (letters, digits, `-`, `_`, `.`).
- `primaryRunes`: **3** runes, one per row of the primary path, in row order.
- `secondaryRunes`: **2** runes of the secondary path, on **two different rows**.
- `shards`: **3** shards, in row order: offense (adaptive force, attack speed, ability haste), flex (adaptive force, move speed, health scaling), defense (health, tenacity, health scaling).
- `review` (optional): what the user should check. The page is then marked "To check".
- If the guide doesn't give every rune, write the ones it gives: the page is imported, marked "To check", and the user completes it before sending it to the client.

## 7. Builds

```json
{
  "id": "tank-default",
  "champion": "Nasus",
  "name": "Tank – default",
  "description": "When to take it.",
  "skillOrder": "Q > E > W",
  "start": ["Doran's Shield", "Health Potion"],
  "core": ["Iceborn Gauntlet", "Spirit Visage", "Frozen Heart"],
  "boots": ["Plated Steelcaps"],
  "situational": ["Randuin's Omen", "Force of Nature"],
  "source": "p. 20"
}
```

- `core`: in buying order.
- `situational`: the items to choose depending on the game. Explain the "when" in `item` rules (§8).
- Only recognized items are sent to the client; the others stay as text.

## 8. Rules

```json
{
  "id": "nasus-vs-ranged",
  "champion": "Nasus",
  "name": "Ranged opponent",
  "kind": "runes",
  "priority": 4,
  "when": [{ "type": "opponentTag", "tag": "RG" }],
  "runePage": "ranged-lane",
  "text": "Hard lane: survive and stack.",
  "source": "p. 14"
}
```

| Field | Content |
|---|---|
| `id` | unique in the pack |
| `champion` | the champion concerned, or `"*"` for all |
| `name` | short title of the situation |
| `kind` | `runes`, `build`, `spells`, `item`, `tip` or `pick` (below) |
| `priority` | a number, **the highest wins**; 1 by default |
| `when` | list of conditions, **all** must be true; empty or missing = always |
| `text` | explanation shown to the user |
| `source` | page or passage of the guide |

Depending on `kind`:

| `kind` | Required field | Effect |
|---|---|---|
| `runes` | `runePage`: the `id` of a page in this pack | recommends this page |
| `build` | `build`: the `id` of a build in this pack | recommends this build |
| `spells` | `spells`: two different summoner spells | recommends these spells (Flash goes on the key the user chose) |
| `item` | `text`, and `items` when possible: a list of items | shows the text; adds these items to the build, in the app and in the client |
| `tip` | `text` | tip shown when the rule applies |
| `pick` | `bonus`: a number, can be negative | changes the champion's score in "Which champion to play?" |

In `items`, put the items the text really advises in this situation, not those it advises against:

```json
{
  "id": "enemy-healing",
  "champion": "Dr. Mundo",
  "name": "Several healers on the enemy team",
  "kind": "item",
  "when": [{ "type": "enemyCount", "tag": "HL", "op": ">=", "count": 2 }],
  "items": ["Thornmail"],
  "text": "Mundo's usual anti-heal."
}
```

**Advised priorities**: 1 for the default choice (no condition), 2 to 3 for a general situation (tags), 4 to 5 for a specific opponent.

### Conditions

| `type` | Fields | True when |
|---|---|---|
| `myTag` | `tag` | my champion has this tag |
| `myLane` | `lane` | I play this lane |
| `opponentIs` | `champions` (list) | my lane opponent is one of them |
| `opponentTag` | `tag` | my lane opponent has this tag |
| `opponentNotTag` | `tag` | my lane opponent doesn't have this tag |
| `enemiesInclude` | `champions` (list) | the enemy team includes one of them |
| `enemyCount` | `tag`, `op`, `count` | the number of enemies with this tag satisfies `op count` |
| `allyCount` | `tag`, `op`, `count` | the same for my allies (not me) |
| `enemyDamage` | `damage` (`AD`/`AP`), `op`, `percent` | the share of this damage type on the enemy team satisfies `op percent` |
| `allyDamage` | `damage`, `op`, `percent` | the same for my allies (not me) |

`op` is `">="`, `"<="` or `"="`.

Examples:

```json
{ "type": "opponentIs", "champions": ["Darius", "Garen"] }
{ "type": "enemyCount", "tag": "HL", "op": ">=", "count": 2 }
{ "type": "enemyDamage", "damage": "AP", "op": ">=", "percent": 60 }
```

## 9. Good practices (learned from converting a 150-page guide)

- **One rule per situation** the guide describes. Don't merge two different pieces of advice.
- **One rule with no condition and priority 1** for each type (runes, build, summoner spells): it is the default choice.
- **Keep the source** (`source`, for example `"p. 52"`) on every item: the user can check it.
- **Invent nothing**: if the guide doesn't say which page to take against a champion, don't create one.
- **Mark doubt** with `review` on uncertain pages and builds (unreadable text, ambiguous choice, old patch).
- **Short, concrete texts**, in the pack's language, addressing the player directly, like a coach: "Keep your E for his charge."
- What depends on how the game unfolds (lead, enemy items, timings) goes into `tip` rules.
- Before handing over the file, **check it against the schema** and make sure every `runePage` and `build` referenced in a rule exists.
