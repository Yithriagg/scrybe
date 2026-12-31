/**
 * Guards against interface text written directly in the code instead of the catalogs (PLAN
 * phase 10). It reads the source files as text: in Svelte markup, any visible text or text
 * attribute; in TypeScript, any string with French-only characters. A line can opt out with an
 * `i18n-ignore` comment when its text is not interface text.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..');
const files = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(dir, entry.name)) : [join(dir, entry.name)],
  );
const source = files('.').filter(
  (f) => !f.startsWith('locales') && !f.endsWith('.test.ts') && /\.(svelte|ts)$/.test(f),
);

/** Words that are the same in every language: names, symbols, keys. */
const ALLOWED =
  /^(VS|Ctrl|Entrée|Enter|SCR|Y|BE|D|F|AD|AP|Grimoire|Scrybe|U\.GG|OP\.GG|Lolalytics|OneTricks|Riot|Games|Inc|nbsp|×|—|·)$/;

/** Blanks `{…}` expressions (nested braces too), keeping line breaks for line numbers. */
function blankExpressions(text: string): string {
  let out = '';
  let depth = 0;
  for (const ch of text) {
    if (ch === '{') depth++;
    out += depth > 0 ? (ch === '\n' ? '\n' : ' ') : ch;
    if (ch === '}' && depth > 0) depth--;
  }
  return out;
}

const lineOf = (text: string, index: number) => text.slice(0, index).split('\n').length;

function markupProblems(text: string): string[] {
  const problems: string[] = [];
  const blank = (m: string) => m.replace(/[^\n]/g, ' ');
  const markup = blankExpressions(
    text
      // A fixed text, such as a legal notice, sits between i18n-ignore-start and -end comments.
      .replace(/<!-- i18n-ignore-start[\s\S]*?i18n-ignore-end -->/g, blank)
      .replace(/<script[\s\S]*?<\/script>/g, blank)
      .replace(/<style[\s\S]*?<\/style>/g, blank)
      .replace(/<!--[\s\S]*?-->/g, blank),
  );
  const ignored = new Set(
    text.split('\n').flatMap((line, n) => (line.includes('i18n-ignore') ? [n + 1] : [])),
  );
  for (const m of markup.matchAll(/\b(title|aria-label|placeholder|alt|label)="([^"]*)"/g))
    if (/[A-Za-zÀ-ÿ]{2,}/.test(m[2]!) && !/^(Ctrl \+\s*|Scrybe)$/.test(m[2]!.trim()))
      problems.push(`${lineOf(markup, m.index)}: ${m[0]}`);
  const visible = markup.replace(/<[^>]*>/g, blank);
  for (const m of visible.matchAll(/[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’.-]+/g)) {
    const line = lineOf(visible, m.index);
    if (!ALLOWED.test(m[0]) && !ignored.has(line)) problems.push(`${line}: ${m[0]}`);
  }
  return problems;
}

function scriptProblems(text: string): string[] {
  const problems: string[] = [];
  text.split('\n').forEach((line, n) => {
    const code = line
      .replace(/\/\*.*?\*\//g, '')
      .replace(/\/\/.*$/, '')
      .replace(/^\s*\*.*$/, '');
    if (line.includes('i18n-ignore')) return;
    for (const m of code.matchAll(/(['"`])((?:(?!\1).)*)\1/g))
      if (/[éèàùâêîôûçœ«»]/.test(m[2]!)) problems.push(`${n + 1}: ${m[0]}`);
  });
  return problems;
}

describe('no interface text outside the catalogs', () => {
  it.each(source)('%s', (file) => {
    const text = readFileSync(join(ROOT, file), 'utf8');
    const script = file.endsWith('.svelte')
      ? [...text.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n')
      : text;
    const problems = [
      ...(file.endsWith('.svelte') ? markupProblems(text) : []),
      ...scriptProblems(script),
    ];
    expect(problems).toEqual([]);
  });
});
