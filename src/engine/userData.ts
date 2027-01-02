/**
 * Checks a full data document before the interface uses it (PLAN phase 14): the saved file, a
 * restored backup, an imported copy. Valid data comes out unchanged. What cannot be used is left
 * out and counted, so that one bad entry never makes the interface unusable.
 */
import {
  CONDITION_TYPES,
  FORMAT,
  LANES,
  VERSION,
  emptyData,
  isItemId,
  newId,
  type AnySet,
  type ChampionData,
  type Condition,
  type ImportedPack,
  type Lane,
  type PoolEntry,
  type Rule,
  type RuleKind,
  type Settings,
  type TagDef,
  type UserData,
} from '../lib/model';

type Raw = Record<string, unknown>;

const KINDS: readonly RuleKind[] = ['runes', 'build', 'sorts', 'item', 'conseil', 'pick'];
const OPS = ['>=', '<=', '='];
const LISTS = ['start', 'core', 'boots', 'sit'] as const;

const isObj = (x: unknown): x is Raw => typeof x === 'object' && x !== null && !Array.isArray(x);
const arr = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isStr = (x: unknown): x is string => typeof x === 'string';
const isDate = (x: unknown) => isStr(x) && !Number.isNaN(Date.parse(x));
const strings = (x: unknown): string[] => [...new Set(arr(x).filter(isStr))];
const numbers = (x: unknown): number[] => arr(x).filter(isNum);
/** Absent, or of the right type. */
const optional = (x: unknown, ok: (x: unknown) => boolean) => x === undefined || ok(x);

/** A copy of `raw` without the optional fields that do not have the right type. */
function without(raw: Raw, fields: Record<string, (x: unknown) => boolean>): Raw {
  const out = { ...raw };
  for (const [name, ok] of Object.entries(fields)) {
    if (!optional(out[name], ok)) delete out[name];
  }
  return out;
}

/** A condition as stored, or null: a rule must not lose a condition, it would apply too often. */
function condition(raw: unknown): Condition | null {
  if (!isObj(raw) || !isStr(raw.t) || !Object.hasOwn(CONDITION_TYPES, raw.t)) return null;
  const ok =
    optional(raw.tag, isStr) &&
    optional(raw.ids, Array.isArray) &&
    optional(raw.lane, (l) => (LANES as readonly unknown[]).includes(l)) &&
    optional(raw.op, (o) => OPS.includes(o as string)) &&
    optional(raw.n, isNum) &&
    optional(raw.dmg, (d) => d === 'AD' || d === 'AP');
  if (!ok) return null;
  return (raw.ids === undefined ? raw : { ...raw, ids: strings(raw.ids) }) as unknown as Condition;
}

function rule(raw: unknown): Rule | null {
  if (!isObj(raw) || !isStr(raw.champ) || !KINDS.includes(raw.kind as RuleKind)) return null;
  const conds = arr(raw.conds).map(condition);
  if (conds.includes(null)) return null;
  const clean = without(raw, {
    set: isStr,
    spells: (s) => numbers(s).length === 2,
    bonus: isNum,
    items: Array.isArray,
    text: isStr,
    source: isStr,
    origin: isStr,
  });
  return {
    ...clean,
    id: isStr(raw.id) ? raw.id : '',
    name: isStr(raw.name) ? raw.name : '',
    prio: isNum(raw.prio) ? raw.prio : 1,
    conds,
    ...(clean.items !== undefined && { items: strings(clean.items).filter(isItemId) }),
  } as unknown as Rule;
}

function set(raw: unknown): AnySet | null {
  if (!isObj(raw) || !isStr(raw.champ) || (raw.kind !== 'runes' && raw.kind !== 'build')) {
    return null;
  }
  const clean: Raw = {
    ...without(raw, { desc: isStr, source: isStr, review: isStr, origin: isStr, sorts: isStr }),
    id: isStr(raw.id) ? raw.id : '',
    name: isStr(raw.name) ? raw.name : '',
  };
  if (raw.legacy === true) {
    return { ...clean, raw: isObj(raw.raw) ? raw.raw : {} } as unknown as AnySet;
  }
  if (raw.kind === 'build') {
    const items = isObj(raw.items) ? raw.items : {};
    return {
      ...clean,
      items: Object.fromEntries(LISTS.map((list) => [list, arr(items[list]).filter(isStr)])),
    } as unknown as AnySet;
  }
  if (!isNum(raw.p) || !isNum(raw.s)) return null;
  return {
    ...clean,
    key: isNum(raw.key) ? raw.key : null,
    pr: arr(raw.pr).map((id) => (isNum(id) ? id : null)),
    sr: numbers(raw.sr),
    sh: numbers(raw.sh),
  } as unknown as AnySet;
}

