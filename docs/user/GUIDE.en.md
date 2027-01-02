# Scrybe user guide

_Version française : [GUIDE.fr.md](GUIDE.fr.md)._

Scrybe, your draft coach, helps you during champion select. It reads the draft from the League client, applies **your own rules** and suggests the champion to play, summoner spells, runes, a build and tips. One button then sends runes, items and spells to the client.

> This guide is also in the app, in the **Help** tab, with a search.

## Installing Scrybe

Scrybe is still in development. Once published, it will be available from the **Microsoft Store**.

- **You need**: Windows 11, and the League of Legends client installed on the same PC. Scrybe is tested on the EUW server.
- **Installing**: in the Microsoft Store, search for "Scrybe" and click Install. The Store checks and signs the package, so Windows can run it without a warning.
- **Updates**: they will come through the Store. Your data stays on your PC from one version to the next.

Scrybe needs no account, no password and no Riot key.

## Getting started

### First launch
The app offers two ways to start:

- **the starter pack** ("Start with the starter pack"): the tags, the lanes and tags of 173 champions, and general rules that work for every champion (spells per lane, items against heavy AP…). You can add example rules (Dr. Mundo, Gnar, Nasus, Yorick). Your pool is empty: you add the champions you play;
- **a file** ("Or import a file"): a guide or pack in Scrybe format, a full copy of your data, or the export of the "Grimoire" prototype.

Before saving an import, the app shows you a report: what is imported and the names it didn't recognize. For the prototype export, it also lists the texts that mention items or runes in English: you tick the ones to switch to French.

### The getting started list
Then five steps show on the Draft tab: connect the League client, add the champions you play, check their lanes and tags, choose the Flash key, try a draft. Each step can be skipped. You find the list again in the **Help** tab or in **Settings** ("Show getting started again").

### The demo
With no game going on, "Try a demo draft" (Draft tab) shows a recorded draft with your pool and your rules. Nothing is sent to the client. "Leave the demo" closes it; a real champion select replaces it.

After champion select, the draft and your tips stay on screen during the game. Once the game is over, or the select is cancelled, "Close this draft" clears the screen; the next champion select replaces it anyway.

### Guided tours and the small ?
- The **?** at the top of the app ("Tour of this screen") explains the open screen step by step. The left and right arrow keys move between steps, Escape closes the tour. The Help tab also offers a tour of each screen.
- The **small ?** next to a concept (mastery, tags, priority, "Provisional", "To check"…) open a short explanation.

## The basics

### Tags
Each champion has **tags** that describe it: damage type (AD, AP, Hybrid), class (Tank, Bruiser, Assassin…), role in fights (Frontline, Engage, Peel, Heavy CC…) and profile (Healing / sustain, Shields, Ranged, Strong early…). Rule conditions test these tags.

Each champion also has its **lanes, in order of preference**. When the client doesn't say who goes where, Scrybe guesses lanes starting from each champion's first one.

### Rules
A rule is: **conditions** (all must be true) **and an effect**.

The possible conditions:
- My champion has the tag…
- My lane is…
- Lane opponent is… / has the tag… / doesn't have the tag…
- Enemy team includes…
- Number of enemies with the tag… / Number of allies (not me) with the tag… (≥, ≤ or = a number)
- Enemy damage share (%) / Ally damage share, not me (%), AD or AP

The possible effects: **Summoner spells**, **Runes** (one of your pages), **Build** (one of your builds), **Item / adjustment**, **Tip**, **Pick choice** (a bonus or penalty to the ranking of a champion in your pool).

A rule is tied to one champion, or to "All champions": it is then a **general rule**, used whatever you pick.

### How Scrybe chooses
- For **summoner spells, runes and the build**, a single rule wins: the one with the **highest priority**. On a tie, your champion's rule comes before general rules, then the one with **the most conditions** (the most precise). The others are offered under "Also possible".
- **Items and tips** add up: every one that applies is shown, from highest priority to lowest. If a rule holds real items, they are also added to the build (see "Extra items for this draft").
- **Pick choices** add up too: each bonus or penalty that applies changes the champion's score.
- A rule **with no condition** always applies: it is your default choice.
- Each recommendation shows **the rule that triggered it**, so you understand why.

