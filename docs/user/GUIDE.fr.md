# Guide d'utilisation de Scrybe

_English version: [GUIDE.en.md](GUIDE.en.md)._

Scrybe, ton coach de draft, t'aide pendant la sélection des champions. Il lit la draft dans le client League, applique **tes propres règles** et te propose le champion à jouer, les sorts, les runes, le build et des conseils. Un bouton envoie ensuite runes, objets et sorts dans le client.

> Ce guide est aussi dans l'app, onglet **Aide**, avec une recherche.

## Installer Scrybe

Scrybe est encore en développement. Il sera distribué par le **Microsoft Store** une fois publié.

- **Il te faut** : Windows 11, et le client League of Legends installé sur le même PC. Scrybe est testé sur le serveur EUW.
- **Installation** : dans le Microsoft Store, cherche « Scrybe », puis clique sur Installer. Le Store vérifie et signe le paquet : Windows peut donc le lancer sans avertissement.
- **Mises à jour** : elles passeront par le Store. Tes données restent sur ton PC d'une version à l'autre.

Scrybe n'a besoin ni de compte, ni de mot de passe, ni de clé Riot.

## Premiers pas

### Le premier lancement
L'application te propose deux départs :

- **le pack de départ** (« Commencer avec le pack de départ ») : les tags, les lanes et tags de 173 champions, et des règles générales valables pour tous les champions (sorts par lane, objets contre beaucoup d'AP…). Tu peux y ajouter des exemples de règles (Dr. Mundo, Gnar, Nasus, Yorick). Ton pool est vide : tu y ajoutes les champions que tu joues ;
- **un fichier** (« Ou importer un fichier ») : un guide ou un pack au format Scrybe, une copie complète de tes données, ou l'export du prototype « Grimoire ».

Avant d'enregistrer un import, l'application te montre un bilan : ce qui est importé et les noms qu'elle n'a pas reconnus. Pour l'export du prototype, elle liste aussi les textes qui citent des objets ou des runes en anglais : tu coches ceux à passer en français.

### La liste des premiers pas
Ensuite, cinq étapes s'affichent sur l'onglet Draft : connecter le client League, ajouter les champions que tu joues, vérifier leurs lanes et leurs tags, choisir la touche de Saut éclair, essayer une draft. Chaque étape peut être passée. Tu la retrouves dans l'onglet **Aide** ou dans **Paramètres** (« Revoir les premiers pas »).

### La démo
Sans partie en cours, « Essayer une draft de démo » (onglet Draft) montre une draft enregistrée avec ton pool et tes règles. Rien n'est envoyé au client. « Quitter la démo » la ferme ; une vraie sélection des champions la remplace.

Après la sélection, la draft et tes conseils restent affichés pendant la partie. Une fois la partie terminée, ou la sélection annulée, « Fermer cette draft » vide l'écran ; la sélection suivante la remplace de toute façon.

### Les visites guidées et les petits ?
- Le **?** en haut de l'app (« Visite de cet écran ») explique pas à pas l'écran ouvert. Les flèches gauche et droite passent d'une étape à l'autre, Échap ferme la visite. L'onglet Aide propose aussi la visite de chaque écran.
- Les **petits ?** à côté d'une notion (maîtrise, tags, priorité, « Provisoire », « À vérifier »…) ouvrent une courte explication.

## Les notions de base

### Les tags
Chaque champion a des **tags** qui le décrivent : type de dégâts (AD, AP, Hybride), classe (Tank, Bruiser, Assassin…), rôle en combat (Frontline, Engage, Peel, CC lourd…) et profil (Soins / sustain, Boucliers, Distance, Fort en early…). Ce sont eux que testent les conditions des règles.

Chaque champion a aussi ses **lanes, dans l'ordre de préférence**. Quand le client ne dit pas qui va où, Scrybe devine les lanes en partant de la première de chaque champion.

### Les règles
Une règle, c'est : **des conditions** (toutes doivent être vraies) **et un effet**.

Les conditions possibles :
- Mon champion a le tag…
- Ma lane est…
- Adversaire de lane est… / a le tag… / n'a pas le tag…
- L'équipe en face contient…
- Nb d'ennemis avec le tag… / Nb d'alliés (hors moi) avec le tag… (≥, ≤ ou = un nombre)
- Part de dégâts ennemis (%) / Part de dégâts alliés hors moi (%), en AD ou en AP

Les effets possibles : **Sorts d'invocateur**, **Runes** (une de tes pages), **Build** (un de tes builds), **Objet / ajustement**, **Conseil**, **Choix de pick** (un bonus ou un malus au classement d'un champion de ton pool).

