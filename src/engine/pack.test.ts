import Ajv from 'ajv';
import { describe, expect, it } from 'vitest';
import schema from '../../docs/import/pack.schema.json';
import dd from '../../fixtures/ddragon-pack.json';
import { emptyData, type BuildSet, type RuneSet, type UserData } from '../lib/model';
import {
  exportPack,
  makeLookup,
  mergePack,
  packContents,
  PackError,
  ownCopy,
  ownIfChanged,
  type PackFile,
  readPack,
  removePack,
} from './pack';
import { snapshot } from './patch';
import { i18n } from '../lib/i18n.svelte';

const lookup = makeLookup(
  dd.championsFr,
  dd.championsEn,
  dd.itemsFr,
  dd.itemsEn,
  dd.treesFr,
  dd.treesEn,
  dd.spellsFr,
);
const now = snapshot(dd.version, dd.championsFr, dd.itemsFr, dd.treesFr);
let counter = 0;
const ids = (prefix: string) => `${prefix}_${++counter}`;

/** A small guide as an AI would write it: names in French or English, no ids. */
const guide = {
  format: 'lol-helper-pack',
  version: 1,
  id: 'yorick-test',
  title: 'Guide Yorick de test',
  author: 'Quelqu’un',
  tags: [{ code: 'AA', label: 'Auto-attaques', group: 'Profil' }],
  champions: { 'Lee Sin': { lanes: ['jungle', 'top'], tags: ['AD', 'AA'] } },
  runePages: [
    {
      id: 'grasp',
      champion: 'Yorick',
      name: 'Poigne',
      primaryTree: 'Resolve',
      keystone: 'Poigne de l’immortel',
      primaryRunes: ['Demolish', 'Second souffle', 'Overgrowth'],
      secondaryTree: 'Précision',
      secondaryRunes: ['Triumph', 'Legend: Haste'],
      shards: ['Attack Speed', 'Health Scaling', 'Tenacity and Slow Resist'],
      source: 'p. 12',
    },
  ],
  builds: [
    {
      id: 'tank',
      champion: 'Yorick',
      name: 'Tank',
      start: ['Doran’s Shield', 'Health Potion'],
      core: ['Couperet noir', 'Objet inventé'],
      boots: ['Plated Steelcaps'],
      situational: [3075],
    },
  ],
  rules: [
    { id: 'r1', champion: 'Yorick', name: 'Défaut', kind: 'runes', runePage: 'grasp' },
    {
      id: 'r2',
      champion: 'Yorick',
      name: 'Contre Darius',
      kind: 'build',
      priority: 3,
      build: 'tank',
      when: [{ type: 'opponentIs', champions: ['Darius', 'Inconnu'] }],
    },
    { id: 'r3', champion: 'Yorick', name: 'Sorts', kind: 'spells', spells: ['Ignite', 'Fantôme'] },
    {
      id: 'r4',
      champion: '*',
      name: 'Beaucoup d’AP',
      kind: 'item',
      text: 'Bottes de Mercure.',
      when: [{ type: 'enemyDamage', damage: 'AP', op: '>=', percent: 60 }],
    },
    {
      id: 'r5',
      champion: 'Yorick',
      name: 'Tanks en face',
      kind: 'pick',
      bonus: -1,
      when: [{ type: 'enemyCount', tag: 'TK', op: '>=', count: 2 }],
    },
    { id: 'bad1', champion: 'Nobody', name: 'Champion inconnu', kind: 'tip', text: 'x' },
    { id: 'bad2', champion: 'Yorick', name: 'Build absent', kind: 'build', build: 'nope' },
    { id: 'bad3', champion: 'Yorick', name: 'Un seul sort', kind: 'spells', spells: ['Flash'] },
    { id: 'bad4', champion: 'Yorick', name: 'Type inconnu', kind: 'combo' },
  ],
};

function user(): UserData {
  return {
    ...emptyData(),
    tags: [
      { c: 'AD', l: 'AD', g: 'Dégâts' },
      { c: 'TK', l: 'Tank', g: 'Classe' },
    ],
    champions: {
      Yorick: { lanes: ['top'], tags: ['AD'] },
      LeeSin: { lanes: ['jungle'], tags: [] },
    },
    rules: [
      {
        id: 'mine',
        name: 'Ma règle',
        champ: 'Yorick',
        prio: 1,
        conds: [],
        kind: 'conseil',
        text: 'Moi',
      },
      {
        id: 'gen',
        name: 'Générale',
        champ: '*',
        prio: 1,
        conds: [],
        kind: 'conseil',
        text: 'Tous',
      },
    ],
  };
}

