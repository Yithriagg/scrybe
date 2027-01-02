/**
 * Guides and packs (PLAN phase 8): the public file format `lol-helper-pack`, documented in
 * `docs/import/`. A pack is usually written by an AI from a guide, outside the app, so it may name
 * champions, items, runes and spells in French or English instead of ids. Reading resolves the
 * names, validates everything and reports in the interface language; merging adds the result to the user's data.
 * Pure: the name lookup and the patch snapshot are passed in.
 */

import {
  LANES,
  SHARDS,
  type AnySet,
  type BuildList,
  type BuildSet,
  type ChampionData,
  type Condition,
  type ConditionType,
  type Lane,
  type Op,
  type Rule,
  type RuleKind,
  type RuneSet,
  type TagDef,
  type UserData,
  isItemId,
  isLegacy,
} from '../lib/model';
import { t } from '../lib/i18n.svelte';
import { inShop, runeIssues, type Snapshot } from './patch';

export const PACK_FORMAT = 'lol-helper-pack';
export const PACK_VERSION = 1;
/** Limits that keep a broken or hostile file from freezing the app. */
export const PACK_MAX_BYTES = 5 * 1024 * 1024;
const MAX_ITEMS = 5000;
const MAX_TEXT = 4000;
const MAX_TAG = 8;

// ---- File format ------------------------------------------------------------------------------

/** A name (French or English) or an id. */
type Ref = string | number;

export type PackKind = 'runes' | 'build' | 'spells' | 'item' | 'tip' | 'pick';
export type PackConditionType =
  | 'myTag'
  | 'myLane'
  | 'opponentIs'
  | 'opponentTag'
  | 'opponentNotTag'
  | 'enemiesInclude'
  | 'enemyCount'
  | 'allyCount'
  | 'enemyDamage'
  | 'allyDamage';

export interface PackCondition {
  type: PackConditionType;
  tag?: string;
  lane?: Lane;
  champions?: Ref[];
  op?: Op;
  count?: number;
  damage?: 'AD' | 'AP';
  percent?: number;
}

export interface PackRunePage {
  id: string;
  champion: Ref;
  name: string;
  description?: string;
  primaryTree: Ref;
  keystone: Ref;
  primaryRunes: Ref[];
  secondaryTree: Ref;
  secondaryRunes: Ref[];
  shards: Ref[];
  source?: string;
  review?: string;
}

export interface PackBuild {
  id: string;
  champion: Ref;
  name: string;
  description?: string;
  skillOrder?: string;
  start?: Ref[];
  core?: Ref[];
  boots?: Ref[];
  situational?: Ref[];
  source?: string;
  review?: string;
}

export interface PackRule {
  id: string;
  champion: Ref;
  name: string;
  kind: PackKind;
  priority?: number;
  when?: PackCondition[];
  runePage?: string;
  build?: string;
  spells?: Ref[];
  bonus?: number;
  /** item: the items to add to the build. */
  items?: Ref[];
  text?: string;
  source?: string;
}

export interface PackFile {
  format: typeof PACK_FORMAT;
  version: typeof PACK_VERSION;
  id: string;
  title: string;
  author?: string;
  source?: string;
  description?: string;
  patch?: string;
  tags?: { code: string; label: string; group?: string }[];
  champions?: Record<string, { lanes?: Lane[]; tags?: string[] }>;
  runePages?: PackRunePage[];
  builds?: PackBuild[];
  rules?: PackRule[];
}

const KIND_IN: Record<PackKind, RuleKind> = {
  runes: 'runes',
  build: 'build',
  spells: 'sorts',
  item: 'item',
  tip: 'conseil',
  pick: 'pick',
};
const KIND_OUT = Object.fromEntries(Object.entries(KIND_IN).map(([k, v]) => [v, k])) as Record<
  RuleKind,
  PackKind
>;
const COND_IN: Record<PackConditionType, ConditionType> = {
  myTag: 'me_tag',
  myLane: 'my_lane',
  opponentIs: 'opp_is',
  opponentTag: 'opp_tag',
  opponentNotTag: 'opp_nottag',
  enemiesInclude: 'e_has',
  enemyCount: 'e_count',
  allyCount: 'a_count',
  enemyDamage: 'e_dmg',
  allyDamage: 'a_dmg',
};
const COND_OUT = Object.fromEntries(Object.entries(COND_IN).map(([k, v]) => [v, k])) as Record<
  ConditionType,
  PackConditionType