Une règle est liée à un champion, ou à « Tous les champions » : c'est alors une **règle générale**, valable quel que soit ton pick.

### Comment Scrybe choisit
- Pour les **sorts, les runes et le build**, une seule règle gagne : celle de **plus forte priorité**. À égalité, celle de ton champion passe avant les règles générales, puis celle qui a **le plus de conditions** (la plus précise). Les autres sont proposées en « Aussi possible ».
- Les **objets et les conseils** s'additionnent : tous ceux qui s'appliquent sont affichés, de la plus forte priorité à la plus faible. Si une règle contient de vrais objets, ils s'ajoutent aussi au build (voir « En plus, selon la draft »).
- Les **choix de pick** s'additionnent aussi : chaque bonus ou malus qui s'applique change la note du champion.
- Une règle **sans condition** s'applique toujours : c'est ton choix par défaut.
- Chaque recommandation affiche **la règle qui l'a déclenchée**, pour que tu comprennes pourquoi.

### Les pages de runes et les builds
Tu les crées une fois, avec une description et un plan de jeu, puis tes règles les choisissent selon la draft. Une même page peut servir à plusieurs règles. Une page ou un build qu'aucune règle n'utilise n'est jamais proposé.

### Ton pool et les conseils de pick
Ton pool contient les champions que tu joues, avec ta maîtrise : **Main** (+3), **Confortable** (+1,5), **Dépannage** (0).
Pendant la draft, chaque champion du pool reçoit une note. Elle dépend de ta maîtrise, de ta lane (malus si ce n'est pas sa lane principale), de ce qui manque à ton équipe (frontline, engage, équilibre AD/AP) et de tes règles « Choix de pick ».

## L'écran Draft

### Pendant une partie
1. Lance Scrybe et le client, dans l'ordre que tu veux : Scrybe trouve le client tout seul. L'état de connexion s'affiche en haut.
2. En sélection des champions, la draft se remplit toute seule : bans, picks, intentions, et le chrono de la phase entre les deux équipes.
3. **Vérifie les lanes adverses**, puis regarde « Quel champion jouer ? » et l'« Analyse des compositions ».
4. Une fois ton champion choisi (ou survolé), lis les **Recommandations**, puis clique sur **« Envoyer au client »**.

### Le plateau et les lanes
Les lanes de ton équipe viennent du client. Celles d'en face sont **devinées**, d'après l'ordre des lanes de chaque champion. Dans certains modes, les deux sont devinées.

- Pour corriger, **glisse un champion** sur une autre lane, ou clique sur un champion puis sur l'autre. Les cases possibles sont en pointillés, et la case visée dit « Échanger avec… » avant que tu relâches. Échap annule un échange en cours.
- Quand tous les adversaires sont connus, Scrybe te demande si **ton adversaire de lane** est le bon. Sinon, clique sur le bon champion dans la question : les lanes sont échangées.
- « Rétablir mon équipe » et « Rétablir les lanes adverses » reviennent aux lanes d'origine.
- Ta case porte le badge « ★ Toi ».

### En aveugle
En partie en aveugle, le client ne montre les adversaires qu'à l'écran de chargement : la colonne « En face » reste « Inconnu ».

- Clique sur une case « En face » pour indiquer un **adversaire supposé** : celui que tu crains, ou que tu croises souvent. Les règles en tiennent compte.
- Il est marqué « supposé », il est oublié à la sélection suivante, et il n'est jamais envoyé au client.
- « Effacer les adversaires supposés » les retire tous.

### Bans conseillés
Tant que personne n'a choisi, Scrybe liste jusqu'à cinq adversaires de lane à bannir, du plus dur au moins dur, d'après tes règles « Choix de pick ».

- Si tu as déclaré ou survolé un champion, les bans sont pour lui. Sinon, ils sont pour tout ton pool, et tes champions principaux comptent plus.
- Les champions déjà bannis, ou voulus par un allié, n'y sont pas.
- C'est toi qui bannis dans le client. La carte n'apparaît pas en aveugle, ni sans règle de matchup.

### Quel champion jouer ?
Les champions de ton pool, classés par leur note. Chaque ligne dit pourquoi : maîtrise, lane, ce qui manque à ton équipe, et les règles « Choix de pick » qui jouent.

Un champion banni, ou déjà pris par ton équipe ou en face, reste dans la liste avec sa note, mais en petit et en gris. Le meilleur choix encore disponible est mis en avant.

L'**Analyse des compositions** montre, pour chaque équipe, la part de dégâts AD et AP et des alertes : aucune frontline, beaucoup de CC, plusieurs sources de soins, deux assassins ou plus…

### Les recommandations
Elles s'affichent dès que ton champion est choisi ou survolé : sorts d'invocateur, page de runes, build, puis « Items et ajustements » et « Plan de jeu ».

- L'**ordre de max des compétences** du build s'affiche en grand, sous les sorts d'invocateur.
- **« En plus, selon la draft »**, sous le build, ajoute les objets de tes règles « Objet / ajustement » qui s'appliquent : plusieurs soins en face, beaucoup de CC, trop d'AP… Le build, lui, ne change pas. Il y a trois raisons au maximum : d'abord celles qui parlent de la compo des équipes, et les règles de ton champion avant les règles générales. Un objet pâle est déjà dans ton build.
- **« Pourquoi ? »** montre la règle qui a joué, ses conditions, son texte et la description de la page ou du build.
- **« Aussi possible »** liste les autres règles qui s'appliquent. Un clic sur l'une d'elles remplace le choix des règles à l'écran, et c'est elle qui sera envoyée. « ↺ Choix des règles » revient en arrière.
- **« Provisoire »** : la draft n'est pas finie (ton champion n'est pas verrouillé, des alliés ou des adversaires manquent). Les résultats peuvent encore changer. Les règles de matchup attendent que ton adversaire de lane soit connu.
- **« À vérifier »** : la page ou le build porte une note de doute, laissée par toi, par un guide importé ou par la vérification d'un patch. La note est dans « Pourquoi ? ».
- Si aucune règle ne s'applique, Scrybe te propose d'ajouter une règle sans condition pour ton champion.

