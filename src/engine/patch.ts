/**
 * What a new game patch means for the user's data (PLAN phase 6): new champions to add, and
 * builds or rune pages that use items or runes that were removed, renamed, repriced or moved.
 * Pure: works on the raw Data Dragon files, so the current and the previous patch are read the
 * same way.
 */

import { i18n, t } from '../lib/i18n.svelte';
import {
  LANES,
  SHARD_ROWS,
  SHARDS,
  isItemId,
  isLegacy,
  type AnySet,
  type ChampionData,
  type Lane,
  type UserData,
} from '../lib/model';

export interface Snapshot {
  version: string;
  champions: Record<string, { name: string; tags: string[]; attack: number; magic: number }>;
  items: Record<string, { name: string; gold: number; shop: boolean }>;
  /** Rune trees: slots[0] holds the keystones. */
  trees: { id: number; name: string; slots: number[][] }[];
  runeNames: Record<number, string>;
}

interface RawChampion {
  name: string;
  tags?: string[];
  info?: { attack?: number; magic?: number };
}
interface RawItem {
  name: string;
  gold: { total: number; purchasable: boolean };
  maps: Record<string, boolean>;
  inStore?: boolean;
  requiredChampion?: string;
  requiredAlly?: string;
  tags?: string[];
}
interface RawTree {
  id: number;
  name: string;
  slots: { runes: { id: number; name: string }[] }[];
}

/** Sold in the Summoner's Rift shop (SPEC §1 filter). */
export function inShop(id: string, item: RawItem): boolean {
  return (
    Number(id) < 10000 &&
    item.maps['11'] === true &&
    item.gold.purchasable &&
    item.inStore !== false &&
    !item.requiredChampion &&
    !item.requiredAlly &&
    !item.tags?.includes('Trinket')
  );
}

export function snapshot(
  version: string,
  champions: { data: Record<string, RawChampion> },
  items: { data: Record<string, RawItem> },
  trees: RawTree[],
): Snapshot {
  const runeNames: Record<number, string> = {};
  for (const [id, shard] of Object.entries(SHARDS))
    runeNames[Number(id)] = i18n.lang === 'en' ? shard.nameEn : shard.name;
  for (const tree of trees) {
    runeNames[tree.id] = tree.name;
    for (const slot of tree.slots) for (const r of slot.runes) runeNames[r.id] = r.name;
  }
  return {
    version,
    champions: Object.fromEntries(
      Object.entries(champions.data).map(([id, c]) => [
        id,
        {
          name: c.name,
          tags: c.tags ?? [],
          attack: c.info?.attack ?? 0,
          magic: c.info?.magic ?? 0,
        },
      ]),
    ),
    items: Object.fromEntries(
      Object.entries(items.data).map(([id, item]) => [
        id,
        { name: item.name, gold: item.gold.total, shop: inShop(id, item) },
      ]),
    ),
    trees: trees.map((tree) => ({
      id: tree.id,
      name: tree.name,
      slots: tree.slots.map((s) => s.runes.map((r) => r.id)),
    })),
    runeNames,
  };
}

// ---- New champions ------------------------------------------------------------------------------

const CLASS_TAGS: Record<string, string[]> = {
  Fighter: ['BR'],
  Tank: ['TK', 'FL'],
  Mage: ['MG'],
  Assassin: ['AS'],
  Marksman: ['CA', 'RG'],
  Support: ['EN'],
};
const CLASS_LANES: Record<string, Lane[]> = {
  Fighter: ['top', 'jungle'],
  Tank: ['top', 'support'],
  Mage: ['mid', 'support'],
  Assassin: ['mid', 'jungle'],
  Marksman: ['bot'],
  Support: ['support'],
};

/**
 * Default lanes and tags for a champion the user does not have yet, from Riot's classes and
 * attack/magic ratings. Only a proposal: the user validates it.
 */
export function proposeChampion(c: Snapshot['champions'][string]): ChampionData {
  const damage = c.attack > c.magic ? 'AD' : c.magic > c.attack ? 'AP' : 'HY';
  const tags = [damage, ...new Set(c.tags.flatMap((tag) => CLASS_TAGS[tag] ?? []))];
  const lanes = [...new Set(c.tags.flatMap((tag) => CLASS_LANES[tag] ?? []))];
  return { lanes: lanes.length ? lanes : [...LANES], tags, edited: true };
}

// ---- Report -------------------------------------------------------------------------------------

export interface SetIssue {
  setId: string;
  name: string;
  champ: string;
  /**
   * One per problem, in the interface language at the time of the check: the set no longer
   * works as written and is marked "To check".
   */
  issues: string[];
}

export interface PatchReport {
  version: string;
  previous: string | null;
  /** Champions of the patch the user's data does not have, with a proposal. */
  newChampions: { id: string; name: string; proposal: ChampionData }[];
  sets: SetIssue[];
  /**
   * For information only, in the interface language: items of the user's builds renamed or
   * repriced, once each.
   */
  itemChanges: string[];
  /** Champion ids used in the user's data that the patch does not have (renamed or removed). */
  unknownChampions: string[];
}

