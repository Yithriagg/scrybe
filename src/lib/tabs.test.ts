import { describe, expect, it } from 'vitest';
import { TABS, tabFromHash, tabFromShortcut } from './tabs';

describe('tabFromHash', () => {
  it('finds every tab', () => {
    for (const tab of TABS) expect(tabFromHash(`#${tab.id}`)).toBe(tab.id);
  });

  it('falls back to the draft tab', () => {
    expect(tabFromHash('')).toBe('draft');
    expect(tabFromHash('#unknown')).toBe('draft');
  });
});

describe('tabFromShortcut', () => {
  const key = (
    k: string,
    mods: Partial<Record<'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey', boolean>> = {},
  ) => ({
    key: k,
    ctrlKey: true,
    altKey: false,
    shiftKey: false,
    metaKey: false,
    ...mods,
  });

  it('maps Ctrl + 1 to 7 to the tabs in order', () => {
    expect(tabFromShortcut(key('1'))).toBe('draft');
    expect(tabFromShortcut(key('6'))).toBe('settings');
    expect(tabFromShortcut(key('7'))).toBe('help');
  });

  it('ignores other keys and modifiers', () => {
    expect(tabFromShortcut(key('8'))).toBeUndefined();
    expect(tabFromShortcut(key('0'))).toBeUndefined();
    expect(tabFromShortcut(key('a'))).toBeUndefined();
    expect(tabFromShortcut(key('1', { ctrlKey: false }))).toBeUndefined();
    expect(tabFromShortcut(key('1', { shiftKey: true }))).toBeUndefined();
  });
});
