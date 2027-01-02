# Prompt de conversion

_English version: [PROMPT.en.md](PROMPT.en.md)._

Copie le texte ci-dessous dans l'IA de ton choix, avec le guide et les fichiers `FORMAT.fr.md`, `pack.schema.json` et `exemple-guide.json`.

---

Tu vas convertir un guide de League of Legends en fichier d'import pour l'application Scrybe.

Documents fournis :
- le guide à convertir ;
- `FORMAT.fr.md` : la description du format et les bonnes pratiques ;
- `pack.schema.json` : le schéma JSON que le fichier doit respecter ;
- `exemple-guide.json` : un exemple complet.

Ce que je veux :
1. Lis tout le guide avant d'écrire. Liste pour toi les situations qu'il décrit : page de runes et build par défaut, sorts, adaptations selon l'adversaire de lane ou la composition adverse, conseils de jeu.
2. Produis **un seul fichier JSON** au format `lol-helper-pack` version 1, conforme au schéma.
   - `id` : `<champion>-<auteur>` en minuscules et tirets ; `title`, `author`, `source` et `patch` d'après le guide.
   - `language` : `"fr"`.
   - Une page de runes ou un build par variante décrite dans le guide, avec `source` (page ou passage).
   - Une règle par situation, avec la priorité conseillée dans `FORMAT.fr.md`, et une règle par défaut (sans condition, priorité 1) pour les runes, le build et les sorts.
   - Les objets à prendre selon la composition adverse ou alliée en règles `item`, avec les objets eux-mêmes dans `items`.
   - Les conseils sur le déroulé de la partie en règles `tip`.
   - Les noms officiels des champions, objets, runes et sorts, en français de préférence (l'anglais est accepté).
   - Les codes de tags existants ; un nouveau tag seulement si le guide en a vraiment besoin.
3. N'invente rien que le guide ne dise pas. Marque avec `review` ce qui est incertain.
4. Vérifie que chaque `runePage` et `build` cité par une règle existe dans le fichier, que chaque page a 3 runes principales, 2 secondaires sur des lignes différentes et 3 fragments.
5. À la fin, donne-moi : le fichier JSON complet, puis une courte liste de ce que tu n'as pas pu convertir ou de ce qui est à vérifier.

Si le guide est trop long pour une seule réponse, fais-le en plusieurs parties qui gardent le même `id` de pack et des `id` d'éléments différents, et dis-moi comment les assembler.