### Envoyer au client
Clique sur **« Envoyer au client »**, ou appuie sur **Ctrl + Entrée** (sauf pendant que tu tapes du texte). Le bouton affiche « Envoyé ✓ » quand tout est passé.

- Scrybe met à jour sa page de runes « Grimoire », son set d'objets « Grimoire – … » pour ce champion, et tes sorts. Il ne touche à rien d'autre.
- Dans la boutique, les objets « En plus, selon la draft » ont chacun leur bloc, au nom de la règle, juste avant les situationnels.
- Le bouton **« Envoyer »** de chaque bloc n'applique que cette partie (sorts, runes ou build).
- Si les recommandations changent après ton envoi (nouvel adversaire de lane, par exemple), Scrybe te le dit et **« Renvoyer »** remet à jour ce qui a changé.
- Si la page de runes est incomplète, Scrybe l'envoie quand même et te dit combien de runes manquent : **finis-la dans le client avant la fin de la sélection**.
- Saut éclair est placé sur la touche choisie dans les paramètres (F par défaut).
- Si toutes tes pages de runes sont prises, Scrybe te demande laquelle remplacer : seule celle-là est renommée « Grimoire ».
- Les sorts ne se changent qu'en sélection des champions. Rien n'est envoyé pendant une partie, ni pendant la démo.

### Comparer avec internet
La carte **« Comparer avec internet »** ouvre U.GG, OP.GG, Lolalytics et OneTricks sur ton champion, ton rôle et ton adversaire, dans une fenêtre « Sources » à placer à côté. Chaque clic réutilise la même fenêtre.

