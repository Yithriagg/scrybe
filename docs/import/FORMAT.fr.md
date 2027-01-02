# Format d'import Scrybe (`lol-helper-pack`, version 1)

_English version: [FORMAT.en.md](FORMAT.en.md)._

Ce document décrit le fichier qu'une IA (ou une personne) doit produire pour importer un guide dans Scrybe. Il est écrit pour être donné tel quel à une IA. Le schéma [`pack.schema.json`](pack.schema.json) dit la même chose sous une forme vérifiable.

## 1. Comment l'application utilise un pack

- Pendant la sélection des champions, l'application connaît : **mon champion**, **ma lane**, **l'adversaire de ma lane**, les **4 alliés** et les **5 ennemis**, avec leurs **tags** (Tank, Mage, Poke…).
- Une **règle** dit : « pour tel champion, quand telles conditions sont vraies, recommande ceci ».
- Pour chaque type de recommandation (runes, build, sorts), **la règle applicable de plus haute priorité gagne**. À priorité égale, une règle d'un champion passe avant une règle générale, puis celle qui a le plus de conditions. Les autres règles applicables sont proposées comme alternatives.
- Les règles `item` et `tip` s'affichent toutes quand elles s'appliquent.
- Les règles `pick` ajoutent un bonus (ou un malus) au score d'un champion dans « Quel champion jouer ? ».
- Ce que l'application **ne connaît pas** : l'avance ou le retard, les objets et sorts adverses, le temps de jeu. Ces conseils deviennent des règles `tip` (sans condition, ou avec les conditions de draft qui s'en approchent).

## 2. Structure du fichier

Un seul objet JSON, encodé en UTF-8 :

```json
{
  "format": "lol-helper-pack",
  "version": 1,
  "id": "nasus-guide-exemple",
  "title": "Guide Nasus (exemple)",
  "author": "Nom de l'auteur du guide",
  "source": "Titre ou adresse du guide d'origine",
  "description": "Ce que contient le pack, en une ou deux phrases.",
  "patch": "16.24",
  "language": "fr",
  "tags": [],
  "champions": {},
  "runePages": [],
  "builds": [],
  "rules": []
}
```

| Champ | Obligatoire | Contenu |
|---|---|---|
| `format` | oui | toujours `"lol-helper-pack"` |
| `version` | oui | toujours `1` |
| `id` | oui | identifiant stable du pack : minuscules, chiffres et tirets (`"nasus-guide-exemple"`). Réimporter un pack du même `id` **remplace** l'import précédent. |
| `title` | oui | titre affiché |
| `author`, `source`, `description`, `patch` | non | auteur du guide, origine, résumé, patch du guide |
| `language` | non | langue des textes du pack : `"fr"` ou `"en"` |
| `tags` | non | nouveaux tags utilisés par le pack (voir §4) |
| `champions` | non | lanes et tags proposés pour des champions (voir §5) |
| `runePages`, `builds` | non | pages de runes et builds (§6, §7) |
| `rules` | non | les règles (§8) |

## 3. Noms et identifiants

Partout où un champion, un objet, une rune, un arbre de runes ou un sort est attendu, on peut écrire **son nom officiel en français ou en anglais**, ou son **identifiant Riot** (nombre). L'application fait la correspondance avec les données officielles de Riot et signale ce qu'elle ne reconnaît pas.

- Champions : `"Lee Sin"`, `"Wukong"`, `"Dr. Mundo"`… `"*"` veut dire **tous les champions** (règle ou page générale).
- Objets : `"Couperet noir"` ou `"Black Cleaver"` ou `3071`.
- Arbres : `"Précision"`/`"Precision"`, `"Domination"`, `"Sorcellerie"`/`"Sorcery"`, `"Volonté"`/`"Resolve"`, `"Inspiration"`.
- Fragments : `"Force adaptative"`/`"Adaptive Force"`, `"Vitesse d'attaque"`/`"Attack Speed"`, `"Accélération de compétence"`/`"Ability Haste"`, `"Vitesse de déplacement"`/`"Move Speed"`, `"PV croissants"`/`"Health Scaling"`, `"PV"`/`"Health"`, `"Ténacité et résistance aux ralentissements"`/`"Tenacity and Slow Resist"`.
- Sorts : `"Saut éclair"`/`"Flash"`, `"Téléportation"`/`"Teleport"`, `"Embrasement"`/`"Ignite"`, `"Fantôme"`/`"Ghost"`, `"Fatigue"`/`"Exhaust"`, `"Soins"`/`"Heal"`, `"Barrière"`/`"Barrier"`, `"Purge"`/`"Cleanse"`, `"Châtiment"`/`"Smite"`.

N'invente pas de nom : si le guide cite un objet que tu ne reconnais pas, écris-le tel quel. Il sera gardé en texte et signalé.

## 4. Tags

Les tags décrivent les champions. Ceux qui existent déjà (codes à utiliser dans les conditions) :

| Groupe | Codes |
|---|---|
| Dégâts | `AD`, `AP`, `HY` (hybride) |
| Classe | `TK` tank, `BR` bruiser, `JG` juggernaut, `AS` assassin, `MG` mage, `CA` carry, `EN` enchanteur |
| Rôle | `FL` frontline, `EG` engage, `PE` peel, `CC` CC lourd, `PK` poke, `SP` split-push |
| Profil | `HL` soins / sustain, `SH` boucliers, `RG` distance, `MB` mobile, `ET` fort en early, `LT` scaling late, `TP` tank PV, `AA` auto-attaques |

Utilise ces codes autant que possible. Si le guide raisonne avec une catégorie qui n'existe pas, ajoute-la dans `tags` :

```json
"tags": [{ "code": "DU", "label": "Duelliste", "group": "Profil" }]
```

et donne ce tag aux champions concernés dans `champions` (§5). Un code : 1 à 8 lettres ou chiffres.

## 5. Champions (facultatif)

```json
"champions": {
  "Fiora": { "lanes": ["top"], "tags": ["AD", "BR", "DU", "MB"] }
}
```

- `lanes` : parmi `top`, `jungle`, `mid`, `bot`, `support`, la plus jouée en premier.
- Ces valeurs ne servent **que pour les champions que l'utilisateur n'a pas encore** : elles ne remplacent jamais les siennes.

## 6. Pages de runes

```json
{
  "id": "poigne-defaut",
  "champion": "Nasus",
  "name": "Poigne – défaut",
  "description": "Pourquoi cette page, en une ou deux phrases.",
  "primaryTree": "Volonté",
  "keystone": "Poigne de l'immortel",
  "primaryRunes": ["Démolition", "Second souffle", "Surcroissance"],
  "secondaryTree": "Précision",
  "secondaryRunes": ["Triomphe", "Légende : alacrité"],
  "shards": ["Accélération de compétence", "PV croissants", "PV"],
  "source": "p. 12",
  "review": "Le guide hésite entre Surcroissance et Revitalisation."
}
```

- `id` : identifiant unique dans le pack (lettres, chiffres, `-`, `_`, `.`).
- `primaryRunes` : **3** runes, une par ligne de l'arbre principal, dans l'ordre des lignes.
- `secondaryRunes` : **2** runes de l'arbre secondaire, sur **deux lignes différentes**.
- `shards` : **3** fragments, dans l'ordre des lignes : offensive (force adaptative, vitesse d'attaque, accélération), flexible (force adaptative, vitesse de déplacement, PV croissants), défensive (PV, ténacité, PV croissants).
- `review` (facultatif) : ce que l'utilisateur doit vérifier. La page est alors marquée « À vérifier ».
- Si le guide ne donne pas toutes les runes, écris celles qu'il donne : la page est importée, marquée « À vérifier », et l'utilisateur la complète avant de l'envoyer au client.

