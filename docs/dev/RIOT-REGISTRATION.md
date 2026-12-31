# Riot Developer Portal registration

Riot's developer policies require every product to be registered on the Riot Developer Portal,
League Client API apps included, before anyone but its author uses it (PLAN phase 13). The user
registers Scrybe with their own Riot account; nobody else handles that account. This page is the
text to paste and the facts behind it. Every statement is checked in [SECURITY.md](../SECURITY.md)
and [LCU.md](../LCU.md).

## Product

- **Name**: Scrybe
- **Type**: League Client API (LCU) application, Windows desktop.
- **Status**: personal project, free, no monetization. Distribution planned through the Microsoft
  Store, first to a private audience.
- **Regions**: tested on EUW.

## Description to paste (the form takes 1500 characters)

```text
Scrybe is a free Windows champion select companion for League of Legends. It uses only the local League Client API (LCU, 127.0.0.1), no Riot web API. It applies the player's own hand-written rules to the draft to suggest a champion from their pool, spells, runes, an item build and short tips.

READS: gameflow phase, champ select session, client locale, rune pages and inventory, current summoner id, item sets.

WRITES, only when the player clicks "Send to client": one rune page named "Grimoire" (another page is replaced only if the player picks it when no slot is free), item sets titled "Grimoire - ...", and the two summoner spells in champ select. It never deletes anything.

DOES NOT: act during the game; automate picks, bans, accept or lock; reveal hidden information; show player names, MMR or rank, or look up players; show ads or cost money; use an account or telemetry.

ENDPOINTS: /lol-gameflow/v1/gameflow-phase, /riotclient/region-locale, /lol-champ-select/v1/session (PATCH my-selection), /lol-perks/v1/pages, inventory and currentpage (POST, PUT), /lol-summoner/v1/current-summoner, /lol-item-sets/v1/item-sets/{id}/sets (PUT).

DATA stays on the PC; the debug log masks player names and ids. Internet: Data Dragon, and U.GG, OP.GG, Lolalytics and OneTricks pages opened when the player clicks, never read by the app.

Planned: the author, then a few friends (private Microsoft Store test). Riot's legal notice is shown in the app.
```

## Full description

For reference, or if Riot asks for details.

Scrybe is a champion select companion for League of Legends on Windows. During champion select it
reads the draft from the local League client and applies the player's own hand-written rules
(written in the app, or imported from a guide) to suggest a champion from their pool, summoner
spells, a rune page, an item build and short game-plan tips. When the player clicks "Send to
client", it writes that rune page, item set and spells into the client.

What it reads from the local client (LCU, 127.0.0.1 only): the gameflow phase, the champion select
session (cells, champion ids, picks and bans, assigned positions, spells, timer), the client
locale, the player's rune pages and page inventory, the current summoner id (to address their item
sets) and their item sets.

What it writes, always and only on the player's click: one rune page named "Grimoire" (created,
or updated in place; another page is replaced only if the player picks it when no slot is free),
item sets titled "Grimoire – …" for the current champion, and the two summoner spells during
champion select. It never deletes anything and never touches the player's other pages or sets.

What it does not do: nothing during the game (champion select and pre-game only, writes refused
once the game starts); no automation (no auto-pick, auto-ban, auto-accept or auto-lock); no hidden
information (it only uses what the client shows the player; enemy picks hidden in blind pick stay
hidden unless the player types a guess); no player names, MMR, rank or lookup of other players; no
ads; no account; no Riot API key; no telemetry.

Data: everything stays on the player's PC (rules, settings, backups, a local debug journal with
summoner names and ids masked). Internet access is limited to Riot's Data Dragon for game data and,
when the player clicks, the pages of U.GG, OP.GG, Lolalytics and OneTricks opened in a separate
window; the app never reads those pages.

Legal notice shown in the app: "Scrybe isn't endorsed by Riot Games and doesn't reflect the views
or opinions of Riot Games or anyone officially involved in producing or managing Riot Games
properties. Riot Games, and all associated properties are trademarks or registered trademarks of
Riot Games, Inc."

LCU endpoints used (Riot said in 2019 that only approved endpoints may be used, so they are
listed). Read: `/lol-gameflow/v1/gameflow-phase`, `/riotclient/region-locale`,
`/lol-champ-select/v1/session`, `/lol-perks/v1/pages`, `/lol-perks/v1/inventory`,
`/lol-perks/v1/currentpage`, `/lol-summoner/v1/current-summoner`,
`/lol-item-sets/v1/item-sets/{summonerId}/sets`. Write, on a click: `POST` and `PUT`
`/lol-perks/v1/pages`, `PUT /lol-perks/v1/currentpage`, `PUT` on the item sets above, `PATCH
/lol-champ-select/v1/session/my-selection` (spells only).

## Which kind of product

Read on Riot's portal in December 2026. [Register Product](https://developer.riotgames.com/app-type)
offers a personal project or a larger scale product. Riot names no type for LCU-only apps.

- **Now: personal project.** Riot describes personal keys as meant for the developer or a small
  private community, which matches phase 15. No working website is asked for. Scrybe does not use
  the API key that comes with it: it stays on the portal, out of the app and the repository.
- **Before a public release (phase 17): ask Riot.** Personal keys may not be used for public
  consumption, open tests included. The pages do not say what an LCU-only app needs to go public,
  so the user asks on the product's page or through Riot's developer support.

## Status

**Approved** on the portal, reported by the user on 31 December 2026. A public release still has to
be asked for (phase 17).

## After registration

- Wait for the product status (Acknowledged or Approved) before anyone else installs the app
  (phase 15).
- Any change to what the app reads or writes in the client goes through the product's page on
  the portal first ([RELEASE.md](RELEASE.md), release checklist).
- A public Store listing waits for Riot's approval of a public release (phase 17).
