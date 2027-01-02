import type { Message } from '../../lib/i18n.svelte';
import type { help as fr } from '../fr/help';

/** Help in the app (PLAN phase 11): getting started, demo, guided tours, “?” bubbles. */
export const help: Record<keyof typeof fr, Message> = {
  'help.tab': 'Help',
  'help.tip.label': 'Explanation',
  'help.tip.close': 'Close the explanation',
  'help.tip.provisional':
    'The draft is not finished: your champion is not locked, or some allies and enemies are still missing. The advice updates with each pick.',
  'help.tip.toCheck':
    'This page or build carries a “to check” note: its author (you or an imported guide) is unsure of a choice. The note is under “Why?”.',
  'help.tip.extra':
    'Your item rules that apply to this draft, mostly about both team comps. The build stays the same: these items are added to it, with one block per reason in the shop (three at most). Faded items are already in your build.',
  'help.tip.grimoire':
    'Scrybe only writes its own “Grimoire” rune page and its “Grimoire – …” item sets. If there is no room left for the page, it asks you which one to replace. Nothing is sent without this button.',
  'help.tip.blind':
    'In blind pick, the client hides the enemies until the loading screen. Choose your likely opponent on their lane to get matchup advice.',
  'help.tip.sources':
    'The sites open with the role actually played in the draft. A rare or off-role matchup (Lee Sin top, for example) has few games: their numbers are then not reliable.',
  'help.tip.bans':
    'The hardest lane opponents for your champion (or your pool), from your “Pick choice” rules. Champions already banned or wanted by an ally are left out. You ban in the client yourself.',
  'help.tip.picks':
    'Score = mastery bonus (main +3, comfortable +1.5, backup 0) + the “Pick choice” rules that apply to the draft.',

  // Guide conversion
  'help.import.title': 'Convert a guide with an AI',
  'help.import.intro':
    'A guide (PDF, website, video, notes) becomes a pack of rules Scrybe can import. The conversion happens outside the app, with the AI of your choice.',
  'help.import.step1':
    'Copy the text for the AI with the button below. It holds the request, the expected format and an example.',
  'help.import.step2': 'Paste it into the AI, add the guide (attached file or text) and send.',
  'help.import.step3':
    'Save its answer in a file whose name ends with .json, and read again the points it marks to check.',
  'help.import.step4':
    'Import that file in Settings → Guides and packs. Scrybe checks everything and shows you a preview before saving.',
  'help.import.copy': 'Copy the text for the AI',
  'help.import.copied': 'Text copied. Paste it into the AI with the guide.',
  'help.import.copyByHand':
    'Automatic copy was refused. The text is selected below: copy it with Ctrl + C.',
  'help.import.saveExample': 'Save the example',
  'help.import.exampleSaved': 'Example saved: {path}',
  'help.import.exampleFailed': 'Could not save the example: {error}',
  'help.import.show': 'See the full text',
  'help.import.authors':
    'A converted guide is still its author’s work: keep it for yourself, or ask for permission before sharing it.',

  // Getting started
  'help.start.title': 'Getting started',
  'help.start.intro':
    'Five steps to your first recommendation. Each one can be skipped, and this list opens again from the Help tab.',
  'help.start.progress': '{done} / {total} done',
  'help.start.hide': 'Hide',
  'help.start.skip': 'Skip',
  'help.start.done': 'Done',
  'help.start.skipped': 'skipped',
  'help.start.finished': 'All set. Good draft!',
  'help.start.reopen': 'Show getting started again',
  'help.start.tour': 'Guided tour of the app',
  'help.start.client.title': 'Connect the League client',
  'help.start.client.text':
    'Start League of Legends and sign in: Scrybe finds the client by itself, with no password.',
  'help.start.client.ok': 'Client found.',
  'help.start.client.now': 'Right now: {status}',
  'help.start.pool.title': 'Add the champions you play',
  'help.start.pool.text':
    'Your pool: the champions Scrybe can suggest to you, with how well you play each one.',
  'help.start.pool.open': 'Open My pool',
  'help.start.champions.title': 'Check their lanes and tags',
  'help.start.champions.text':
    'Lanes are used to guess who plays where; tags (Tank, Ranged, Engage…) are used by the rules. The starting values are often fine.',
  'help.start.champions.open': 'Open Champions & tags',
  'help.start.flash.title': 'Choose the Flash key',
  'help.start.flash.text': 'The key Scrybe puts Flash on when it sends your spells.',
  'help.start.draft.title': 'Try a draft',
  'help.start.draft.text':
    'Start a game (normal, ranked or custom), or try the demo: a recorded draft, without the client.',
  'help.start.draft.demo': 'Start the demo',

  // Demo
  'help.demo.try': 'Try a demo draft',
  'help.demo.tryText':
    'No game right now? The demo shows a recorded draft with your champions and your rules. Nothing is sent to the client.',
  'help.demo.banner': 'Demo draft',
  'help.demo.bannerText':
    'A recorded draft, to try the screen. Nothing is sent to the client; a real champion select replaces the demo.',
  'help.demo.quit': 'Leave the demo',
  'help.demo.noPush': 'Demo: nothing is sent to the client.',

  // Guided tour
  'help.tour.button': 'Tour of this screen',
  'help.tours.title': 'Guided tours',
  'help.tours.intro':
    'Each screen explained step by step. The “?” at the top of the app starts the tour of the open screen.',
  'help.tour.step': 'Step {n} of {total}',
  'help.tour.prev': 'Back',
  'help.tour.next': 'Next',
  'help.tour.end': 'Finish',
  'help.tour.close': 'Close the tour',
  'help.tour.nothing': 'Nothing to show on this screen yet.',

  'help.tour.draft.board.title': 'The board',
  'help.tour.draft.board.text':
    'Bans and picks come live from the client. Enemy lanes are guessed: to fix one, drag a champion to another lane.',
  'help.tour.draft.recos.title': 'What your rules suggest',
  'help.tour.draft.recos.text':
    'Spells, rune page and build for your champion against your opponent, chosen by your rules. “Why?” shows the rules that applied; “Also possible” offers the other choices.',
  'help.tour.draft.send.title': 'Send to the client',
  'help.tour.draft.send.text':
    'One click (or Ctrl + Enter) puts the “Grimoire” rune page, the “Grimoire – …” item set and your spells in the client. Your other pages and sets are never touched.',
  'help.tour.draft.picks.title': 'Which champion to play?',
  'help.tour.draft.picks.text':
    'The champions of your pool, ranked by how well you play them and by your pick choice rules. Each line says why.',
  'help.tour.draft.analysis.title': 'Team analysis',
  'help.tour.draft.analysis.text':
    'Physical and magic damage, profiles and what each team lacks, from the champions’ tags.',
  'help.tour.draft.sources.title': 'Compare with the web',
  'help.tour.draft.sources.text':
    'U.GG, OP.GG, Lolalytics and OneTricks open on your champion, your role and your opponent, next to your own choices.',
  'help.tour.pool.list.title': 'Your pool',
  'help.tour.pool.list.text':
    'Each champion has a mastery: main, comfortable or backup. It gives a bonus in “Which champion to play?”.',
  'help.tour.pool.add.title': 'Add a champion',
  'help.tour.pool.add.text': 'Type its name, choose your mastery, and it joins your pool.',
  'help.tour.champions.tags.title': 'Tags',
  'help.tour.champions.tags.text':
    'Labels (Tank, Ranged, Engage…) sorted into groups. Your rules use them in their conditions. You can create your own.',
  'help.tour.champions.list.title': 'Lanes and tags per champion',
  'help.tour.champions.list.text':
    'Click a champion to change its lanes (the first one is the most likely) and its tags.',
  'help.tour.rules.new.title': 'Create a rule',
  'help.tour.rules.new.text':
    'A rule = conditions (all true) and an effect: spells, runes, build, item, tip or pick choice.',
  'help.tour.rules.filters.title': 'Find a rule',
  'help.tour.rules.filters.text': 'Search names and texts, or filter by champion and by effect.',
  'help.tour.rules.list.title': 'The rules',
  'help.tour.rules.list.text':
    'A highlighted rule applies to the current draft. For spells, runes and the build, the highest priority wins.',
  'help.tour.sets.new.title': 'Rune pages and builds',
  'help.tour.sets.new.text':
    'Create a rune page or a build; a rule then picks it depending on the draft.',
  'help.tour.sets.list.title': 'Your library',
  'help.tour.sets.list.text': 'Each page and build shows its champion and how many rules use it.',
  'help.tour.settings.prefs.title': 'Preferences',
  'help.tour.settings.prefs.text': 'The app language and the Flash key.',
  'help.tour.settings.packs.title': 'Guides and packs',
  'help.tour.settings.packs.text':
    'Import a guide converted with the import docs, or share your rules in a file.',
  'help.tour.settings.data.title': 'Your data',
  'help.tour.settings.data.text':
    'Everything is saved on your computer, with a backup at every start.',
};
