import { describe, expect, it } from 'vitest';
import { i18n } from '../lib/i18n.svelte';
import { idSlug, nameSlug, roleWarnings, sourceGroups, type SourceChamp } from './sources';

const champ = (id: string, nameEn: string, name: string, lanes: string[]): SourceChamp => ({
  id,
  nameEn,
  name,
  lanes,
});
const yorick = champ('Yorick', 'Yorick', 'Yorick', ['top']);
const leeSin = champ('LeeSin', 'Lee Sin', 'Lee Sin', ['jungle']);
const wukong = champ('MonkeyKing', 'Wukong', 'Wukong', ['jungle', 'top']);

describe('slugs', () => {
  it('follows each site', () => {
    expect(nameSlug('Wukong')).toBe('wukong');
    expect(nameSlug("Kai'Sa")).toBe('kaisa');
    expect(nameSlug('Dr. Mundo')).toBe('drmundo');
    expect(nameSlug('Nunu & Willump')).toBe('nunu');
    expect(nameSlug('Renata Glasc')).toBe('renata');
    expect(idSlug('MonkeyKing')).toBe('monkeyking');
  });
});

describe('sourceGroups', () => {
  it('builds the matchup pages with the draft lane', () => {
    const urls = sourceGroups(yorick, wukong, 'top').flatMap((g) => g.links.map((l) => l.url));
    expect(urls).toEqual([
      'https://u.gg/lol/champions/yorick/build/top?opp=wukong',
      'https://op.gg/lol/champions/yorick/build/top?target_champion=monkeyking',
      'https://lolalytics.com/lol/yorick/vs/wukong/build/?lane=top',
      'https://u.gg/lol/champions/yorick/counter?role=top',
      'https://www.onetricks.gg/champions/builds/Yorick',
      'https://u.gg/lol/champions/wukong/counter?role=top',
      'https://lolalytics.com/lol/wukong/counters/?lane=top',
    ]);
  });

  it('maps bot and mid for each site', () => {
    const jinx = champ('Jinx', 'Jinx', 'Jinx', ['bot']);
    const [matchup] = sourceGroups(jinx, null, 'bot');
    expect(matchup!.links.map((l) => l.url)).toEqual([
      'https://u.gg/lol/champions/jinx/build/adc',
      'https://op.gg/lol/champions/jinx/build/adc',
      'https://lolalytics.com/lol/jinx/build/?lane=bottom',
    ]);
    expect(sourceGroups(jinx, null, 'mid')[0]!.links[2]!.url).toContain('lane=middle');
  });

  it('skips the opponent pages while the opponent is unknown', () => {
    const groups = sourceGroups(yorick, null, 'top');
    expect(groups).toHaveLength(2);
    expect(groups[0]!.note).toContain('pas encore connu');
  });
});

describe('roleWarnings', () => {
  it('warns about an off-role opponent such as Lee Sin top', () => {
    expect(roleWarnings(yorick, leeSin, 'top')).toEqual([
      'Ton adversaire Lee Sin en Top est hors de ses rôles habituels : matchup rare, statistiques peu fiables, voire absentes.',
    ]);
  });

  it('is softer on a secondary lane and silent on the main one', () => {
    expect(roleWarnings(yorick, wukong, 'top')[0]).toContain('n’est pas son rôle principal');
    expect(roleWarnings(yorick, champ('Darius', 'Darius', 'Darius', ['top']), 'top')).toEqual([]);
    expect(roleWarnings(champ('X', 'X', 'X', []), null, 'mid')).toEqual([]);
  });

  it('also checks the user’s own champion', () => {
    expect(roleWarnings(yorick, null, 'mid')[0]).toMatch(/^Ton champion Yorick en Mid/);
  });

  it('speaks English when the interface does', () => {
    i18n.lang = 'en';
    try {
      expect(roleWarnings(yorick, leeSin, 'top')).toEqual([
        'Your opponent Lee Sin in Top is off their usual roles: rare matchup, unreliable or missing stats.',
      ]);
      expect(sourceGroups(yorick, leeSin, 'top')[0]!.title).toBe('Yorick vs Lee Sin (Top)');
    } finally {
      i18n.lang = 'fr';
    }
  });
});