- Le rôle utilisé est celui de la draft, même si un champion n'y est pas à sa place habituelle (Lee Sin top, par exemple). Un avertissement te prévient alors que les statistiques du matchup sont rares et moins fiables.
- Les bandeaux de cookies de ces sites s'affichent la première fois : c'est à toi de choisir. La fenêtre se souvient de ton choix.
- Scrybe ne lit pas ces pages : il les ouvre seulement pour toi.

## Mon pool
Les champions que tu joues. Scrybe ne propose des picks que parmi eux.

- Ajoute un champion par son nom, avec ta maîtrise ; change-la ou retire-le à tout moment.
- Chaque ligne indique combien de règles propres a le champion.
- Pour un bonus ou un malus selon le matchup ou la compo, crée une règle « Choix de pick ».

## Champions et tags
- **Lanes** : ouvre un champion et touche ses lanes dans l'ordre où il les joue le plus. La première est la plus probable.
- **Tags** : coche ceux qui le décrivent.
- « Revenir aux valeurs d'origine » annule tes changements sur un champion.
- **Gérer les tags** : ajoute, renomme ou supprime des tags. Le code sert dans les règles, le libellé est ce qui s'affiche. Renommer un code le change aussi dans les champions et les règles. Les tags AD, AP et Hybride servent à calculer la part des dégâts.
- Recherche par nom, ou filtre par tag.

## Règles

### La liste
- Filtre par champion (ou « Règles générales ») et par effet, ou cherche dans les noms et les textes.
- Une règle qui s'applique à la draft en cours est **encadrée**.
- Chaque règle se modifie, se duplique ou se supprime.

### Les objets cités dans tes textes
Si des règles « Objet / ajustement » citent des objets sans les contenir, un bandeau te propose de **« Choisir les objets »**. Scrybe retrouve les objets dans les textes et coche ceux qui sont conseillés ; relis la liste, surtout les règles générales, qui valent pour tous tes champions. Rien ne change avant « Enregistrer ces choix ». Une règle déjà passée en revue n'est plus proposée.

### L'éditeur de règle
« Nouvelle règle » ouvre l'éditeur :

- **Nom** : court et parlant, par exemple « Duel contre juggernaut ».
- **Mon champion** : le champion concerné, ou « Tous les champions » pour une règle générale. Pour un choix de pick, c'est le champion du pool évalué.
- **Priorité (plus haut = gagne)**.
- **Conditions (toutes doivent être vraies)** : « Ajouter une condition », puis choisis son type et ses valeurs (lane, tag, champions, comparaison et nombre).
- **Effet** : selon l'effet, choisis les deux sorts, la page de runes ou le build à utiliser, ou le bonus (par exemple 2 ou -3).
- **Objets à ajouter au build** (effet « Objet / ajustement ») : ceux qui s'affichent sous le build et partent dans le client quand la règle s'applique.
- **Texte** : l'explication, l'objet ou le conseil à afficher.

Une ligne en bas te dit si la règle s'applique à la draft actuelle pendant que tu la modifies. Pratique avec la démo.

## Runes et builds
La bibliothèque de tes pages de runes et de tes builds. Chaque élément indique son champion et combien de règles l'utilisent. Filtre par champion, par type, ou avec « À vérifier ».

### L'éditeur de runes
Il ressemble à celui du client : arbre principal (keystone et trois runes), arbre secondaire (deux runes sur des lignes différentes) et fragments. Une page incomplète est gardée. Tu peux l'envoyer quand même et la finir dans le client, sauf s'il manque un arbre ou la keystone.

### L'éditeur de build
Quatre listes d'objets : Départ, Core (dans l'ordre), Bottes et Situationnels, avec autocomplétion et icônes. Tu peux réordonner les objets. Un objet non reconnu est gardé en texte, mais n'est pas envoyé au client. Ajoute l'ordre des sorts (par exemple Q > E > W) et une description : plan de jeu, pics de puissance.

