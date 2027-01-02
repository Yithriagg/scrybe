/**
 * What "Appliquer dans le client" sends (SPEC §7), built from the chosen rules and sets. Pure:
 * the Rust side (src-tauri/src/lcu/push.rs) only talks to the client.
 */

import { t, type MessageKey } from '../lib/i18n.svelte';
import { isItemId, isLegacy, type AnySet, type BuildList, type Rule } from '../lib/model';
import { spellSlots } from './recommend';
import type { Situational } from './situational';

/** Mirrors `RunePage` in src-tauri/src/lcu/push.rs. */
export interface RunePage {
  primaryStyleId: number;
  subStyleId: number;
  /** Keystone, 3 primary runes, 2 secondary runes, 3 shards. */
  selectedPerkIds: number[];
}

/** Mirrors `ItemSet` in src-tauri/src/lcu/push.rs. */
export interface ItemSet {
  championKey: number;
  title: string;
  blocks: { type: string; items: string[] }[];
}

/** Mirrors `Spells` in src-tauri/src/lcu/push.rs: spell1Id is on D, spell2Id on F. */
export interface Spells {
  spell1Id: number;
  spell2Id: number;
}

/** Mirrors `PushRequest` in src-tauri/src/lcu/push.rs. */
export interface PushRequest {
  runes?: RunePage;
  /** A page the user agreed to replace when no page slot is free. */
  replacePageId?: number;
  itemSet?: ItemSet;
  spells?: Spells;
}

export const ITEM_SET_PREFIX = 'Grimoire – ';
/** Item set blocks, titled in the interface language (the titles show in the client). */
const BLOCKS: [BuildList, MessageKey][] = [
  ['start', 'draft.push.block.start'],
  ['core', 'draft.push.block.core'],
  ['boots', 'draft.push.block.boots'],
  ['sit', 'draft.push.block.sit'],
];
const SETS_TAB = () => ({ tab: t('common.tab.sets') });

/** A part that cannot be sent, with the reason in the interface language. */
export interface Problem {
  problem: string;
}

/**
 * The page to send. A page with missing runes is sent too, with 0 in their place, so that the user
 * can finish it in the client; it only needs its two trees and its keystone.
 * @param rowOf the row of a primary rune (0 to 2), to place the runes of a page that lacks some
 */
export function runePage(
  set: AnySet | undefined,
  rowOf: (rune: number) => number = () => -1,
): RunePage | Problem {
  if (!set) return { problem: t('draft.push.noRunes') };
  if (isLegacy(set) || set.kind !== 'runes') {
    return { problem: t('draft.push.legacyRunes', SETS_TAB()) };
  }
  if (!set.key || !set.p || !set.s) {
    return { problem: t('draft.push.incompleteRunes', SETS_TAB()) };
  }
  const slots = (runes: (number | null)[], n: number) =>
    Array.from({ length: n }, (_, i) => runes[i] || 0);
  let primary = slots(set.pr, 3);
  if (set.pr.length < 3) {
    primary = [0, 0, 0];
    for (const rune of set.pr) if (rune && rowOf(rune) in primary) primary[rowOf(rune)] = rune;
  }
  return {
    primaryStyleId: set.p,
    subStyleId: set.s,
    selectedPerkIds: [set.key, ...primary, ...slots(set.sr, 2), ...slots(set.sh, 3)],
  };
}

/** How many runes and shards a page lacks. */
export function missingRunes(page: RunePage): number {
  return page.selectedPerkIds.filter((id) => !id).length;
}

/** @param extra items the draft calls for: one block per reason, before the situational ones */
export function itemSet(
  set: AnySet | undefined,
  championKey: number,
  extra: Situational[] = [],
): (ItemSet & { skipped: string[] }) | Problem {
  if (!set) return { problem: t('draft.push.noBuild') };
  if (isLegacy(set) || set.kind !== 'build') {
    return { problem: t('draft.push.legacyBuild', SETS_TAB()) };
  }
  const skipped: string[] = [];
  const own = BLOCKS.map(([list, key]) => {
    const entries = set.items[list] ?? [];
    skipped.push(...entries.filter((e) => !isItemId(e)));
    return { type: t(key), items: entries.filter(isItemId) };
  });
  if (own.every((block) => !block.items.length)) return { problem: t('draft.push.noItems') };
  const added = extra.map(({ rule, items }) => ({
    type: rule.name,
    items: items.filter((item) => !item.inBuild).map((item) => item.id),
  }));
  const blocks = [...own.slice(0, -1), ...added, ...own.slice(-1)].filter((b) => b.items.length);
  return { championKey, title: `${ITEM_SET_PREFIX}${set.name}`, blocks, skipped };
}

export function spells(rule: Rule | undefined, flashKey: 'D' | 'F'): Spells | Problem {
  const slots = spellSlots(rule?.spells ?? [], flashKey);
  if (!slots) return { problem: t('draft.push.noSpells') };
  return { spell1Id: slots[0], spell2Id: slots[1] };
}

export function isProblem<T extends object>(value: T | Problem): value is Problem {
  return 'problem' in value;
}

export type Part = 'runes' | 'itemSet' | 'spells';

/** What was sent for each part, or would be sent now, as comparable text. */
export type Sent = Partial<Record<Part, string>>;

/** The parts already sent that would now be sent differently. */
export function changedParts(sent: Sent, now: Sent): Part[] {
  return (['spells', 'runes', 'itemSet'] as const).filter(
    (part) => sent[part] !== undefined && now[part] !== undefined && sent[part] !== now[part],
  );
}