describe('readPack', () => {
  const pack = readPack(guide, lookup, ['AD', 'TK'], now);

  it('keeps an incomplete rune page and marks it for review', () => {
    const first = guide.runePages[0]!;
    const page = { ...first, secondaryRunes: first.secondaryRunes.slice(0, 1) };
    const read = readPack({ ...guide, runePages: [page] }, lookup, ['AD', 'TK'], now);
    const set = read.sets.find((s) => s.kind === 'runes') as RuneSet;
    expect(set.sr).toHaveLength(1);
    expect(set.review).toContain('page incomplète');
    expect(read.problems.filter((p) => p.where.includes(first.name))).toEqual([
      {
        level: 'warning',
        where: expect.any(String),
        message: 'page incomplète, gardée et marquée à vérifier',
      },
    ]);
    // The schema accepts it too (the test guide has other, deliberate, errors).
    const check = new Ajv({ allErrors: true }).compile(schema);
    check({ ...guide, runePages: [page] });
    expect(check.errors?.filter((e) => e.dataPath.startsWith('.runePages')) ?? []).toEqual([]);
  });

  it('resolves French and English names to ids', () => {
    const page = pack.sets.find((s) => s.kind === 'runes') as RuneSet;
    expect([page.p, page.key, page.pr, page.s, page.sr, page.sh]).toEqual([
      8400,
      8437,
      [8446, 8444, 8451],
      8000,
      [9111, 9105],
      [5005, 5001, 5013],
    ]);
    const build = pack.sets.find((s) => s.kind === 'build') as BuildSet;
    expect(build.items).toEqual({
      start: ['1054', '2003'],
      core: ['3071', 'Objet inventé'],
      boots: ['3047'],
      sit: ['3075'],
    });
    expect(pack.rules.find((r) => r.id === 'r3')!.spells).toEqual([14, 6]);
    expect(pack.rules.find((r) => r.id === 'r2')!.conds).toEqual([
      { t: 'opp_is', ids: ['Darius'] },
    ]);
    expect(pack.champions).toEqual({
      LeeSin: { lanes: ['jungle', 'top'], tags: ['AD', 'AA'], edited: true },
    });
  });

  it('skips broken rules and reports why, in French', () => {
    expect(pack.rules.map((r) => r.id)).toEqual(['r1', 'r2', 'r3', 'r4', 'r5']);
    const skipped = pack.problems.filter((p) => p.level === 'skipped').map((p) => p.message);
    expect(skipped).toEqual([
      'champion inconnu : « Nobody »',
      '« build » absent ou introuvable dans le pack : « nope »',
      'il faut deux sorts différents et reconnus : ["Flash"]',
      'type « combo » inconnu (runes, build, spells, item, tip ou pick)',
    ]);
    const warnings = pack.problems.filter((p) => p.level === 'warning').map((p) => p.message);
    expect(warnings).toContain(
      'objets non reconnus, gardés en texte (non envoyés au client) : Objet inventé',
    );
    expect(warnings).toContain('champions non reconnus dans une condition, ignorés : Inconnu');
  });

  it('skips kinds and conditions named like JavaScript built-ins', () => {
    const base = { champion: 'Yorick', name: 'X', kind: 'tip', text: 'x' };
    const pack = readPack(
      {
        ...guide,
        rules: [
          { ...base, id: 'k', kind: 'constructor' },
          { ...base, id: 'c', when: [{ type: 'toString' }] },
          { ...base, id: 't', when: [{ type: 'myTag', tag: 'A'.repeat(500) }] },
        ],
      },
      lookup,
      [],
      now,
    );
    expect(pack.rules.map((r) => r.conds)).toEqual([[{ t: 'me_tag', tag: 'AAAAAAAA' }]]);
  });

  it('reports in English when the interface is in English', () => {
    i18n.lang = 'en';
    try {
      const english = readPack(guide, lookup, ['AD', 'TK'], now);
      const skipped = english.problems.filter((p) => p.level === 'skipped');
      expect(skipped[0]).toMatchObject({ message: 'unknown champion: "Nobody"' });
      expect(() => readPack({ format: 'other' }, lookup, [], null)).toThrow(/not a Scrybe pack/);
    } finally {
      i18n.lang = 'fr';
    }
  });

  it('accepts stat shards by French or English name', () => {
    expect(lookup.rune('Adaptive Force')).toBe(5008);
    expect(lookup.rune('Force adaptative')).toBe(5008);
    expect(lookup.rune('Ténacité et résistance aux ralentissements')).toBe(5013);
  });

  it('refuses files that are not packs', () => {
    expect(() => readPack({ format: 'other' }, lookup, [], null)).toThrow(PackError);
    expect(() => readPack({ ...guide, version: 2 }, lookup, [], null)).toThrow(/Version/);
    expect(() => readPack({ ...guide, id: 'Avec Espaces' }, lookup, [], null)).toThrow(/id/);
  });

  it('marks rune pages that do not fit the current patch', () => {
    const odd = structuredClone(guide);
    odd.runePages[0]!.secondaryRunes = ['Triumph', 'Presence of Mind'];
    const page = readPack(odd, lookup, [], now).sets.find((s) => s.kind === 'runes')!;
    expect(page.review).toMatch(/^Import : les deux runes secondaires/);
  });

  it('lists what the pack brings per champion', () => {
    expect(packContents(pack)).toEqual([
      { champ: 'Yorick', rules: 4, runes: 1, builds: 1 },
      { champ: '*', rules: 1, runes: 0, builds: 0 },
    ]);
  });
});