### « À vérifier » et « À refaire »
- **À vérifier** : un guide importé ou un nouveau patch a laissé une note. Lis-la, corrige si besoin, puis « Marquer comme vérifié ».
- **À refaire** : un set à l'ancien format texte du prototype. « Refaire avec l'éditeur » garde son nom et sa description.

## Paramètres

### Préférences
- **Langue / Language** : français ou English. Voir la question « Changer de langue ».
- **Touche de Saut éclair** : D ou F.
- « Revoir les premiers pas » rouvre la liste des premiers pas.

### Guides et packs
Importer un guide, retirer un pack importé, partager tes règles. Voir les parties « Importer un guide » et « Partager des packs ».

### Mes données
- « Exporter une copie » enregistre toutes tes données dans ton dossier Téléchargements. Scrybe te le rappelle une semaine après l'installation, puis un mois après chaque copie si tes données ont changé. « Plus tard » repousse d'une semaine, « Ne plus me le rappeler » arrête les rappels.
- « Voir les sauvegardes » liste les sauvegardes automatiques, avec leur raison (démarrage, avant un import, avant un patch…). « Restaurer » remplace tes données, après confirmation et une nouvelle sauvegarde.
- « Repartir de zéro… » rouvre l'écran du premier lancement. Ce que tu y choisis remplace toutes tes données, après une sauvegarde.

### Données du jeu
Les noms et icônes des champions, objets, runes et sorts viennent de Riot Data Dragon et sont gardés sur ton ordinateur. La version et son état s'affichent ici ; « Actualiser » relance la vérification.

### Journal de débogage
Le journal contient ce que Scrybe a reçu du client. « Exporter le journal » l'enregistre dans ton dossier Téléchargements. Les noms des joueurs et leurs identifiants y sont masqués.

### À propos
Le nom et la version de l'app. Donne cette version quand tu signales un problème. « Voir les nouveautés » rouvre la liste des changements, affichée une fois après chaque mise à jour.

## Aide
L'onglet Aide regroupe les premiers pas, les visites guidées de chaque écran, ce guide avec une recherche, et le bouton « Exporter le journal » (« Un problème ? »).

## Bien écrire ses règles

### La méthode
- Commence par une **règle par défaut**, sans condition, pour chaque effet (sorts, runes, build). Ajoute ensuite les cas particuliers.
- Une règle = **une situation**. Deux conditions précises valent mieux qu'une règle fourre-tout.
- Mets la raison dans le **Texte** : elle s'affiche pendant la draft.
- Vérifie avec la démo ou une partie personnalisée : la ligne « Cette règle s'applique à la draft actuelle » et le cadre dans la liste te le disent tout de suite.

### Quelle priorité choisir
Une échelle simple, celle du pack de départ :

- **0 ou 1** : choix par défaut (sorts par lane, runes et build habituels).
- **2 ou 3** : adaptation à la compo ou au profil de l'adversaire.
- **4 ou 5** : cas précis qui doit passer devant tout le reste (un matchup nommé).

Attention : une règle générale de priorité plus haute bat une règle de ton champion. Exemple du pack de départ : « Top contre un duelliste all-in » (priorité 5) passe devant « Nasus top » (priorité 4). Si tu veux que la règle de ton champion gagne, donne-lui au moins la même priorité.

### Recette 1 : la page de runes par défaut d'un champion
- **Situation** : tu joues Nasus et veux toujours ta page habituelle.
- **Conditions** : aucune.
- **Effet** : Runes, ta page « Poigne – standard ».
- **Priorité** : 1. Fais pareil pour le build, et un Conseil sans condition pour ton plan de jeu.

### Recette 2 : contre un adversaire de lane à distance
- **Situation** : en lane contre un champion à distance, tu te fais poker.
- **Conditions** : « Adversaire de lane a le tag… » Distance.
- **Effet** : Runes, une page plus défensive, pour survivre et farmer.
- **Priorité** : 4, pour passer devant ta page par défaut. En aveugle, suppose un adversaire pour la voir.

