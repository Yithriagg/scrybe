/**
 * Recommendations for the current draft (SPEC §4 to §6), ported from the prototype: team alerts,
 * pick suggestions from the user's pool, and the rules that win for each kind. Pure: the draft
 * holds Data Dragon ids, champions and rules come from the user's data.
 */

import {
  LANE_LABELS,
  MASTERY_LABELS,
  type ChampionData,
  type Mastery,
  type PoolEntry,
  type Rule,
} from '../lib/model';
import { t } from '../lib/i18n.svelte';
import { context, matching, stats, type Context, type LaneDraft, type TeamStats } from './rules';

type Champions = Record<string, ChampionData>;

export const MASTERY_SCORE: Record<Mastery, number> = { main: 3, conf: 1.5, dep: 0 };

// ---- Alerts (SPEC §4) --------------------------------------------------------------------------

/** Alerts about the user's whole team. Display only, they are not rules. */
export function allyAlerts(s: TeamStats): string[] {
  const out: string[] = [];
  const has = (tag: string) => s.count[tag] ?? 0;
  if (!has('FL')) out.push(t('draft.alert.noFrontline'));
  if (!has('EG')) out.push(t('draft.alert.noEngage'));
  if (s.n >= 3 && s.ap < 25) out.push(t('draft.alert.allAd'));
  if (s.n >= 3 && s.ad < 25) out.push(t('draft.alert.allAp'));
  if (has('CA') >= 2 && !has('PE')) out.push(t('draft.alert.noPeel'));
  return out;
}

/** Alerts about the enemy team. Display only, they are not rules. */
export function enemyAlerts(s: TeamStats): string[] {
  const out: string[] = [];
  const has = (tag: string) => s.count[tag] ?? 0;
  if (s.ap >= 60) out.push(t('draft.alert.muchAp', { pct: s.ap }));
  if (s.ad >= 70) out.push(t('draft.alert.muchAd', { pct: s.ad }));
  if (has('HL') >= 2) out.push(t('draft.alert.heals'));
  if (has('CC') >= 3) out.push(t('draft.alert.cc'));
  if (has('SH') >= 2) out.push(t('draft.alert.shields'));
  if (has('AS') >= 2) out.push(t('draft.alert.assassins'));
  if (has('FL') <= 1 && s.n >= 4) out.push(t('draft.alert.lowFrontline'));
  return out;
}

export interface Analysis {
  /** The whole ally team, the user included. */
  ally: TeamStats;
  enemy: TeamStats;
  allyAlerts: string[];
  enemyAlerts: string[];
}

export function analyse(draft: LaneDraft, champions: Champions): Analysis {
  const ally = stats(
    draft.ally.filter((id): id is string => !!id),
    champions,
  );
  const enemy = stats(
    draft.enemy.filter((id): id is string => !!id),
    champions,
  );
  return { ally, enemy, allyAlerts: allyAlerts(ally), enemyAlerts: enemyAlerts(enemy) };
}

// ---- Pick suggestions (SPEC §6) ----------------------------------------------------------------

export interface Reason {
  value: number;
  label: string;
  /** The pick rule behind this reason, when there is one. */
  rule?: string;
}

export interface PickScore {
  champ: string;
  lvl: Mastery;
  score: number;
  why: Reason[];
}

export function scorePick(
  entry: PoolEntry,
  draft: LaneDraft,
  champions: Champions,
  rules: Rule[],
): PickScore {
  const c = champions[entry.champ];
  if (!c) {
    return {
      champ: entry.champ,
      lvl: entry.lvl,
      score: -99,
      why: [{ value: 0, label: t('draft.reason.unknownChampion') }],
    };
  }
  const x = context(draft, champions, entry.champ);
  const why: Reason[] = [];
  let score = 0;
  const add = (value: number, label: string, rule?: string) => {
    score += value;
    why.push(rule ? { value, label, rule } : { value, label });
  };
  add(
    MASTERY_SCORE[entry.lvl] ?? 0,
    t('draft.reason.mastery', { level: MASTERY_LABELS[entry.lvl] ?? '?' }),
  );
  // The prototype always knew the user's lane. Here it can be unknown (no seat yet): no lane fit.
  if (x.myLane) {
    const rank = c.lanes.indexOf(x.myLane);
    const lane = LANE_LABELS[x.myLane];
    if (rank < 0) add(-3, t('draft.reason.notPlayedIn', { lane }));
    else if (rank > 0) add(-1, t('draft.reason.notMainLane', { lane }));
  }
  if (x.A.n) {
    const tags = c.tags;
    if (!x.A.count.FL && tags.includes('FL')) add(2, t('draft.reason.bringsFrontline'));
    if (!x.A.count.EG && tags.includes('EG')) add(1, t('draft.reason.bringsEngage'));
    const ad = tags.includes('AD') || tags.includes('HY');
    const ap = tags.includes('AP') || tags.includes('HY');
    if (x.A.ad >= 70 && ap && !tags.includes('AD')) add(1.5, t('draft.reason.balanceAp'));
    if (x.A.ap >= 70 && ad && !tags.includes('AP')) add(1.5, t('draft.reason.balanceAd'));
    if (x.A.ad >= 70 && tags.includes('AD') && !tags.includes('HY')) {
      add(-1, t('draft.reason.moreAd'));
    }
  }
  for (const rule of matching(rules, x, champions).filter((r) => r.kind === 'pick')) {
    add(Number(rule.bonus) || 0, rule.text || rule.name, rule.id);
  }
  return { champ: entry.champ, lvl: entry.lvl, score: Math.round(score * 10) / 10, why };
}

