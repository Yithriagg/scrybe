import { describe, expect, it } from 'vitest';
import type { ChampionData, Rule } from '../lib/model';
import { context, matching, ruleApplies, stats } from './rules';

const champions: Record<string, ChampionData> = {
  Yorick: { lanes: ['top'], tags: ['AD', 'BR', 'SP'] },
  Darius: { lanes: ['top'], tags: ['AD', 'BR', 'JG'] },
  Ahri: { lanes: ['mid'], tags: ['AP', 'MG'] },
  Leona: { lanes: ['support'], tags: ['AP', 'TK', 'EG', 'FL'] },
  Jinx: { lanes: ['bot'], tags: ['AD', 'CA'] },
  Gwen: { lanes: ['top'], tags: ['HY', 'BR'] },
};

const draft = {
  ally: ['Yorick', null, 'Ahri', 'Jinx', 'Leona'],
  enemy: ['Darius', null, null, null, null],
  me: 0,
};

const rule = (r: Partial<Rule>): Rule => ({
  id: 'r',
  name: 'r',
  champ: '*',
  prio: 1,
  conds: [],
  kind: 'conseil',
  ...r,
});

describe('stats', () => {
  it('weights damage like the prototype', () => {
    // Ahri 1 AP, Jinx 1 AD, Leona 0.4 AP → AD 1 / 2.4.
    const s = stats(['Ahri', 'Jinx', 'Leona'], champions);
    expect([s.ad, s.ap]).toEqual([42, 58]);
    expect(s.count.FL).toBe(1);
    expect(stats(['Gwen'], champions).ad).toBe(50);
  });
});

describe('context and conditions', () => {
  const x = context(draft, champions);

  it('builds the context from the lanes', () => {
    expect(x.me).toBe('Yorick');
    expect(x.opp).toBe('Darius');
    expect(x.myLane).toBe('top');
    expect(x.allies).toEqual(['Ahri', 'Jinx', 'Leona']);
  });

  it('evaluates every condition type', () => {
    const ok = (conds: Rule['conds']) => ruleApplies({ champ: 'Yorick', conds }, x, champions);
    expect(ok([{ t: 'me_tag', tag: 'SP' }])).toBe(true);
    expect(ok([{ t: 'my_lane', lane: 'mid' }])).toBe(false);
    expect(ok([{ t: 'opp_is', ids: ['Fiora', 'Darius'] }])).toBe(true);
    expect(ok([{ t: 'opp_tag', tag: 'JG' }])).toBe(true);
    expect(ok([{ t: 'opp_nottag', tag: 'JG' }])).toBe(false);
    expect(ok([{ t: 'e_has', ids: ['Darius'] }])).toBe(true);
    expect(ok([{ t: 'e_count', tag: 'AD', op: '>=', n: 1 }])).toBe(true);
    expect(ok([{ t: 'a_count', tag: 'FL', op: '=', n: 0 }])).toBe(false);
    expect(ok([{ t: 'e_dmg', dmg: 'AD', op: '>=', n: 70 }])).toBe(true);
    expect(ok([{ t: 'a_dmg', dmg: 'AP', op: '<=', n: 50 }])).toBe(false);
  });

  it('is false for opponent conditions when the opponent is unknown', () => {
    const blind = context({ ...draft, enemy: [null, null, null, null, null] }, champions);
    expect(
      ruleApplies({ champ: '*', conds: [{ t: 'opp_nottag', tag: 'TK' }] }, blind, champions),
    ).toBe(false);
    expect(ruleApplies({ champ: '*', conds: [] }, blind, champions)).toBe(true);
  });

  it('scores a pool candidate in the user’s slot', () => {
    const c = context(draft, champions, 'Gwen');
    expect(c.me).toBe('Gwen');
    expect(c.allies).toEqual(['Ahri', 'Jinx', 'Leona']);
  });
});

describe('matching', () => {
  it('sorts by priority, then champion before global, then conditions', () => {
    const x = context(draft, champions);
    const rules = [
      rule({ id: 'global', prio: 5, conds: [{ t: 'me_tag', tag: 'AD' }] }),
      rule({ id: 'champ', prio: 5, champ: 'Yorick' }),
      rule({ id: 'high', prio: 9 }),
      rule({ id: 'other', champ: 'Ahri' }),
    ];
    expect(matching(rules, x, champions).map((r) => r.id)).toEqual(['high', 'champ', 'global']);
  });
});
