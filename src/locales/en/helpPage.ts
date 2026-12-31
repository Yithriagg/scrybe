/** Help page texts: the user guide inside the app and its search (helpPage). */
import type { Message } from '../../lib/i18n.svelte';
import type { helpPage as fr } from '../fr/helpPage';

export const helpPage: Record<keyof typeof fr, Message> = {
  'help.page.search': 'Search the guide',
  'help.page.searchPlaceholder': 'For example: runes, blind, backup…',
  'help.page.contents': 'Contents',
  'help.page.results': {
    one: '{count} part matches “{query}”.',
    other: '{count} parts match “{query}”.',
  },
  'help.page.noResult': 'Nothing in the guide matches “{query}”.',
  'help.page.clear': 'Clear the search',
  'help.page.problem': 'Something wrong?',
};
