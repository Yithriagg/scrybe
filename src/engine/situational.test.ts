import { describe, expect, it } from 'vitest';
import type { BuildSet, Condition, Rule } from '../lib/model';
import { isProblem, itemSet } from './push';
import { itemFinder, itemProposals, situational } from './situational';

const count = (tag: string): Condition => ({ t: 'e_count', tag, op: '>=', n: 2 });
const rule = (id: string, champ: string, conds: Condition[], items?: string[]): Rule => ({
  id,
  name: id,
  champ,
  prio: 1,
  conds,
  kind: 'item',
  ...(items && { items }),
});
const build: BuildSet = {
  id: 'b',
  champ: 'DrMundo',
  name: 'Build',
  kind: 'build',
  items: { start: ['1054'], core: ['3084'], boots: ['3047'], sit: ['3143'] },
};
const run = (rules: Rule[], set: BuildSet | undefined = build) =>
  situational(rules, set, (id) => id !== '999').map(({ rule, items }) => [
    rule.id,
    ...items.map((i) => (i.inBuild ? `(${i.id})` : i.id)),
  ]);

describe('situational', () => {
  it('puts the teams before the lane, and the champion before everyone', () => {
    const lane = rule('lane', 'DrMundo', [{ t: 'opp_is', ids: ['Sett'] }], ['3123']);
    const all = rule('all', '*', [count('CC')], ['3111']);
    const own = rule('own', 'DrMundo', [count('HL')], ['3075']);
    expect(run([lane, all, own])).toEqual([
      ['own', '3075'],
      ['all', '3111'],
      ['lane', '3123'],
    ]);
  });

  it('leaves out a general rule about the same thing as one of the champion', () => {
    const all = rule('all', '*', [count('HL')], ['3123']);
    const own = rule('own', 'DrMundo', [{ t: 'my_lane', lane: 'top' }, count('HL')], ['3075']);
    expect(run([all, own])).toEqual([['own', '3075']]);
    // Even when the champion's rule names no item: its text says what to do.
    expect(run([all, { ...own, items: [] }])).toEqual([]);
    expect(run([all])).toEqual([['all', '3123']]);
  });

  it('marks items of the build, and never repeats or shows an item no longer sold', () => {
    const a = rule('a', 'DrMundo', [count('AA')], ['3047', '3143', '999']);
    const b = rule('b', 'DrMundo', [count('CA')], ['3143', '3047']);
    expect(run([a, b])).toEqual([['a', '(3047)', '3143']]);
    expect(run([a], undefined)).toEqual([['a', '(3047)', '3143']]);
  });

  it('keeps three blocks at most, without counting what the build already has', () => {
    const rules = ['3047', '1', '2', '3', '4'].map((id) =>
      rule(`r${id}`, 'DrMundo', [count(`T${id}`)], [id]),
    );
    expect(run(rules).map(([id]) => id)).toEqual(['r3047', 'r1', 'r2', 'r3']);
  });

  it('adds one block per reason to the item set, before the situational items', () => {
    const extra = situational(
      [
        rule('Soins', 'DrMundo', [count('HL')], ['3075', '3084']),
        rule('CA', 'DrMundo', [count('CA')], ['3047']),
      ],
      build,
      () => true,
    );
    const set = itemSet(build, 36, extra);
    expect(!isProblem(set) && set.blocks.map((b) => [b.type, ...b.items])).toEqual([
      ['Départ', '1054'],
      ['Core', '3084'],
      ['Bottes', '3047'],
      ['Soins', '3075'],
      ['Situationnels', '3143'],
    ]);
  });
});

describe('items named in texts', () => {
  const find = itemFinder([
    { id: '1', nameFr: 'Visage spirituel', nameEn: 'Spirit Visage' },
    { id: '2', nameFr: 'Force de la nature', nameEn: 'Force of Nature' },
    { id: '3', nameFr: 'Cœur gelé', nameEn: 'Frozen Heart' },
    { id: '4', nameFr: 'Bottes', nameEn: 'Boots' },
    { id: '5', nameFr: 'Épée', nameEn: 'Sword' },
    { id: '6', nameFr: 'Épée dentelée', nameEn: "Jak'Sho, The Protean" },
  ]);
  const ids = (text: string) => find(text).map((m) => (m.likely ? m.id : `-${m.id}`));

  it('finds names in both languages, whatever the case and accents', () => {
    expect(ids('force de la nature puis COEUR GELE')).toEqual(['2', '3']);
    expect(ids('Spirit Visage, then Jak’Sho, The Protean.')).toEqual(['1', '6']);
    expect(ids('Épée dentelée')).toEqual(['6']);
    expect(ids('Bottes tôt, et des épées')).toEqual([]);
  });

  it('does not tick what the text advises against', () => {
    expect(ids('Visage spirituel seulement avec des soins. Force de la nature.')).toEqual([
      '-1',
      '2',
    ]);
    expect(ids('Cœur gelé plutôt que Visage spirituel')).toEqual(['3', '-1']);
    expect(ids("Don't buy Frozen Heart")).toEqual(['-3']);
    expect(ids('Cœur gelé, mais ne pas le finir')).toEqual(['3']);
  });

  it('only proposes rules nobody looked at', () => {
    const text = 'Cœur gelé';
    const rules = [
      { ...rule('a', '*', []), text },
      { ...rule('b', '*', [], []), text },
      { ...rule('c', '*', []), text: 'Rien' },
      { ...rule('d', '*', []), text, kind: 'conseil' as const },
    ];
    expect(itemProposals(rules, find).map((p) => p.rule.id)).toEqual(['a']);
    // Nothing is ticked for a rule that applies in every game.
    const likely = (conds: Condition[]) =>
      itemProposals([{ ...rule('e', '*', conds), text }], find)[0]!.mentions[0]!.likely;
    expect(likely([{ t: 'my_lane', lane: 'top' }])).toBe(false);
    expect(likely([count('HL')])).toBe(true);
  });
});
