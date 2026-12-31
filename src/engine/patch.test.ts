import { describe, expect, it } from 'vitest';
import { i18n } from '../lib/i18n.svelte';
import { emptyData, type BuildSet, type RuneSet, type UserData } from '../lib/model';
import { markReport, patchReport, proposeChampion, snapshot } from './patch';

const item = (name: string, gold: number, extra: object = {}) => ({
  name,
  gold: { total: gold, purchasable: true },
  maps: { '11': true },
  ...extra,
});
const trees = [
  {
    id: 8000,
    name: 'Précision',
    slots: [
      { runes: [{ id: 8010, name: 'Conquérant' }] },
      { runes: [{ id: 9111, name: 'Triomphe' }] },
      { runes: [{ id: 9104, name: 'Légende : alacrité' }] },
      { runes: [{ id: 8299, name: 'Baroud d’honneur' }] },
    ],
  },
  {
    id: 8400,
    name: 'Volonté',
    slots: [
      { runes: [{ id: 8437, name: 'Poigne de l’immortel' }] },
      { runes: [{ id: 8446, name: 'Démolition' }] },
      { runes: [{ id: 8444, name: 'Second souffle' }] },
      {
        runes: [
          { id: 8242, name: 'Inébranlable' },
          { id: 8451, name: 'Surcroissance' },
        ],
      },
    ],
  },
];
const champions = {
  data: {
    Yorick: { name: 'Yorick', tags: ['Fighter', 'Tank'], info: { attack: 6, magic: 4 } },
    Locke: { name: 'Locke', tags: ['Assassin', 'Mage'], info: { attack: 6, magic: 2 } },
  },
};

const before = snapshot(
  '16.23.1',
  champions,
  {
    data: {
      '3078': item('Trinité', 3333),
      '3071': item('Couperet noir', 3000),
      '1001': item('Bottes', 300),
      '9999': item('Objet supprimé', 1000),
      '3075': item('Cotte épineuse', 2700),
    },
  },
  trees,
);
const now = snapshot(
  '16.24.1',
  champions,
  {
    data: {
      '3078': item('Force de la Trinité', 3333), // Renamed.
      '3071': item('Couperet noir', 3100), // Repriced.
      '1001': item('Bottes', 300),
      '3075': item('Cotte épineuse', 2700, { inStore: false }), // Out of the shop.
    },
  },
  [
    trees[0]!,
    // Surcroissance moved up to the row of Second souffle.
    {
      ...trees[1]!,
      slots: [
        trees[1]!.slots[0]!,
        trees[1]!.slots[1]!,
        {
          runes: [
            { id: 8444, name: 'Second souffle' },
            { id: 8451, name: 'Surcroissance' },
          ],
        },
        { runes: [{ id: 8242, name: 'Inébranlable' }] },
      ],
    },
  ],
);

function data(): UserData {
  const build: BuildSet = {
    id: 'b',
    champ: 'Yorick',
    name: 'Trinité',
    kind: 'build',
    items: {
      start: [],
      core: ['3078', '3071', '9999', 'Objet maison'],
      boots: ['1001'],
      sit: ['3075'],
    },
  };
  const runes: RuneSet = {
    id: 'r',
    champ: 'Yorick',
    name: 'Conquérant',
    kind: 'runes',
    p: 8000,
    key: 8010,
    pr: [9111, 9104, 8299],
    s: 8400,
    sr: [8444, 8451],
    sh: [5008, 5010, 5011],
  };
  const ok: RuneSet = { ...runes, id: 'ok', sr: [8446, 8444] };
  return {
    ...emptyData(),
    champions: { Yorick: { lanes: ['top'], tags: ['AD'] }, Gone: { lanes: [], tags: [] } },
    sets: [build, runes, ok],
    pool: [{ champ: 'Yorick', lvl: 'main' }],
  };
}

describe('patchReport', () => {
  it('writes its explanations in the interface language', () => {
    i18n.lang = 'en';
    try {
      const report = patchReport(data(), now, before);
      expect(report.sets[0]!.issues).toEqual([
        '“Objet supprimé” no longer exists',
        '“Cotte épineuse” is no longer in the shop',
      ]);
      expect(report.itemChanges).toContain('“Trinité” is now called “Force de la Trinité”');
    } finally {
      i18n.lang = 'fr';
    }
  });

  it('lists what changed for the items and runes in use', () => {
    const report = patchReport(data(), now, before);
    expect(report.previous).toBe('16.23.1');
    expect(report.sets).toEqual([
      {
        setId: 'b',
        name: 'Trinité',
        champ: 'Yorick',
        issues: ['« Objet supprimé » n’existe plus', '« Cotte épineuse » n’est plus en boutique'],
      },
      {
        setId: 'r',
        name: 'Conquérant',
        champ: 'Yorick',
        issues: ['les deux runes secondaires sont maintenant sur la même ligne de Volonté'],
      },
    ]);
    expect(report.itemChanges).toEqual([
      '« Couperet noir » 3000 → 3100 PO',
      '« Trinité » s’appelle maintenant « Force de la Trinité »',
    ]);
  });

  it('still checks against the new patch alone, without the previous one', () => {
    const report = patchReport(data(), now, null);
    expect(report.sets[0]!.issues).toEqual([
      '« Objet n° 9999 » n’existe plus',
      '« Cotte épineuse » n’est plus en boutique',
    ]);
    expect(report.itemChanges).toEqual([]);
  });

  it('finds new and unknown champions', () => {
    const report = patchReport(data(), now, before);
    expect(report.newChampions.map((c) => c.id)).toEqual(['Locke']);
    expect(report.unknownChampions).toEqual(['Gone']);
  });

  it('flags runes that left their tree and invalid shards', () => {
    const d = data();
    const page = d.sets[1] as RuneSet;
    page.key = 8437; // A Volonté keystone in a Précision page.
    page.sh = [5013, 5010, 5011]; // Tenacity is not an offense shard.
    const issues = patchReport(d, now, before).sets.find((s) => s.setId === 'r')!.issues;
    expect(issues).toContain('« Poigne de l’immortel » n’est plus une keystone de Précision');
    expect(issues).toContain(
      'le fragment « Ténacité et résistance aux ralentissements » n’est plus valable',
    );
  });
});

describe('markReport', () => {
  it('marks the broken sets once and records the patch', () => {
    const d = data();
    const report = patchReport(d, now, before);
    markReport(d, report);
    markReport(d, report);
    expect(d.gameVersion).toBe('16.24.1');
    expect(d.sets[0]!.review).toBe(
      'Patch 16.24.1 : « Objet supprimé » n’existe plus ; « Cotte épineuse » n’est plus en boutique.',
    );
    expect(d.sets[1]!.review).toBe(
      'Patch 16.24.1 : les deux runes secondaires sont maintenant sur la même ligne de Volonté.',
    );
    expect(d.sets[2]!.review).toBeUndefined();
  });

  it('only informs about renamed or repriced items', () => {
    const d = data();
    const build = d.sets[0] as BuildSet;
    build.items.core = ['3078', '3071'];
    build.items.sit = [];
    markReport(d, patchReport(d, now, before));
    expect(build.review).toBeUndefined();
  });
});

describe('proposeChampion', () => {
  it('proposes damage, classes and lanes from Riot data', () => {
    expect(proposeChampion(now.champions.Locke!)).toEqual({
      lanes: ['mid', 'jungle', 'support'],
      tags: ['AD', 'AS', 'MG'],
      edited: true,
    });
  });
});
