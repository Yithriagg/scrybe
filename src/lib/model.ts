/**
 * The user's data, as stored by src-tauri/src/store.rs (SPEC §2). Champions, items, runes and
 * spells are always stored by id: Data Dragon id for champions (`DrMundo`), numeric ids as
 * strings for items, numbers for runes and spells.
 */

import { labels, t, type MessageKey } from './i18n.svelte';

export const FORMAT = 'lol-helper-data';
export const VERSION = 1;

export const LANES = ['top', 'jungle', 'mid', 'bot', 'support'] as const;
export type Lane = (typeof LANES)[number];
export const LANE_LABELS = labels<Lane>({
  top: 'common.lane.top',
  jungle: 'common.lane.jungle',
  mid: 'common.lane.mid',
  bot: 'common.lane.bot',
  support: 'common.lane.support',
});

export interface TagDef {
  /** Code used in rules, for example `TK`. */
  c: string;
  /** Label, in the language the user wrote it in. */
  l: string;
  /** Group: 'Dégâts', 'Classe', 'Rôle', 'Profil' or one made by the user. */ // i18n-ignore: stored value or French game name
  g: string;
}
/** Built-in tag groups, stored by these French names; shown through `tagGroupLabel`. */
export const TAG_GROUPS = ['Dégâts', 'Classe', 'Rôle', 'Profil']; // i18n-ignore: stored value or French game name
const TAG_GROUP_LABELS = labels({
  Dégâts: 'common.tagGroup.damage', // i18n-ignore: stored value or French game name
  Classe: 'common.tagGroup.class',
  Rôle: 'common.tagGroup.role',
  Profil: 'common.tagGroup.profile',
});
/** A tag group's name for display: built-in groups are translated, the user's own are not. */
export function tagGroupLabel(group: string): string {
  return TAG_GROUPS.includes(group) ? TAG_GROUP_LABELS[group as 'Dégâts'] : group; // i18n-ignore: stored value or French game name
}
const TAG_GROUP_KEYS: Record<string, MessageKey> = {
  Dégâts: 'common.tagGroup.damage', // i18n-ignore: stored value or French game name
  Classe: 'common.tagGroup.class',
  Rôle: 'common.tagGroup.role',
  Profil: 'common.tagGroup.profile',
};
/**
 * The stored group for a name typed by the user: a built-in group's name in French or English
 * (any case) gives its stored name, anything else is the user's own group.
 */
export function tagGroupFromLabel(text: string): string {
  const typed = text.trim();
  const lower = typed.toLowerCase();
  for (const group of TAG_GROUPS) {
    const key = TAG_GROUP_KEYS[group]!;
    if ([t(key, undefined, 'fr'), t(key, undefined, 'en')].some((n) => n.toLowerCase() === lower))
      return group;
  }
  return typed;
}
/** Damage tags drive the damage profile and keep their codes. */
export const DAMAGE_TAGS = ['AD', 'AP', 'HY'];

export interface ChampionData {
  /** Most played first: lanes[0] is the main lane. */
  lanes: Lane[];
  tags: string[];
  /** True once the user changed the defaults from champions-base.json. */
  edited?: boolean;
}

export type Mastery = 'main' | 'conf' | 'dep';
export const MASTERY_LABELS = labels<Mastery>({
  main: 'common.mastery.main',
  conf: 'common.mastery.conf',
  dep: 'common.mastery.dep',
});
export interface PoolEntry {
  champ: string;
  lvl: Mastery;
}

export type ConditionType =
  | 'me_tag'
  | 'my_lane'
  | 'opp_is'
  | 'opp_tag'
  | 'opp_nottag'
  | 'e_has'
  | 'e_count'
  | 'a_count'
  | 'e_dmg'
  | 'a_dmg';

export type Op = '>=' | '<=' | '=';

export interface Condition {
  t: ConditionType;
  tag?: string;
  /** opp_is, e_has: champion ids. */
  ids?: string[];
  lane?: Lane;
  op?: Op;
  n?: number;
  dmg?: 'AD' | 'AP';
}