>;
const BUILD_IN: [keyof PackBuild, BuildList][] = [
  ['start', 'start'],
  ['core', 'core'],
  ['boots', 'boots'],
  ['situational', 'sit'],
];

// ---- Name lookup ------------------------------------------------------------------------------

/** Resolves French or English names, or ids, to the ids the app stores. */
export interface Lookup {
  champion(ref: Ref): string | undefined;
  item(ref: Ref): string | undefined;
  /** Runes and stat shards. */
  rune(ref: Ref): number | undefined;
  tree(ref: Ref): number | undefined;
  spell(ref: Ref): number | undefined;
}

interface DdNamed {
  data: Record<string, { name: string; key?: string; modes?: string[] }>;
}
interface DdItems {
  data: Record<string, Parameters<typeof inShop>[1]>;
}
interface DdTrees {
  id: number;
  name: string;
  slots: { runes: { id: number; name: string }[] }[];
}

/** Lower case, no accents, letters and digits only: "Poigne de l’Immortel" → "poignedelimmortel". */
export const normName = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/** Not in Data Dragon: the English names of the summoner spells (shards: `SHARDS`). */
const SPELLS_EN: Record<number, string[]> = {
  1: ['Cleanse'],
  3: ['Exhaust'],
  4: ['Flash'],
  6: ['Ghost'],
  7: ['Heal'],
  11: ['Smite'],
  12: ['Teleport', 'TP'],
  14: ['Ignite'],
  21: ['Barrier'],
};

export function makeLookup(
  championsFr: DdNamed,
  championsEn: DdNamed,
  itemsFr: DdItems,
  itemsEn: DdItems,
  treesFr: DdTrees[],
  treesEn: DdTrees[],
  spellsFr: DdNamed,
): Lookup {
  const champions = new Map<string, string>();
  for (const [id, c] of Object.entries(championsEn.data)) {
    champions.set(normName(id), id);
    champions.set(normName(c.name), id);
    const fr = championsFr.data[id]?.name;
    if (fr) champions.set(normName(fr), id);
    if (c.key) champions.set(c.key, id);
  }
  // Shop items first, so a name shared with a mode variant resolves to the item on sale.
  const items = new Map<string, string>();
  const ordered = Object.keys(itemsFr.data).sort(
    (a, b) => Number(inShop(b, itemsFr.data[b]!)) - Number(inShop(a, itemsFr.data[a]!)),
  );
  for (const id of ordered) {
    for (const name of [itemsFr.data[id]?.name, itemsEn.data[id]?.name]) {
      if (name && !items.has(normName(name))) items.set(normName(name), id);
    }
  }
  const runes = new Map<string, number>();
  const trees = new Map<string, number>();
  for (const tree of [...treesFr, ...treesEn]) {
    trees.set(normName(tree.name), tree.id);
    for (const rune of tree.slots.flatMap((s) => s.runes)) runes.set(normName(rune.name), rune.id);
  }
  for (const [id, shard] of Object.entries(SHARDS)) {
    runes.set(normName(shard.name), Number(id));
    runes.set(normName(shard.nameEn), Number(id));
  }
  const runeIds = new Set([...runes.values()]);
  const treeIds = new Set([...trees.values()]);
  const spells = new Map<string, number>();
  // Summoner's Rift spells first: other modes reuse names ("Fantôme" in Arena).
  const classic = (s: { modes?: string[] }) => Number(!!s.modes?.includes('CLASSIC'));
  const spellEntries = Object.entries(spellsFr.data).sort((a, b) => classic(b[1]) - classic(a[1]));
  for (const [id, s] of spellEntries) {
    const key = Number(s.key);
    for (const name of [s.name, id]) {
      if (!spells.has(normName(name))) spells.set(normName(name), key); // id: SummonerFlash
    }
  }
  for (const [key, names] of Object.entries(SPELLS_EN)) {
    for (const name of names) spells.set(normName(name), Number(key));
  }
  const spellIds = new Set([...spells.values()]);
  const byNumber = <T>(ref: Ref, known: Set<T>, parse: (s: string) => T): T | undefined => {
    const value = parse(String(ref));
    return known.has(value) ? value : undefined;
  };
  return {
    champion: (ref) =>
      champions.get(typeof ref === 'number' ? String(ref) : normName(ref)) ??
      (typeof ref === 'string' ? champions.get(ref) : undefined),
    item: (ref) =>
      typeof ref === 'number' || isItemId(ref)
        ? String(ref) in itemsFr.data
          ? String(ref)
          : undefined
        : items.get(normName(ref)),
    rune: (ref) =>
      typeof ref === 'number' || /^\d+$/.test(ref)
        ? byNumber(ref, runeIds, Number)
        : runes.get(normName(ref)),
    tree: (ref) =>
      typeof ref === 'number' || /^\d+$/.test(ref)
        ? byNumber(ref, treeIds, Number)
        : trees.get(normName(ref)),
    spell: (ref) =>
      typeof ref === 'number' || /^\d+$/.test(ref)
        ? byNumber(ref, spellIds, Number)
        : spells.get(normName(ref)),
  };
}

