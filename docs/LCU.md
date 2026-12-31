# Local client API (LCU)

The League client exposes a local HTTPS + WebSocket API on `127.0.0.1`, used by Blitz, Porofessor and similar apps. It is **undocumented and unsupported by Riot**: everything below comes from community knowledge and must be **verified against the user's live client**. Payload shapes can change with client patches.

> Rule of thumb: keep every LCU call in one Rust module. Validate the fields you read, log unexpected shapes in the debug log, and show a clear French error instead of crashing.

## 1. Finding the client and credentials

Two known ways. Implement the first, and keep the second as a fallback.

1. **Process command line**: find the `LeagueClientUx.exe` process and read its arguments:
   - `--app-port=<port>`
   - `--remoting-auth-token=<token>`
2. **Lockfile**: `<League install dir>\lockfile`. The default install dir is `C:\Riot Games\League of Legends`. Content: `LeagueClient:<pid>:<port>:<password>:<protocol>`. It exists only while the client runs.

**From WSL2 (development)**: Windows processes are not visible, so only the lockfile works, at `/mnt/lol/lockfile`. The install dir must therefore be configurable.

As built (`src-tauri/src/lcu/credentials.rs`): on Windows the process arguments are read first, then the lockfile in `C:\Riot Games\League of Legends`; elsewhere (WSL) only `/mnt/lol/lockfile`. `LOL_HELPER_LEAGUE_DIR` overrides the folder and skips the process lookup (used by the fake client). The token never appears in logs (`Debug` hides it).

Auth: HTTP Basic with user `riot` and password = token.

TLS: the client presents a certificate for `127.0.0.1` and `localhost` (`CN=rclient`), signed by Riot's local authority "LoL Game Engineering Certificate Authority" (the same for every install, valid until 2043; the client sends it along). Never disable certificate checks.

As built (`src-tauri/src/lcu/client.rs`): that authority is embedded (`riotgames.pem`, taken from the client in December 2026) and is the only one trusted, by the `reqwest` client (`tls_certs_only`) and by the WebSocket's `native-tls` connector (`disable_built_in_roots`); host names are checked. No proxy, no redirects. Development builds also trust the fake client's certificate from `LOL_HELPER_LEAGUE_DIR`. `cargo test -- --ignored live` checks the connection against a running client. The Data Dragon client is a separate one with the system's certificates.

Poll for the client every few seconds while it is closed (as built: every 2 s). The port and token change at every client start. Requests time out after 5 s.

## 2. Real-time events (WebSocket, WAMP)

- Connect to `wss://127.0.0.1:<port>/` with the same Basic auth.
- Subscribe: send `[5, "OnJsonApiEvent_lol-champ-select_v1_session"]`. Also useful: `OnJsonApiEvent_lol-gameflow_v1_gameflow-phase`. `OnJsonApiEvent` alone subscribes to everything, which is good for discovery in dev, too noisy for production.
- Incoming events: `[8, "<topic>", { "uri": "...", "eventType": "Create" | "Update" | "Delete", "data": { ... } }]`.
- On connect, and after any reconnect, also **GET** the current state, since events only carry changes.
- As built (`src-tauri/src/lcu/mod.rs`): subscribe first, then GET the gameflow phase, `/riotclient/region-locale` (optional) and, during champion select, the session. Without any event for 15 s, the phase is read again: it detects a dead connection and catches a phase change whose event was missed.
- The two topics are not ordered. A session event may arrive just before the `ChampSelect` phase, or late, once the game is starting. When one comes outside champion select, the phase is read again and the event is ignored unless it really is champion select.
- After champion select, the draft screen follows the phase (`src/engine/stage.ts`): game running (`GameStart`, `InProgress`, `Reconnect`), over (`WaitingForStats`, `PreEndOfGame`, `EndOfGame`, `TerminatedInError`, or back to the lobby after a game), cancelled (back to the lobby or the queue without a game). A closed client changes nothing: it may be restarting during the game.
- Seen with the real client (custom games, 31 December 2026):
  - Start: `Matchmaking`, session `Create`, then a late `ReadyCheck` and `ChampSelect`, within 50 ms. The late phase clears the draft, so the session is read again whenever champion select is on and no draft is known.
  - Game: `GameStart`, `InProgress`, and the session `Delete` 50 ms after it.
  - Custom game quit by the user: `WaitingForStats`, `TerminatedInError`, `None` (the last two sent twice), then `Lobby`. No `EndOfGame`.
  - Champion select quit: `Lobby`, then the session `Delete`.
  - Not seen yet: the end of a normal game, the client closed during a game.

