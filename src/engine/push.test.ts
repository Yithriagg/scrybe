import { describe, expect, it } from 'vitest';
import { i18n } from '../lib/i18n.svelte';
import type { BuildSet, LegacySet, Rule, RuneSet } from '../lib/model';
import { changedParts, isProblem, itemSet, missingRunes, runePage, spells } from './push';

const page: RuneSet = {
  id: 'r',
  champ: 'Yorick',
  name: 'Conquérant',
  kind: 'runes',
  p: 8000,
  key: 8010,
  pr: [9111, 9104, 8299],
  s: 8400,
  sr: [8444, 8242],
  sh: [5008, 5008, 5011],
};

describe('runePage', () => {
  it('lists the 9 perks in the client order', () => {
    expect(runePage(page)).toEqual({
      primaryStyleId: 8000,
      subStyleId: 8400,
      selectedPerkIds: [8010, 9111, 9104, 8299, 8444, 8242, 5008, 5008, 5011],
    });
  });

  it('sends an incomplete page with 0 for each missing rune', () => {
    const ids = (change: Partial<RuneSet>, rowOf?: (rune: number) => number) => {
      const result = runePage({ ...page, ...change }, rowOf);
      return isProblem(result) ? null : [result.selectedPerkIds, missingRunes(result)];
    };
    expect(ids({})?.[1]).toBe(0);
    expect(ids({ sr: [8444] })).toEqual([[8010, 9111, 9104, 8299, 8444, 0, 5008, 5008, 5011], 1]);
    expect(ids({ pr: [null, 9104, null], sh: [] })).toEqual([
      [8010, 0, 9104, 0, 8444, 8242, 0, 0, 0],
      5,
    ]);
    // Without all three rows, each primary rune goes to its own row.
    const rows: Record<number, number> = { 9111: 0, 8299: 2 };
    expect(ids({ pr: [9111, 8299] }, (rune) => rows[rune] ?? -1)?.[0]).toEqual([
      8010, 9111, 0, 8299, 8444, 8242, 5008, 5008, 5011,
    ]);
  });

  it('refuses old pages and pages without a keystone or a tree', () => {
    expect(isProblem(runePage({ ...page, key: null }))).toBe(true);
    expect(isProblem(runePage({ ...page, s: 0 }))).toBe(true);
    const legacy: LegacySet = {
      id: 'l',
      champ: '*',
      name: 'x',
      kind: 'runes',
      legacy: true,
      raw: {},
    };
    expect(runePage(legacy)).toEqual({
      problem: 'Page à l’ancien format : refais-la dans « Runes et builds ».',
    });
    expect(isProblem(runePage(undefined))).toBe(true);
  });
});

describe('itemSet', () => {
  const build: BuildSet = {
    id: 'b',
    champ: 'Yorick',
    name: 'Tank frontline',
    kind: 'build',
    items: { start: ['1054', '2003'], core: ['3078', 'Bastionbreaker'], boots: [], sit: ['3075'] },
  };

  it('makes the blocks in order, skips free text and empty lists', () => {
    expect(itemSet(build, 83)).toEqual({
      championKey: 83,
      title: 'Grimoire – Tank frontline',
      blocks: [
        { type: 'Départ', items: ['1054', '2003'] },
        { type: 'Core', items: ['3078'] },
        { type: 'Situationnels', items: ['3075'] },
      ],
      skipped: ['Bastionbreaker'],
    });
  });

  it('titles the blocks in the interface language', () => {
    i18n.lang = 'en';
    try {
      const set = itemSet(build, 83);
      expect(isProblem(set) ? [] : set.blocks.map((b) => b.type)).toEqual([
        'Starting items',
        'Core',
        'Situational',
      ]);
    } finally {
      i18n.lang = 'fr';
    }
  });

  it('refuses a build without known items', () => {
    const empty = { ...build, items: { start: [], core: ['Objet maison'], boots: [], sit: [] } };
    expect(isProblem(itemSet(empty, 83))).toBe(true);
  });
});

describe('spells', () => {
  const rule = (s: [number, number]): Rule => ({
    id: 's',
    name: 's',
    champ: '*',
    prio: 1,
    conds: [],
    kind: 'sorts',
    spells: s,
  });

  it('puts Flash on the chosen key', () => {
    expect(spells(rule([4, 12]), 'F')).toEqual({ spell1Id: 12, spell2Id: 4 });
    expect(spells(rule([4, 12]), 'D')).toEqual({ spell1Id: 4, spell2Id: 12 });
    expect(isProblem(spells(undefined, 'F'))).toBe(true);
  });
});

describe('changedParts', () => {
  it('lists only the parts sent that would now differ', () => {
    const sent = { runes: 'a', spells: 'x' };
    expect(changedParts(sent, { runes: 'a', spells: 'x', itemSet: 'new' })).toEqual([]);
    expect(changedParts(sent, { runes: 'b', spells: 'y' })).toEqual(['spells', 'runes']);
    // Nothing to send instead: no reminder.
    expect(changedParts(sent, { spells: 'x' })).toEqual([]);
    expect(changedParts({}, { runes: 'b' })).toEqual([]);
  });
});