/** The pool, best pick first. Equal scores keep the pool order. */
export function rankPool(
  pool: PoolEntry[],
  draft: LaneDraft,
  champions: Champions,
  rules: Rule[],
): PickScore[] {
  return pool
    .map((entry) => scorePick(entry, draft, champions, rules))
    .sort((a, b) => b.score - a.score);
}

// ---- Recommendations (SPEC §5) -----------------------------------------------------------------

export interface Recommendations {
  context: Context;
  /** Every rule that applies, best first. */
  matched: Rule[];
  /** Best first: the first one wins, the others are "Aussi possible". */
  spells: Rule[];
  runes: Rule[];
  build: Rule[];
  /** All shown, in order. */
  items: Rule[];
  tips: Rule[];
}

/** Recommendations for the user's champion, or `null` while it is unknown. */
export function recommend(
  draft: LaneDraft,
  champions: Champions,
  rules: Rule[],
): Recommendations | null {
  const x = context(draft, champions);
  if (!x.me) return null;
  const matched = matching(rules, x, champions);
  const of = (kind: Rule['kind']) => matched.filter((r) => r.kind === kind);
  return {
    context: x,
    matched,
    spells: of('sorts'),
    runes: of('runes'),
    build: of('build'),
    items: of('item'),
    tips: of('conseil'),
  };
}

/**
 * Summoner spells on the D and F keys: Flash goes on the user's Flash key (settings), the other
 * spell on the other key. Without Flash the rule's order is kept.
 */
export function spellSlots(
  spells: readonly number[],
  flashKey: 'D' | 'F',
): [number, number] | null {
  const [a, b] = spells;
  if (!a || !b) return null;
  const FLASH = 4;
  if (a !== FLASH && b !== FLASH) return [a, b];
  const other = a === FLASH ? b : a;
  return flashKey === 'D' ? [FLASH, other] : [other, FLASH];
}

/** What a rule gives, to tell apart alternatives that would show or send the same thing. */
export function effectOf(rule: Rule): string {
  if (rule.kind === 'sorts') return [...(rule.spells ?? [])].sort((a, b) => a - b).join('+');
  return rule.set ?? `rule:${rule.id}`;
}

export interface Choice {
  /** The rule shown and sent to the client: the user's pick if it still applies, else the best. */
  rule: Rule | undefined;
  /** True when the user picked an alternative. */
  picked: boolean;
  /** The other applicable choices, one per distinct effect, best first. */
  others: Rule[];
}

export function choose(list: Rule[], pickedId?: string): Choice {
  const pickedRule = pickedId ? list.find((r) => r.id === pickedId) : undefined;
  const rule = pickedRule ?? list[0];
  const seen = new Set(rule ? [effectOf(rule)] : []);
  const others = list.filter((r) => {
    const effect = effectOf(r);
    if (seen.has(effect)) return false;
    seen.add(effect);
    return true;
  });
  return { rule, picked: !!pickedRule && pickedRule !== list[0], others };
}

/** A skill order written as keys ("Q > E > W"), or null when it is free text. */
export function skillKeys(order: string): string[] | null {
  const keys = order.split('>').map((key) => key.trim().toUpperCase());
  return keys.length > 1 && keys.every((key) => /^[A-Z]$/.test(key)) ? keys : null;
}