### Recette 3 : beaucoup d'AD en face, un objet d'armure
- **Situation** : l'équipe adverse fait presque tout en dégâts physiques.
- **Conditions** : « Part de dégâts ennemis (%) », AD, ≥ 70. Mon champion : « Tous les champions ».
- **Effet** : Objet / ajustement, « Coques en acier et un objet d'armure tôt ». Objets à ajouter : Coques en acier.
- **Priorité** : 2. Les objets s'additionnent : pas de conflit avec la règle AP.

### Recette 4 : beaucoup de CC, la ténacité
- **Situation** : trois contrôles lourds ou plus en face.
- **Conditions** : « Nb d'ennemis avec le tag… » CC lourd, ≥ 3.
- **Effet** : Objet / ajustement, « Sandales de Mercure pour la ténacité ». Objets à ajouter : Sandales de Mercure.
- **Priorité** : 2. Variante bot : un effet Sorts avec Purge, et la condition « Ma lane est… » Bot.

### Recette 5 : les sorts contre un duelliste all-in
- **Situation** : en top contre Tryndamere, Fiora, Jax, Riven, Irelia…
- **Conditions** : « Ma lane est… » Top, et « Adversaire de lane est… » avec la liste des duellistes.
- **Effet** : Sorts d'invocateur, Saut éclair et Fatigue. Texte : « Garde Fatigue pour son all-in ».
- **Priorité** : 5, au-dessus des sorts par défaut (0) et des autres adaptations (2 ou 3).

### Recette 6 : les sorts par défaut de chaque lane
- **Situation** : sans autre règle, des sorts qui conviennent à ta lane.
- **Conditions** : « Ma lane est… » Top (une règle par lane).
- **Effet** : Sorts d'invocateur, Saut éclair et Téléportation.
- **Priorité** : 0, pour que tout le reste passe devant.

### Recette 7 : un pick quand ton équipe manque de frontline
- **Situation** : tes alliés n'ont aucune frontline et tu veux que tes tanks remontent.
- **Conditions** : « Mon champion a le tag… » Frontline, et « Nb d'alliés (hors moi) avec le tag… » Frontline, = 0. Mon champion : « Tous les champions ».
- **Effet** : Choix de pick, bonus 1.
- **Priorité** : sans importance, les bonus s'additionnent. Scrybe donne déjà +2 à un champion qui apporte la frontline qui manque : cette règle renforce ce choix.

### Recette 8 : éviter un mauvais matchup
- **Situation** : Nasus souffre contre un top à distance.
- **Conditions** : « Adversaire de lane a le tag… » Distance, pour Nasus.
- **Effet** : Choix de pick, bonus -2. Texte : « Se fait poker et ne peut pas stacker son Q ».
- **Priorité** : 1. Le malus apparaît dans le classement, avec ton texte.

### Recette 9 : un build quand la frontline est déjà là
- **Situation** : ton équipe a déjà deux frontlines, tu peux jouer plus agressif.
- **Conditions** : « Nb d'alliés (hors moi) avec le tag… » Frontline, ≥ 2.
- **Effet** : Build, ton build orienté dégâts et split.
- **Priorité** : 3, au-dessus du build par défaut.

### Recette 10 : un plan de jeu contre un split-pusher
- **Situation** : un adversaire va pousser seul une lane pendant que son équipe attend.
- **Conditions** : « Nb d'ennemis avec le tag… » Split-push, ≥ 1.
- **Effet** : Conseil, par exemple « Ne le suis pas seul : force un objectif de l'autre côté de la carte ».
- **Priorité** : 2. Les conseils s'affichent du plus prioritaire au moins prioritaire dans « Plan de jeu ».

## Importer un guide
Un guide trouvé ailleurs (PDF, site, vidéo, notes) peut devenir un pack de règles.

1. **Convertis-le hors de l'application**, avec l'IA de ton choix. Onglet Aide → « Convertir un guide avec une IA » : « Copier le texte pour l'IA » copie la demande, le format et un exemple. Colle-le dans l'IA avec le guide, puis enregistre sa réponse dans un fichier `.json`.
2. **Relis le fichier**, au moins les points marqués à vérifier.
3. **Importe-le** : Paramètres → Guides et packs → Importer, puis « Choisir un fichier… ».