/** Fields each condition type uses, and its label (from the prototype). */
const CONDITION_FIELDS: Record<ConditionType, (keyof Condition)[]> = {
  me_tag: ['tag'],
  my_lane: ['lane'],
  opp_is: ['ids'],
  opp_tag: ['tag'],
  opp_nottag: ['tag'],
  e_has: ['ids'],
  e_count: ['tag', 'op', 'n'],
  a_count: ['tag', 'op', 'n'],
  e_dmg: ['dmg', 'op', 'n'],
  a_dmg: ['dmg', 'op', 'n'],
};
const CONDITION_LABELS = labels<ConditionType>({
  me_tag: 'common.condition.me_tag',
  my_lane: 'common.condition.my_lane',
  opp_is: 'common.condition.opp_is',
  opp_tag: 'common.condition.opp_tag',
  opp_nottag: 'common.condition.opp_nottag',
  e_has: 'common.condition.e_has',
  e_count: 'common.condition.e_count',
  a_count: 'common.condition.a_count',
  e_dmg: 'common.condition.e_dmg',
  a_dmg: 'common.condition.a_dmg',
});
export const CONDITION_TYPES = Object.fromEntries(
  (Object.keys(CONDITION_FIELDS) as ConditionType[]).map((type) => [
    type,
    {
      get label() {
        return CONDITION_LABELS[type];
      },
      fields: CONDITION_FIELDS[type],
    },
  ]),
) as Record<ConditionType, { readonly label: string; fields: (keyof Condition)[] }>;
export const OP_LABELS: Record<Op, string> = { '>=': '≥', '<=': '≤', '=': '=' };

export type RuleKind = 'runes' | 'build' | 'sorts' | 'item' | 'conseil' | 'pick';
export const KIND_LABELS = labels<RuleKind>({
  sorts: 'common.kind.sorts',
  runes: 'common.kind.runes',
  build: 'common.kind.build',
  item: 'common.kind.item',
  conseil: 'common.kind.conseil',
  pick: 'common.kind.pick',
});

export interface Rule {
  id: string;
  name: string;
  /** Champion id, or '*' for every champion. */
  champ: string;
  prio: number;
  conds: Condition[];
  kind: RuleKind;
  /** runes, build: id of the set. */
  set?: string;
  /** sorts: two summoner spell ids. */
  spells?: [number, number];
  /**
   * item: ids of the items to add to the build, shown and sent to the client. Empty once the user
   * said that the text names none; absent when nobody looked yet.
   */
  items?: string[];
  /** pick: score bonus, can be negative. */
  bonus?: number;
  text?: string;
  source?: string;
  /** Id of the guide or pack it was imported from (PLAN phase 8), to list or remove it as a group. */
  origin?: string;
}

interface SetBase {
  id: string;
  champ: string;
  name: string;
  desc?: string;
  source?: string;
  /** Why the user should check this set (French). Cleared by the user. */
  review?: string;
  /** Id of the guide or pack it was imported from (PLAN phase 8). */
  origin?: string;
}

export interface RuneSet extends SetBase {
  kind: 'runes';
  /** Primary tree, keystone, 3 primary runes, secondary tree, 2 secondary runes, 3 shards. */
  p: number;
  key: number | null;
  pr: (number | null)[];
  s: number;
  sr: number[];
  sh: number[];
}

export type BuildList = 'start' | 'core' | 'boots' | 'sit';
const BUILD_LIST_LABELS = labels<BuildList>({
  start: 'common.buildList.start',
  core: 'common.buildList.core',
  boots: 'common.buildList.boots',
  sit: 'common.buildList.sit',
});
/** The four lists of a build, in order, with their label (read at use, so it follows the language). */
export const BUILD_LISTS: readonly (readonly [BuildList, string])[] = (
  ['start', 'core', 'boots', 'sit'] as const
).map((list) => {
  const entry = [list, ''] as [BuildList, string];
  Object.defineProperty(entry, 1, { get: () => BUILD_LIST_LABELS[list] });
  return entry;
});

