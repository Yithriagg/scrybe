// French messages: imports area (PLAN phase 10). Keys start with "imports.".
export const imports = {
  // Shared actions and counts (noun phrases used inside sentences)
  'imports.action.cancel': 'Annuler',
  'imports.action.import': 'Importer',
  'imports.action.export': 'Exporter',
  'imports.count.rules': { one: '{count} règle', other: '{count} règles' },
  'imports.count.runePagesBuilds': {
    one: '{count} page de runes ou build',
    other: '{count} pages de runes et builds',
  },
  'imports.count.pagesBuilds': { one: '{count} page ou build', other: '{count} pages et builds' },
  'imports.count.champions': { one: '{count} champion', other: '{count} champions' },
  'imports.count.tags': { one: '{count} tag', other: '{count} tags' },
  'imports.count.removedRules': {
    one: '{count} ancienne règle remplacée',
    other: '{count} anciennes règles remplacées',
  },
  'imports.count.previous': {
    one: '{count} élément de l’import précédent remplacé',
    other: '{count} éléments de l’import précédent remplacés',
  },
  'imports.count.addedChampions': {
    one: '{count} champion ajouté',
    other: '{count} champions ajoutés',
  },

  // One-time imports (engine/importData.ts)
  'imports.data.unnamedRule': 'Règle sans nom',
  'imports.data.unnamedSet': 'Sans nom',
  'imports.data.whereRule': 'règle « {name} »',
  'imports.data.whereSet': 'set « {name} »',
  'imports.data.whereOverrides': 'champions modifiés du prototype',
  'imports.data.wherePool': 'pool',
  'imports.data.notGuide': 'Ce fichier n’est pas un guide à importer.',
  'imports.data.proposalRule': 'Règle « {name} »',
  'imports.data.proposalSet': 'Set « {name} »',

  // Pack reading (engine/pack.ts)
  'imports.pack.notPack':
    'Ce fichier n’est pas un pack Scrybe (champ « format » attendu : « lol-helper-pack »).',
  'imports.pack.badVersion':
    'Version de pack non prise en charge : {version} (attendue : {expected}).',
  'imports.pack.badId':
    'Le champ « id » du pack doit être en minuscules, chiffres et tirets, par exemple « yorick-guide-kampsycho ».',
  'imports.pack.noTitle': 'Le champ « title » du pack est obligatoire.',
  'imports.pack.tooMany': 'Trop d’éléments dans le pack ({count}, maximum {max}).',
  'imports.pack.badTag': 'tag invalide : {tag}',
  'imports.pack.unknownTag': 'tag « {tag} » inconnu : ni dans tes tags, ni dans le pack',
  'imports.pack.unknownChampion': 'champion inconnu : « {name} »',
  'imports.pack.whereChampion': 'champion « {name} »',
  'imports.pack.whereRunePage': 'page de runes « {name} »',
  'imports.pack.whereBuild': 'build « {name} »',
  'imports.pack.whereRule': 'règle « {name} »',
  'imports.pack.duplicateId': 'id « {id} » en double',
  'imports.pack.pageNoId': 'page sans « id » valide ou sans « name »',
  'imports.pack.tooManyRunes': 'il faut au plus 3 runes principales, 2 secondaires et 3 fragments',
  'imports.pack.unknownRunes': 'noms de runes ou d’arbres non reconnus : {names}',
  'imports.pack.incompleteNote':
    'Import : page incomplète, à compléter ici ou dans le client après l’envoi.',
  'imports.pack.incomplete': 'page incomplète, gardée et marquée à vérifier',
  'imports.pack.issuesNote': 'Import : {issues}.',
  'imports.pack.issueSeparator': ' ; ',
  'imports.pack.buildNoId': 'build sans « id » valide ou sans « name »',
  'imports.pack.unknownRuleItems': 'objets non reconnus, ignorés (le texte est gardé) : {names}',
  'imports.pack.unknownItems':
    'objets non reconnus, gardés en texte (non envoyés au client) : {names}',
  'imports.pack.ruleNoId': 'règle sans « id » valide ou sans « name »',
  'imports.pack.unknownKind': 'type « {kind} » inconnu (runes, build, spells, item, tip ou pick)',
  'imports.pack.badCondition': 'condition invalide',
  'imports.pack.missingRunePage': '« runePage » absent ou introuvable dans le pack : « {ref} »',
  'imports.pack.missingBuild': '« build » absent ou introuvable dans le pack : « {ref} »',
  'imports.pack.badSpells': 'il faut deux sorts différents et reconnus : {spells}',
  'imports.pack.pickNoBonus':
    'une règle « pick » a besoin d’un « bonus » (nombre, négatif possible)',
  'imports.pack.textNeeded': 'une règle « item » ou « tip » a besoin d’un « text »',
  'imports.pack.condUnknownType': 'condition de type « {type} » inconnue',
  'imports.pack.condNoTag': 'condition « {type} » sans « tag »',
  'imports.pack.condBadLane': '« lane » invalide : {lane} (top, jungle, mid, bot ou support)',
  'imports.pack.condUnknownChampions':
    'champions non reconnus dans une condition, ignorés : {names}',
  'imports.pack.condNoChampion': 'condition « {type} » sans champion reconnu',
  'imports.pack.condBadOp': '« op » invalide : {op} (>=, <= ou =)',
  'imports.pack.condNoNumber': 'condition « {type} » sans « {field} » numérique',
  'imports.pack.condBadDamage': '« damage » doit valoir AD ou AP',

  // File import with preview (components/PackImport.svelte)
  'imports.packImport.generalRules': 'Règles générales (tous les champions)',
  'imports.packImport.tooBig': 'Fichier trop gros ({size} Ko, maximum {max} Mo).',
  'imports.packImport.notJson': 'Ce fichier n’est pas du JSON valide : {error}',
  'imports.packImport.done': 'Importé : {list}.',
  'imports.packImport.finished': 'Import terminé.',
  'imports.packImport.failed': 'L’import a échoué : {error}',
  'imports.packImport.loading':
    'Chargement des données du jeu… L’import en a besoin pour reconnaître les noms.',
  'imports.packImport.chooseFile': 'Choisir un fichier…',
  'imports.packImport.by': 'par {author}',
  'imports.packImport.patch': 'patch {patch}',
  'imports.packImport.nothingSaved': 'Rien n’est encore enregistré. Ce pack contient :',
  'imports.packImport.colChampion': 'Champion',
  'imports.packImport.colRules': 'Règles',
  'imports.packImport.colPages': 'Pages',
  'imports.packImport.colBuilds': 'Builds',
  'imports.packImport.colMine': 'Tes règles actuelles',
  'imports.packImport.replaceMine': {
    one: 'remplacer ma règle',
    other: 'remplacer mes {count} règles',
  },
  'imports.packImport.none': 'aucune',
  'imports.packImport.addNote':
    'Sans case cochée, les règles du pack s’ajoutent aux tiennes. Les pages de runes et builds existants restent dans tous les cas.',
  'imports.packImport.packTags': 'Tags du pack : {tags} (ajoutés s’ils manquent).',
  'imports.packImport.packChampions': {
    one: 'Lanes et tags proposés pour {count} champion, utilisés seulement si tu ne l’as pas encore.',
    other:
      'Lanes et tags proposés pour {count} champions, utilisés seulement pour ceux que tu n’as pas encore.',
  },
  'imports.packImport.alreadyImported': {
    one: 'Ce pack a déjà été importé : son élément actuel sera remplacé, y compris les modifications que tu y as faites.',
    other:
      'Ce pack a déjà été importé : ses {count} éléments actuels seront remplacés, y compris les modifications que tu y as faites.',
  },
  'imports.packImport.skipped': {
    one: '{count} élément ignoré',
    other: '{count} éléments ignorés',
  },
  'imports.packImport.warnings': {
    one: '{count} point à vérifier après l’import',
    other: '{count} points à vérifier après l’import',
  },
  'imports.packImport.problemSeparator': ' : ',
  'imports.packImport.more': '… et {count} autres.',
  'imports.packImport.guideTitle': 'Guide (ancien format)',
  'imports.packImport.guideToAdd': '{rules} et {sets} à ajouter',
  'imports.packImport.unrecognized': 'Noms non reconnus, ignorés : {names}',
  'imports.packImport.webTitle': 'Export du prototype',
  'imports.packImport.webBefore': 'Il',
  'imports.packImport.replacesAll': 'remplace toutes tes données',
  'imports.packImport.webAfter': ' : {rules}, {sets}, {champions}, ton pool.',
  'imports.packImport.backupBefore': 'Une sauvegarde est faite juste avant.',
  'imports.packImport.translateNames': {
    one: 'Remplacer les noms anglais d’objets et de runes par les noms français dans {count} texte',
    other:
      'Remplacer les noms anglais d’objets et de runes par les noms français dans {count} textes',
  },
  'imports.packImport.fullTitle': 'Copie complète de données',
  'imports.packImport.fullBefore': 'Elle',
  'imports.packImport.fullAfter': ' : {rules}, {sets}.',

  // Settings → Guides and packs (views/PacksSettings.svelte)
  'imports.packs.generalRules': 'Règles générales',
  'imports.packs.saved': 'Pack enregistré : {path}',
  'imports.packs.exportFailed': 'Impossible d’exporter : {error}',
  'imports.packs.defaultTitle': 'Mes règles : {champions}',
  'imports.packs.removed': 'Pack retiré. Une sauvegarde a été faite juste avant.',
  'imports.packs.removeFailed': 'Impossible de retirer le pack : {error}',
  'imports.packs.title': 'Guides et packs',
  'imports.packs.intro':
    'Un guide trouvé ailleurs (PDF, site, vidéo) peut être converti en pack par une IA de ton choix, hors de l’application. Tu l’importes ensuite ici : l’application vérifie tout et te montre un aperçu avant d’enregistrer.',
  'imports.packs.how': 'Comment convertir un guide ?',
  'imports.packs.imported': 'Packs importés',
  'imports.packs.contents': '{rules}, {sets}',
  'imports.packs.importedOn': 'importé le {date}',
  'imports.packs.confirmRemove': {
    one: 'Confirmer : retirer son élément ?',
    other: 'Confirmer : retirer ses {count} éléments ?',
  },
  'imports.packs.remove': 'Retirer',
  'imports.packs.none': 'Aucun pack importé pour l’instant.',
  'imports.packs.shareHeading': 'Partager mes règles',
  'imports.packs.shareIntro':
    'Enregistre les règles, pages et builds de champions choisis dans un fichier à partager.',
  'imports.packs.exportMine': 'Exporter mes règles…',
  'imports.packs.exportTitle': 'Exporter mes règles',
  'imports.packs.packTitle': 'Titre du pack',
  'imports.packs.titlePlaceholder': 'Par exemple : Mon Nasus top',
  'imports.packs.champions': 'Champions',
  'imports.packs.exportNote':
    'Toutes les règles, pages et builds de ces champions sont inclus, y compris ceux venant d’un pack importé. Ton pool et tes paramètres ne le sont pas. Ne partage pas le guide d’un auteur sans son accord.',

  // First launch and "start over" (views/ImportView.svelte)
  'imports.welcome.startOver': 'Repartir de zéro',
  'imports.welcome.title': 'Bienvenue dans Scrybe',
  // Riot's notice: the official English text in both languages (translated in Paramètres → À propos).
  'imports.welcome.riot':
    'Scrybe isn’t endorsed by Riot Games and doesn’t reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.',
  'imports.welcome.reimportBefore': 'Ce que tu choisis ici',
  'imports.welcome.reimportStrong': 'remplace toutes tes données actuelles',
  'imports.welcome.reimportAfter':
    ', y compris tes modifications. Une sauvegarde est faite juste avant. Pour seulement ajouter un guide ou un pack, utilise plutôt « Paramètres → Guides et packs ».',
  'imports.welcome.introBefore':
    'L’application te recommande champion, sorts, runes et build d’après',
  'imports.welcome.introStrong': 'tes propres règles',
  'imports.welcome.introAfter':
    '. Pour commencer, choisis une base. Tout se modifie ensuite dans l’application.',
  'imports.welcome.starterHeading': 'Commencer avec le pack de départ',
  'imports.welcome.starterText': {
    one: 'Les tags, les lanes et tags de {champions}, et {count} règle générale valable pour tous les champions (par exemple : beaucoup d’AP en face). Ton pool est vide : tu y ajoutes les champions que tu joues.',
    other:
      'Les tags, les lanes et tags de {champions}, et {count} règles générales valables pour tous les champions (par exemple : beaucoup d’AP en face). Ton pool est vide : tu y ajoutes les champions que tu joues.',
  },
  'imports.welcome.examplesLegend': 'Ajouter des exemples de règles (facultatif)',
  'imports.welcome.exampleCounts': '· {rules}, {sets}',
  'imports.welcome.loading': 'Chargement des données du jeu…',
  'imports.welcome.start': 'Commencer',
  'imports.welcome.createFailed': 'Impossible de créer tes données : {error}',
  'imports.welcome.importHeading': 'Ou importer un fichier',
  'imports.welcome.importText':
    'Un guide ou un pack au format Scrybe (ajouté au pack de départ), une copie complète de tes données, ou l’export du prototype « Grimoire ».',
} as const;
