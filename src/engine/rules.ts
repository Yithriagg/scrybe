/**
 * Rule conditions and matching (SPEC §4 and §5), ported from the prototype. Pure: champions are
 * Data Dragon ids, champion data comes from the user's data.
 */

import { LANES, type ChampionData, type Condition, type Lane, type Rule } from '../lib/model';

/** Champion id per lane index (0 top … 4 support), `null` when empty. */
export interface LaneDraft {
  ally: (string | null)[];
  enemy: (string | null)[];
  /** Lane index of the user, -1 while unknown. */
  me: number;
}

export interface TeamStats {
  n: number;
  count: Record<string, number>;
  /** Share of AD and AP damage, in percent. */
  ad: number;
  ap: number;
  /** Total damage weight: 0 when no champion has a damage tag (the shares mean nothing then). */
  raw: number;
}

export interface Context {
  me: string | null;
  opp: string | null;
  myLane: Lane | null;
  /** Allies without the user's slot and without the candidate. */
  allies: string[];
  enemies: string[];
  A: TeamStats;
  E: TeamStats;
}

type Champions = Record<string, ChampionData>;

export function stats(list: string[], champions: Champions): TeamStats {
  const count: Record<string, number> = {};
  let ad = 0;
  let ap = 0;
  for (const id of list) {
    const tags = champions[id]?.tags;
    if (!tags) continue;
    for (const t of tags) count[t] = (count[t] ?? 0) + 1;
    const some = (codes: string[]) => tags.some((t) => codes.includes(t));
    const weight = some(['CA', 'MG', 'AS'])
      ? 1
      : some(['BR', 'JG'])
        ? 0.8
        : some(['TK', 'EN'])
          ? 0.4
          : 0.7;
    if (tags.includes('HY')) {
      ad += weight / 2;
      ap += weight / 2;
    } else {
      if (tags.includes('AD')) ad += weight;
      if (tags.includes('AP')) ap += weight;
    }
  }
  const total = ad + ap || 1;
  return {
    n: list.length,
    count,
    ad: Math.round((ad / total) * 100),
    ap: Math.round((ap / total) * 100),
    raw: ad + ap,
  };
}

/** The context rules are evaluated in, for the user's champion or a pool candidate. */
export function context(draft: LaneDraft, champions: Champions, candidate?: string): Context {
  const inLane = draft.me >= 0;
  const me = candidate ?? (inLane ? (draft.ally[draft.me] ?? null) : null);
  const opp = inLane ? (draft.enemy[draft.me] ?? null) : null;
  const allies = draft.ally.filter((id, i): id is string => !!id && i !== draft.me && id !== me);
  const enemies = draft.enemy.filter((id): id is string => !!id);
  return {
    me,
    opp,
    myLane: inLane ? LANES[draft.me]! : null,
    allies,
    enemies,
    A: stats(allies, champions),
    E: stats(enemies, champions),
  };
}

function compare(a: number, op: Condition['op'], b: number): boolean {
  return op === '<=' ? a <= b : op === '=' ? a === b : a >= b;
}

export function conditionHolds(c: Condition, x: Context, champions: Champions): boolean {
  const has = (id: string | null, tag?: string) =>
    !!id && !!tag && (champions[id]?.tags.includes(tag) ?? false);
  const n = c.n ?? 0;
  switch (c.t) {
    case 'me_tag':
      return has(x.me, c.tag);
    case 'my_lane':
      return x.myLane === c.lane;
    case 'opp_is':
      return !!x.opp && (c.ids ?? []).includes(x.opp);
    case 'opp_tag':
      return has(x.opp, c.tag);
    case 'opp_nottag':
      return !!x.opp && !has(x.opp, c.tag);
    case 'e_has':
      return x.enemies.some((id) => (c.ids ?? []).includes(id));
    case 'e_count':
      return compare(x.E.count[c.tag ?? ''] ?? 0, c.op, n);
    case 'a_count':
      return compare(x.A.count[c.tag ?? ''] ?? 0, c.op, n);
    case 'e_dmg':
      return x.E.n > 0 && compare(c.dmg === 'AD' ? x.E.ad : x.E.ap, c.op, n);
    case 'a_dmg':
      return x.A.n > 0 && compare(c.dmg === 'AD' ? x.A.ad : x.A.ap, c.op, n);
    default:
      return false;
  }
}

export function ruleApplies(
  rule: Pick<Rule, 'champ' | 'conds'>,
  x: Context,
  champions: Champions,
): boolean {
  return (
    !!x.me &&
    (rule.champ === '*' || rule.champ === x.me) &&
    rule.conds.every((c) => conditionHolds(c, x, champions))
  );
}

/** Rules that apply, best first: priority, then champion before global, then more conditions. */
export function matching(rules: Rule[], x: Context, champions: Champions): Rule[] {
  return rules
    .filter((r) => ruleApplies(r, x, champions))
    .sort(
      (a, b) =>
        b.prio - a.prio ||
        Number(b.champ !== '*') - Number(a.champ !== '*') ||
        b.conds.length - a.conds.length,
    );
}
