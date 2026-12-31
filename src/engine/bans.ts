/**
 * Suggested bans (SPEC §6): the lane opponents that the user's own "Choix de pick" rules mark as
 * the hardest. Pure, and never sent to the client.
 */

import type { ChampionData, PoolEntry, Rule } from '../lib/model';
import { MASTERY_SCORE } from './recommend';
import { context, matching, type LaneDraft } from './rules';

export interface BanAdvice {
  champ: string;
  /** How hard it is, above 0. For a whole pool: the average, weighted by mastery. */
  hard: number;
  /** The user's champions it is hard for, hardest first, with the text of the main rule. */
  against: { champ: string; malus: number; text: string }[];
}

type Champions = Record<string, ChampionData>;

const round = (value: number) => Math.round(value * 10) / 10;

/**
 * @param focus the champion the user declared or hovers: bans protect it alone, else the pool
 * @param excluded banned already, or wanted by an ally: never suggested
 */
export function suggestBans(
  draft: LaneDraft,
  pool: PoolEntry[],
  focus: string | null,
  champions: Champions,
  rules: Rule[],
  excluded: ReadonlySet<string>,
): BanAdvice[] {
  if (draft.me < 0) return [];
  // Rules about the lane opponent only: the others say nothing about whom to ban.
  const matchup = rules.filter(
    (r) => r.kind === 'pick' && r.conds.some((c) => c.t.startsWith('opp_')),
  );
  const mine = focus ? [focus] : pool.map((entry) => entry.champ);

  /** The heaviest malus and the heaviest bonus: two rules saying the same do not add up. */
  const matchupOf = (me: string, opponent: string) => {
    const enemy = [0, 1, 2, 3, 4].map((lane) => (lane === draft.me ? opponent : null));
    const applied = matching(matchup, context({ ...draft, enemy }, champions, me), champions);
    let worst: Rule | undefined;
    let best = 0;
    for (const rule of applied) {
      const bonus = Number(rule.bonus) || 0;
      if (bonus < (Number(worst?.bonus) || 0)) worst = rule;
      best = Math.max(best, bonus);
    }
    const malus = Math.min(0, (Number(worst?.bonus) || 0) + best);
    return { champ: me, malus, text: worst?.text || worst?.name || '' };
  };
  const average = (opponent: string) => {
    let sum = 0;
    let weights = 0;
    for (const { champ, lvl } of pool) {
      const weight = 1 + (MASTERY_SCORE[lvl] ?? 0);
      weights += weight;
      if (champ !== opponent) sum -= matchupOf(champ, opponent).malus * weight;
    }
    return weights ? sum / weights : 0;
  };

  const lane = context(draft, champions).myLane!;
  const advice: (BanAdvice & { forPool: number; rank: number })[] = [];
  for (const [champ, { lanes }] of Object.entries(champions)) {
    const rank = lanes.indexOf(lane);
    if (rank < 0 || excluded.has(champ) || mine.includes(champ)) continue;
    const against = mine
      .map((me) => matchupOf(me, champ))
      .filter((m) => m.malus < 0)
      .sort((a, b) => a.malus - b.malus);
    if (!against.length) continue;
    const forPool = average(champ);
    const hard = round(focus ? -against[0]!.malus : forPool);
    if (hard > 0) advice.push({ champ, hard, against, forPool, rank });
  }
  // Equally hard: first the ones that also trouble the rest of the pool, then the champions whose
  // main lane it is, since they are met more often.
  return advice
    .sort((a, b) => b.hard - a.hard || b.forPool - a.forPool || a.rank - b.rank)
    .map(({ champ, hard, against }) => ({ champ, hard, against }));
}
