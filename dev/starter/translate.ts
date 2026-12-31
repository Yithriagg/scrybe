/**
 * Writes the English starter files (PLAN phase 10): for each French data/starter/<name>.json,
 * applies the English texts of dev/starter/en-texts.json and writes data/starter/<name>.en.json.
 * Game names (champions, items, runes, spells) are stored as Riot ids and stay as they are.
 *
 * Fails if a French text has no English text in the overlay, or if the overlay has a text for an
 * element that no longer exists, so a French change can't ship untranslated. After changing the
 * French files, update the overlay, then run in WSL: npm run starter:en (npm run starter runs it
 * after the build).
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
import overlay from './en-texts.json';

const DIR = 'data/starter';

type Texts = Record<string, string | undefined>;
interface PackTexts {
  title?: string;
  description?: string;
  source?: string;
  tags?: Record<string, string>;
  rules?: Record<string, Texts>;
  runePages?: Record<string, Texts>;
  builds?: Record<string, Texts>;
}
type Element = Record<string, unknown> & { id: string };
type Pack = Record<string, unknown> & {
  id: string;
  tags?: { code: string; label: string }[];
  rules?: Element[];
  runePages?: Element[];
  builds?: Element[];
};

const FIELDS = {
  rules: ['name', 'text', 'source'],
  runePages: ['name', 'description', 'source', 'review'],
  builds: ['name', 'description', 'skillOrder', 'source', 'review'],
} as const;

/** Sets the language right after the patch (or the description), like the French files. */
function withLanguage<T extends Record<string, unknown>>(pack: T, language: string): T {
  const after = 'patch' in pack ? 'patch' : 'description' in pack ? 'description' : 'title';
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(pack)) {
    if (k === 'language') continue;
    out[k] = v;
    if (k === after) out.language = language;
  }
  return out as T;
}

function translate(fr: Pack, en: PackTexts | undefined, file: string): Pack {
  const missing: string[] = [];
  const unused: string[] = [];
  if (!en) throw new Error(`${file}: no English texts for pack "${fr.id}" in en-texts.json`);
  const text = (where: string, value: unknown, english: string | undefined) => {
    if (value === undefined) {
      if (english !== undefined) unused.push(where);
      return undefined;
    }
    if (!english?.trim()) missing.push(where);
    return english;
  };
  const out: Pack = { ...fr };
  for (const field of ['title', 'description', 'source'] as const) {
    const t = text(field, fr[field], en[field]);
    if (t !== undefined) out[field] = t;
  }
  const codes = new Set(fr.tags?.map((t) => t.code));
  out.tags = fr.tags?.map((t) => ({ ...t, label: text(`tags.${t.code}`, t, en.tags?.[t.code])! }));
  for (const code of Object.keys(en.tags ?? {})) if (!codes.has(code)) unused.push(`tags.${code}`);
  for (const list of ['rules', 'runePages', 'builds'] as const) {
    const ids = new Set(fr[list]?.map((x) => x.id));
    out[list] = fr[list]?.map((x) => {
      const english = en[list]?.[x.id] ?? {};
      const y: Element = { ...x };
      for (const f of FIELDS[list]) {
        const t = text(`${list}.${x.id}.${f}`, x[f], english[f]);
        if (t !== undefined) y[f] = t;
      }
      for (const f of Object.keys(english))
        if (!(FIELDS[list] as readonly string[]).includes(f)) unused.push(`${list}.${x.id}.${f}`);
      return y;
    });
    for (const id of Object.keys(en[list] ?? {})) if (!ids.has(id)) unused.push(`${list}.${id}`);
  }
  if (!out.tags) delete out.tags;
  const problems = [
    ...missing.map((m) => `missing English text: ${m}`),
    ...unused.map((u) => `English text for nothing: ${u}`),
  ];
  if (problems.length) throw new Error(`${file}:\n  ${problems.join('\n  ')}`);
  return withLanguage(out, 'en');
}

it('writes the English starter files', () => {
  const texts = overlay as Record<string, PackTexts>;
  const files = readdirSync(DIR).filter((f) => f.endsWith('.json') && !f.endsWith('.en.json'));
  if (!files.length) throw new Error(`no French starter file in ${DIR}`);
  const errors: string[] = [];
  for (const file of files) {
    try {
      const fr = JSON.parse(readFileSync(`${DIR}/${file}`, 'utf8')) as Pack;
      if (fr.language !== 'fr') throw new Error(`${file}: expected "language": "fr"`);
      const en = translate(fr, texts[fr.id], file);
      const name = file.replace(/\.json$/, '.en.json');
      writeFileSync(`${DIR}/${name}`, `${JSON.stringify(en, null, 2)}\n`);
    } catch (e) {
      errors.push((e as Error).message);
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
});
