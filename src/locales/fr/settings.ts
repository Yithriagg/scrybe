// French messages: settings area (PLAN phase 10). Keys start with "settings.".
export const settings = {
  // Settings view.
  'settings.prefs.title': 'Préférences',
  'settings.lang.legend': 'Langue / Language',
  'settings.lang.fr': 'Français',
  'settings.lang.en': 'English',
  'settings.flash.legend': 'Touche de Saut éclair',
  'settings.flash.hint': 'Utilisé quand l’application envoie tes sorts au client.',
  'settings.data.title': 'Mes données',
  'settings.data.intro':
    'Tes tags, champions, règles, pages de runes, builds et pool sont enregistrés sur ton ordinateur à chaque modification. Une sauvegarde automatique est faite à chaque démarrage (les 30 dernières sont gardées).',
  'settings.data.export': 'Exporter une copie',
  'settings.data.showBackups': 'Voir les sauvegardes',
  'settings.data.startOver': 'Repartir de zéro…',
  'settings.data.exported': 'Copie de tes données enregistrée : {path}',
  'settings.data.exportFailed': 'Impossible d’exporter tes données : {error}',
  'settings.data.listFailed': 'Impossible de lister les sauvegardes : {error}',
  'settings.data.restored': 'Sauvegarde du {when} restaurée.',
  'settings.data.restoreFailed': 'Impossible de restaurer cette sauvegarde : {error}',
  'settings.backup.when': '{date} à {time}',
  'settings.backup.withReason': '{when} ({reason})',
  'settings.backup.reason.start': 'démarrage',
  'settings.backup.reason.import': 'avant un import',
  'settings.backup.reason.restore': 'avant une restauration',
  'settings.backup.reason.startOver': 'avant de repartir de zéro',
  'settings.backup.reason.packRemoval': 'avant le retrait d’un pack',
  'settings.backup.reason.patch': 'avant un patch',
  'settings.backup.line': '{when} · {kb} Ko',
  'settings.backup.restore': 'Restaurer',
  'settings.backup.confirm': 'Confirmer : remplacer mes données ?',
  'settings.backup.none': 'Aucune sauvegarde pour l’instant.',
  'settings.game.title': 'Données du jeu',
  'settings.game.intro':
    'Noms français et icônes des champions, objets, runes et sorts, téléchargés depuis Riot Data Dragon et gardés sur ton ordinateur. À chaque nouveau patch (vérifié au démarrage puis toutes les 4 heures), l’app contrôle tes builds et pages de runes et marque « À vérifier » ce qui a changé.',
  'settings.game.upToDate': 'Version {version} : à jour.',
  'settings.game.notChecked':
    'Version {version} : impossible de vérifier s’il existe une version plus récente (hors ligne ?).',
  'settings.game.setsChecked':
    'Tes builds et pages de runes ont été vérifiés pour le patch {version}.',
  'settings.game.loading': 'Vérification ou téléchargement en cours…',
  'settings.game.files': '{done} / {total} fichiers',
  'settings.game.refresh': 'Actualiser',
  'settings.journal.title': 'Journal de débogage',
  'settings.journal.intro':
    'Le journal contient ce que l’application a reçu du client. Les noms des joueurs et leurs identifiants y sont masqués.',
  'settings.journal.export': 'Exporter le journal',
  'settings.journal.exported': 'Journal enregistré : {path}',
  'settings.journal.exportFailed': 'Impossible d’enregistrer le journal : {error}',
  'settings.news.title': 'Nouveautés',
  'settings.news.version': 'Version {version}',
  'settings.news.close': 'C’est noté',
  'settings.news.open': 'Voir les nouveautés',
  'settings.news.091.items':
    'Objets selon la draft : sous le build, Scrybe ajoute des objets selon la compo des deux équipes et les envoie dans le client. Pour tes règles existantes, commence par « Choisir les objets » dans l’onglet Règles.',
  'settings.news.091.bans':
    'Bans conseillés : avant les picks, les adversaires de lane les plus durs pour ton pool, d’après tes règles de pick.',
  'settings.news.091.lanes':
    'Échanger deux lanes est plus simple, et Scrybe te demande de confirmer ton adversaire de lane. Dans ton pool, les champions bannis ou déjà pris passent en gris.',
  'settings.news.091.resend':
    'Si les recommandations changent après ton envoi, « Renvoyer » met à jour ce qui a changé.',
  'settings.news.091.runes':
    'Une page de runes incomplète s’envoie quand même : tu la finis dans le client.',
  'settings.news.091.skills':
    'L’ordre de max des compétences s’affiche en grand, sous les sorts d’invocateur.',
  'settings.news.091.copy':
    'Scrybe te rappelle de temps en temps d’exporter une copie de tes données.',
  'settings.copy.title': 'Pense à exporter une copie de tes données.',
  'settings.copy.none':
    'Tu n’en as pas encore fait. Désinstaller Scrybe efface tes données et leurs sauvegardes : une copie dans tes téléchargements les protège.',
  'settings.copy.old':
    'La dernière date du {date}, et tes données ont changé depuis. Désinstaller Scrybe les efface, sauvegardes comprises.',
  'settings.copy.later': 'Plus tard',
  'settings.copy.never': 'Ne plus me le rappeler',
  'settings.about.title': 'À propos',
  'settings.about.tagline': '{app}, ton coach de draft.',
  'settings.about.version': 'Version {version}.',
  'settings.about.noVersion': 'Version indisponible.',
  'settings.about.privacyTitle': 'Confidentialité',
  'settings.about.privacy':
    'Pas de compte, pas de publicité, aucune statistique d’usage. Tes données restent sur ton ordinateur et ne sont envoyées nulle part. Scrybe lit la draft dans le client League de ton PC et n’y écrit que quand tu cliques sur « Envoyer au client ». Sur Internet, il télécharge seulement les données du jeu publiées par Riot, et ouvre les sites de comparaison quand tu le demandes.',
  // Patch banner.
  'settings.patchBanner.patch': 'Patch {version}',
  'settings.patchBanner.previous': '(avant : {version})',
  'settings.patchBanner.marked': {
    one: '{count} page ou build marqué « À vérifier ».',
    other: '{count} pages ou builds marqués « À vérifier ».',
  },
  'settings.patchBanner.openSets': 'Ouvre {link} et filtre « À vérifier ».',
  'settings.patchBanner.details': 'Détail',
  'settings.patchBanner.issues': ' : {issues}',
  'settings.patchBanner.nothing': 'rien à corriger dans tes builds et pages de runes.',
  'settings.patchBanner.itemChanges': 'Objets de tes builds modifiés ({count})',
  'settings.patchBanner.unknown':
    'Champions inconnus de ce patch dans tes données (renommés ou retirés) : {list}.',
  'settings.patchBanner.hide': 'Masquer',
  'settings.patchBanner.fresh': {
    one: 'Nouveau champion : {list}.',
    other: '{count} nouveaux champions : {list}.',
  },
  'settings.patchBanner.review': 'Voir et ajouter',
  'settings.patchBanner.dialogTitle': 'Nouveaux champions',
  'settings.patchBanner.dialogIntro':
    'Valeurs proposées d’après les classes de Riot (Combattant, Mage…). Tu pourras les corriger ensuite dans « {tab} ».',
  'settings.patchBanner.lanes': 'Lanes : {lanes}',
  'settings.patchBanner.tags': 'Tags : {tags}',
  'settings.patchBanner.later': 'Plus tard',
  'settings.patchBanner.add': 'Ajouter',
  // Patch check (src/engine/patch.ts).
  'settings.patch.itemFallback': 'Objet n° {id}',
  'settings.patch.runeFallback': 'Rune n° {id}',
  'settings.patch.itemGone': '« {name} » n’existe plus',
  'settings.patch.itemNotInShop': '« {name} » n’est plus en boutique',
  'settings.patch.renamed': '« {old} » s’appelle maintenant « {name} »',
  'settings.patch.repriced': '« {old} » {before} → {after} PO',
  'settings.patch.renamedRepriced':
    '« {old} » s’appelle maintenant « {name} », {before} → {after} PO',
  'settings.patch.primaryGone': 'l’arbre principal « {name} » n’existe plus',
  'settings.patch.secondaryGone': 'l’arbre secondaire « {name} » n’existe plus',
  'settings.patch.notKeystone': '« {name} » n’est plus une keystone de {tree}',
  'settings.patch.misplaced': '« {name} » n’est plus à sa place dans {tree}',
  'settings.patch.notInTree': '« {name} » n’est plus dans {tree}',
  'settings.patch.sameRow':
    'les deux runes secondaires sont maintenant sur la même ligne de {tree}',
  'settings.patch.shard': 'le fragment « {name} » n’est plus valable',
  'settings.patch.separator': ' ; ',
  'settings.patch.note': 'Patch {version} : {issues}.',
  // User data store and push.
  'settings.userData.readFailed': 'Impossible de lire tes données : {error}.',
  'settings.userData.saveFailed':
    'La sauvegarde a échoué : {error}. Tes dernières modifications ne sont pas enregistrées.',
  'settings.data.uninstall':
    'Désinstaller Scrybe efface aussi ces données et leurs sauvegardes. Exporte une copie avant : elle va dans tes téléchargements.',
  'settings.backup.reason.damaged': 'fichier illisible, gardé tel quel',
  'settings.recovery.title': 'Tes données ne peuvent pas être lues',
  'settings.recovery.text':
    'Le fichier est abîmé ou bloqué par un autre programme. Rien n’a été effacé. Redémarre Scrybe, ou restaure une sauvegarde.',
  'settings.recovery.screenTitle': 'Cet écran ne peut pas s’afficher',
  'settings.recovery.screenText':
    'Les autres onglets restent utilisables. Si le problème revient, restaure une sauvegarde et exporte le journal dans les paramètres.',
  'settings.recovery.retry': 'Réessayer',
  'settings.recovery.backups': 'Restaurer une sauvegarde',
  'settings.recovery.otherwise': 'Sans sauvegarde utilisable',
  'settings.recovery.startOverText':
    'Tu peux repartir de zéro ou importer une copie. Le fichier illisible est gardé parmi les sauvegardes.',
  'settings.userData.notData': 'le fichier ne contient pas de données Scrybe',
  'settings.userData.lost': {
    one: '{count} élément illisible a été laissé de côté.',
    other: '{count} éléments illisibles ont été laissés de côté.',
  },
  'settings.push.runesPending': 'Runes en attente : choisis la page à remplacer.',
} as const;