// ---- Reading ----------------------------------------------------------------------------------

export interface PackProblem {
  /** 'skipped': the element is left out; 'warning': imported, but worth a look. */
  level: 'skipped' | 'warning';
  where: string;
  message: string;
}

export interface PreparedPack {
  id: string;
  title: string;
  author?: string;
  source?: string;
  description?: string;
  patch?: string;
  tags: TagDef[];
  champions: Record<string, ChampionData>;
  /** Sets and rules with the pack's own ids (replaced at merge). */
  sets: AnySet[];
  rules: Rule[];
  problems: PackProblem[];
}

/** A file that cannot be imported at all (message in the interface language). */
export class PackError extends Error {}

type Raw = Record<string, unknown>;
const isObj = (v: unknown): v is Raw => !!v && typeof v === 'object' && !Array.isArray(v);
const text = (v: unknown, max = MAX_TEXT): string | undefined =>
  typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined;
const isRef = (v: unknown): v is Ref =>
  (typeof v === 'string' && v.trim() !== '') || (typeof v === 'number' && Number.isFinite(v));
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/;
const PACK_ID_RE = /^[a-z0-9][a-z0-9-]{1,63}$/;
const OPS: Op[] = ['>=', '<=', '='];

/**
 * Reads a pack file: checks it, resolves names and reports. `knownTags` are the user's tag codes,
 * to warn about tags nobody defines. `snapshot` checks rune pages against the current patch.
 */