Avant d'enregistrer, l'application vérifie tout et te montre un aperçu par champion : règles, pages, builds, et tes règles actuelles. Pour chaque champion, coche « remplacer mes règles » ou laisse les règles du pack s'ajouter aux tiennes. Les éléments ignorés et les points à vérifier sont listés. Rien n'est enregistré avant ta confirmation, et une sauvegarde est faite juste avant.

Après l'import, les pages et builds douteux sont marqués « À vérifier ». Un pack ne contient que des données : pas de code, et l'application ne suit aucun lien.

## Partager des packs

### Exporter mes règles
Paramètres → Guides et packs → « Exporter mes règles… ». Donne un titre, choisis des champions (ou les règles générales) : leurs règles, pages et builds sont enregistrés dans ton dossier Téléchargements, au même format que les guides. Ton pool et tes paramètres ne sont pas inclus.

Ne partage pas le guide d'un auteur sans son accord.

### Les packs importés
- Chaque pack importé s'affiche avec son auteur, son contenu et sa date. Il peut être réexporté.
- **Retirer** un pack supprime ses règles, pages et builds, après confirmation et une sauvegarde.
- Ceux que tu as **modifiés** ou **dupliqués** sont devenus les tiens : ils restent.
- Les tags et champions ajoutés restent aussi. Les règles que tu avais remplacées à l'import ne reviennent pas : restaure la sauvegarde « avant un import » pour les retrouver.
- Réimporter un pack le remplace, y compris les modifications que tu y avais faites.

## Vie privée et client

### Ce qui reste sur ton PC
- Tout est local : pas de compte, pas de serveur Scrybe, aucune statistique d'usage envoyée.
- Tes données, sauvegardes et le journal sont dans le dossier de l'application, sur ton ordinateur.
- **Désinstaller Scrybe efface tes données et leurs sauvegardes.** Avant, exporte une copie (Paramètres → Mes données → « Exporter une copie ») : elle va dans tes téléchargements et peut être importée ensuite.

