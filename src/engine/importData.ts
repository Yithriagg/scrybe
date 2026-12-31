/**
 * One-time imports (PLAN phase 3): the prototype export (private/import-web.json) with the default
 * champions (data/champions-base.json), then the Yorick guide (private/import-yorick-guide.json).
 * Pure: the Data Dragon catalog is passed in, so it can be tested without the app.
 */

import {
  emptyData,
  isItemId,
  LANES,
  type AnySet,
  type BuildList,
  type ChampionData,
  type Condition,
  type Lane,
  type Mastery,
  type PoolEntry,
  type Rule,
  type RuleKind,
  type TagDef,
  type UserData,
} from '../lib/model';
import { t } from '../lib/i18n.svelte';

export interface Catalog {
  /** Data Dragon id for an English champion name, whatever its case or punctuation. */
  championId(name: string): string | undefined;
  hasItem(id: string): boolean;
  /** [English, French] names of items and runes, to find in texts written in English. */
  englishNames: [string, string][];
}

interface DdEntries {
  data: Record<string, { name: string; key?: string }>;
}
interface DdTree {
  name: string;
  slots: { runes: { id: number; name: string }[] }[];
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

export function makeCatalog(
  championsEn: DdEntries,
  itemsFr: DdEntries,
  itemsEn: DdEntries,
  runesFr: DdTree[],
  runesEn: DdTree[],
): Catalog {
  const byName = new Map(Object.entries(championsEn.data).map(([id, c]) => [norm(c.name), id]));
  for (const id of Object.keys(championsEn.data)) byName.set(norm(id), id);
  const pairs = new Map<string, string>();
  for (const [id, item] of Object.entries(itemsEn.data)) {
    const fr = itemsFr.data[id]?.name;
    if (fr && Number(id) < 10000) pairs.set(item.name, fr);
  }
  const runeFr = new Map(
    runesFr.flatMap((tree) => tree.slots.flatMap((s) => s.runes.map((r) => [r.id, r.name]))),
  );
  for (const tree of runesEn) {
    for (const rune of tree.slots.flatMap((s) => s.runes)) {
      const fr = runeFr.get(rune.id);
      if (fr) pairs.set(rune.name, fr);
    }
  }
  return {
    championId: (name) => byName.get(norm(name)),
    hasItem: (id) => id in itemsFr.data,
    englishNames: [...pairs].filter(([en, fr]) => en !== fr && en.length >= 4),
  };
}

export interface ImportReport {
  /** Champion names that match no Data Dragon champion, with where they were found (current language). */
  unmapped: { where: string; name: string }[];
  /** Build entries that are not a known item id (free text or removed item). */
  unknownItems: { set: string; entry: string }[];
  /** Prototype sets in the old text format, to redo by hand. */
  legacySets: string[];
  counts: { rules: number; sets: number; tags: number; champions: number; removedRules?: number };
}

type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const RULE_KINDS: RuleKind[] = ['runes', 'build', 'sorts', 'item', 'conseil', 'pick'];

class Converter {
  report: ImportReport = {
    unmapped: [],
    unknownItems: [],
    legacySets: [],
    counts: { rules: 0, sets: 0, tags: 0, champions: 0 },
  };
  constructor(private catalog: Catalog) {}

  champion(name: string, where: string): string | undefined {
    if (name === '*') return '*';
    const id = this.catalog.championId(name);
    if (!id) this.report.unmapped.push({ where, name });
    return id;
  }

  condition(raw: Raw, where: string): Condition {
    const c: Condition = { t: str(raw.t) as Condition['t'] };
    if (raw.tag !== undefined) c.tag = str(raw.tag);
    if (raw.lane !== undefined) c.lane = str(raw.lane) as Lane;
    if (raw.op !== undefined) c.op = str(raw.op) as Condition['op'];
    if (raw.n !== undefined) c.n = num(raw.n);
    if (raw.dmg !== undefined) c.dmg = str(raw.dmg) === 'AD' ? 'AD' : 'AP';
    if (raw.names !== undefined) {
      c.ids = str(raw.names)
        .split(',')
        .map((n) => n.trim())
        .filter(Boolean)
        .map((n) => this.champion(n, where))
        .filter((id): id is string => !!id && id !== '*');
    }
    return c;
  }

