# Microsoft Store listing

What to paste in Partner Center for each submission (PLAN phase 15). The user fills the form with
their own account. Screenshots are made from the starter pack and the demo draft, never from
someone's own rules; they stay out of the repository.

## Submission

`0.9.0` was sent for certification by the user on 31 December 2026.

| Page | Field | Value |
|---|---|---|
| Pricing and availability | Price | Free |
| | Visibility | Public audience, not discoverable, direct link only (chosen by the user: no list of Microsoft accounts to keep). Discoverable in phase 17 |
| | Markets | France first, or all |
| Properties | Category | Utilities & tools |
| | Does the app access, collect or transmit personal information? | Yes, as Partner Center presets it: it reads a local id and the draft, and transmits nothing |
| | Privacy policy | `https://github.com/Yithriagg/scrybe/blob/main/docs/PRIVACY.md` |
| | Website | `https://github.com/Yithriagg/scrybe` |
| | Support contact | `https://github.com/Yithriagg/scrybe/issues` |
| | Product declarations | Not tested for accessibility guidelines, no OneDrive backup (the privacy policy says data stays on the PC), clips allowed, other drives allowed, no pen input, no generative AI |
| | Minimum and recommended hardware, address and phone | Empty |
| Age ratings | Questionnaire | "All other app types": no violence, no purchases, no chat, no location, no shared content. It opens four third-party websites on a click |
| Packages | File, device families | The unsigned `.msix` built from the tag, Windows Desktop only |
| Submission options | Restricted capability `runFullTrust` | Text below |
| | Notes for certification | Text below |

### Why `runFullTrust`

> Scrybe is a desktop (Win32) application built with Tauri. It talks to the League of Legends client running on the same PC through that client's local interface (127.0.0.1), and finds it by reading the running processes and the client's lockfile. A sandboxed app cannot do this. It needs no administrator rights, installs no service or driver, and does not start with Windows.

### Notes for certification

> No account and no League of Legends installation is needed to test Scrybe.
> 1. Start the app with an internet connection (it downloads public game data on first start, about a minute).
> 2. On the welcome screen, tick the example rules and click "Start".
> 3. In "My pool", add Yorick.
> 4. In the "Draft" tab, click "Try a demo draft": the recommendations appear.
> The "Send to client" button is disabled in the demo, because it needs the League client. "Client closed" at the top right is normal.
> Scrybe is registered on the Riot Developer Portal (status: Approved).

## English listing

**Short description**

> Your draft coach for League of Legends. Scrybe reads champion select live and suggests a champion, spells, runes and a build, from your own rules.

**Description**

> Scrybe helps you during champion select in League of Legends. It reads the draft live from the client on your PC and applies your own rules: not statistics, but what you know about your champions.
>
> For each draft, Scrybe suggests which champion of your pool to play, your summoner spells, your runes, your build, and tips for the matchup. One button sends runes, items and spells to the client. Nothing is ever sent without your click.
>
> Start with the starter pack and its example rules, then write your own. You can also import a guide converted with the AI of your choice, and share your rules with friends.
>
> Scrybe works in champion select only: nothing during the game, no automatic pick or ban, no information hidden by the game. No account, no ads, no data collected. The code is open.
>
> Scrybe isn't endorsed by Riot Games and doesn't reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.

**Features**

- Live draft, with lanes guessed on the enemy side
- Champion, spells, runes and build suggested from your own rules
- Runes, item set and spells sent to the client in one click
- Matchup and team composition tips
- Starter pack, example rules and guide import
- Checks your builds and rune pages at each patch
- French and English, free, open source, no data collected

**Search terms**: draft, champion select, runes, build, coach, MOBA, companion

## French listing

**Description courte**

> Ton coach de draft pour League of Legends. Scrybe lit la sélection des champions en direct et te conseille champion, sorts, runes et build, d'après tes propres règles.

**Description**

> Scrybe t'aide pendant la sélection des champions de League of Legends. Il lit la draft en direct dans le client de ton PC et applique tes propres règles : pas des statistiques, mais ce que tu sais de tes champions.
>
> À chaque draft, Scrybe te propose le champion de ton pool à jouer, tes sorts, tes runes, ton build et des conseils pour le matchup. Un bouton envoie runes, objets et sorts dans le client. Rien n'est envoyé sans ton clic.
>
> Commence avec le pack de départ et ses règles d'exemple, puis écris les tiennes. Tu peux aussi importer un guide converti avec l'IA de ton choix, et partager tes règles avec tes amis.
>
> Scrybe sert seulement pendant la sélection des champions : rien pendant la partie, aucun pick ou ban automatique, aucune information cachée par le jeu. Pas de compte, pas de publicité, aucune donnée collectée. Le code est ouvert.
>
> Scrybe n'est pas approuvé par Riot Games et ne reflète pas les opinions de Riot Games ni de quiconque participant officiellement à la production ou à la gestion des propriétés de Riot Games. Riot Games et toutes les propriétés associées sont des marques commerciales ou déposées de Riot Games, Inc.

**Fonctionnalités**

- Draft en direct, avec les lanes adverses devinées
- Champion, sorts, runes et build proposés d'après tes propres règles
- Runes, set d'objets et sorts envoyés au client en un clic
- Conseils de matchup et de composition d'équipe
- Pack de départ, règles d'exemple et import de guides
- Contrôle de tes builds et pages de runes à chaque patch
- Français et anglais, gratuit, code ouvert, aucune donnée collectée

**Termes de recherche** : draft, sélection des champions, runes, build, coach, MOBA, compagnon