export function readPack(
  raw: unknown,
  lookup: Lookup,
  knownTags: string[],
  snapshot: Snapshot | null,
): PreparedPack {
  if (!isObj(raw) || raw.format !== PACK_FORMAT) {
    throw new PackError(t('imports.pack.notPack'));
  }
  if (raw.version !== PACK_VERSION) {
    throw new PackError(
      t('imports.pack.badVersion', { version: String(raw.version), expected: PACK_VERSION }),
    );
  }
  if (typeof raw.id !== 'string' || !PACK_ID_RE.test(raw.id)) {
    throw new PackError(t('imports.pack.badId'));
  }
  const title = text(raw.title, 200);
  if (!title) throw new PackError(t('imports.pack.noTitle'));
  const count = arr(raw.rules).length + arr(raw.runePages).length + arr(raw.builds).length;
  if (count > MAX_ITEMS) throw new PackError(t('imports.pack.tooMany', { count, max: MAX_ITEMS }));

  const problems: PackProblem[] = [];
  const skip = (where: string, message: string) =>
    problems.push({ level: 'skipped', where, message });
  const warn = (where: string, message: string) =>
    problems.push({ level: 'warning', where, message });

  // Tags
  const tags: TagDef[] = [];
  for (const tag of arr(raw.tags)) {
    const code = isObj(tag) ? text(tag.code, MAX_TAG) : undefined;
    const label = isObj(tag) ? text(tag.label, 60) : undefined;
    if (!code || !label || !/^[A-Za-z0-9]+$/.test(code)) {
      skip('tags', t('imports.pack.badTag', { tag: JSON.stringify(tag).slice(0, 80) }));
      continue;
    }
    // 'Profil' is a stored tag group name, never translated.
    if (!tags.some((x) => x.c === code))
      tags.push({ c: code, l: label, g: text((tag as Raw).group, 40) ?? 'Profil' });
  }
  const allTags = new Set([...knownTags, ...tags.map((x) => x.c)]);
  const checkTag = (tag: string, where: string) => {
    if (!allTags.has(tag)) warn(where, t('imports.pack.unknownTag', { tag }));
  };

  const champion = (ref: unknown, where: string, allowAll: boolean): string | undefined => {
    if (allowAll && (ref === '*' || ref === undefined)) return '*';
    const id = isRef(ref) ? lookup.champion(ref) : undefined;
    if (!id) skip(where, t('imports.pack.unknownChampion', { name: String(ref) }));
    return id;
  };

  // Champions
  const champions: Record<string, ChampionData> = {};
  if (isObj(raw.champions)) {
    for (const [name, c] of Object.entries(raw.champions)) {
      const cWhere = t('imports.pack.whereChampion', { name });
      const id = champion(name, cWhere, false);
      if (!id || !isObj(c)) continue;
      const lanes = arr(c.lanes).filter((l): l is Lane =>
        (LANES as readonly unknown[]).includes(l),
      );
      const ctags = arr(c.tags).flatMap((x) => text(x, MAX_TAG) ?? []);
      ctags.forEach((x) => checkTag(x, cWhere));
      champions[id] = { lanes, tags: ctags, edited: true };
    }
  }

  const sets: AnySet[] = [];
  const setIds = { runes: new Set<string>(), build: new Set<string>() };
  const meta = (o: Raw) => ({
    ...(text(o.description) && { desc: text(o.description) }),
    ...(text(o.source, 300) && { source: text(o.source, 300) }),
    ...(text(o.review, 500) && { review: text(o.review, 500) }),
  });

  // Rune pages
  for (const r of arr(raw.runePages)) {
    const name = isObj(r) ? (text(r.name, 120) ?? '') : '';
    const where = t('imports.pack.whereRunePage', { name: name || '?' });
    if (!isObj(r) || typeof r.id !== 'string' || !ID_RE.test(r.id) || !name) {
      skip(where, t('imports.pack.pageNoId'));
      continue;
    }
    if (setIds.runes.has(r.id)) {
      skip(where, t('imports.pack.duplicateId', { id: r.id }));
      continue;
    }
    const champ = champion(r.champion, where, true);
    if (!champ) continue;
    const missing: string[] = [];
    const tree = (ref: unknown) => {
      const id = isRef(ref) ? lookup.tree(ref) : undefined;
      if (id === undefined) missing.push(String(ref));
      return id ?? 0;
    };
    const rune = (ref: unknown) => {
      const id = isRef(ref) ? lookup.rune(ref) : undefined;
      if (id === undefined) missing.push(String(ref));
      return id ?? 0;
    };
    const pr = arr(r.primaryRunes);
    const sr = arr(r.secondaryRunes);
    const sh = arr(r.shards);
    if (pr.length > 3 || sr.length > 2 || sh.length > 3) {
      skip(where, t('imports.pack.tooManyRunes'));
      continue;
    }
    // An incomplete page (as in some guides) is kept and marked for review, like in the app.
    const incomplete = pr.length < 3 || sr.length < 2 || sh.length < 3;
    const set: RuneSet = {
      id: r.id,
      champ,
      name,
      kind: 'runes',
      p: tree(r.primaryTree),
      key: rune(r.keystone),
      pr: pr.map(rune),
      s: tree(r.secondaryTree),
      sr: sr.map(rune),
      sh: sh.map(rune),
      ...meta(r),
    };
    if (missing.length) {
      skip(where, t('imports.pack.unknownRunes', { names: missing.join(', ') }));
      continue;
    }
    if (incomplete) {
      // The note is stored in the user's data, in the language of the moment.
      const note = t('imports.pack.incompleteNote');
      if (!/incompl[eè]te/i.test(set.review ?? ''))
        set.review = [set.review, note].filter(Boolean).join(' — ');
      warn(where, t('imports.pack.incomplete'));
    }
    if (snapshot && !incomplete) {
      const issues = runeIssues(set, snapshot, null);
      if (issues.length) {
        const list = issues.join(t('imports.pack.issueSeparator'));
        set.review = [set.review, t('imports.pack.issuesNote', { issues: list })]
          .filter(Boolean)
          .join(' — ');
        warn(where, list);
      }
    }
    setIds.runes.add(r.id);
    sets.push(set);
  }

  // Builds
  for (const b of arr(raw.builds)) {
    const name = isObj(b) ? (text(b.name, 120) ?? '') : '';
    const where = t('imports.pack.whereBuild', { name: name || '?' });
    if (!isObj(b) || typeof b.id !== 'string' || !ID_RE.test(b.id) || !name) {
      skip(where, t('imports.pack.buildNoId'));
      continue;
    }
    if (setIds.build.has(b.id)) {
      skip(where, t('imports.pack.duplicateId', { id: b.id }));
      continue;
    }
    const champ = champion(b.champion, where, true);
    if (!champ) continue;
    const items = { start: [], core: [], boots: [], sit: [] } as Record<BuildList, string[]>;
    const unknown: string[] = [];
    for (const [from, to] of BUILD_IN) {
      for (const ref of arr(b[from]).filter(isRef)) {
        const id = lookup.item(ref);
        if (!id) unknown.push(String(ref));
        items[to].push(id ?? String(ref).slice(0, 80));
      }
    }
    if (unknown.length) warn(where, t('imports.pack.unknownItems', { names: unknown.join(', ') }));
    const set: BuildSet = {
      id: b.id,
      champ,
      name,
      kind: 'build',
      items,
      ...(text(b.skillOrder, 300) && { sorts: text(b.skillOrder, 300) }),
      ...meta(b),
    };
    setIds.build.add(b.id);
    sets.push(set);
  }

  // Rules
  const rules: Rule[] = [];
  const ruleIds = new Set<string>();
  for (const r of arr(raw.rules)) {
    const name = isObj(r) ? (text(r.name, 160) ?? '') : '';
    const where = t('imports.pack.whereRule', { name: name || '?' });
    if (!isObj(r) || typeof r.id !== 'string' || !ID_RE.test(r.id) || !name) {
      skip(where, t('imports.pack.ruleNoId'));
      continue;
    }
    if (ruleIds.has(r.id)) {
      skip(where, t('imports.pack.duplicateId', { id: r.id }));
      continue;
    }
    const kind =
      typeof r.kind === 'string' && Object.hasOwn(KIND_IN, r.kind)
        ? KIND_IN[r.kind as PackKind]
        : undefined;
    if (!kind) {
      skip(where, t('imports.pack.unknownKind', { kind: String(r.kind) }));
      continue;
    }
    const champ = champion(r.champion, where, true);
    if (!champ) continue;
    const conds: Condition[] = [];
    let broken = '';
    for (const c of arr(r.when)) {
      const cond = isObj(c)
        ? condition(c, lookup, where, warn, checkTag)
        : t('imports.pack.badCondition');
      if (typeof cond === 'string') {
        broken = cond;
        break;
      }
      conds.push(cond);
    }
    if (broken) {
      skip(where, broken);
      continue;
    }
    const prio = typeof r.priority === 'number' && Number.isFinite(r.priority) ? r.priority : 1;
    const rule: Rule = { id: r.id, name, champ, prio, conds, kind };
    if (kind === 'runes' || kind === 'build') {
      const ref = kind === 'runes' ? r.runePage : r.build;
      if (typeof ref !== 'string' || !setIds[kind].has(ref)) {
        skip(
          where,
          t(kind === 'runes' ? 'imports.pack.missingRunePage' : 'imports.pack.missingBuild', {
            ref: String(ref),
          }),
        );
        continue;
      }
      rule.set = `${kind}:${ref}`;
    }
    if (kind === 'sorts') {
      const spells = arr(r.spells)
        .filter(isRef)
        .map((s) => lookup.spell(s));
      if (spells.length !== 2 || spells.some((s) => s === undefined) || spells[0] === spells[1]) {
        skip(where, t('imports.pack.badSpells', { spells: JSON.stringify(r.spells) }));
        continue;
      }
      rule.spells = [spells[0]!, spells[1]!];
    }
    if (kind === 'pick') {
      if (typeof r.bonus !== 'number' || !Number.isFinite(r.bonus)) {
        skip(where, t('imports.pack.pickNoBonus'));
        continue;
      }
      rule.bonus = r.bonus;
    }
    if ((kind === 'item' || kind === 'conseil') && !text(r.text)) {
      skip(where, t('imports.pack.textNeeded'));
      continue;
    }
    if (kind === 'item' && Array.isArray(r.items)) {
      const refs = r.items.filter(isRef);
      const ids = refs.map((ref) => lookup.item(ref));
      const unknown = refs.filter((_, i) => !ids[i]);
      if (unknown.length)
        warn(where, t('imports.pack.unknownRuleItems', { names: unknown.join(', ') }));
      rule.items = [...new Set(ids.filter((id): id is string => !!id))];
    }
    if (text(r.text)) rule.text = text(r.text);
    if (text(r.source, 300)) rule.source = text(r.source, 300);
    ruleIds.add(r.id);
    rules.push(rule);
  }

  // Sets are keyed by kind in rules (`runes:<id>`), since rune pages and builds may share ids.
  for (const set of sets) set.id = `${set.kind}:${set.id}`;

  return {
    id: raw.id,
    title,
    ...(text(raw.author, 120) && { author: text(raw.author, 120) }),
    ...(text(raw.source, 300) && { source: text(raw.source, 300) }),
    ...(text(raw.description) && { description: text(raw.description) }),
    ...(text(raw.patch, 20) && { patch: text(raw.patch, 20) }),
    tags,
    champions,
    sets,
    rules,
    problems,
  };
}