### Rune pages and builds
You create them once, with a description and a game plan, then your rules pick them depending on the draft. The same page can be used by several rules. A page or build that no rule uses is never suggested.

### Your pool and pick suggestions
Your pool holds the champions you play, with your mastery: **Main** (+3), **Comfortable** (+1.5), **Backup** (0).
During the draft, each champion in your pool gets a score. It depends on your mastery, your lane (a penalty if it isn't the champion's main lane), what your team lacks (frontline, engage, AD/AP balance) and your "Pick choice" rules.

## The Draft screen

### During a game
1. Start Scrybe and the client, in any order: Scrybe finds the client by itself. The connection status shows at the top.
2. In champion select, the draft fills itself in: bans, picks, intents, and the phase timer between the two teams.
3. **Check the enemy lanes**, then look at "Which champion to play?" and "Team analysis".
4. Once your champion is picked (or hovered), read the **Recommendations**, then click **"Send to client"**.

### The board and lanes
Your team's lanes come from the client. The enemy lanes are **guessed**, from each champion's lane order. In some modes, both are guessed.

- To fix them, **drag a champion** to another lane, or click one champion then the other. Possible slots are dashed, and the slot you aim at says "Swap with…" before you let go. Escape cancels a swap in progress.
- Once every enemy is known, Scrybe asks whether **your lane opponent** is the right one. If not, click the right champion in the question: the lanes are swapped.
- "Reset my team" and "Reset enemy lanes" go back to the original lanes.
- Your slot has the "★ You" badge.

### Blind pick
In blind pick, the client shows the enemies only on the loading screen: the "Enemy team" column stays "Unknown".

- Click an "Enemy team" slot to set an **assumed opponent**: the one you fear, or meet often. Rules take it into account.
- It is marked "assumed", it is forgotten at the next champion select, and it is never sent to the client.
- "Clear assumed opponents" removes them all.

### Suggested bans
Until someone has picked, Scrybe lists up to five lane opponents to ban, hardest first, from your "Pick choice" rules.

- If you declared or hovered a champion, the bans are for that one. Otherwise they are for your whole pool, and your main champions count more.
- Champions already banned, or wanted by an ally, are left out.
- You ban in the client yourself. The card doesn't show in blind pick, nor without matchup rules.

### Which champion to play?
The champions in your pool, ranked by score. Each line says why: mastery, lane, what your team lacks, and the "Pick choice" rules that apply.

A champion that is banned, or already picked by your team or the enemy, stays in the list with its score, but small and grey. The best choice still available is highlighted.

**Team analysis** shows, for each team, the share of AD and AP damage and warnings: no frontline, lots of CC, several healing sources, two or more assassins…

### Recommendations
They show as soon as your champion is picked or hovered: summoner spells, rune page, build, then "Items and adjustments" and "Game plan".

- The build's **skill max order** shows in large, under the summoner spells.
- **"Extra items for this draft"**, under the build, adds the items of your "Item / adjustment" rules that apply: several healers, lots of CC, too much AP… The build itself doesn't change. There are three reasons at most: first those about the team comps, and your champion's rules before general rules. A faded item is already in your build.
- **"Why?"** shows the rule that applied, its conditions, its text and the description of the page or build.
- **"Also possible"** lists the other rules that apply. Clicking one replaces the rules' choice on screen, and it is the one that will be sent. "↺ Rules' choice" goes back.
- **"Provisional"**: the draft isn't finished (your champion isn't locked in, allies or enemies are missing). Results can still change. Matchup rules wait until your lane opponent is known.
- **"To check"**: the page or build has a note of doubt, left by you, by an imported guide or by a patch check. The note is under "Why?".
- If no rule applies, Scrybe suggests adding a rule with no condition for your champion.

### Sending to the client
Click **"Send to client"**, or press **Ctrl + Enter** (except while you are typing). The button shows "Sent ✓" when everything went through.

