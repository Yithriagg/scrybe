import { describe, expect, it } from 'vitest';
import type { ChampionData, PoolEntry, Rule } from '../lib/model';
import { suggestBans } from './bans';

const champ = (lanes: string[], tags: string[] = []) => ({ lanes, tags }) as ChampionData;
const champions = {
  Yorick: champ(['top']),
  Nasus: champ(['top']),
  Irelia: champ(['top', 'mid']),
  Sett: champ(['top']),
  Teemo: champ(['top'], ['RG']),
  Vayne: champ(['bot', 'top'], ['RG']),
  Ahri: champ(['mid'], ['RG']),
};
let id = 0;
const rule = (of: string, bonus: number, conds: Rule['conds'], text = ''): Rule =>
  ({ id: `r${id++}`, champ: of, kind: 'pick', name: 'rule', prio: 1, bonus, conds, text }) as Rule;
const is = (...ids: string[]): Rule['conds'] => [{ t: 'opp_is', ids }];
const rules = [
  rule('Yorick', -3, is('Irelia'), 'the worst'),
  rule('Yorick', -2, is('Sett')),
  rule('Yorick', -2.5, is('Sett'), 'said twice'),
  rule('Yorick', -1, is('Teemo', 'Vayne', 'Ahri')),
  rule('Nasus', -2, [{ t: 'opp_tag', tag: 'RG' }]),
  rule('Nasus', 1, is('Teemo')),
  rule('Yorick', -9, [{ t: 'my_lane', lane: 'top' }]), // Not about the opponent.
];
const empty = [null, null, null, null, null];
const top = { ally: empty, enemy: empty, me: 0 };
const pool: PoolEntry[] = [
  { champ: 'Yorick', lvl: 'main' },
  { champ: 'Nasus', lvl: 'dep' },
];
const names = (list: { champ: string }[]) => list.map((b) => b.champ);

describe('suggestBans', () => {
  it('ranks the hardest opponents of the declared champion, without adding up repeated rules', () => {
    const bans = suggestBans(top, pool, 'Yorick', champions, rules, new Set());
    // Vayne before Teemo: she also troubles Nasus more.
    expect(bans.map((b) => [b.champ, b.hard])).toEqual([
      ['Irelia', 3],
      ['Sett', 2.5],
      ['Vayne', 1],
      ['Teemo', 1],
    ]);
    expect(bans[1]!.against).toEqual([{ champ: 'Yorick', malus: -2.5, text: 'said twice' }]);
  });

  it('weighs the whole pool by mastery when no champion is declared', () => {
    const bans = suggestBans(top, pool, null, champions, rules, new Set());
    expect(bans.map((b) => [b.champ, b.hard])).toEqual([
      ['Irelia', 2.4],
      ['Sett', 2],
      ['Vayne', 1.2],
      ['Teemo', 1],
    ]);
    expect(bans[2]!.against.map((a) => [a.champ, a.malus])).toEqual([
      ['Nasus', -2],
      ['Yorick', -1],
    ]);
  });

  it('leaves out bans already made, allies’ picks, the user’s champions and other lanes', () => {
    const mirror = [...rules, rule('Yorick', -5, is('Yorick', 'Nasus'))];
    expect(names(suggestBans(top, pool, null, champions, mirror, new Set(['Irelia'])))).toEqual([
      'Sett',
      'Vayne',
      'Teemo',
    ]);
  });

  it('suggests nothing without a lane or without matchup rules', () => {
    expect(suggestBans({ ...top, me: -1 }, pool, null, champions, rules, new Set())).toEqual([]);
    expect(suggestBans(top, pool, null, champions, [], new Set())).toEqual([]);
    expect(suggestBans(top, [], null, champions, rules, new Set())).toEqual([]);
  });
});