function condition(
  c: Raw,
  lookup: Lookup,
  where: string,
  warn: (where: string, message: string) => void,
  checkTag: (tag: string, where: string) => void,
): Condition | string {
  const type = String(c.type);
  const ct = Object.hasOwn(COND_IN, type) ? COND_IN[type as PackConditionType] : undefined;
  if (!ct) return t('imports.pack.condUnknownType', { type });
  const out: Condition = { t: ct };
  const needTag = ['me_tag', 'opp_tag', 'opp_nottag', 'e_count', 'a_count'].includes(ct);
  if (needTag) {
    const tag = text(c.tag, MAX_TAG);
    if (!tag) return t('imports.pack.condNoTag', { type });
    checkTag(tag, where);
    out.tag = tag;
  }
  if (ct === 'my_lane') {
    if (!(LANES as readonly unknown[]).includes(c.lane))
      return t('imports.pack.condBadLane', { lane: String(c.lane) });
    out.lane = c.lane as Lane;
  }
  if (ct === 'opp_is' || ct === 'e_has') {
    const refs = arr(c.champions).filter(isRef);
    const ids = refs.map((ref) => lookup.champion(ref));
    const unknown = refs.filter((_, i) => !ids[i]);
    if (unknown.length)
      warn(where, t('imports.pack.condUnknownChampions', { names: unknown.join(', ') }));
    out.ids = ids.filter((id): id is string => !!id);
    if (!out.ids.length) return t('imports.pack.condNoChampion', { type });
  }
  if (['e_count', 'a_count', 'e_dmg', 'a_dmg'].includes(ct)) {
    if (!OPS.includes(c.op as Op)) return t('imports.pack.condBadOp', { op: String(c.op) });
    out.op = c.op as Op;
    const n = ct === 'e_dmg' || ct === 'a_dmg' ? c.percent : c.count;
    if (typeof n !== 'number' || !Number.isFinite(n)) {
      return t('imports.pack.condNoNumber', {
        type,
        field: ct.endsWith('dmg') ? 'percent' : 'count',
      });
    }
    out.n = n;
  }
  if (ct === 'e_dmg' || ct === 'a_dmg') {
    if (c.damage !== 'AD' && c.damage !== 'AP') return t('imports.pack.condBadDamage');
    out.dmg = c.damage;
  }
  return out;
}

