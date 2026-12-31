import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { catalogs } from './i18n.svelte';
import { doneByItself, STEPS } from './onboarding.svelte';
import { ANCHORS, TOURS } from './tours';

const ROOT = join(__dirname, '..');
const svelte = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory()
      ? svelte(join(dir, e.name))
      : e.name.endsWith('.svelte')
        ? [join(dir, e.name)]
        : [],
  );
const markup = svelte('.')
  .map((f) => readFileSync(join(ROOT, f), 'utf8'))
  .join('\n');

describe('guided tours', () => {
  it('have a title and a text for every step', () => {
    for (const steps of Object.values(TOURS))
      for (const step of steps) {
        expect(catalogs.fr, step.title).toHaveProperty([step.title]);
        expect(catalogs.fr, step.text).toHaveProperty([step.text]);
      }
  });

  it('find every element they point at on some screen', () => {
    for (const anchor of ANCHORS) expect(markup, anchor).toContain(`data-tour="${anchor}"`);
  });
});

describe('getting started', () => {
  const state = { connected: false, poolSize: 0, draftSeen: false };

  it('has a title and a text for every step', () => {
    for (const step of STEPS) {
      expect(catalogs.fr).toHaveProperty([`help.start.${step}.title`]);
      expect(catalogs.fr).toHaveProperty([`help.start.${step}.text`]);
    }
  });

  it('ticks the steps the app can see by itself', () => {
    expect(doneByItself('client', { ...state, connected: true })).toBe(true);
    expect(doneByItself('pool', { ...state, poolSize: 1 })).toBe(true);
    expect(doneByItself('draft', { ...state, draftSeen: true })).toBe(true);
    expect(STEPS.some((s) => doneByItself(s, state))).toBe(false);
    expect(doneByItself('flash', { connected: true, poolSize: 3, draftSeen: true })).toBe(false);
  });
});