function itemIssues(
  set: Extract<AnySet, { kind: 'build'; items: unknown }>,
  now: Snapshot,
  before: Snapshot | null,
): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const id of Object.values(set.items).flat()) {
    if (!isItemId(id) || seen.has(id)) continue;
    seen.add(id);
    const item = now.items[id];
    const old = before?.items[id];
    const name = item?.name ?? old?.name ?? t('settings.patch.itemFallback', { id });
    if (!item) out.push(t('settings.patch.itemGone', { name }));
    else if (!item.shop) out.push(t('settings.patch.itemNotInShop', { name }));
  }
  return out;
}

/** Items still sold that changed name or price, among those of the user's builds. */
function itemChanges(ids: Set<string>, now: Snapshot, before: Snapshot | null): string[] {
  const out: string[] = [];
  for (const id of ids) {
    const item = now.items[id];
    const old = before?.items[id];
    if (!item?.shop || !old) continue;
    const renamed = old.name !== item.name;
    const repriced = old.gold !== item.gold;
    // Prices as written by Data Dragon, without a thousands separator.
    const params = {
      old: old.name,
      name: item.name,
      before: String(old.gold),
      after: String(item.gold),
    };
    if (renamed && repriced) out.push(t('settings.patch.renamedRepriced', params));
    else if (renamed) out.push(t('settings.patch.renamed', params));
    else if (repriced) out.push(t('settings.patch.repriced', params));
  }
  return out.sort((a, b) => a.localeCompare(b, i18n.locale));
}

export function runeIssues(
  set: Extract<AnySet, { kind: 'runes'; p: number }>,
  now: Snapshot,
  before: Snapshot | null,
): string[] {
  const out: string[] = [];
  const name = (id: number) =>
    now.runeNames[id] ??
    before?.runeNames[id] ??
    t('settings.patch.runeFallback', { id: String(id) });
  const primary = now.trees.find((t) => t.id === set.p);
  const secondary = now.trees.find((t) => t.id === set.s);
  if (!primary) out.push(t('settings.patch.primaryGone', { name: name(set.p) }));
  if (!secondary) out.push(t('settings.patch.secondaryGone', { name: name(set.s) }));
  if (primary) {
    if (set.key && !primary.slots[0]?.includes(set.key)) {
      out.push(t('settings.patch.notKeystone', { name: name(set.key), tree: primary.name }));
    }
    set.pr.forEach((id, i) => {
      if (id && !primary.slots[i + 1]?.includes(id)) {
        out.push(t('settings.patch.misplaced', { name: name(id), tree: primary.name }));
      }
    });
  }
  if (secondary) {
    const rows = set.sr.map((id) => secondary.slots.findIndex((s, i) => i > 0 && s.includes(id)));
    set.sr.forEach((id, i) => {
      if (rows[i]! < 0)
        out.push(t('settings.patch.notInTree', { name: name(id), tree: secondary.name }));
    });
    if (rows.length === 2 && rows[0]! > 0 && rows[0] === rows[1]) {
      out.push(t('settings.patch.sameRow', { tree: secondary.name }));
    }
  }
  set.sh.forEach((id, i) => {
    if (id && !SHARD_ROWS[i]?.includes(id)) out.push(t('settings.patch.shard', { name: name(id) }));
  });
  return out;
}

export function patchReport(data: UserData, now: Snapshot, before: Snapshot | null): PatchReport {
  const sets: SetIssue[] = [];
  const items = new Set<string>();
  for (const set of data.sets) {
    if (isLegacy(set)) continue;
    if (set.kind === 'build')
      Object.values(set.items)
        .flat()
        .filter(isItemId)
        .forEach((id) => items.add(id));
    const issues =
      set.kind === 'build' ? itemIssues(set, now, before) : runeIssues(set, now, before);
    if (issues.length) sets.push({ setId: set.id, name: set.name, champ: set.champ, issues });
  }
  for (const rule of data.rules) rule.items?.forEach((id) => items.add(id));
  const used = new Set<string>([
    ...data.pool.map((p) => p.champ),
    ...data.rules.flatMap((r) => [r.champ, ...r.conds.flatMap((c) => c.ids ?? [])]),
    ...data.sets.map((s) => s.champ),
    ...Object.keys(data.champions),
  ]);
  used.delete('*');
  return {
    version: now.version,
    previous: before?.version ?? null,
    newChampions: Object.entries(now.champions)
      .filter(([id]) => !data.champions[id])
      .map(([id, c]) => ({ id, name: c.name, proposal: proposeChampion(c) }))
      .sort((a, b) => a.name.localeCompare(b.name, i18n.locale)),
    sets,
    itemChanges: itemChanges(items, now, before),
    unknownChampions: [...used].filter((id) => !now.champions[id]).sort(),
  };
}

/**
 * Marks the sets of the report "To check" (the note is written in the interface language) and records the patch as checked. Mutates `data`
 * (call it inside a userData change).
 */
export function markReport(data: UserData, report: PatchReport): void {
  for (const issue of report.sets) {
    const set = data.sets.find((s) => s.id === issue.setId);
    if (!set) continue;
    const note = t('settings.patch.note', {
      version: report.version,
      issues: issue.issues.join(t('settings.patch.separator')),
    });
    if (!set.review?.includes(note)) set.review = set.review ? `${set.review} — ${note}` : note;
  }
  data.gameVersion = report.version;
}