## 7. Builds

```json
{
  "id": "tank-defaut",
  "champion": "Nasus",
  "name": "Tank – défaut",
  "description": "Quand le prendre.",
  "skillOrder": "Q > E > W",
  "start": ["Bouclier de Doran", "Potion de soin"],
  "core": ["Gantelet givrant", "Visage spirituel", "Cœur gelé"],
  "boots": ["Coques en acier"],
  "situational": ["Présage de Randuin", "Force de la nature"],
  "source": "p. 20"
}
```

- `core` : dans l'ordre d'achat.
- `situational` : les objets à choisir selon la partie. Explique le « quand » dans des règles `item` (§8).
- Seuls les objets reconnus sont envoyés au client ; les autres restent en texte.

## 8. Règles

```json
{
  "id": "nasus-contre-distance",
  "champion": "Nasus",
  "name": "Adversaire à distance",
  "kind": "runes",
  "priority": 4,
  "when": [{ "type": "opponentTag", "tag": "RG" }],
  "runePage": "phase-distance",
  "text": "Lane difficile : survivre et stacker.",
  "source": "p. 14"
}
```

| Champ | Contenu |
|---|---|
| `id` | unique dans le pack |
| `champion` | le champion concerné, ou `"*"` pour tous |
| `name` | titre court de la situation |
| `kind` | `runes`, `build`, `spells`, `item`, `tip` ou `pick` (ci-dessous) |
| `priority` | nombre, **le plus haut gagne** ; 1 par défaut |
| `when` | liste de conditions, **toutes** doivent être vraies ; vide ou absente = toujours |
| `text` | explication affichée à l'utilisateur |
| `source` | page ou passage du guide |

