/**
 * Interface languages (PLAN phase 10): French and English message catalogs, keyed, with
 * placeholders and plurals. The current language is reactive state: a component or a `$derived`
 * that calls `t` updates when it changes. The engine calls `t` too, so its explanations follow it.
 *
 * - Placeholders: `{name}` in a message, filled from `params`. Numbers are formatted for the
 *   language (`1,5` in French).
 * - Plurals: a message can be `{ one, other }`; `params.count` picks the form through
 *   `Intl.PluralRules` (in French 0 and 1 are "one").
 * - The user's own content (tags, rules, texts) never goes through here.
 */
import { en } from '../locales/en';
import { fr } from '../locales/fr';

export type Lang = 'fr' | 'en';
export const LANGS: readonly Lang[] = ['fr', 'en'];
export type Message = string | { one: string; other: string };
export type MessageKey = keyof typeof fr;
export type Params = Record<string, string | number>;

const CATALOGS: Record<Lang, Record<MessageKey, Message>> = { fr, en };

let current = $state<Lang>('fr');

export const i18n = {
  get lang(): Lang {
    return current;
  },
  set lang(lang: Lang) {
    current = lang;
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
  },
  /** The locale for `Intl` and `toLocaleString`. */
  get locale(): string {
    return current === 'fr' ? 'fr-FR' : 'en-GB';
  },
};

/** The language to start with: the League client's, else the system's, else French. */
export function pickLang(...hints: (string | null | undefined)[]): Lang {
  for (const hint of hints) {
    const code = hint?.slice(0, 2).toLowerCase();
    if (code === 'fr' || code === 'en') return code;
  }
  for (const hint of hints) if (hint) return 'en';
  return 'fr';
}

function format(message: string, params: Params | undefined, lang: Lang): string {
  if (!params) return message;
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB';
  return message.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name];
    if (value === undefined) return whole;
    return typeof value === 'number' ? value.toLocaleString(locale) : value;
  });
}

/** The message for `key` in the current language (or `lang`). */
export function t(key: MessageKey, params?: Params, lang: Lang = current): string {
  const message = (CATALOGS[lang][key] ?? CATALOGS.fr[key] ?? key) as Message;
  if (typeof message === 'string') return format(message, params, lang);
  const count = Number(params?.count ?? 0);
  const form = new Intl.PluralRules(lang === 'fr' ? 'fr-FR' : 'en-GB').select(count);
  return format(form === 'one' ? message.one : message.other, params, lang);
}

export function isMessageKey(key: string): key is MessageKey {
  return Object.prototype.hasOwnProperty.call(CATALOGS.fr, key);
}

/**
 * A message sent by the Rust side: a key, or `key|name=value|…`. A value that is itself a key is
 * translated too (a reason inside a message). Anything else (a raw error) is shown as it is.
 */
export function fromBackend(raw: string): string {
  const [key, ...pairs] = raw.split('|');
  if (!key || !isMessageKey(key)) return raw;
  const params: Params = {};
  for (const pair of pairs) {
    const at = pair.indexOf('=');
    if (at > 0) {
      const value = pair.slice(at + 1);
      params[pair.slice(0, at)] = isMessageKey(value) ? t(value) : value;
    }
  }
  return t(key, params);
}

/**
 * A map of labels read like a plain object (`LANE_LABELS.top`) whose values follow the current
 * language: each property is a getter that calls `t`.
 */
export function labels<K extends string>(keys: Record<K, MessageKey>): Record<K, string> {
  const out = {} as Record<K, string>;
  for (const id of Object.keys(keys) as K[])
    Object.defineProperty(out, id, { enumerable: true, get: () => t(keys[id]) });
  return out;
}

/** Every catalog, for tests. */
export const catalogs = CATALOGS;