- Scrybe updates its "Grimoire" rune page, its "Grimoire – …" item set for that champion, and your spells. It touches nothing else.
- In the shop, "Extra items for this draft" each get their own block, named after the rule, just before the situational items.
- The **"Send"** button of each block applies only that part (spells, runes or build).
- If the recommendations change after you send them (a new lane opponent, for example), Scrybe tells you, and **"Send again"** updates what changed.
- If the rune page is incomplete, Scrybe still sends it and tells you how many runes are missing: **finish it in the client before champion select ends**.
- Flash goes on the key chosen in the settings (F by default).
- If all your rune pages are used, Scrybe asks you which one to replace: only that one is renamed "Grimoire".
- Spells can only be changed during champion select. Nothing is sent during a game, nor during the demo.

### Compare with the web
The **"Compare with the web"** card opens U.GG, OP.GG, Lolalytics and OneTricks on your champion, your role and your opponent, in a "Sources" window to place beside the app. Each click reuses the same window.

- The role used is the one in the draft, even if a champion is not in its usual role (Lee Sin top, for example). A warning then tells you that the matchup statistics are rare and less reliable.
- These sites show their cookie banners the first time: the choice is yours. The window remembers it.
- Scrybe doesn't read these pages: it only opens them for you.

## My pool
The champions you play. Scrybe suggests picks only among them.

- Add a champion by name, with your mastery; change it or remove the champion at any time.
- Each line shows how many rules of its own the champion has.
- For a bonus or penalty depending on the matchup or the comp, create a "Pick choice" rule.

## Champions & tags
- **Lanes**: open a champion and click its lanes in the order it plays them most. The first one is the most likely.
- **Tags**: tick the ones that describe it.
- "Restore defaults" undoes your changes on a champion.
- **Manage tags**: add, rename or delete tags. The code is used in rules, the label is what you see. Renaming a code also changes it in champions and rules. The AD, AP and Hybrid tags are used to compute the damage share.
- Search by name, or filter by tag.

## Rules

### The list
- Filter by champion (or "General rules") and by effect, or search the names and texts.
- A rule that applies to the current draft is **outlined**.
- Each rule can be edited, duplicated or deleted.

### Items mentioned in your texts
If some "Item / adjustment" rules mention items without holding them, a banner offers **"Choose the items"**. Scrybe finds the items in the texts and ticks the ones that are advised; read the list again, especially general rules, which count for all your champions. Nothing changes before "Save these choices". A rule you have already reviewed is not offered again.

### The rule editor
"New rule" opens the editor:

- **Name**: short and clear, for example "Duel against a juggernaut".
- **My champion**: the champion concerned, or "All champions" for a general rule. For a pick choice, it is the pool champion being scored.
- **Priority (higher wins)**.
- **Conditions (all must be true)**: "Add condition", then choose its type and values (lane, tag, champions, comparison and number).
- **Effect**: depending on the effect, choose the two spells, the rune page or build to use, or the bonus (for example 2 or -3).
- **Items to add to the build** ("Item / adjustment" effect): those shown under the build and sent to the client when the rule applies.
- **Text**: the explanation, item or tip to show.

A line at the bottom tells you whether the rule applies to the current draft while you edit it. Handy with the demo.

## Runes & builds
The library of your rune pages and builds. Each one shows its champion and how many rules use it. Filter by champion, by type, or with "To check".

### The rune editor
It looks like the client's: primary path (keystone and three runes), secondary path (two runes on different rows) and shards. An incomplete page is kept. You can still send it and finish it in the client, unless a path or the keystone is missing.

### The build editor
Four item lists: Starting, Core (in order), Boots and Situational, with autocomplete and icons. You can reorder items. An unrecognized item is kept as text, but isn't sent to the client. Add the skill order (for example Q > E > W) and a description: game plan, power spikes.

### "To check" and "To redo"
- **To check**: an imported guide or a new patch left a note. Read it, fix what's needed, then "Mark as checked".
- **To redo**: a set in the prototype's old text format. "Redo with the editor" keeps its name and description.