// ---- Merging ----------------------------------------------------------------------------------

export interface MergeChoice {
  /** For each champion of the pack (ids, '*' for general rules): add, or replace the user's rules. */
  replace: Set<string>;
}

export interface MergeSummary {
  addedRules: number;
  addedSets: number;
  removedRules: number;
  /** Rules and sets of an earlier import of the same pack, replaced. */
  previous: number;
  addedTags: string[];
  addedChampions: string[];
}

/** Champions of the pack, with what it brings for each (for the preview). */
export function packContents(pack: PreparedPack) {
  const by = new Map<string, { rules: number; runes: number; builds: number }>();
  const row = (champ: string) => {
    if (!by.has(champ)) by.set(champ, { rules: 0, runes: 0, builds: 0 });
    return by.get(champ)!;
  };
  for (const r of pack.rules) row(r.champ).rules++;
  for (const s of pack.sets) row(s.champ)[s.kind === 'runes' ? 'runes' : 'builds']++;
  return [...by].map(([champ, n]) => ({ champ, ...n }));
}

/** How many of the user's elements come from an earlier import of this pack. */
export function previousImport(data: UserData, packId: string): number {
  return (
    data.rules.filter((r) => r.origin === packId).length +
    data.sets.filter((s) => s.origin === packId).length
  );
}

