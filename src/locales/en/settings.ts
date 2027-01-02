// English messages: settings area. Same keys as src/locales/fr/settings.ts.
import type { settings as fr } from '../fr/settings';
import type { Message } from '../../lib/i18n.svelte';

export const settings: Record<keyof typeof fr, Message> = {
  // Settings view.
  'settings.prefs.title': 'Preferences',
  'settings.lang.legend': 'Langue / Language',
  'settings.lang.fr': 'Français',
  'settings.lang.en': 'English',
  'settings.flash.legend': 'Flash key',
  'settings.flash.hint': 'Used when the app sends your spells to the client.',
  'settings.data.title': 'My data',
  'settings.data.intro':
    'Your tags, champions, rules, rune pages, builds and pool are saved on your computer with every change. An automatic backup is made at every start (the last 30 are kept).',
  'settings.data.export': 'Export a copy',
  'settings.data.showBackups': 'View backups',
  'settings.data.startOver': 'Start over…',
  'settings.data.exported': 'Copy of your data saved: {path}',
  'settings.data.exportFailed': 'Could not export your data: {error}',
  'settings.data.listFailed': 'Could not list the backups: {error}',
  'settings.data.restored': 'Backup from {when} restored.',
  'settings.data.restoreFailed': 'Could not restore this backup: {error}',
  'settings.backup.when': '{date} at {time}',
  'settings.backup.withReason': '{when} ({reason})',
  'settings.backup.reason.start': 'start',
  'settings.backup.reason.import': 'before an import',
  'settings.backup.reason.restore': 'before a restore',
  'settings.backup.reason.startOver': 'before starting over',
  'settings.backup.reason.packRemoval': 'before removing a pack',
  'settings.backup.reason.patch': 'before a patch',
  'settings.backup.line': '{when} · {kb} KB',
  'settings.backup.restore': 'Restore',
  'settings.backup.confirm': 'Confirm: replace my data?',
  'settings.backup.none': 'No backups yet.',
  'settings.game.title': 'Game data',
  'settings.game.intro':
    'Names and icons of champions, items, runes and spells, downloaded from Riot Data Dragon and kept on your computer. With every new patch (checked at start, then every 4 hours), the app checks your builds and rune pages and marks what changed as “To check”.',
  'settings.game.upToDate': 'Version {version}: up to date.',
  'settings.game.notChecked': 'Version {version}: could not check for a newer version (offline?).',
  'settings.game.setsChecked': 'Your builds and rune pages were checked for patch {version}.',
  'settings.game.loading': 'Checking or downloading…',
  'settings.game.files': '{done} / {total} files',
  'settings.game.refresh': 'Refresh',
  'settings.journal.title': 'Debug log',
  'settings.journal.intro':
    'The log holds what the app received from the client. Player names and IDs are masked.',
  'settings.journal.export': 'Export log',
  'settings.journal.exported': 'Log saved: {path}',
  'settings.journal.exportFailed': 'Could not save the log: {error}',
  'settings.news.title': 'What’s new',
  'settings.news.version': 'Version {version}',
  'settings.news.close': 'Got it',
  'settings.news.open': 'See what’s new',
  'settings.news.091.items':
    'Items for the draft: under the build, Scrybe adds items based on both team comps and sends them to the client. For your existing rules, start with “Choose the items” in the Rules tab.',
  'settings.news.091.bans':
    'Suggested bans: before the picks, the toughest lane opponents for your pool, based on your pick rules.',
  'settings.news.091.lanes':
    'Swapping two lanes is easier, and Scrybe asks you to confirm your lane opponent. In your pool, champions that are banned or already picked turn grey.',
  'settings.news.091.resend':
    'If the recommendations change after you send them, “Send again” updates what changed.',
  'settings.news.091.runes': 'An incomplete rune page is sent anyway: you finish it in the client.',
  'settings.news.091.skills': 'The skill max order shows in large, under the summoner spells.',
  'settings.news.091.copy': 'Scrybe reminds you from time to time to export a copy of your data.',
  'settings.copy.title': 'Remember to export a copy of your data.',
  'settings.copy.none':
    'You haven’t made one yet. Uninstalling Scrybe deletes your data and its backups: a copy in your downloads keeps it safe.',
  'settings.copy.old':
    'The last one is from {date}, and your data has changed since. Uninstalling Scrybe deletes it, backups included.',
  'settings.copy.later': 'Later',
  'settings.copy.never': 'Don’t remind me again',
  'settings.about.title': 'About',
  'settings.about.tagline': '{app}, your draft coach.',
  'settings.about.version': 'Version {version}.',
  'settings.about.noVersion': 'Version unavailable.',
  'settings.about.privacyTitle': 'Privacy',
  'settings.about.privacy':
    'No account, no ads, no usage statistics. Your data stays on your computer and is sent nowhere. Scrybe reads the draft from the League client on your PC and only writes to it when you click “Send to client”. On the internet, it only downloads the game data Riot publishes, and opens the comparison sites when you ask.',
  // Patch banner.
  'settings.patchBanner.patch': 'Patch {version}',
  'settings.patchBanner.previous': '(previous: {version})',
  'settings.patchBanner.marked': {
    one: '{count} page or build marked “To check”.',
    other: '{count} pages or builds marked “To check”.',
  },
  'settings.patchBanner.openSets': 'Open {link} and filter “To check”.',
  'settings.patchBanner.details': 'Details',
  'settings.patchBanner.issues': ': {issues}',
  'settings.patchBanner.nothing': 'nothing to fix in your builds and rune pages.',
  'settings.patchBanner.itemChanges': 'Items of your builds that changed ({count})',
  'settings.patchBanner.unknown':
    'Champions in your data that this patch does not know (renamed or removed): {list}.',
  'settings.patchBanner.hide': 'Hide',
  'settings.patchBanner.fresh': {
    one: 'New champion: {list}.',
    other: '{count} new champions: {list}.',
  },
  'settings.patchBanner.review': 'Review and add',
  'settings.patchBanner.dialogTitle': 'New champions',
  'settings.patchBanner.dialogIntro':
    'Values suggested from Riot’s classes (Fighter, Mage…). You can fix them later in “{tab}”.',
  'settings.patchBanner.lanes': 'Lanes: {lanes}',
  'settings.patchBanner.tags': 'Tags: {tags}',
  'settings.patchBanner.later': 'Later',
  'settings.patchBanner.add': 'Add',
  // Patch check (src/engine/patch.ts).
  'settings.patch.itemFallback': 'Item #{id}',
  'settings.patch.runeFallback': 'Rune #{id}',
  'settings.patch.itemGone': '“{name}” no longer exists',
  'settings.patch.itemNotInShop': '“{name}” is no longer in the shop',
  'settings.patch.renamed': '“{old}” is now called “{name}”',
  'settings.patch.repriced': '“{old}” {before} → {after} gold',
  'settings.patch.renamedRepriced': '“{old}” is now called “{name}”, {before} → {after} gold',
  'settings.patch.primaryGone': 'the primary tree “{name}” no longer exists',
  'settings.patch.secondaryGone': 'the secondary tree “{name}” no longer exists',
  'settings.patch.notKeystone': '“{name}” is no longer a keystone of {tree}',
  'settings.patch.misplaced': '“{name}” is no longer in its row in {tree}',
  'settings.patch.notInTree': '“{name}” is no longer in {tree}',
  'settings.patch.sameRow': 'both secondary runes are now in the same row of {tree}',
  'settings.patch.shard': 'the shard “{name}” is no longer valid',
  'settings.patch.separator': '; ',
  'settings.patch.note': 'Patch {version}: {issues}.',
  // User data store and push.
  'settings.userData.readFailed': 'Could not read your data: {error}.',
  'settings.userData.saveFailed': 'Saving failed: {error}. Your latest changes are not saved.',
  'settings.data.uninstall':
    'Uninstalling Scrybe also deletes this data and its backups. Export a copy first: it goes to your downloads.',
  'settings.backup.reason.damaged': 'unreadable file, kept as is',
  'settings.recovery.title': 'Your data cannot be read',
  'settings.recovery.text':
    'The file is damaged or locked by another program. Nothing was deleted. Restart Scrybe, or restore a backup.',
  'settings.recovery.screenTitle': 'This screen cannot be shown',
  'settings.recovery.screenText':
    'The other tabs still work. If the problem comes back, restore a backup and export the log in Settings.',
  'settings.recovery.retry': 'Try again',
  'settings.recovery.backups': 'Restore a backup',
  'settings.recovery.otherwise': 'Without a usable backup',
  'settings.recovery.startOverText':
    'You can start over or import a copy. The unreadable file is kept among the backups.',
  'settings.userData.notData': 'the file does not hold Scrybe data',
  'settings.userData.lost': {
    one: '{count} unreadable entry was left out.',
    other: '{count} unreadable entries were left out.',
  },
  'settings.push.runesPending': 'Runes on hold: choose the page to replace.',
};