describe('mergePack', () => {
  const pack = readPack(guide, lookup, ['AD', 'TK'], now);

  it('adds rules and sets with new ids and the pack as origin', () => {
    const { data, summary } = mergePack(user(), pack, { replace: new Set() }, ids, new Date(0));
    expect(summary).toMatchObject({
      addedRules: 5,
      addedSets: 2,
      removedRules: 0,
      addedTags: ['AA'],
    });
    const rule = data.rules.find((r) => r.name === 'Défaut')!;
    expect(rule.origin).toBe('yorick-test');
    expect(data.sets.find((s) => s.id === rule.set)!.name).toBe('Poigne');
    expect(data.champions.LeeSin).toEqual({ lanes: ['jungle'], tags: [] }); // the user's stay
    expect(data.imports.packs!['yorick-test']!.title).toBe('Guide Yorick de test');
  });

  it('replaces the user’s rules of a champion when asked, and an earlier import', () => {
    const once = mergePack(user(), pack, { replace: new Set(['Yorick']) }, ids).data;
    expect(once.rules.some((r) => r.id === 'mine')).toBe(false);
    expect(once.rules.some((r) => r.id === 'gen')).toBe(true);
    const twice = mergePack(once, pack, { replace: new Set() }, ids);
    expect(twice.summary.previous).toBe(7);
    expect(twice.data.rules).toHaveLength(once.rules.length);
  });

  it('removes a pack as a group', () => {
    const merged = mergePack(user(), pack, { replace: new Set() }, ids).data;
    const back = removePack(merged, 'yorick-test');
    expect(back.rules.map((r) => r.id)).toEqual(['mine', 'gen']);
    expect(back.sets).toEqual([]);
    expect(back.imports.packs).toEqual({});
  });
});

describe('pack items edited by the user', () => {
  const rule = {
    id: 'r1',
    name: 'Jungle',
    champ: 'DrMundo',
    prio: 4,
    conds: [],
    kind: 'conseil' as const,
    text: 'Texte',
    origin: 'mundo-test',
  };

  it('keeps the origin when nothing changed', () => {
    expect(ownIfChanged(rule, structuredClone(rule)).origin).toBe('mundo-test');
    const reordered = {
      origin: 'mundo-test',
      text: 'Texte',
      kind: 'conseil' as const,
      conds: [],
      prio: 4,
      champ: 'DrMundo',
      name: 'Jungle',
      id: 'r1',
    };
    expect(ownIfChanged(rule, reordered).origin).toBe('mundo-test');
  });

  it('makes a changed item the user’s own, and removing the pack keeps it', () => {
    const changed = ownIfChanged(rule, { ...rule, text: 'Mon texte' });
    expect(changed).not.toHaveProperty('origin');
    const data = { ...emptyData(), rules: [changed, { ...rule, id: 'r2' }] };
    expect(removePack(data, 'mundo-test').rules.map((r) => r.id)).toEqual(['r1']);
  });

  it('makes a copy the user’s own', () => {
    expect(ownCopy(rule)).not.toHaveProperty('origin');
    expect(rule.origin).toBe('mundo-test');
  });
});