## Settings

### Preferences
- **Langue / Language**: Français or English. See the question "Changing the language".
- **Flash key**: D or F.
- "Show getting started again" reopens the getting started list.

### Guides and packs
Import a guide, remove an imported pack, share your rules. See the sections "Importing a guide" and "Sharing packs".

### My data
- "Export a copy" saves all your data in your Downloads folder. Scrybe reminds you a week after installing, then a month after each copy if your data has changed. "Later" puts it off for a week, "Don't remind me again" stops the reminders.
- "View backups" lists the automatic backups, with their reason (start, before an import, before a patch…). "Restore" replaces your data, after confirmation and a new backup.
- "Start over…" reopens the first launch screen. What you choose there replaces all your data, after a backup.

### Game data
Champion, item, rune and spell names and icons come from Riot Data Dragon and are kept on your computer. The version and its status show here; "Refresh" checks again.

### Debug log
The log holds what Scrybe received from the client. "Export log" saves it in your Downloads folder. Player names and IDs are masked in it.

### About
The app's name and version. Give this version when you report a problem. "See what's new" reopens the list of changes, shown once after each update.

## Help
The Help tab gathers the getting started list, the guided tours of each screen, this guide with a search, and the "Export log" button ("Something wrong?").

## Writing good rules

### The method
- Start with a **default rule**, with no condition, for each effect (spells, runes, build). Then add the special cases.
- One rule = **one situation**. Two precise conditions beat a catch-all rule.
- Put the reason in the **Text**: it shows during the draft.
- Test with the demo or a custom game: the line "This rule applies to the current draft." and the outline in the list tell you right away.

### Which priority to choose
A simple scale, the one the starter pack uses:

- **0 or 1**: default choices (spells per lane, usual runes and build).
- **2 or 3**: adapting to the comp or the opponent's profile.
- **4 or 5**: a precise case that must beat everything else (a named matchup).

Careful: a general rule with a higher priority beats your champion's rule. Example from the starter pack: "Top against an all-in duelist" (priority 5) beats "Nasus top" (priority 4). If you want your champion's rule to win, give it at least the same priority.

### Recipe 1: a champion's default rune page
- **Situation**: you play Nasus and always want your usual page.
- **Conditions**: none.
- **Effect**: Runes, your "Grasp – standard" page.
- **Priority**: 1. Do the same for the build, and add a Tip with no condition for your game plan.

### Recipe 2: against a ranged lane opponent
- **Situation**: in lane against a ranged champion, you get poked.
- **Conditions**: "Lane opponent has the tag…" Ranged.
- **Effect**: Runes, a more defensive page, to survive and farm.
- **Priority**: 4, to beat your default page. In blind pick, assume an opponent to see it.

### Recipe 3: lots of AD on the enemy team, an armor item
- **Situation**: the enemy team deals almost only physical damage.
- **Conditions**: "Enemy damage share (%)", AD, ≥ 70. My champion: "All champions".
- **Effect**: Item / adjustment, "Plated Steelcaps and an early armor item". Items to add: Plated Steelcaps.
- **Priority**: 2. Items add up: no conflict with the AP rule.

### Recipe 4: lots of CC, tenacity
- **Situation**: three or more heavy crowd controls on the enemy team.
- **Conditions**: "Number of enemies with the tag…" Heavy CC, ≥ 3.
- **Effect**: Item / adjustment, "Mercury's Treads for the tenacity". Items to add: Mercury's Treads.
- **Priority**: 2. Bot lane variant: a Summoner spells effect with Cleanse, and the condition "My lane is…" Bot.

### Recipe 5: spells against an all-in duelist
- **Situation**: top lane against Tryndamere, Fiora, Jax, Riven, Irelia…
- **Conditions**: "My lane is…" Top, and "Lane opponent is…" with the list of duelists.
- **Effect**: Summoner spells, Flash and Exhaust. Text: "Keep Exhaust for his all-in".
- **Priority**: 5, above the default spells (0) and other adjustments (2 or 3).