### Ce que Scrybe lit
- La draft, depuis le client League, sur ton PC (l'API locale du client, sans mot de passe à donner).
- La langue du client, pour choisir la langue de départ.

### Ce que Scrybe change dans le client
Seulement quand tu cliques sur un bouton d'envoi, jamais tout seul :

- sa page de runes **« Grimoire »**, créée ou réutilisée, puis sélectionnée ;
- ses sets d'objets **« Grimoire – … »**, un par champion ;
- tes deux **sorts d'invocateur**, en sélection des champions seulement.

Il ne modifie ni ne supprime aucune autre page de runes et aucun autre set d'objets. S'il n'y a plus de place pour la page « Grimoire », il te demande laquelle remplacer. Rien ne se passe pendant la partie elle-même.

### Internet
- Les données du jeu (noms, icônes) viennent de Riot Data Dragon, téléchargées au démarrage et à chaque nouveau patch.
- Les sites de comparaison s'ouvrent seulement quand tu cliques, dans la fenêtre « Sources ».
- Le journal masque les noms d'invocateur et les identifiants des joueurs.

## Questions fréquentes

### Le client n'est pas trouvé
L'état de connexion, en haut de l'app, te dit où en est Scrybe :
- **Client fermé** : League n'est pas lancé, ou pas encore connecté. Lance-le et connecte-toi. L'ordre ne compte pas : Scrybe vérifie toutes les deux secondes.
- **Connexion au client…** : le client démarre, attends quelques secondes.
- **Client connecté · …** : tout va bien ; la suite dit où tu en es (dans un salon, sélection des champions…).
- **Le client ne répond pas comme prévu** : redémarre le client. Si ça continue, exporte le journal.

### Rien ne s'affiche en sélection des champions
Vérifie l'état de connexion. Si la draft s'affiche mais pas les recommandations, choisis ou survole ton champion. Même hors de ton pool, il reçoit les recommandations de tes règles générales et de ses propres règles. Sans données, l'onglet Draft te demande d'abord d'en importer.

### Les lanes devinées sont fausses
Glisse le champion sur la bonne lane. Si un champion est souvent mal placé, change l'ordre de ses lanes dans « Champions et tags ».

### Je joue en aveugle
Les adversaires restent inconnus jusqu'à l'écran de chargement. Clique sur une case « En face » pour supposer ton adversaire de lane : tes règles de matchup s'appliquent alors.

### Scrybe me demande quelle page remplacer
Toutes tes pages de runes sont utilisées. Choisis celle qui deviendra « Grimoire » : elle est renommée et son contenu remplacé. Les autres ne bougent pas. La prochaine fois, Scrybe réutilisera cette page.

### L'envoi a échoué
Le message dit quelle partie n'est pas passée et pourquoi :
- « Le client League n'est pas ouvert » : lance-le, puis réessaie.
- « Une partie est en cours » : rien n'est envoyé pendant le jeu.
- Sorts : ils ne se changent qu'en sélection des champions.
- « Page de runes incomplète » ou objets non reconnus : complète la page ou le build dans « Runes et builds ».
- Pour le reste (client injoignable, demande refusée), réessaie ; si ça continue, exporte le journal.

### Les données du jeu ne se téléchargent pas
Sans connexion internet, Scrybe ne peut pas télécharger les données du jeu la première fois : il réessaie toutes les minutes. Ensuite, il garde la dernière version sur ton ordinateur et marche hors ligne. « Actualiser », dans Paramètres → Données du jeu, relance la vérification.

### Un bandeau parle d'un nouveau patch
Scrybe vérifie s'il existe un nouveau patch au démarrage, puis toutes les 4 heures. Il télécharge alors les nouvelles données et contrôle tes builds et pages de runes. Le bandeau te dit :
- quels builds ou pages sont marqués « À vérifier », et pourquoi (objet retiré, rune déplacée…). Retrouve-les dans « Runes et builds » avec le filtre « À vérifier » ;
- quels objets de tes builds ont changé de nom ou de prix ;
- les **nouveaux champions**, avec des lanes et des tags proposés d'après Riot. « Voir et ajouter » te laisse les valider.

### Restaurer une sauvegarde
Paramètres → Mes données → « Voir les sauvegardes », puis « Restaurer » sur la bonne date et confirme. Une sauvegarde est faite à chaque démarrage et avant chaque opération risquée (import, restauration, retrait d'un pack, nouveau patch). Les 30 dernières sont gardées.

### « Tes données ne peuvent pas être lues »
Le fichier est abîmé, ou bloqué par un autre programme. Rien n'est effacé. Redémarre Scrybe ; si le message revient, restaure une sauvegarde dans la liste affichée. Le fichier illisible est gardé parmi les sauvegardes. Si seuls quelques éléments sont illisibles, ils sont laissés de côté et un message dit combien.

### Repartir de zéro
Paramètres → Mes données → « Repartir de zéro… ». Choisis le pack de départ ou un fichier : tout est remplacé, après une sauvegarde. Pour seulement ajouter un guide, utilise plutôt Guides et packs.

### Signaler un problème
Exporte le journal : onglet Aide (« Un problème ? ») ou Paramètres → Journal de débogage. Le fichier est enregistré dans ton dossier Téléchargements, noms et identifiants masqués. Joins-le à ta description, avec la version de l'app (Paramètres → À propos).

### Changer de langue
Scrybe démarre dans la langue de ton client League (français ou anglais). Change-la dans Paramètres → Préférences → Langue / Language. Les noms des champions, objets, runes et sorts suivent. Tes propres tags, règles et textes restent dans la langue où tu les as écrits.

### Mes données d'avant le changement de nom
Scrybe s'appelait avant lol_helper. Au premier lancement de Scrybe, tes données sont recopiées automatiquement, et l'ancien dossier est laissé tel quel.

## Raccourcis clavier
- **Ctrl + 1 à 7** : ouvrir les onglets, dans l'ordre (Draft, Mon pool, Champions et tags, Règles, Runes et builds, Paramètres, Aide).
- **Ctrl + Entrée** : en draft, envoyer runes, set d'objets et sorts au client.
- **Flèches gauche et droite** : étape précédente ou suivante d'une visite guidée.
- **Échap** : fermer une fenêtre ouverte ou une visite, ou annuler un échange de lanes en cours.
