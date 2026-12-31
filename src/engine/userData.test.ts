import { describe, expect, it } from 'vitest';
import base from '../../data/champions-base.json';
import guide from '../../fixtures/import-guide-sample.json';
import web from '../../fixtures/import-web-sample.json';
import dd from '../../fixtures/ddragon-names.json';
import { FORMAT, emptyData } from '../lib/model';
import { importGuide, importWeb, makeCatalog } from './importData';
import { checkUserData } from './userData';

const catalog = makeCatalog(dd.championsEn, dd.itemsFr, dd.itemsEn, dd.runesFr, dd.runesEn);
const real = importGuide(importWeb(web, base, catalog).data, guide, catalog).data;
const rule = { id: 'a', name: 'A', champ: '*', prio: 1, conds: [], kind: 'conseil', text: 'x' };

describe('checkUserData', () => {
  it('leaves valid data unchanged', () => {
    expect(checkUserData(structuredClone(real))).toEqual({ data: real, lost: 0 });
    expect(checkUserData(emptyData())).toEqual({ data: emptyData(), lost: 0 });
  });

  it('refuses anything else', () => {
    for (const bad of [null, [], 'x', {}, { format: 'other' }]) {
      expect(checkUserData(bad)).toBeNull();
    }
  });

  it('completes an almost empty document', () => {
    expect(checkUserData({ format: FORMAT })).toEqual({ data: emptyData(), lost: 0 });
    const odd = { format: FORMAT, tags: 3, champions: [], rules: {}, settings: 'x', imports: 1 };
    expect(checkUserData(odd)).toEqual({ data: emptyData(), lost: 0 });
  });

  it('gives a new id to repeated or missing ones, without losing a rule', () => {
    const { data, lost } = checkUserData({
      format: FORMAT,
      rules: [rule, { ...rule, name: 'B' }, { ...rule, id: '' }, { ...rule, id: 4 }],
    })!;
    expect(lost).toBe(0);
    expect(data.rules.map((r) => r.name)).toEqual(['A', 'B', 'A', 'A']);
    expect(new Set(data.rules.map((r) => r.id)).size).toBe(4);
    expect(data.rules[0]!.id).toBe('a');
  });

  it('leaves out what it cannot use, and says how much', () => {
    const { data, lost } = checkUserData({
      format: FORMAT,
      tags: [{ c: 'TK', l: 'Tank', g: 'Classe' }, { c: 'TK', l: 'Again', g: '' }, null],
      rules: [
        rule,
        { ...rule, id: 'b', kind: 'constructor' },
        { ...rule, id: 'c', conds: [{ t: 'toString' }] },
        { ...rule, id: 'd', conds: [{ t: 'opp_is', ids: 'Darius' }] },
      ],
      sets: [{ id: 's', champ: 'Yorick', name: 'S', kind: 'build', items: { core: ['1', 2] } }, 5],
      pool: [{ champ: 'Yorick' }, { champ: 'Yorick', lvl: 'main' }],
    })!;
    expect(data.tags.map((t) => t.l)).toEqual(['Tank']);
    expect(data.rules.map((r) => r.id)).toEqual(['a']);
    expect(data.sets).toHaveLength(1);
    expect(data.sets[0]).toMatchObject({ items: { start: [], core: ['1'], boots: [], sit: [] } });
    expect(data.pool).toEqual([{ champ: 'Yorick', lvl: 'dep' }]);
    expect(lost).toBe(7);
  });

  it('ignores a champion named __proto__', () => {
    const raw: unknown = JSON.parse(`{"format":"${FORMAT}","champions":{"__proto__":{"tags":[]}}}`);
    const { data } = checkUserData(raw)!;
    expect(Object.getPrototypeOf(data.champions)).toBe(Object.prototype);
  });
});