### Recipe 6: default spells for each lane
- **Situation**: with no other rule, spells that suit your lane.
- **Conditions**: "My lane is…" Top (one rule per lane).
- **Effect**: Summoner spells, Flash and Teleport.
- **Priority**: 0, so that everything else comes first.

### Recipe 7: a pick when your team lacks frontline
- **Situation**: your allies have no frontline and you want your tanks to rank higher.
- **Conditions**: "My champion has the tag…" Frontline, and "Number of allies (not me) with the tag…" Frontline, = 0. My champion: "All champions".
- **Effect**: Pick choice, bonus 1.
- **Priority**: doesn't matter, bonuses add up. Scrybe already gives +2 to a champion that brings the missing frontline: this rule strengthens that choice.

### Recipe 8: avoiding a bad matchup
- **Situation**: Nasus suffers against a ranged top laner.
- **Conditions**: "Lane opponent has the tag…" Ranged, for Nasus.
- **Effect**: Pick choice, bonus -2. Text: "Gets poked and can't stack his Q".
- **Priority**: 1. The penalty shows in the ranking, with your text.

### Recipe 9: a build when frontline is already there
- **Situation**: your team already has two frontliners, so you can play more aggressively.
- **Conditions**: "Number of allies (not me) with the tag…" Frontline, ≥ 2.
- **Effect**: Build, your damage and split-push build.
- **Priority**: 3, above the default build.

### Recipe 10: a game plan against a split-pusher
- **Situation**: an enemy will push a lane alone while their team waits.
- **Conditions**: "Number of enemies with the tag…" Split-push, ≥ 1.
- **Effect**: Tip, for example "Don't follow him alone: force an objective on the other side of the map".
- **Priority**: 2. Tips show from highest to lowest priority under "Game plan".

## Importing a guide
A guide found elsewhere (PDF, website, video, notes) can become a pack of rules.

1. **Convert it outside the app**, with the AI of your choice. Help tab → "Convert a guide with an AI": "Copy the text for the AI" copies the request, the format and an example. Paste it into the AI with the guide, then save its answer in a `.json` file.
2. **Read the file through**, at least the points marked to check.
3. **Import it**: Settings → Guides and packs → Import, then "Choose a file…".

Before saving, the app checks everything and shows you a preview per champion: rules, pages, builds, and your current rules. For each champion, tick "replace my rules" or let the pack's rules add to yours. Skipped items and points to check are listed. Nothing is saved before you confirm, and a backup is made just before.

After the import, doubtful pages and builds are marked "To check". A pack holds only data: no code, and the app follows no link.

## Sharing packs

### Export my rules
Settings → Guides and packs → "Export my rules…". Give a title and pick champions (or the general rules): their rules, pages and builds are saved in your Downloads folder, in the same format as guides. Your pool and settings are not included.

Don't share an author's guide without their permission.

### Imported packs
- Each imported pack shows with its author, contents and date. It can be exported again.
- **Removing** a pack deletes its rules, pages and builds, after confirmation and a backup.
- The ones you **edited** or **duplicated** have become yours: they stay.
- Added tags and champions stay too. The rules you replaced at import don't come back: restore the "before an import" backup to get them back.
- Importing a pack again replaces it, including the changes you made to it.

## Privacy and the client

### What stays on your PC
- Everything is local: no account, no Scrybe server, no usage statistics sent.
- Your data, backups and the log are in the app's folder, on your computer.
- **Uninstalling Scrybe deletes your data and its backups.** Export a copy first (Settings → My data → "Export a copy"): it goes to your downloads and can be imported later.

