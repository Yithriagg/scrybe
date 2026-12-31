import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fromBackend, i18n, isMessageKey } from './i18n.svelte';

/** Every `.rs` file under src-tauri/src. */
function rustFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return rustFiles(path);
    return name.endsWith('.rs') ? [path] : [];
  });
}

describe('messages from the Rust side', () => {
  it('uses only keys of the catalogs', () => {
    const keys = new Set<string>();
    for (const file of rustFiles('src-tauri/src'))
      for (const m of readFileSync(file, 'utf8').matchAll(/"(backend\.[\w.]+)/g)) keys.add(m[1]!);
    expect(keys.size).toBeGreaterThan(10);
    expect([...keys].filter((key) => !isMessageKey(key))).toEqual([]);
  });

  it('translates nested reasons', () => {
    i18n.lang = 'en';
    expect(fromBackend('backend.push.runesFailed|reason=backend.reason.offline')).toBe(
      'Runes not applied: the client stopped answering.',
    );
    i18n.lang = 'fr';
    expect(fromBackend('backend.push.itemSetDone|title=Grimoire – Tank')).toBe(
      'Set d’objets « Grimoire – Tank » appliqué.',
    );
  });
});
