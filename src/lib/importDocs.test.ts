import { describe, expect, it } from 'vitest';
import { conversionText, exampleFile } from './importDocs';

describe('import documentation in the app', () => {
  it.each(['fr', 'en'] as const)('gives the AI every file its request mentions (%s)', (lang) => {
    const text = conversionText(lang);
    const request = text.slice(0, text.indexOf('====='));
    const mentioned = new Set([...request.matchAll(/`([\w.-]+\.(?:md|json))`/g)].map((m) => m[1]));
    expect(mentioned.size).toBe(3);
    for (const name of mentioned) expect(text).toContain(`===== ${name} =====`);
    expect(text).not.toContain('PROMPT.');
    expect(request.length).toBeGreaterThan(1000);
  });

  it.each(['fr', 'en'] as const)('saves a valid example (%s)', (lang) => {
    const { name, content } = exampleFile(lang);
    expect(name).toMatch(/^[\w.-]+\.json$/);
    expect(JSON.parse(content)).toMatchObject({ format: 'lol-helper-pack', language: lang });
  });
});
