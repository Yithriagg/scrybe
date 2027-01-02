# Conversion prompt

_Version française : [PROMPT.fr.md](PROMPT.fr.md)._

Copy the text below into the AI of your choice, along with the guide and the files `FORMAT.en.md`, `pack.schema.json` and `example-guide.en.json`.

---

You are going to convert a League of Legends guide into an import file for the Scrybe app.

Documents provided:
- the guide to convert;
- `FORMAT.en.md`: the description of the format and good practices;
- `pack.schema.json`: the JSON Schema the file must follow;
- `example-guide.en.json`: a complete example.

What I want:
1. Read the whole guide before writing. List for yourself the situations it describes: default rune page and build, summoner spells, adjustments to the lane opponent or the enemy team, game tips.
2. Produce **a single JSON file** in the `lol-helper-pack` format, version 1, valid against the schema.
   - `id`: `<champion>-<author>` in lower case with hyphens; `title`, `author`, `source` and `patch` from the guide; `language`: `"en"`.
   - One rune page or build per variant described in the guide, with `source` (page or passage).
   - One rule per situation, with the priority advised in `FORMAT.en.md`, and one default rule (no condition, priority 1) for runes, build and summoner spells.
   - Items to buy depending on the enemy or ally comp as `item` rules, with the items themselves in `items`.
   - Advice about how the game unfolds as `tip` rules.
   - The official names of champions, items, runes and spells, in English (French is accepted too).
   - The existing tag codes; a new tag only if the guide really needs one.
3. Invent nothing the guide doesn't say. Mark what is uncertain with `review`.
4. Check that every `runePage` and `build` referenced by a rule exists in the file, and that each page has 3 primary runes, 2 secondary runes on different rows and 3 shards.
5. At the end, give me: the complete JSON file, then a short list of what you could not convert or what should be checked.

If the guide is too long for one answer, do it in several parts that keep the same pack `id` and different item `id`s, and tell me how to merge them.