Selon `kind` :

| `kind` | Champ requis | Effet |
|---|---|---|
| `runes` | `runePage` : l'`id` d'une page de ce pack | recommande cette page |
| `build` | `build` : l'`id` d'un build de ce pack | recommande ce build |
| `spells` | `spells` : deux sorts différents | recommande ces sorts (Saut éclair est placé sur la touche choisie par l'utilisateur) |
| `item` | `text`, et si possible `items` : une liste d'objets | affiche le texte ; ajoute ces objets au build, dans l'app et dans le client |
| `tip` | `text` | conseil affiché quand la règle s'applique |
| `pick` | `bonus` : nombre, négatif possible | modifie le score du champion dans « Quel champion jouer ? » |

Mets dans `items` les objets que le texte conseille vraiment dans cette situation, pas ceux qu'il déconseille :

```json
{
  "id": "soins-en-face",
  "champion": "Dr. Mundo",
  "name": "Plusieurs soins en face",
  "kind": "item",
  "when": [{ "type": "enemyCount", "tag": "HL", "op": ">=", "count": 2 }],
  "items": ["Cotte épineuse"],
  "text": "L'anti-soin habituel de Mundo."
}
```

**Priorités conseillées** : 1 pour le choix par défaut (sans condition), 2 à 3 pour une situation générale (tags), 4 à 5 pour un adversaire précis.

### Conditions

| `type` | Champs | Vraie quand |
|---|---|---|
| `myTag` | `tag` | mon champion a ce tag |
| `myLane` | `lane` | je joue sur cette lane |
| `opponentIs` | `champions` (liste) | mon adversaire de lane est l'un d'eux |
| `opponentTag` | `tag` | mon adversaire de lane a ce tag |
| `opponentNotTag` | `tag` | mon adversaire de lane n'a pas ce tag |
| `enemiesInclude` | `champions` (liste) | l'équipe adverse contient l'un d'eux |
| `enemyCount` | `tag`, `op`, `count` | le nombre d'ennemis avec ce tag vérifie `op count` |
| `allyCount` | `tag`, `op`, `count` | idem pour mes alliés (sans moi) |
| `enemyDamage` | `damage` (`AD`/`AP`), `op`, `percent` | la part de dégâts de ce type en face vérifie `op percent` |
| `allyDamage` | `damage`, `op`, `percent` | idem pour mes alliés (sans moi) |

`op` vaut `">="`, `"<="` ou `"="`.

Exemples :

```json
{ "type": "opponentIs", "champions": ["Darius", "Garen"] }
{ "type": "enemyCount", "tag": "HL", "op": ">=", "count": 2 }
{ "type": "enemyDamage", "damage": "AP", "op": ">=", "percent": 60 }
```

## 9. Bonnes pratiques (tirées de la conversion d'un guide de 150 pages)

- **Une règle par situation** que le guide décrit. Ne fusionne pas deux conseils différents.
- **Une règle sans condition de priorité 1** pour chaque type (runes, build, sorts) : c'est le choix par défaut.
- **Garde la source** (`source`, par exemple `"p. 52"`) sur chaque élément : l'utilisateur pourra vérifier.
- **N'invente rien** : si le guide ne dit pas quelle page prendre contre un champion, n'en crée pas.
- **Marque le doute** avec `review` sur les pages et builds incertains (texte illisible, choix ambigu, patch ancien).
- **Textes courts et concrets**, en français, tutoiement, comme un coach : « Garde ton E pour sa charge ».
- Ce qui dépend du déroulé de la partie (avance, objets adverses, timings) va dans des règles `tip`.
- Avant de rendre le fichier, **vérifie-le avec le schéma** et contrôle que chaque `runePage` et `build` cité dans une règle existe.