/**
 * Adds a prepared pack to the user's data and returns the new data. An earlier import of the same
 * pack is replaced. Champions the user already has keep their lanes and tags.
 */
export function mergePack(
  current: UserData,
  pack: PreparedPack,
  choice: MergeChoice,
  newId: (prefix: string) => string,
  now = new Date(),
): { data: UserData; summary: MergeSummary } {
  const data: UserData = structuredClone(current);
  const summary: MergeSummary = {
    addedRules: 0,
    addedSets: 0,
    removedRules: 0,
    previous: previousImport(data, pack.id),
    addedTags: [],
    addedChampions: [],
  };
  data.rules = data.rules.filter((r) => r.origin !== pack.id);
  data.sets = data.sets.filter((s) => s.origin !== pack.id);
  const before = data.rules.length;
  data.rules = data.rules.filter((r) => !choice.replace.has(r.champ));
  summary.removedRules = before - data.rules.length;

  for (const tag of pack.tags) {
    if (!data.tags.some((x) => x.c === tag.c)) {
      data.tags.push({ ...tag });
      summary.addedTags.push(tag.c);
    }
  }
  for (const [id, c] of Object.entries(pack.champions)) {
    if (!data.champions[id]) {
      data.champions[id] = structuredClone(c);
      summary.addedChampions.push(id);
    }
  }
  const ids = new Map<string, string>();
  for (const set of pack.sets) {
    const id = newId(set.kind === 'runes' ? 'rp' : 'bd');
    ids.set(set.id, id);
    data.sets.push({ ...structuredClone(set), id, origin: pack.id });
    summary.addedSets++;
  }
  for (const rule of pack.rules) {
    const copy: Rule = { ...structuredClone(rule), id: newId('r'), origin: pack.id };
    if (copy.set) copy.set = ids.get(copy.set) ?? copy.set;
    data.rules.push(copy);
    summary.addedRules++;
  }
  data.imports.packs = {
    ...data.imports.packs,
    [pack.id]: {
      title: pack.title,
      ...(pack.author && { author: pack.author }),
      ...(pack.source && { source: pack.source }),
      at: now.toISOString(),
    },
  };
  return { data, summary };
}

/** Removes everything an imported pack added (its rules and sets), and forgets it. */
/** JSON with sorted keys, to compare two versions of an item. */
const stable = (v: unknown): string =>
  JSON.stringify(v, (_k, x: unknown) =>
    x && typeof x === 'object' && !Array.isArray(x)
      ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b)))
      : x,
  );

/**
 * An item of a pack that the user changed becomes their own: it loses its pack origin, so
 * removing the pack keeps it. Saving without any change keeps the origin.
 */
export function ownIfChanged<T extends { origin?: string }>(before: T | undefined, after: T): T {
  if (!before?.origin || after.origin !== before.origin) return after;
  return stable(withoutOrigin(before)) === stable(withoutOrigin(after))
    ? after
    : withoutOrigin(after);
}

const withoutOrigin = <T extends { origin?: string }>(item: T): T => {
  const copy = { ...item };
  delete copy.origin;
  return copy;
};

/** A copy made by the user is their own, never part of the pack it was copied from. */
export const ownCopy = withoutOrigin;

export function removePack(current: UserData, packId: string): UserData {
  const data: UserData = structuredClone(current);
  data.rules = data.rules.filter((r) => r.origin !== packId);
  data.sets = data.sets.filter((s) => s.origin !== packId);
  if (data.imports.packs) delete data.imports.packs[packId];
  return data;
}

// ---- Export -----------------------------------------------------------------------------------

export interface ExportSelection {
  /** Champion ids, '*' for general rules and sets. */
  champions?: string[];
  /** Or everything that came from one imported pack. */
  origin?: string;
  /** Also every champion's lanes and tags, and every tag (the starter pack). */
  everything?: boolean;
}