function settings(raw: unknown): Settings {
  const s = isObj(raw) ? raw : {};
  const onboarding = s.onboarding;
  return {
    ...without(s, {
      lang: (l) => l === 'fr' || l === 'en',
      onboarding: isObj,
      seenVersion: isStr,
      copy: (c) =>
        isObj(c) &&
        isDate(c.remindAt) &&
        optional(c.last, isDate) &&
        optional(c.content, isStr) &&
        optional(c.off, (off) => typeof off === 'boolean'),
    }),
    flashKey: s.flashKey === 'D' ? 'D' : 'F',
    ...(isObj(onboarding) && {
      onboarding: {
        done: strings(onboarding.done),
        hidden: onboarding.hidden === true,
        ...(onboarding.skipped !== undefined && { skipped: strings(onboarding.skipped) }),
      },
    }),
  };
}

function imports(raw: unknown): UserData['imports'] {
  if (!isObj(raw)) return {};
  const out = without(raw, { web: isStr, guide: isStr, packs: isObj });
  if (isObj(out.packs)) {
    out.packs = record(out.packs, (p): ImportedPack | null =>
      isObj(p) && isStr(p.title) && isStr(p.at)
        ? (without(p, { author: isStr, source: isStr }) as unknown as ImportedPack)
        : null,
    );
  }
  return out as UserData['imports'];
}

/** An object with each value checked. `__proto__` would replace the object's prototype. */
function record<T>(raw: Raw, read: (x: unknown) => T | null, lost?: () => void): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [key, value] of Object.entries(raw)) {
    const checked = key === '__proto__' ? null : read(value);
    if (checked === null) lost?.();
    else out[key] = checked;
  }
  return out;
}

const champion = (raw: unknown): ChampionData | null =>
  isObj(raw)
    ? ({
        ...without(raw, { edited: (e) => typeof e === 'boolean' }),
        lanes: strings(raw.lanes).filter((l): l is Lane =>
          (LANES as readonly string[]).includes(l),
        ),
        tags: strings(raw.tags),
      } as ChampionData)
    : null;

/** The document ready to use, and how many entries were left out. Null: not Scrybe data. */
export function checkUserData(raw: unknown): { data: UserData; lost: number } | null {
  if (!isObj(raw) || raw.format !== FORMAT) return null;
  let lost = 0;
  const list = <T>(x: unknown, read: (x: unknown) => T | null): T[] =>
    arr(x).flatMap((entry) => {
      const checked = read(entry);
      if (checked === null) lost++;
      return checked === null ? [] : [checked];
    });
  /** The first entry with each key. */
  const unique = <T>(entries: T[], key: (entry: T) => string): T[] => {
    const seen = new Set<string>();
    return entries.filter((entry) => {
      if (seen.has(key(entry))) {
        lost++;
        return false;
      }
      seen.add(key(entry));
      return true;
    });
  };
  /** Lists are drawn by id: a missing or repeated one gets a new id, nothing is lost. */
  const withIds = <T extends { id: string }>(entries: T[], prefix: string): T[] => {
    const seen = new Set<string>();
    return entries.map((entry) => {
      const id = entry.id && !seen.has(entry.id) ? entry.id : newId(prefix);
      seen.add(id);
      return id === entry.id ? entry : { ...entry, id };
    });
  };
  const data: UserData = {
    ...emptyData(),
    ...without(raw, { gameVersion: isStr }),
    format: FORMAT,
    version: VERSION,
    tags: unique(
      list(raw.tags, (x): TagDef | null =>
        isObj(x) && isStr(x.c) && x.c
          ? ({ ...x, l: isStr(x.l) ? x.l : x.c, g: isStr(x.g) ? x.g : '' } as unknown as TagDef)
          : null,
      ),
      (tag) => tag.c,
    ),
    champions: isObj(raw.champions) ? record(raw.champions, champion, () => lost++) : {},
    rules: withIds(list(raw.rules, rule), 'r'),
    sets: withIds(list(raw.sets, set), 's'),
    pool: unique(
      list(raw.pool, (x): PoolEntry | null =>
        isObj(x) && isStr(x.champ)
          ? ({
              ...x,
              lvl: ['main', 'conf', 'dep'].includes(x.lvl as string) ? x.lvl : 'dep',
            } as unknown as PoolEntry)
          : null,
      ),
      (entry) => entry.champ,
    ),
    settings: settings(raw.settings),
    imports: imports(raw.imports),
  };
  return { data, lost };
}
