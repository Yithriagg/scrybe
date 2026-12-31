# Scrybe

**Scrybe, your draft coach.** A personal Windows desktop companion for League of Legends (EUW). During champion select it reads the live draft from the local League client, applies **your own hand-written rules** (not internet stats) and recommends a champion from your pool, summoner spells, a rune page, an item build, situational items and game-plan tips. One button pushes the rune page, item set and spells into the client. U.GG, OP.GG, Lolalytics and OneTricks pages for the current matchup open side by side in a separate window; the app never reads them.

Built with Tauri 2 (Rust) and Svelte 5 + TypeScript. Interface in French and English. In the code, `lol_helper` is the project's earlier working name.

## Status

- The app works: live draft, recommendations, sending to the client, patch checks, guide import, French and English, help in the app. See [the plan](docs/PLAN.md).
- The first Microsoft Store version is being prepared (phases 15 and 16). There is no public build to install yet.

No screenshots yet.

## Documentation

| For | Document |
|---|---|
| Players | User guide: [French](docs/user/GUIDE.fr.md), [English](docs/user/GUIDE.en.md) |
| Guide and pack authors | Import format, JSON Schema and AI conversion prompt: [docs/import/](docs/import/README.en.md) ([français](docs/import/README.md)) |
| Developers | [docs/dev/](docs/dev/README.md): architecture, setup, testing, conventions, extending, release |
| Everyone | [Privacy policy](docs/PRIVACY.md) ([français](docs/PRIVACY.fr.md)): nothing is collected |
| Reference | [Functional spec](docs/SPEC.md) · [League client API](docs/LCU.md) · [Security model](docs/SECURITY.md) · [Decision log](docs/DECISIONS.md) · [Plan](docs/PLAN.md) |

## Quick start for developers

Development happens in WSL2 only (Ubuntu-24.04), never directly on Windows. Full setup: [docs/dev/SETUP.md](docs/dev/SETUP.md).

From PowerShell:

```powershell
wsl -d Ubuntu-24.04 --cd /home/dev/code/lol_helper -- bash -lc "npm install && npm run tauri dev"
```

The window opens on the Windows desktop through WSLg. With the League client running on Windows, the app connects to it on `127.0.0.1`.

Without the game, a fake client replays a champion select:

```bash
LOL_HELPER_LEAGUE_DIR=~/fake-lol node dev/mock-lcu.mjs      # terminal 1
LOL_HELPER_LEAGUE_DIR=~/fake-lol npm run tauri dev          # terminal 2
```

Checks before a commit: `npm run lint`, `npm run check`, `npm test`, and in `src-tauri/`: `cargo fmt`, `cargo clippy --all-targets`, `cargo test`. See [docs/dev/TESTING.md](docs/dev/TESTING.md).

## Questions, problems, ideas

Open an issue, in French or English. For a security problem, use the private form of the Security tab instead (see [docs/SECURITY.md](docs/SECURITY.md)).

## Legal

The code is under the [MIT license](LICENSE). Game names, images and data belong to Riot Games and are not covered by it.

Scrybe isn’t endorsed by Riot Games and doesn’t reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