/**
 * Writes the chosen part of the user's data as a pack. Ids are used for champions, items, runes
 * and spells, so the file does not depend on the language or on name changes.
 */
export function exportPack(
  data: UserData,
  selection: ExportSelection,
  meta: {
    id: string;
    title: string;
    author?: string;
    source?: string;
    description?: string;
    patch?: string;
  },
): PackFile {
  const keep = (x: { champ: string; origin?: string }) =>
    selection.origin ? x.origin === selection.origin : !!selection.champions?.includes(x.champ);
  const rules = data.rules.filter(keep);
  const used = new Set(rules.map((r) => r.set).filter(Boolean));
  const sets = data.sets.filter((s) => !isLegacy(s) && (keep(s) || used.has(s.id)));
  const champs = new Set(
    selection.everything
      ? Object.keys(data.champions)
      : [...rules, ...sets].map((x) => x.champ).filter((c) => c !== '*'),
  );
  const tagsUsed = new Set<string>();
  for (const r of rules) for (const c of r.conds) if (c.tag) tagsUsed.add(c.tag);
  const champions: NonNullable<PackFile['champions']> = {};
  for (const id of [...champs].sort()) {
    const c = data.champions[id];
    if (!c) continue;
    champions[id] = { lanes: [...c.lanes], tags: [...c.tags] };
    c.tags.forEach((x) => tagsUsed.add(x));
  }
  const runePages: PackRunePage[] = [];
  const builds: PackBuild[] = [];
  const optional = (s: AnySet) => ({
    ...(s.desc && { description: s.desc }),
    ...(s.source && { source: s.source }),
    ...(s.review && { review: s.review }),
  });
  for (const s of sets) {
    if (isLegacy(s)) continue;
    if (s.kind === 'runes') {
      runePages.push({
        id: s.id,
        champion: s.champ,
        name: s.name,
        primaryTree: s.p,
        keystone: s.key ?? 0,
        primaryRunes: s.pr.map((x) => x ?? 0),
        secondaryTree: s.s,
        secondaryRunes: [...s.sr],
        shards: [...s.sh],
        ...optional(s),
      });
    } else {
      builds.push({
        id: s.id,
        champion: s.champ,
        name: s.name,
        ...(s.sorts && { skillOrder: s.sorts }),
        start: [...s.items.start],
        core: [...s.items.core],
        boots: [...s.items.boots],
        situational: [...s.items.sit],
        ...optional(s),
      });
    }
  }
  const runeIds = new Set(runePages.map((r) => r.id));
  const buildIds = new Set(builds.map((b) => b.id));
  return {
    format: PACK_FORMAT,
    version: PACK_VERSION,
    ...meta,
    ...(tagsUsed.size && {
      tags: data.tags
        .filter((x) => selection.everything || tagsUsed.has(x.c))
        .map((x) => ({ code: x.c, label: x.l, group: x.g })),
    }),
    ...(Object.keys(champions).length && { champions }),
    runePages,
    builds,
    rules: rules.flatMap((r): PackRule[] => {
      const out: PackRule = {
        id: r.id,
        champion: r.champ,
        name: r.name,
        kind: KIND_OUT[r.kind],
        priority: r.prio,
        when: r.conds.map(conditionOut),
      };
      if (r.kind === 'runes' || r.kind === 'build') {
        if (!r.set || !(r.kind === 'runes' ? runeIds : buildIds).has(r.set)) return [];
        out[r.kind === 'runes' ? 'runePage' : 'build'] = r.set;
      }
      if (r.spells) out.spells = [...r.spells];
      if (r.kind === 'pick') out.bonus = r.bonus ?? 0;
      if (r.kind === 'item' && r.items) out.items = [...r.items];
      if (r.text) out.text = r.text;
      if (r.source) out.source = r.source;
      return [out];
    }),
  };
}

function conditionOut(c: Condition): PackCondition {
  const out: PackCondition = { type: COND_OUT[c.t] };
  if (c.tag) out.tag = c.tag;
  if (c.lane) out.lane = c.lane;
  if (c.ids) out.champions = [...c.ids];
  if (c.op) out.op = c.op;
  if (c.n !== undefined) out[c.t === 'e_dmg' || c.t === 'a_dmg' ? 'percent' : 'count'] = c.n;
  if (c.dmg) out.damage = c.dmg;
  return out;
}
