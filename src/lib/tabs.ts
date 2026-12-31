import type { MessageKey } from './i18n.svelte';

export const TABS = [
  { id: 'draft', label: 'common.tab.draft' },
  { id: 'pool', label: 'common.tab.pool' },
  { id: 'champions', label: 'common.tab.champions' },
  { id: 'rules', label: 'common.tab.rules' },
  { id: 'sets', label: 'common.tab.sets' },
  { id: 'settings', label: 'common.tab.settings' },
  { id: 'help', label: 'help.tab' },
] as const satisfies readonly { id: string; label: MessageKey }[];

export type TabId = (typeof TABS)[number]['id'];

/** Reads a tab id from a URL hash, falling back to the draft tab. */
export function tabFromHash(hash: string): TabId {
  const id = hash.replace(/^#/, '');
  return TABS.find((tab) => tab.id === id)?.id ?? 'draft';
}

/**
 * The tab a key press goes to: Ctrl + 1 to 7, in the order of the navigation. Ignored with other
 * modifiers, so that the browser's own shortcuts keep working.
 */
export function tabFromShortcut(event: {
  key: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
}): TabId | undefined {
  if (!event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return undefined;
  const index = Number(event.key) - 1;
  return Number.isInteger(index) ? TABS[index]?.id : undefined;
}
