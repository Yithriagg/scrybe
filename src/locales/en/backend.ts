// English messages: backend area. Same keys as src/locales/fr/backend.ts.
import type { backend as fr } from '../fr/backend';
import type { Message } from '../../lib/i18n.svelte';

export const backend: Record<keyof typeof fr, Message> = {
  'backend.push.runesDone': 'Rune page “{page}” applied and selected.',
  'backend.push.runesFailed': 'Runes not applied: {reason}.',
  'backend.push.itemSetDone': 'Item set “{title}” applied.',
  'backend.push.itemSetFailed': 'Item set not applied: {reason}.',
  'backend.push.spellsDone': 'Summoner spells applied.',
  'backend.push.spellsFailed': 'Spells not applied: {reason}.',
  'backend.push.clientClosed': 'The League client is not open.',
  'backend.push.unreachable': 'Client unreachable: {reason}.',
  'backend.push.inGame': 'A game is in progress: nothing is sent to the client during a game.',
  'backend.reason.pageGone': 'the chosen page no longer exists, try again',
  'backend.reason.unexpectedItemSets': 'unexpected answer from the client (itemSets)',
  'backend.reason.badSetTitle': 'invalid set title',
  'backend.reason.noAnswer': 'the client is not answering (details in the log)',
  'backend.reason.offline': 'the client stopped answering',
  'backend.reason.refused': 'the client refused the request (details in the log)',
  'backend.reason.incompletePage': 'the client does not accept this incomplete page',
  'backend.reason.pageNotKept': 'the client did not keep the page as sent',
  'backend.reason.createdPageMissing': 'the new page cannot be found',
  'backend.reason.noSummonerId': 'summoner ID not found',
  'backend.reason.readBackFailed': 'could not read the sets back',
  'backend.reason.setsNotKept': 'the client did not keep the sets as sent',
  'backend.reason.spellsOnlyInChampSelect': 'spells can only be changed during champion select',
  'backend.reason.seatMissing': 'your spot in champion select cannot be found',
  'backend.reason.spellsNotKept': 'the client did not keep these spells',
  'backend.file.tooBig': 'File too large.',
  'backend.file.badName': 'File name refused: {name}',
  'backend.sources.badAddress': 'Invalid address: {address}',
  'backend.sources.notAllowed': 'Site not allowed for sources: {address}',
  'backend.sources.openFailed': 'Could not open the sources window: {error}',
  'backend.ddragon.downloadFailed':
    'Could not download game data (Data Dragon). Check your connection: retrying in a minute.',
};