describe('exportPack', () => {
  it('round-trips through readPack', () => {
    const merged = mergePack(
      user(),
      readPack(guide, lookup, ['AD', 'TK'], now),
      { replace: new Set() },
      ids,
    ).data;
    const file = exportPack(
      merged,
      { champions: ['Yorick'] },
      { id: 'mon-yorick', title: 'Mon Yorick' },
    );
    expect(file.rules!.map((r) => r.name)).toEqual([
      'Ma règle',
      'Défaut',
      'Contre Darius',
      'Sorts',
      'Tanks en face',
    ]);
    expect(file.champions).toEqual({ Yorick: { lanes: ['top'], tags: ['AD'] } });
    const again = readPack(JSON.parse(JSON.stringify(file)), lookup, ['AD', 'TK'], now);
    expect(again.problems.filter((p) => p.level === 'skipped')).toEqual([]);
    expect(again.rules).toHaveLength(5);
    expect(again.sets).toHaveLength(2);
    const build = again.sets.find((s) => s.kind === 'build') as BuildSet;
    expect(build.items.core).toEqual(['3071', 'Objet inventé']);
  });

  it('exports everything from one imported pack', () => {
    const merged = mergePack(
      user(),
      readPack(guide, lookup, [], now),
      { replace: new Set() },
      ids,
    ).data;
    const file = exportPack(merged, { origin: 'yorick-test' }, { id: 'copie', title: 'Copie' });
    expect(file.rules).toHaveLength(5);
    expect(file.runePages).toHaveLength(1);
  });
});

describe('items of item rules', () => {
  const item = { id: 'i', champion: '*', name: 'Soins', kind: 'item', text: 'Anti-soin.' };
  const read = (rule: object) =>
    readPack({ ...guide, rules: [{ ...item, ...rule }] }, lookup, [], now);

  it('reads names and ids, and keeps the rule when an item is unknown', () => {
    const pack = read({ items: ['Couperet noir', 3075, 'Objet inventé', '3071'] });
    expect(pack.rules[0]!.items).toEqual(['3071', '3075']);
    expect(pack.problems.some((p) => p.message.includes('Objet inventé'))).toBe(true);
    expect(read({}).rules[0]).not.toHaveProperty('items');
  });

  it('exports them, an empty list included', () => {
    for (const items of [['3075'], []]) {
      const data = { ...emptyData(), rules: read({ items }).rules };
      const file = exportPack(data, { champions: ['*'] }, { id: 'x', title: 'X' });
      expect(file.rules![0]!.items).toEqual(items);
    }
  });
});

describe('JSON Schema (docs/import/pack.schema.json)', () => {
  const ajv = new Ajv({ allErrors: true });
  const validate = ajv.compile(schema);
  const errors = () => ajv.errorsText(validate.errors);

  it('accepts a guide written with names', () => {
    const ok = structuredClone(guide);
    ok.rules = ok.rules.filter((r) => !r.id.startsWith('bad'));
    expect(validate(ok), errors()).toBe(true);
  });

  it('accepts what the app exports', () => {
    const merged = mergePack(
      user(),
      readPack(guide, lookup, [], now),
      { replace: new Set() },
      ids,
    ).data;
    const file = exportPack(merged, { champions: ['Yorick', '*'] }, { id: 'tout', title: 'Tout' });
    expect(validate(JSON.parse(JSON.stringify(file))), errors()).toBe(true);
  });

  it('rejects what readPack would skip', () => {
    expect(
      validate({ ...guide, rules: [{ id: 'x', champion: 'Yorick', name: 'x', kind: 'spells' }] }),
    ).toBe(false);
    expect(validate({ ...guide, extra: 1 })).toBe(false);
  });
});

describe('starter data and documentation example', () => {
  const files = import.meta.glob(
    ['../../data/starter/*.json', '../../docs/import/exemple-guide.json'],
    {
      eager: true,
      import: 'default',
    },
  );
  const validate = new Ajv({ allErrors: true }).compile(schema);
  const starterTags = (files['../../data/starter/depart.json'] as PackFile).tags!.map(
    (t) => t.code,
  );

  it('follows the schema and imports with nothing skipped', () => {
    expect(Object.keys(files).length).toBeGreaterThanOrEqual(2);
    for (const [name, file] of Object.entries(files)) {
      expect(validate(file), name).toBe(true);
      const pack = readPack(file, lookup, starterTags, now);
      expect(
        pack.problems.filter((p) => p.level === 'skipped'),
        name,
      ).toEqual([]);
      expect(JSON.stringify(file).toLowerCase(), name).not.toContain('kampsycho');
      if (name.includes('exemple-guide')) expect(pack.problems, name).toEqual([]);
    }
  });

  it('gives a fresh install a working set of data', () => {
    let data = emptyData();
    for (const file of Object.values(files)) {
      data = mergePack(
        data,
        readPack(
          file,
          lookup,
          data.tags.map((t) => t.c),
          now,
        ),
        { replace: new Set() },
        ids,
      ).data;
    }
    expect(Object.keys(data.champions).length).toBeGreaterThan(170);
    expect(data.rules.some((r) => r.champ === '*')).toBe(true);
    expect(data.pool).toEqual([]);
    for (const rule of data.rules.filter((r) => r.set)) {
      expect(
        data.sets.some((s) => s.id === rule.set),
        rule.name,
      ).toBe(true);
    }
  });
});
