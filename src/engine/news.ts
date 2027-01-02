/** What changed in each version, for the "Nouveautés" window shown once after an update. Pure. */

import type { MessageKey } from '../lib/i18n.svelte';

export interface Release {
  version: string;
  notes: readonly MessageKey[];
}

/** Newest first. Every version sent to the Store gets its entry (docs/dev/RELEASE.md). */
export const RELEASES: readonly Release[] = [
  {
    version: '0.9.1',
    notes: [
      'settings.news.091.items',
      'settings.news.091.bans',
      'settings.news.091.lanes',
      'settings.news.091.resend',
      'settings.news.091.runes',
      'settings.news.091.skills',
      'settings.news.091.copy',
    ],
  },
];

/** The version of data saved before the app kept track of it. */
export const FIRST_VERSION = '0.9.0';

/** Negative when `a` is older than `b`. */
export function compareVersions(a: string, b: string): number {
  const parts = (v: string) => v.split('.').map((n) => parseInt(n, 10) || 0);
  const [x, y] = [parts(a), parts(b)];
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const diff = (x[i] ?? 0) - (y[i] ?? 0);
    if (diff) return diff;
  }
  return 0;
}

/** The versions the user has not read about, up to the one that runs. */
export function unread(
  seen: string,
  current: string,
  releases: readonly Release[] = RELEASES,
): Release[] {
  return releases.filter(
    (r) => compareVersions(r.version, seen) > 0 && compareVersions(r.version, current) <= 0,
  );
}
