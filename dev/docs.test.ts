/**
 * Documentation checks (PLAN phase 12), run with the other tests and later in CI: every relative
 * link points to an existing file, and the user guides, shown inside the app, stay in step in
 * both languages and use only what the in-app renderer (src/lib/markdown.ts) understands.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..');
const SKIP = new Set(['node_modules', 'target', 'gen', 'dist', 'reference', '.git']);

function markdown(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (SKIP.has(entry.name)) return [];
    const path = join(dir, entry.name);
    return entry.isDirectory() ? markdown(path) : entry.name.endsWith('.md') ? [path] : [];
  });
}

const files = markdown(ROOT);
const read = (path: string) => readFileSync(path, 'utf8');
/** Text outside code spans and fenced blocks, where a link is a real link. */
const prose = (text: string) => text.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '');

describe('documentation links', () => {
  it.each(files.map((f) => relative(ROOT, f)))('%s', (file) => {
    const broken = [...prose(read(join(ROOT, file))).matchAll(/\]\(([^)\s]+)\)/g)]
      .map((m) => m[1]!)
      .filter((target) => !/^(https?:|mailto:|#)/.test(target))
      .filter((target) => !existsSync(join(dirname(join(ROOT, file)), target.split('#')[0]!)));
    expect(broken).toEqual([]);
  });
});

describe('user guides', () => {
  const guide = (lang: string) => read(join(ROOT, `docs/user/GUIDE.${lang}.md`));
  const outline = (text: string) =>
    text
      .split('\n')
      .filter((line) => /^#{1,3} /.test(line))
      .map((line) => line.match(/^#+/)![0].length);

  it('have the same sections in both languages', () => {
    expect(outline(guide('en'))).toEqual(outline(guide('fr')));
  });

  it.each(['fr', 'en'])('%s uses only what the app can show', (lang) => {
    const lines = guide(lang).split('\n');
    const unsupported = lines.filter((line) =>
      /^\s*(\||```|<[a-z]|!\[|-{3,}\s*$|\*{3,}\s*$)/i.test(line),
    );
    expect(unsupported).toEqual([]);
  });
});