- Verified with the live client (December 2026): connection, subscription to the two topics above, and the initial GET. Code: `src-tauri/src/lcu/`.
- Champion select session: the fields used are read in `src-tauri/src/lcu/champ_select.rs`. Seen in a real custom game (`fixtures/champ-select-custom-solo.json`): `assignedPosition` was set (`top`) even in a custom game, and a locked pick shows as a completed `pick` action. Still to record from a real normal or ranked draft.
- `dev/mock-lcu.mjs` is a fake client that replays a draft (lockfile, HTTPS GETs, WebSocket events) for development. It also accepts the writes of SPEC §7 (rune pages, item sets, spells), prints them, and `--slots 2` simulates a full rune page inventory.
- Writes (phase 5) are in `src-tauri/src/lcu/push.rs`. They were confirmed with the live client in phase 5; the app does not rely on the bodies of the `PUT` answers, it reads the result back instead.

## 3. Endpoints we need

Every endpoint below marked "used" is called from `src-tauri/src/lcu/mod.rs` (reads) or `src-tauri/src/lcu/push.rs` (writes, and the reads they need). The app calls nothing else.

### State
| Method | Path | Used | Notes |
|---|---|---|---|
| GET | `/lol-gameflow/v1/gameflow-phase` | yes | String: `None`, `Lobby`, `Matchmaking`, `ReadyCheck`, `ChampSelect`, `GameStart`, `InProgress`, `EndOfGame`, … Read at connection, on the heartbeat and before each push. |
| GET | `/riotclient/region-locale` | yes | `{ "locale": "fr_FR", "region": "EUW", … }`. Only `locale` is read, at each connection, to start the interface in the client's language (phase 10). Optional: a failure only loses that hint. |
| GET | `/lol-summoner/v1/current-summoner` | yes | Only `summonerId` is read, for the item sets path, at push time. |

### Champion select
| Method | Path | Notes |
|---|---|---|
| GET | `/lol-champ-select/v1/session` | Full draft state, below. Read at connection, and again after a spells push to check it. |
| PATCH | `/lol-champ-select/v1/session/my-selection` | Body `{ "spell1Id": 12, "spell2Id": 4 }` sets summoner spells (D, F). Used only while the phase is `ChampSelect`. |

Session fields to use (as read by `champ_select.rs`; identity fields are never read, only masked in the journal):
- `localPlayerCellId`, `isCustomGame`, `queueId`, `hasSimultaneousPicks` (blind pick).
- `myTeam[]`: `cellId`, `championId` (0 = none), `championPickIntent` (hover), `assignedPosition` (`top`, `jungle`, `middle`, `bottom`, `utility`, or `""` in blind or custom), `spell1Id`, `spell2Id`. Also present: `summonerId`, `puuid`, names (**mask in logs**).
- `theirTeam[]`: `cellId`, `championId` (0 until revealed). No positions. In blind pick (`hasSimultaneousPicks: true`) enemies are never revealed during champion select: `championId` stays 0 until the game starts (seen with the real client, December 2026).
- `actions[][]`: `{ actorCellId, championId, type: "pick" | "ban", completed, isInProgress, isAllyAction }`. A more reliable source for locked picks and bans: a seat is locked when its pick action is completed (or when it has no pick action and shows a champion); bans come from completed ban actions, split by `isAllyAction`.
- `bans`: `{ myTeamBans[], theirTeamBans[] }`, used only when there are no ban actions.
- `timer`: `phase` and `adjustedTimeLeftInPhase` (display only).

Map `assignedPosition` to our lanes: `top` → top, `jungle` → jungle, `middle` → mid, `bottom` → bot, `utility` → support.

