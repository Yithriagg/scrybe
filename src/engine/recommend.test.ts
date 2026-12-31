import { describe, expect, it } from 'vitest';
import base from '../../data/champions-base.json';
import guide from '../../fixtures/import-guide-sample.json';
import web from '../../fixtures/import-web-sample.json';
import dd from '../../fixtures/ddragon-names.json';
import { i18n } from '../lib/i18n.svelte';
import type { ChampionData, Rule, UserData } from '../lib/model';
import { importGuide, importWeb, makeCatalog } from './importData';
import {
  allyAlerts,
  analyse,
  choose,
  enemyAlerts,
  rankPool,
  recommend,
  scorePick,
  skillKeys,
  spellSlots,
} from './recommend';
import { stats } from './rules';

const catalog = makeCatalog(dd.championsEn, dd.itemsFr, dd.itemsEn, dd.runesFr, dd.runesEn);
const webData = importWeb(web, base, catalog).data;
const guideData = importGuide(webData, guide, catalog).data;

/** The prototype's sample draft, enemy lanes as guessed: Yorick top against Darius. */
const sample = {
  ally: ['Yorick', 'Vi', 'Ahri', 'Jinx', 'Thresh'],
  enemy: ['Darius', 'LeeSin', 'Syndra', 'Caitlyn', 'Lulu'],
  me: 0,
};

const setName = (data: UserData, rule?: Rule) => data.sets.find((s) => s.id === rule?.set)?.name;

describe('recommend, like the prototype (PLAN phase 4)', () => {
  it('uses the prototype rules alone', () => {
    const r = recommend(sample, webData.champions, webData.rules)!;
    expect(r.context.opp).toBe('Darius');
    expect(r.spells[0]?.spells).toEqual([4, 12]); // Saut éclair + Téléportation
    expect(setName(webData, r.runes[0])).toBe('Conquérant exemple');
    expect(setName(webData, r.build[0])).toBe('Tank exemple');
  });

  it('lets the Yorick guide take over', () => {
    const r = recommend(sample, guideData.champions, guideData.rules)!;
    expect(r.spells[0]?.spells).toEqual([14, 6]); // Embrasement + Fantôme
    expect(r.runes[0]?.name).toBe('Darius – runes');
    expect(r.build[0]?.name).toBe('Darius – build');
    expect(r.runes.length).toBeGreaterThan(1); // "Aussi possible"
    expect(r.tips.length).toBeGreaterThan(0);
  });

  it('needs the user’s champion', () => {
    const empty = { ally: [null, null, null, null, null], enemy: sample.enemy, me: 0 };
    expect(recommend(empty, webData.champions, webData.rules)).toBeNull();
  });

  it('works on an early draft: no opponent, rules without opponent still apply', () => {
    const early = {
      ally: ['Yorick', null, null, null, null],
      enemy: [null, null, null, null, null],
      me: 0,
    };
    const r = recommend(early, guideData.champions, guideData.rules)!;
    expect(r.context.opp).toBeNull();
    expect(r.runes.length).toBeGreaterThan(0);
    expect(r.matched.every((rule) => rule.conds.every((c) => c.t !== 'opp_is'))).toBe(true);
  });
});

describe('alerts', () => {
  it('reads the sample draft like the prototype', () => {
    const a = analyse(sample, webData.champions);
    expect(a.allyAlerts).toEqual(['Aucune frontline']);
    expect(a.enemyAlerts).toEqual(['Peu de frontline : compo à punir']);
  });

  it('covers each alert', () => {
    const champions: Record<string, ChampionData> = {
      A: { lanes: [], tags: ['AD', 'CA'] },
      B: { lanes: [], tags: ['AD', 'CA'] },
      C: { lanes: [], tags: ['AD', 'AS'] },
      M: { lanes: [], tags: ['AP', 'MG', 'HL', 'CC', 'SH'] },
      N: { lanes: [], tags: ['AP', 'MG', 'HL', 'CC', 'SH', 'AS'] },
      O: { lanes: [], tags: ['AP', 'MG', 'CC'] },
    };
    expect(allyAlerts(stats(['A', 'B', 'C'], champions))).toEqual([
      'Aucune frontline',
      'Pas d’engage',
      'Presque tout AD : facile à itemiser contre vous',
      'Des carries mais pas de peel',
    ]);
    expect(enemyAlerts(stats(['M', 'N', 'O', 'C'], champions))).toEqual([
      'Beaucoup d’AP (75 %) : pense à la résistance magique',
      'Plusieurs sources de soins : anti-heal',
      'Beaucoup de CC : ténacité',
      'Boucliers : anti-bouclier',
      'Deux assassins ou plus',
      'Peu de frontline : compo à punir',
    ]);
  });
});

