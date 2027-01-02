/** Help texts (helpScreens): "?" explanations and empty screens of the edit screens and settings. */
export const helpScreens = {
  // Pool.
  'help.screen.mastery':
    'La maîtrise dit à quel point tu es à l’aise : main (+3), confortable (+1,5) ou dépannage (0). Ce bonus s’ajoute au score de chaque pick proposé, donc un main remonte en tête à matchup égal.',
  'help.screen.poolEmpty':
    'Ton pool est vide. Ajoute ci-dessous les champions que tu joues : Scrybe ne propose des picks que parmi eux, et leurs règles propres s’appliquent quand tu les joues.',

  // Champions.
  'help.screen.tags':
    'Les tags décrivent les champions (classe, rôle, profil, type de dégâts). Ce sont eux que testent les conditions des règles, par exemple « Adversaire de lane a le tag Tank ». Le groupe sert seulement à les ranger dans la fiche d’un champion.',
  'help.screen.lanes':
    'Touche les lanes dans l’ordre où le champion les joue le plus. Quand le client ne dit pas qui va où, Scrybe devine les lanes en partant de la première de chaque champion.',
  'help.screen.championsNone':
    'Aucun champion ne correspond. Vérifie l’orthographe ou efface la recherche et le filtre de tag.',

  // Rules.
  'help.screen.rulesNone':
    'Tu n’as encore aucune règle. Crée-en une avec « Nouvelle règle », ou importe un pack dans Paramètres, « Guides et packs ».',
  'help.screen.rulesNoMatch':
    'Aucune règle ne correspond. Efface la recherche ou les filtres, ou crée une nouvelle règle.',
  'help.screen.clearFilters': 'Effacer les filtres',
  'help.screen.scope':
    'Une règle liée à un champion ne joue que quand tu le joues. « Tous les champions » en fait une règle générale, valable quel que soit ton pick. À priorité égale, la règle du champion passe avant la règle générale.',
  'help.screen.priority':
    'Pour les sorts, les runes et le build, une seule règle gagne : celle de plus forte priorité. À égalité, la règle du champion passe avant les règles générales, puis celle qui a le plus de conditions. Les objets et les conseils, eux, s’ajoutent tous.',
  'help.screen.conditions':
    'Toutes les conditions doivent être vraies en même temps pour que la règle s’applique. Sans condition, la règle s’applique toujours : c’est ton choix par défaut.',
  'help.screen.kind':
    'L’effet dit ce que la règle propose : des sorts d’invocateur, une de tes pages de runes, un de tes builds, un objet à ajuster, un conseil de jeu, ou un bonus ou malus au classement d’un pick de ton pool.',
  'help.screen.ruleItems':
    'Quand la règle s’applique, ces objets s’affichent sous le build et partent dans le client, dans un bloc au nom de la règle. Le texte, lui, reste un conseil affiché dans la draft.',
  'help.screen.ruleSet':
    'Une règle de runes ou de build pointe vers une page ou un build que tu as créé dans l’onglet « Runes et builds ». Seuls ceux du même champion, ou pour tous les champions, sont proposés.',

  // Rune pages and builds.
  'help.screen.sets':
    'Une page de runes ou un build ne s’applique jamais seul : une règle de runes ou de build le choisit. « utilisé par N règles » compte ces règles ; à 0, il ne sera jamais proposé.',
  'help.screen.setsNone':
    'Tu n’as encore aucune page de runes ni aucun build. Crée-en un avec les boutons ci-dessus, puis choisis-le dans une règle.',
  'help.screen.setsNoMatch':
    'Rien ne correspond. Efface la recherche ou les filtres, ou crée une nouvelle page ou un nouveau build.',

  // Settings.
  'help.screen.grimoire':
    'Au clic sur « Envoyer au client », Scrybe écrit sa page de runes « Grimoire » et ses sets d’objets « Grimoire – … », et met Saut éclair sur la touche choisie ici. Tes autres pages et sets ne sont jamais touchés.',
  'help.screen.backups':
    'Une copie de tes données est faite à chaque démarrage et avant chaque opération risquée (import, restauration, retrait d’un pack, nouveau patch). Restaurer remplace tes données actuelles, après en avoir fait une copie.',
  'help.screen.packs':
    'Un pack ajoute des règles, des pages et des builds. Le retirer supprime ceux que tu n’as pas modifiés ; ceux que tu as modifiés deviennent les tiens et restent. Une sauvegarde est faite juste avant.',
} as const;