### Runes
| Method | Path | Used | Notes |
|---|---|---|---|
| GET | `/lol-perks/v1/pages` | yes | All pages: `id`, `name`, `isEditable`, `isDeletable`, `current`, … Only `id`, `name` and `isEditable` are read. |
| GET | `/lol-perks/v1/inventory` | yes | `ownedPageCount`: how many editable pages fit. Optional: when missing, the app tries to create the page. |
| POST | `/lol-perks/v1/pages` | yes | Create: `{ name, primaryStyleId, subStyleId, selectedPerkIds: [9 ids], current: true }`. If the answer has no `id`, the pages are read again to find "Grimoire". |
| PUT | `/lol-perks/v1/pages/{id}` | yes | Update our "Grimoire" page, or the page the user chose to replace (same body plus `id`). |
| PUT | `/lol-perks/v1/currentpage` | yes | Body: the page id. Makes it current. |
| GET | `/lol-perks/v1/currentpage` | yes | Read back after a push: the name must be "Grimoire" and the perks the ones sent. |
| DELETE | `/lol-perks/v1/pages/{id}` | **no** | Never called: a full inventory is handled by updating a page the user chose, in place. |
| GET | `/lol-perks/v1/perks` | **no** | All perks with ids. Not called by the app; useful by hand to verify rune and shard ids. |

`selectedPerkIds` order: keystone, 3 primary runes, 2 secondary runes, 3 shards (offense, flex, defense). A missing rune is sent as 0 (incomplete page, to be confirmed with the real client).

### Item sets
| Method | Path | Used | Notes |
|---|---|---|---|
| GET | `/lol-item-sets/v1/item-sets/{summonerId}/sets` | yes | `{ accountId, itemSets: [...], timestamp }`. Read before the PUT, and again after it to check. |
| PUT | `/lol-item-sets/v1/item-sets/{summonerId}/sets` | yes | Replaces the **whole** collection: always GET first, modify only our own sets, PUT everything back. |

Item set shape, as sent (`item_set_json` in `push.rs`; block titles follow the interface language, see SPEC §7):
```json
{
  "title": "Grimoire – Bruiser Trinity",
  "type": "custom", "map": "any", "mode": "any",
  "priority": false, "sortrank": 0, "startedFrom": "blank",
  "associatedChampions": [83],
  "associatedMaps": [11],
  "blocks": [
    { "type": "Départ", "items": [ { "id": "1055", "count": 1 }, { "id": "2003", "count": 1 } ],
      "showIfSummonerSpell": "", "hideIfSummonerSpell": "" },
    { "type": "Core",   "items": [ { "id": "3078", "count": 1 } ],
      "showIfSummonerSpell": "", "hideIfSummonerSpell": "" }
  ],
  "preferredItemSlots": [],
  "uid": "6772696d-6f69-7265-0000-<champion key, 12 hex digits>"
}
```
The `uid` is stable per champion, so the app keeps one set per champion. A set counts as ours when its title starts with `Grimoire – ` and its `associatedChampions` holds the champion key.

## 4. Discovery and debugging tips
- In dev, subscribe to all events and dump them to a file while the user does a custom game. This shows the exact payloads of their client version.
- Save sanitized payloads (names and PUUIDs masked) as fixtures in `fixtures/` for tests.
- Community resources: search for "LCU API" documentation and explorers (for example "Hextech Docs" or "LCU Explorer"). Treat them as hints and the live client as the truth.

## 5. Safety rules
- Talk to the client **only on 127.0.0.1**.
- Read freely, but **write** only for: rune page "Grimoire", item sets titled `Grimoire – …`, summoner spells, and only after the user clicks.
- No automation of picks, bans, accepting queues or in-game actions.
- No calls while the game is `InProgress`, except reading the gameflow phase.

As built: pushes are refused when the phase is `GameStart`, `InProgress`, `Reconnect` or `WaitingForStats` (`IN_GAME` in `push.rs`). While a game runs, the watcher only reads the phase (heartbeat) and receives events of the two subscribed topics. If the app connects during a game, it also makes its connection reads once (region locale, session: a 404 outside champion select). See also `docs/SECURITY.md`.
