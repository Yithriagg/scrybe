import { describe, expect, it } from 'vitest';
import base from '../../data/champions-base.json';
import guide from '../../fixtures/import-guide-sample.json';
import web from '../../fixtures/import-web-sample.json';
import dd from '../../fixtures/ddragon-names.json';
import {
  applyProposals,
  baseChampion,
  englishProposals,
  importGuide,
  importWeb,
  makeCatalog,
} from './importData';

const catalog = makeCatalog(dd.championsEn, dd.itemsFr, dd.itemsEn, dd.runesFr, dd.runesEn);
const now = new Date('2026-12-30T12:00:00Z');

describe('importWeb', () => {
  const { data, report } = importWeb(web, base, catalog, now);

  it('maps every champion name to a Data Dragon id', () => {
    expect(report.unmapped).toEqual([]);
    expect(Object.keys(data.champions)).toHaveLength(base.champions.length);
    expect(data.champions.MonkeyKing?.lanes.length).toBeGreaterThan(0); // Wukong
    expect(data.pool).toContainEqual({ champ: 'DrMundo', lvl: 'conf' });
  });

  it('keeps all rules, sets and tags', () => {
    expect(data.rules).toHaveLength(web.rules.length);
    expect(data.sets).toHaveLength(web.sets.length);
    expect(data.tags).toHaveLength(web.tags.length);
    const mundo = data.rules.find((r) => r.champ === 'DrMundo');
    expect(mundo).toBeDefined();
    expect(report.legacySets).toEqual([]);
    expect(data.imports.web).toBe(now.toISOString());
  });

  it('turns condition names into ids', () => {
    const duelist = data.rules.find((r) => r.id === 'y_duel')!;
    expect(duelist.conds[0]!.ids).toEqual(['Fiora', 'Jax', 'MonkeyKing']);
  });

  it('reports build entries that are not known items', () => {
    expect(report.unknownItems.map((u) => u.entry)).toContain('Bastionbreaker');
  });

  it('finds English item names in texts and only applies accepted ones', () => {
    const proposals = englishProposals(data, catalog);
    const mercury = proposals.find((p) => p.before.startsWith("Mercury's Treads puis"))!;
    expect(mercury.after).toContain('Sandales de Mercure');
    expect(mercury.after).not.toContain('Spirit Visage');
    const next = applyProposals(data, proposals, new Set([mercury.key]));
    const rule = next.rules.find((r) => `rule:${r.id}` === mercury.key)!;
    expect(rule.text).toBe(mercury.after);
    const other = proposals.find((p) => p.key !== mercury.key && p.key.startsWith('rule:'))!;
    expect(next.rules.find((r) => `rule:${r.id}` === other.key)?.text).toBe(other.before);
  });

  it('gives back the default lanes and tags of a champion', () => {
    expect(baseChampion(base, catalog, 'Yorick')?.lanes).toEqual(['top']);
  });
});

describe('importGuide', () => {
  const first = importWeb(web, base, catalog, now).data;
  const { data, report } = importGuide(first, guide, catalog, now);

  it('replaces the old Yorick rules and adds the guide', () => {
    expect(report.unmapped).toEqual([]);
    expect(report.counts.removedRules).toBe(guide.removeRules.length);
    expect(data.rules).toHaveLength(
      web.rules.length - guide.removeRules.length + guide.rules.length,
    );
    expect(data.sets).toHaveLength(web.sets.length + guide.sets.length);
    expect(data.tags.map((t) => t.c)).toEqual(expect.arrayContaining(['TP', 'AA']));
    expect(data.rules.some((r) => r.id === 'y_duel')).toBe(false);
  });

  it('keeps sources, review notes and spells without Flash', () => {
    const yorick = data.rules.filter((r) => r.source?.startsWith('Guide Yorick'));
    expect(yorick.every((r) => r.champ === 'Yorick')).toBe(true);
    expect(yorick.filter((r) => r.kind === 'sorts').every((r) => !r.spells!.includes(4))).toBe(
      true,
    );
    expect(data.sets.filter((s) => s.review)).toHaveLength(
      guide.sets.filter((s) => 'review' in s).length,
    );
    const tanks = data.rules.find((r) =>
      r.conds.some((c) => c.t === 'opp_is' && c.ids?.includes('DrMundo')),
    );
    expect(tanks).toBeDefined();
  });

  it('refuses another file', () => {
    expect(() => importGuide(first, web, catalog)).toThrow();
  });
});
