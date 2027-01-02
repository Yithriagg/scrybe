/** Help in the app (PLAN phase 11): getting started, demo, guided tours, "?" bubbles. */
export const help = {
  'help.tab': 'Aide',
  'help.tip.label': 'Explication',
  'help.tip.close': 'Fermer l’explication',
  'help.tip.provisional':
    'La draft n’est pas finie : ton champion n’est pas verrouillé, ou des alliés et des adversaires manquent encore. Les conseils se mettent à jour à chaque pick.',
  'help.tip.toCheck':
    'Cette page ou ce build porte une note « à vérifier » : son auteur (toi ou un guide importé) doute d’un choix. La note est dans « Pourquoi ? ».',
  'help.tip.extra':
    'Tes règles d’objets qui s’appliquent à cette draft, surtout à la compo des deux équipes. Le build ne change pas : ces objets s’y ajoutent, avec un bloc par raison dans la boutique (trois au maximum). Les objets pâles sont déjà dans ton build.',
  'help.tip.grimoire':
    'Scrybe écrit seulement sa propre page de runes « Grimoire » et ses sets d’objets « Grimoire – … ». S’il n’y a plus de place pour la page, il te demande laquelle remplacer. Rien n’est envoyé sans ce bouton.',
  'help.tip.blind':
    'En aveugle, le client cache les adversaires jusqu’à l’écran de chargement. Choisis ton adversaire probable sur sa lane pour avoir des conseils de matchup.',
  'help.tip.sources':
    'Les sites s’ouvrent avec le rôle réellement joué dans la draft. Un matchup rare ou hors rôle (Lee Sin top, par exemple) a peu de parties : leurs chiffres sont alors peu fiables.',
  'help.tip.bans':
    'Les adversaires de lane les plus durs pour ton champion (ou ton pool), d’après tes règles « Choix de pick ». Ceux déjà bannis ou voulus par un allié n’y sont pas. C’est à toi de bannir dans le client.',
  'help.tip.picks':
    'Score = bonus de maîtrise (main +3, confortable +1,5, dépannage 0) + les règles « Choix de pick » qui s’appliquent à la draft.',

  // Guide conversion
  'help.import.title': 'Convertir un guide avec une IA',
  'help.import.intro':
    'Un guide (PDF, site, vidéo, notes) devient un pack de règles que Scrybe sait importer. La conversion se fait hors de l’app, avec l’IA de ton choix.',
  'help.import.step1':
    'Copie le texte pour l’IA avec le bouton ci-dessous. Il contient la demande, le format attendu et un exemple.',
  'help.import.step2': 'Colle-le dans l’IA, ajoute le guide (fichier joint ou texte) et envoie.',
  'help.import.step3':
    'Enregistre sa réponse dans un fichier dont le nom finit par .json, et relis les points qu’elle signale à vérifier.',
  'help.import.step4':
    'Importe ce fichier dans Paramètres → Guides et packs. Scrybe vérifie tout et te montre un aperçu avant d’enregistrer.',
  'help.import.copy': 'Copier le texte pour l’IA',
  'help.import.copied': 'Texte copié. Colle-le dans l’IA avec le guide.',
  'help.import.copyByHand':
    'La copie automatique a été refusée. Le texte est sélectionné ci-dessous : copie-le avec Ctrl + C.',
  'help.import.saveExample': 'Enregistrer l’exemple',
  'help.import.exampleSaved': 'Exemple enregistré : {path}',
  'help.import.exampleFailed': 'Impossible d’enregistrer l’exemple : {error}',
  'help.import.show': 'Voir le texte complet',
  'help.import.authors':
    'Un guide converti reste le travail de son auteur : garde-le pour toi, ou demande son accord avant de le partager.',

  // Getting started
  'help.start.title': 'Premiers pas',
  'help.start.intro':
    'Cinq étapes pour arriver à ta première recommandation. Chacune peut être passée, et cette liste se rouvre depuis l’onglet Aide.',
  'help.start.progress': '{done} / {total} faites',
  'help.start.hide': 'Masquer',
  'help.start.skip': 'Passer',
  'help.start.done': 'C’est fait',
  'help.start.skipped': 'passée',
  'help.start.finished': 'Tout est prêt. Bonne draft !',
  'help.start.reopen': 'Revoir les premiers pas',
  'help.start.tour': 'Visite guidée de l’app',
  'help.start.client.title': 'Connecter le client League',
  'help.start.client.text':
    'Lance League of Legends et connecte-toi : Scrybe trouve le client tout seul, sans mot de passe.',
  'help.start.client.ok': 'Client trouvé.',
  'help.start.client.now': 'En ce moment : {status}',
  'help.start.pool.title': 'Ajouter les champions que tu joues',
  'help.start.pool.text':
    'Ton pool : les champions que Scrybe peut te conseiller, avec ta maîtrise de chacun.',
  'help.start.pool.open': 'Ouvrir Mon pool',
  'help.start.champions.title': 'Vérifier leurs lanes et leurs tags',
  'help.start.champions.text':
    'Les lanes servent à deviner qui joue où ; les tags (Tank, Distance, Engage…) servent aux règles. Les valeurs de départ conviennent souvent.',
  'help.start.champions.open': 'Ouvrir Champions et tags',
  'help.start.flash.title': 'Choisir la touche de Saut éclair',
  'help.start.flash.text':
    'La touche sur laquelle Scrybe place Saut éclair quand il envoie tes sorts.',
  'help.start.draft.title': 'Essayer une draft',
  'help.start.draft.text':
    'Lance une partie (normale, classée ou personnalisée), ou essaie la démo : une draft enregistrée, sans le client.',
  'help.start.draft.demo': 'Lancer la démo',

  // Demo
  'help.demo.try': 'Essayer une draft de démo',
  'help.demo.tryText':
    'Pas de partie en cours ? La démo montre une draft enregistrée avec tes champions et tes règles. Rien n’est envoyé au client.',
  'help.demo.banner': 'Draft de démo',
  'help.demo.bannerText':
    'Une draft enregistrée, pour essayer l’écran. Rien n’est envoyé au client ; une vraie sélection des champions remplace la démo.',
  'help.demo.quit': 'Quitter la démo',
  'help.demo.noPush': 'Démo : rien n’est envoyé au client.',

  // Guided tour
  'help.tour.button': 'Visite de cet écran',
  'help.tours.title': 'Visites guidées',
  'help.tours.intro':
    'Chaque écran expliqué pas à pas. Le « ? » en haut de l’app lance la visite de l’écran ouvert.',
  'help.tour.step': 'Étape {n} sur {total}',
  'help.tour.prev': 'Précédent',
  'help.tour.next': 'Suivant',
  'help.tour.end': 'Terminer',
  'help.tour.close': 'Fermer la visite',
  'help.tour.nothing': 'Rien à montrer sur cet écran pour l’instant.',

  'help.tour.draft.board.title': 'Le plateau',
  'help.tour.draft.board.text':
    'Les bans et les picks arrivent du client en direct. Les lanes adverses sont devinées : pour corriger, fais glisser un champion vers une autre lane.',
  'help.tour.draft.recos.title': 'Ce que tes règles conseillent',
  'help.tour.draft.recos.text':
    'Sorts, page de runes et build pour ton champion contre ton adversaire, choisis par tes règles. « Pourquoi ? » montre les règles qui ont joué ; « Aussi possible » propose les autres choix.',
  'help.tour.draft.send.title': 'Envoyer au client',
  'help.tour.draft.send.text':
    'Un clic (ou Ctrl + Entrée) place la page de runes « Grimoire », le set d’objets « Grimoire – … » et tes sorts dans le client. Tes autres pages et sets ne sont jamais touchés.',
  'help.tour.draft.picks.title': 'Quel champion jouer ?',
  'help.tour.draft.picks.text':
    'Les champions de ton pool, classés par ta maîtrise et par tes règles de choix de pick. Chaque ligne dit pourquoi.',
  'help.tour.draft.analysis.title': 'Analyse des équipes',
  'help.tour.draft.analysis.text':
    'Dégâts physiques et magiques, profils et ce qui manque à chaque équipe, d’après les tags des champions.',
  'help.tour.draft.sources.title': 'Comparer avec internet',
  'help.tour.draft.sources.text':
    'U.GG, OP.GG, Lolalytics et OneTricks s’ouvrent sur ton champion, ton rôle et ton adversaire, à côté de tes propres choix.',
  'help.tour.pool.list.title': 'Ton pool',
  'help.tour.pool.list.text':
    'Chaque champion a une maîtrise : main, confortable ou dépannage. Elle donne un bonus dans « Quel champion jouer ? ».',
  'help.tour.pool.add.title': 'Ajouter un champion',
  'help.tour.pool.add.text': 'Tape son nom, choisis ta maîtrise, et il rejoint ton pool.',
  'help.tour.champions.tags.title': 'Les tags',
  'help.tour.champions.tags.text':
    'Des étiquettes (Tank, Distance, Engage…) rangées par groupe. Tes règles s’en servent dans leurs conditions. Tu peux en créer.',
  'help.tour.champions.list.title': 'Lanes et tags par champion',
  'help.tour.champions.list.text':
    'Clique sur un champion pour changer ses lanes (la première est la plus probable) et ses tags.',
  'help.tour.rules.new.title': 'Créer une règle',
  'help.tour.rules.new.text':
    'Une règle = des conditions (toutes vraies) et un effet : sorts, runes, build, objet, conseil ou choix de pick.',
  'help.tour.rules.filters.title': 'Retrouver une règle',
  'help.tour.rules.filters.text':
    'Cherche dans les noms et les textes, ou filtre par champion et par effet.',
  'help.tour.rules.list.title': 'Les règles',
  'help.tour.rules.list.text':
    'Une règle encadrée s’applique à la draft en cours. Pour les sorts, les runes et le build, la priorité la plus haute gagne.',
  'help.tour.sets.new.title': 'Pages de runes et builds',
  'help.tour.sets.new.text':
    'Crée une page de runes ou un build ; une règle le choisit ensuite selon la draft.',
  'help.tour.sets.list.title': 'Ta bibliothèque',
  'help.tour.sets.list.text':
    'Chaque page et chaque build indique son champion et combien de règles l’utilisent.',
  'help.tour.settings.prefs.title': 'Préférences',
  'help.tour.settings.prefs.text': 'La langue de l’app et la touche de Saut éclair.',
  'help.tour.settings.packs.title': 'Guides et packs',
  'help.tour.settings.packs.text':
    'Importe un guide converti avec la doc d’import, ou partage tes règles dans un fichier.',
  'help.tour.settings.data.title': 'Tes données',
  'help.tour.settings.data.text':
    'Tout est enregistré sur ton ordinateur, avec une sauvegarde à chaque démarrage.',
} as const;