export interface BuildSet extends SetBase {
  kind: 'build';
  /** Skill order, free text. */
  sorts?: string;
  /** Item ids as strings, or free text for an item the app does not know. */
  items: Record<BuildList, string[]>;
}

/** A prototype set in the old text format: kept as is, to redo by hand. */
export interface LegacySet extends SetBase {
  kind: 'runes' | 'build';
  legacy: true;
  raw: Record<string, unknown>;
}

export type AnySet = RuneSet | BuildSet | LegacySet;

export interface Settings {
  /** Key for Flash (SPEC §7). */
  flashKey: 'D' | 'F';
  /**
   * Interface language chosen by the user (PLAN phase 10). Absent: picked at start from the
   * League client's language, else the system's.
   */
  lang?: 'fr' | 'en';
  /**
   * Getting started checklist (PLAN phase 11): steps done or skipped, and whether it is hidden.
   * Absent for data made before it existed: the checklist is then hidden.
   */
  onboarding?: { done: string[]; hidden: boolean; skipped?: string[] };
  /** Last app version whose news the user has read. Absent for data saved by 0.9.0. */
  seenVersion?: string;
  /**
   * Copy of the data exported by the user: date and content of the last one, when to remind them
   * (ISO dates), and whether they turned the reminder off.
   */
  copy?: { last?: string; content?: string; remindAt: string; off?: boolean };
}

/** A guide or pack imported from a file (PLAN phase 8). */
export interface ImportedPack {
  title: string;
  author?: string;
  source?: string;
  /** ISO date of the last import. */
  at: string;
}

export interface UserData {
  format: typeof FORMAT;
  version: typeof VERSION;
  tags: TagDef[];
  champions: Record<string, ChampionData>;
  rules: Rule[];
  sets: AnySet[];
  pool: PoolEntry[];
  settings: Settings;
  /** When each one-time import was done (ISO dates). */
  imports: { web?: string; guide?: string; packs?: Record<string, ImportedPack> };
  /** Last game patch the user's builds and rune pages were checked against (PLAN phase 6). */
  gameVersion?: string;
}

/** Stat shards are not in Data Dragon: rows, and names as in the French and English clients. */
export const SHARD_ROWS = [
  [5008, 5005, 5007],
  [5008, 5010, 5001],
  [5011, 5013, 5001],
];
export const SHARDS: Record<number, { name: string; nameEn: string; icon: string }> = {
  5008: {
    name: 'Force adaptative',
    nameEn: 'Adaptive Force',
    icon: 'StatModsAdaptiveForceIcon.png',
  },
  5005: { name: 'Vitesse d’attaque', nameEn: 'Attack Speed', icon: 'StatModsAttackSpeedIcon.png' },
  5007: {
    name: 'Accélération de compétence', // i18n-ignore: stored value or French game name
    nameEn: 'Ability Haste',
    icon: 'StatModsCDRScalingIcon.png',
  },
  5010: {
    name: 'Vitesse de déplacement', // i18n-ignore: stored value or French game name
    nameEn: 'Move Speed',
    icon: 'StatModsMovementSpeedIcon.png',
  },
  5001: { name: 'PV croissants', nameEn: 'Health Scaling', icon: 'StatModsHealthScalingIcon.png' },
  5011: { name: 'PV', nameEn: 'Health', icon: 'StatModsHealthPlusIcon.png' },
  5013: {
    name: 'Ténacité et résistance aux ralentissements', // i18n-ignore: stored value or French game name
    nameEn: 'Tenacity and Slow Resist',
    icon: 'StatModsTenacityIcon.png',
  },
};

export function isLegacy(set: AnySet): set is LegacySet {
  return 'legacy' in set && set.legacy;
}

export function isItemId(entry: string): boolean {
  return /^\d+$/.test(entry);
}

export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export function emptyData(): UserData {
  return {
    format: FORMAT,
    version: VERSION,
    tags: [],
    champions: {},
    rules: [],
    sets: [],
    pool: [],
    settings: { flashKey: 'F' },
    imports: {},
  };
}