describe('pick suggestions', () => {
  it('ranks the imported pool on the sample draft', () => {
    const ranked = rankPool(webData.pool, sample, webData.champions, webData.rules);
    expect(ranked.map((p) => [p.champ, p.score])).toEqual([
      ['DrMundo', 3.5],
      ['Yorick', 3],
      ['Gnar', 2],
      ['Nasus', 0],
    ]);
    const mundo = ranked[0]!;
    expect(mundo.why).toContainEqual({ value: 1.5, label: 'Maîtrise : Confortable' });
    expect(mundo.why).toContainEqual({ value: 2, label: 'Apporte la frontline qui manque' });
  });

  it('scores lane fit, damage balance and pick rules', () => {
    const champions: Record<string, ChampionData> = {
      Me: { lanes: ['mid', 'top'], tags: ['AP', 'MG'] },
      Ad1: { lanes: ['bot'], tags: ['AD', 'CA'] },
      Ad2: { lanes: ['jungle'], tags: ['AD', 'AS'] },
    };
    const draft = {
      ally: [null, 'Ad2', null, 'Ad1', null],
      enemy: [null, null, null, null, null],
      me: 0,
    };
    const rules: Rule[] = [
      {
        id: 'p',
        name: 'Bonus',
        champ: 'Me',
        prio: 1,
        conds: [],
        kind: 'pick',
        bonus: 2,
        text: 'Je l’aime',
      },
    ];
    const s = scorePick({ champ: 'Me', lvl: 'dep' }, draft, champions, rules);
    expect(s.why).toEqual([
      { value: 0, label: 'Maîtrise : Dépannage' },
      { value: -1, label: 'Top n’est pas sa lane principale' },
      { value: 1.5, label: 'Équilibre les dégâts (AP)' },
      { value: 2, label: 'Je l’aime', rule: 'p' },
    ]);
    expect(s.score).toBe(2.5);
    // Unknown lane for the user: no lane fit at all.
    expect(scorePick({ champ: 'Me', lvl: 'dep' }, { ...draft, me: -1 }, champions, []).why).toEqual(
      [
        { value: 0, label: 'Maîtrise : Dépannage' },
        { value: 1.5, label: 'Équilibre les dégâts (AP)' },
      ],
    );
    // The reasons follow the interface language.
    i18n.lang = 'en';
    try {
      expect(scorePick({ champ: 'Me', lvl: 'dep' }, draft, champions, rules).why).toEqual([
        { value: 0, label: 'Mastery: Backup' },
        { value: -1, label: 'Top is not its main lane' },
        { value: 1.5, label: 'Balances the damage (AP)' },
        { value: 2, label: 'Je l’aime', rule: 'p' },
      ]);
    } finally {
      i18n.lang = 'fr';
    }
  });
});

describe('spellSlots', () => {
  it('puts Flash on the chosen key', () => {
    expect(spellSlots([4, 12], 'F')).toEqual([12, 4]);
    expect(spellSlots([12, 4], 'D')).toEqual([4, 12]);
    expect(spellSlots([14, 6], 'F')).toEqual([14, 6]);
    expect(spellSlots([4], 'F')).toBeNull();
  });
});

describe('choose', () => {
  const r = (id: string, extra: Partial<Rule>): Rule => ({
    id,
    name: id,
    champ: '*',
    prio: 1,
    conds: [],
    kind: 'sorts',
    ...extra,
  });
  const spells = [
    r('a', { spells: [4, 12] }),
    r('b', { spells: [14, 4] }),
    r('c', { spells: [12, 4] }), // Same as a: hidden.
    r('d', { spells: [14, 6] }),
  ];

  it('keeps the best rule and one alternative per effect', () => {
    const c = choose(spells);
    expect([c.rule?.id, c.picked, c.others.map((o) => o.id)]).toEqual(['a', false, ['b', 'd']]);
  });

  it('shows the user’s pick while it still applies', () => {
    const c = choose(spells, 'd');
    expect([c.rule?.id, c.picked, c.others.map((o) => o.id)]).toEqual(['d', true, ['a', 'b']]);
    expect(choose(spells, 'gone').rule?.id).toBe('a');
    expect(choose([]).rule).toBeUndefined();
  });

  it('tells sets apart by set id', () => {
    const builds = [
      r('x', { kind: 'build', set: 's1' }),
      r('y', { kind: 'build', set: 's1' }),
      r('z', { kind: 'build', set: 's2' }),
    ];
    expect(choose(builds).others.map((o) => o.id)).toEqual(['z']);
  });
});

describe('skillKeys', () => {
  it('reads a skill order written as keys', () => {
    expect(skillKeys('Q > E > W')).toEqual(['Q', 'E', 'W']);
    expect(skillKeys('a>e>z')).toEqual(['A', 'E', 'Z']);
  });

  it('leaves free text alone', () => {
    expect(skillKeys('3 points en W avant le niveau 5')).toBeNull();
    expect(skillKeys('Q > E, puis W')).toBeNull();
    expect(skillKeys('Q')).toBeNull();
    expect(skillKeys('')).toBeNull();
  });
});