  rule(raw: Raw): Rule | null {
    const name = str(raw.name) || t('imports.data.unnamedRule');
    const where = t('imports.data.whereRule', { name });
    const champ = this.champion(str(raw.champ) || '*', where);
    const kind = str(raw.kind) as RuleKind;
    if (!champ || !RULE_KINDS.includes(kind)) return null;
    const rule: Rule = {
      id: str(raw.id),
      name,
      champ,
      prio: num(raw.prio),
      conds: list(raw.conds).map((c) => this.condition(c as Raw, where)),
      kind,
    };
    if ((kind === 'runes' || kind === 'build') && str(raw.set)) rule.set = str(raw.set);
    const spells = list(raw.spells).map(num);
    if (kind === 'sorts' && spells.length === 2) rule.spells = [spells[0]!, spells[1]!];
    if (kind === 'pick') rule.bonus = num(raw.bonus);
    if (str(raw.text)) rule.text = str(raw.text);
    if (str(raw.source)) rule.source = str(raw.source);
    this.report.counts.rules++;
    return rule;
  }

  set(raw: Raw): AnySet | null {
    const name = str(raw.name) || t('imports.data.unnamedSet');
    const champ = this.champion(str(raw.champ) || '*', t('imports.data.whereSet', { name }));
    const kind = raw.kind === 'build' ? 'build' : 'runes';
    if (!champ) return null;
    const base = { id: str(raw.id), champ, name, ...(str(raw.desc) && { desc: str(raw.desc) }) };
    const extra = {
      ...(str(raw.source) && { source: str(raw.source) }),
      ...(str(raw.review) && { review: str(raw.review) }),
    };
    this.report.counts.sets++;
    if (kind === 'runes' && raw.key) {
      return {
        ...base,
        ...extra,
        kind,
        p: num(raw.p),
        key: num(raw.key),
        pr: list(raw.pr).map((v) => (v === null ? null : num(v))),
        s: num(raw.s),
        sr: list(raw.sr)
          .filter((v) => v !== null)
          .map(num),
        sh: list(raw.sh).map(num),
      };
    }
    if (kind === 'build' && raw.items && typeof raw.items === 'object') {
      const source = raw.items as Raw;
      const items = {} as Record<BuildList, string[]>;
      for (const key of ['start', 'core', 'boots', 'sit'] as const) {
        items[key] = list(source[key])
          .map((v) => String(v).trim())
          .filter(Boolean);
        for (const entry of items[key]) {
          if (!isItemId(entry) || !this.catalog.hasItem(entry))
            this.report.unknownItems.push({ set: name, entry });
        }
      }
      return { ...base, ...extra, kind, items, ...(str(raw.sorts) && { sorts: str(raw.sorts) }) };
    }
    this.report.legacySets.push(name);
    return { ...base, ...extra, kind, legacy: true, raw };
  }
}

interface BaseFile {
  champions: { name: string; lanes: string[]; tags: string[] }[];
}

const toLanes = (lanes: unknown[]): Lane[] =>
  lanes.map(str).filter((l): l is Lane => (LANES as readonly string[]).includes(l));

/** Prototype export + default champions → a fresh UserData. */
export function importWeb(
  web: Raw,
  base: BaseFile,
  catalog: Catalog,
  now = new Date(),
): { data: UserData; report: ImportReport } {
  const conv = new Converter(catalog);
  const data = emptyData();
  data.tags = list(web.tags).map((tag) => ({
    c: str((tag as Raw).c),
    l: str((tag as Raw).l),
    g: str((tag as Raw).g),
  }));
  conv.report.counts.tags = data.tags.length;
  for (const c of base.champions) {
    const id = conv.champion(c.name, 'champions-base.json');
    if (id) data.champions[id] = { lanes: toLanes(c.lanes), tags: [...c.tags] };
  }
  // Champion edits made in the prototype (`ov`, keyed by English name).
  const overrides = (web.ov && typeof web.ov === 'object' ? web.ov : {}) as Record<string, Raw>;
  for (const [name, o] of Object.entries(overrides)) {
    const id = conv.champion(name, t('imports.data.whereOverrides'));
    if (id)
      data.champions[id] = {
        lanes: toLanes(list(o.lanes)),
        tags: list(o.tags).map(str),
        edited: true,
      };
  }
  conv.report.counts.champions = Object.keys(data.champions).length;
  data.rules = list(web.rules).flatMap((r) => conv.rule(r as Raw) ?? []);
  data.sets = list(web.sets).flatMap((s) => conv.set(s as Raw) ?? []);
  data.pool = list(web.pool).flatMap((p): PoolEntry[] => {
    const id = conv.champion(str((p as Raw).name), t('imports.data.wherePool'));
    const lvl = str((p as Raw).lvl) as Mastery;
    return id && id !== '*'
      ? [{ champ: id, lvl: ['main', 'conf', 'dep'].includes(lvl) ? lvl : 'dep' }]
      : [];
  });
  data.imports.web = now.toISOString();
  return { data, report: conv.report };
}

/** Adds the Yorick guide (format grimoire-guide-import, SPEC §2) to existing data. */
export function importGuide(
  current: UserData,
  guide: Raw,
  catalog: Catalog,
  now = new Date(),
): { data: UserData; report: ImportReport } {
  if (guide.format !== 'grimoire-guide-import') throw new Error(t('imports.data.notGuide'));
  const conv = new Converter(catalog);
  const data: UserData = structuredClone(current);
  for (const tag of list(guide.tags) as TagDef[]) {
    if (!data.tags.some((o) => o.c === tag.c)) {
      data.tags.push({ c: tag.c, l: tag.l, g: tag.g });
      conv.report.counts.tags++;
    }
  }
  const remove = new Set(list(guide.removeRules).map(str));
  const before = data.rules.length;
  data.rules = data.rules.filter((r) => !remove.has(r.id));
  conv.report.counts.removedRules = before - data.rules.length;
  const ids = new Set([...data.rules.map((r) => r.id), ...data.sets.map((s) => s.id)]);
  data.sets.push(
    ...list(guide.sets)
      .flatMap((s) => conv.set(s as Raw) ?? [])
      .filter((s) => !ids.has(s.id)),
  );
  data.rules.push(
    ...list(guide.rules)
      .flatMap((r) => conv.rule(r as Raw) ?? [])
      .filter((r) => !ids.has(r.id)),
  );
  data.imports.guide = now.toISOString();
  return { data, report: conv.report };
}

export interface TextProposal {
  /** Unique key: `rule:<id>` or `set:<id>`. */
  key: string;
  label: string;
  before: string;
  after: string;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['’]");

/** Finds English item and rune names in rule texts and set descriptions (PLAN phase 3). */
export function englishProposals(data: UserData, catalog: Catalog): TextProposal[] {
  const pairs = [...catalog.englishNames].sort((a, b) => b[0].length - a[0].length);
  if (!pairs.length) return [];
  const french = new Map(pairs.map(([en, fr]) => [norm(en), fr]));
  const pattern = new RegExp(
    `(?<![\\p{L}\\d])(?:${pairs.map(([en]) => escapeRe(en)).join('|')})(?![\\p{L}\\d])`,
    'gu',
  );
  const translate = (text: string) => text.replace(pattern, (m) => french.get(norm(m)) ?? m);
  const out: TextProposal[] = [];
  for (const rule of data.rules) {
    const after = rule.text ? translate(rule.text) : '';
    if (rule.text && after !== rule.text)
      out.push({
        key: `rule:${rule.id}`,
        label: t('imports.data.proposalRule', { name: rule.name }),
        before: rule.text,
        after,
      });
  }
  for (const set of data.sets) {
    const after = set.desc ? translate(set.desc) : '';
    if (set.desc && after !== set.desc)
      out.push({
        key: `set:${set.id}`,
        label: t('imports.data.proposalSet', { name: set.name }),
        before: set.desc,
        after,
      });
  }
  return out;
}

/** Applies the proposals the user accepted. */
export function applyProposals(
  data: UserData,
  proposals: TextProposal[],
  accepted: Set<string>,
): UserData {
  const next: UserData = structuredClone(data);
  for (const p of proposals.filter((p) => accepted.has(p.key))) {
    const [kind, id] = [p.key.slice(0, p.key.indexOf(':')), p.key.slice(p.key.indexOf(':') + 1)];
    if (kind === 'rule') {
      const rule = next.rules.find((r) => r.id === id);
      if (rule) rule.text = p.after;
    } else {
      const set = next.sets.find((s) => s.id === id);
      if (set) set.desc = p.after;
    }
  }
  return next;
}

/** Default data of a champion from champions-base.json, for "reset to default". */
export function baseChampion(
  base: BaseFile,
  catalog: Catalog,
  id: string,
): ChampionData | undefined {
  const entry = base.champions.find((c) => catalog.championId(c.name) === id);
  return entry ? { lanes: toLanes(entry.lanes), tags: [...entry.tags] } : undefined;
}
