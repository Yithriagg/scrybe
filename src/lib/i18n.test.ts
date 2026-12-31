import { describe, expect, it } from 'vitest';
import { catalogs, fromBackend, i18n, pickLang, t, type Message } from './i18n.svelte';

const placeholders = (message: Message) =>
  [typeof message === 'string' ? message : `${message.one} ${message.other}`]
    .join('')
    .match(/\{\w+\}/g)
    ?.sort()
    .filter((p, i, all) => all.indexOf(p) === i) ?? [];

describe('catalogs', () => {
  it('have the same keys in French and English', () => {
    expect(Object.keys(catalogs.en).sort()).toEqual(Object.keys(catalogs.fr).sort());
  });

  it('use the same placeholders in both languages', () => {
    for (const key of Object.keys(catalogs.fr) as (keyof typeof catalogs.fr)[]) {
      expect(placeholders(catalogs.en[key]), key).toEqual(placeholders(catalogs.fr[key]));
    }
  });

  it('have no empty message and no plural without count', () => {
    for (const lang of ['fr', 'en'] as const) {
      for (const [key, message] of Object.entries(catalogs[lang]) as [string, Message][]) {
        const forms = typeof message === 'string' ? [message] : [message.one, message.other];
        for (const form of forms) expect(form.trim(), `${lang} ${key}`).not.toBe('');
        if (typeof message !== 'string')
          expect(`${message.one}${message.other}`, `${lang} ${key}`).toContain('{count}');
      }
    }
  });

  it('prefix every key with its area', () => {
    for (const key of Object.keys(catalogs.fr))
      expect(key, key).toMatch(/^(common|draft|edit|imports|settings|backend|help)\./);
  });
});

describe('t', () => {
  it('falls back to the key for an unknown message', () => {
    expect(t('nope' as never)).toBe('nope');
  });

  it('follows the current language', () => {
    i18n.lang = 'fr';
    expect(i18n.locale).toBe('fr-FR');
    i18n.lang = 'en';
    expect(i18n.locale).toBe('en-GB');
    i18n.lang = 'fr';
  });
});

describe('pickLang', () => {
  it('takes the first French or English hint', () => {
    expect(pickLang('fr_FR')).toBe('fr');
    expect(pickLang(undefined, 'en-US')).toBe('en');
    expect(pickLang('de_DE', 'fr-FR')).toBe('fr');
  });

  it('uses English for another language and French without any hint', () => {
    expect(pickLang('de_DE')).toBe('en');
    expect(pickLang()).toBe('fr');
  });
});

describe('fromBackend', () => {
  it('shows an unknown text as it is', () => {
    expect(fromBackend('Erreur brute')).toBe('Erreur brute');
  });
});

describe('tag groups', () => {
  it('map a typed French or English name back to the stored group', async () => {
    const { tagGroupFromLabel, tagGroupLabel } = await import('./model');
    expect(tagGroupFromLabel('profile')).toBe('Profil');
    expect(tagGroupFromLabel('Dégâts')).toBe('Dégâts');
    expect(tagGroupFromLabel(' Damage ')).toBe('Dégâts');
    expect(tagGroupFromLabel('Mes groupes')).toBe('Mes groupes');
    i18n.lang = 'en';
    expect(tagGroupLabel('Rôle')).toBe('Role');
    expect(tagGroupLabel('Mes groupes')).toBe('Mes groupes');
    i18n.lang = 'fr';
  });
});