### What Scrybe reads
- The draft, from the League client, on your PC (the client's local API, with no password to give).
- The client's language, to choose the starting language.

### What Scrybe changes in the client
Only when you click a send button, never by itself:

- its **"Grimoire"** rune page, created or reused, then selected;
- its **"Grimoire – …"** item sets, one per champion;
- your two **summoner spells**, during champion select only.

It doesn't change or delete any other rune page or item set. If there is no room for the "Grimoire" page, it asks you which one to replace. Nothing happens during the game itself.

### Internet
- Game data (names, icons) comes from Riot Data Dragon, downloaded at start and at each new patch.
- The comparison sites open only when you click, in the "Sources" window.
- The log masks summoner names and player IDs.

## Questions and answers

### The client isn't found
The connection status, at the top of the app, tells you where Scrybe stands:
- **Client closed**: League isn't started, or not logged in yet. Start it and log in. The order doesn't matter: Scrybe checks every two seconds.
- **Connecting to the client…**: the client is starting, wait a few seconds.
- **Client connected · …**: all good; the rest says where you are (in a lobby, champion select…).
- **The client isn't responding as expected**: restart the client. If it goes on, export the log.

### Nothing shows in champion select
Check the connection status. If the draft shows but not the recommendations, pick or hover your champion. Even outside your pool, it gets recommendations from your general rules and its own rules. With no data, the Draft tab first asks you to import some.

### The guessed lanes are wrong
Drag the champion to the right lane. If a champion is often misplaced, change the order of its lanes in "Champions & tags".

### I'm playing blind pick
Enemies stay unknown until the loading screen. Click an "Enemy team" slot to assume your lane opponent: your matchup rules then apply.

### Scrybe asks which page to replace
All your rune pages are used. Choose the one that will become "Grimoire": it is renamed and its content replaced. The others don't move. Next time, Scrybe reuses that page.

### Sending failed
The message says which part didn't go through and why:
- "The League client is not open": start it, then try again.
- "A game is in progress": nothing is sent during a game.
- Spells: they can only be changed in champion select.
- "Incomplete rune page" or unrecognized items: finish the page or build in "Runes & builds".
- For the rest (client unreachable, request refused), try again; if it goes on, export the log.

### Game data doesn't download
Without an internet connection, Scrybe can't download the game data the first time: it tries again every minute. After that, it keeps the latest version on your computer and works offline. "Refresh", in Settings → Game data, checks again.

### A banner mentions a new patch
Scrybe checks for a new patch at start, then every 4 hours. It then downloads the new data and checks your builds and rune pages. The banner tells you:
- which builds or pages are marked "To check", and why (item removed, rune moved…). Find them in "Runes & builds" with the "To check" filter;
- which items in your builds changed name or price;
- the **new champions**, with lanes and tags suggested from Riot's data. "Review and add" lets you confirm them.

### Restoring a backup
Settings → My data → "View backups", then "Restore" on the right date, and confirm. A backup is made at each start and before each risky operation (import, restore, removing a pack, new patch). The last 30 are kept.

### "Your data cannot be read"
The file is damaged, or locked by another program. Nothing is deleted. Restart Scrybe; if the message comes back, restore a backup from the list shown. The unreadable file is kept among the backups. If only a few entries are unreadable, they are left out and a message says how many.

### Starting over
Settings → My data → "Start over…". Choose the starter pack or a file: everything is replaced, after a backup. To only add a guide, use Guides and packs instead.

### Reporting a problem
Export the log: Help tab ("Something wrong?") or Settings → Debug log. The file is saved in your Downloads folder, with names and IDs masked. Attach it to your description, with the app version (Settings → About).

### Changing the language
Scrybe starts in the language of your League client (French or English). Change it in Settings → Preferences → Langue / Language. Champion, item, rune and spell names follow. Your own tags, rules and texts stay in the language you wrote them in.

### My data from before the new name
Scrybe used to be called lol_helper. At Scrybe's first launch, your data is copied over automatically, and the old folder is left as it is.

## Keyboard shortcuts
- **Ctrl + 1 to 7**: open the tabs, in order (Draft, My pool, Champions & tags, Rules, Runes & builds, Settings, Help).
- **Ctrl + Enter**: in the draft, send runes, item set and spells to the client.
- **Left and right arrows**: previous or next step of a guided tour.
- **Escape**: close an open window or a tour, or cancel a lane swap in progress.
