# Audit before the first Store build

PLAN phase 14, December 2026, on `8ff968f`. Security: static review by a reviewer that did not
write the code. Performance and robustness: release build in WSL on a virtual display, with
copies of the user's data and the fake client. One figure comes from a Windows runner (below).

## Findings

"Seen" means reproduced in the running app; "read" means found in the code only.

| # | Level | Finding | Evidence | Status |
|---|---|---|---|---|
| 1 | Medium | A malformed full data copy (`{"format":"lol-helper-data"}`), or a data file with two rules sharing an id, stops the interface: tabs no longer change, so backups cannot be restored from the app. | Seen | Fixed: every entry checked at start, import and restore (`src/engine/userData.ts`); a failing screen no longer blocks the tabs |
| 2 | Medium | When `user-data.json` cannot be read, the welcome screen is shown and "Start" overwrites the file. The message sends the user to Settings, where the backup list is hidden without data. A read error other than "not found" also skips the backup. | Seen (screens), read (overwrite, backup) | Fixed: recovery screen with the backups; the unreadable file is kept; no replacement without a backup |
| 3 | Medium | Uninstalling the Store version deletes the data with the package, backups included: Windows keeps both inside the package folder. | Folder seen on the CI runner; deletion is Windows' documented behaviour, not tried | Told to the user: settings and both guides ask to export first |
| 4 | Low-medium | Saves are not flushed to disk before the rename (power cut), two running copies overwrite each other, and an edit made less than 0.4 s before closing is lost. | Read | Fixed: flush to disk, backups written the same way, single copy (Windows), save before closing. The single copy was checked by the Windows smoke test |
| 5 | Low-medium | The exported journal can hold the Windows user name (paths in download errors), the titles of the user's own item sets, and unmasked text from client refusals. | Read | Fixed: home folder and long numbers hidden, only Scrybe's own set recorded |
| 6 | Low | Pages in the "Sources" window can start a download or ask for permissions. | Read | Fixed in code, to try on Windows |
| 7 | Low | First launch without internet: "Loading game data…" stays, with no explanation. | Seen | Fixed: the welcome screen says the download failed and is tried again every minute |
| 8 | Low | Pack import accepts JavaScript built-in names (`constructor`) as a rule kind or condition. The import fails or stores an invalid rule; no code runs. | Read | Fixed: own names only, tag codes cut at 8 characters |
| 9 | Low | `SECURITY.md` sends reports to a private repository, and overstates the journal masking and the pack limits. | Read | Claims corrected. Contact chosen: the public GitHub repository, opened in phase 15 |
| 10 | Low | npm audit: 2 moderate, development tools only. | Seen | Fixed: `npm audit` finds nothing |

Hardening ideas: no build cache for release tags, pinned Rust version, tag equal to the package
version, stricter CSP (`object-src`, `base-uri`, `form-action`), a shorter core permission list,
a file dropped on the main window (to try on Windows), only GitHub's actions allowed.

Also from the review: after an item set write, the titles of the user's other sets are compared, not
only their count.

## End of game

Read in the code: a draft event arriving late, once the game was
starting, showed the draft as live again for the whole game; the screen said "champion select over"
whatever happened next. Now the client's phase decides (`src-tauri/src/lcu/mod.rs`, `src/engine/stage.ts`).
Replayed with the fake client (`--game`): full game and second draft, late event, cancelled select,
client restarted during the game, end of game event missed (found within 15 s).

Confirmed by the user with the real client on 31 December 2026: a custom game quit, a champion
select quit. The journal showed one more defect, now fixed and replayed: at the start of the first
champion select, a late `ReadyCheck` cleared the draft for 10 s (`catch_up` in `src-tauri/src/lcu/mod.rs`;
the fake client now sends the same order).

## Performance

| Measure | User's data (474 rules) | 5000 rules, 1000 sets |
|---|---|---|
| Start to first screen (includes the capture delay) | 1.5 to 1.8 s | 1.9 s |
| Processor, client closed | 0.1 % of one core | not measured |
| Processor, draft moving every 2 s | 28 % of one core | 32 % |
| Processor, draft still, timer running | 2.4 % of one core | 3.0 % |
| Memory (app and web view) | 305 MB idle, 416 MB in draft | 462 MB in draft |
| Computing the recommendations | 0.07 ms | 0.26 ms |
| Opening the Rules tab | not measured | 1.0 s |

On Windows (GitHub runner, `e17eff6`, client closed, search every 2 s): 0.31 % of one core, 33 MB
without the web view.

The display is drawn by the processor here (no graphics card), which inflates the draft figures.
The search for the client reads the lockfile in WSL, but lists every process on Windows: that one
has to be measured on the Windows runner. Nothing measured so far justifies an optimisation.

## Sound

Client connection and certificate, token never logged, writes to the client only on a click, no
page or pack can reach the app's commands, no path traversal, escaped texts, CI rights. Client
closed during a draft: the last composition stays, the status changes, nothing breaks.

## Still to check

On Windows: dropped files, downloads in the "Sources" window. With the real
client: end of a normal game, client closed during a game, a normal draft, Flash on D. Data moved from WSL to the
Store version. Full disk.
