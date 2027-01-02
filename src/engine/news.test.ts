import { describe, expect, it } from 'vitest';
import pkg from '../../package.json';
import { emptyData } from '../lib/model';
import { copyDue, exported, inDays } from './copyReminder';
import { compareVersions, RELEASES, unread } from './news';
import { checkUserData } from './userData';

describe('news of an update', () => {
  const releases = ['0.10.0', '0.9.2', '0.9.1'].map((version) => ({ version, notes: [] }));
  const versions = (seen: string, current: string) =>
    unread(seen, current, releases).map((r) => r.version);

  it('lists what came after the last version read, up to the one that runs', () => {
    expect(versions('0.9.0', '0.9.1')).toEqual(['0.9.1']);
    expect(versions('0.9.1', '0.10.0')).toEqual(['0.10.0', '0.9.2']);
    expect(versions('0.10.0', '0.10.0')).toEqual([]);
  });

  it('has notes for the version of the app, newest first', () => {
    expect(compareVersions(RELEASES[0]!.version, pkg.version)).toBeGreaterThanOrEqual(0);
    const sorted = RELEASES.toSorted((a, b) => compareVersions(b.version, a.version));
    expect(RELEASES).toEqual(sorted);
  });
});

describe('reminder to export a copy', () => {
  const now = new Date('2027-01-02T12:00:00Z');
  const data = emptyData();
  const changed = { ...data, pool: [{ champ: 'Yorick', lvl: 'main' as const }] };

  it('waits for its date, then for a change since the last copy', () => {
    expect(copyDue(undefined, data, now)).toBe(false);
    expect(copyDue({ remindAt: inDays(now, 1) }, data, now)).toBe(false);
    expect(copyDue({ remindAt: inDays(now, -1) }, data, now)).toBe(true);
    const copy = exported(undefined, data, now);
    const later = new Date(inDays(now, 31));
    expect(copyDue(copy, changed, now)).toBe(false);
    expect(copyDue(copy, data, later)).toBe(false);
    expect(copyDue(copy, changed, later)).toBe(true);
  });

  it('stays off once turned off, even after an export', () => {
    const off = { remindAt: inDays(now, -1), off: true };
    expect(copyDue(off, data, now)).toBe(false);
    expect(exported(off, data, now).off).toBe(true);
  });

  it('survives the check of the data, unless it is broken', () => {
    const read = (copy: unknown) =>
      checkUserData({ ...data, settings: { flashKey: 'F', seenVersion: '0.9.1', copy } })!.data
        .settings;
    const copy = exported(undefined, data, now);
    expect(read(copy)).toEqual({ flashKey: 'F', seenVersion: '0.9.1', copy });
    expect(read({ remindAt: 'bientôt' })).not.toHaveProperty('copy');
  });
});
