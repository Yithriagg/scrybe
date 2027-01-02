/**
 * When to remind the user to export a copy of their data: uninstalling the app from Windows
 * deletes the data and its backups. Pure.
 */

import type { Settings, UserData } from '../lib/model';

const DAY = 24 * 60 * 60 * 1000;
/** After the first launch, or "Plus tard". */
export const FIRST_DAYS = 7;
/** After an export. */
export const NEXT_DAYS = 30;

type Copy = NonNullable<Settings['copy']>;

export const inDays = (now: Date, days: number) =>
  new Date(now.getTime() + days * DAY).toISOString();

/** Short text that changes with what a copy is worth making for: everything but the settings. */
export function fingerprint(data: UserData): string {
  const { tags, champions, rules, sets, pool } = data;
  const text = JSON.stringify([tags, champions, rules, sets, pool]);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0;
  }
  return `${text.length}-${hash.toString(36)}`;
}

/** After an export that worked. An "off" reminder stays off. */
export function exported(copy: Copy | undefined, data: UserData, now: Date): Copy {
  return {
    last: now.toISOString(),
    content: fingerprint(data),
    remindAt: inDays(now, NEXT_DAYS),
    ...(copy?.off && { off: true }),
  };
}

/** True when it is time and the data has changed since the last copy. */
export function copyDue(copy: Copy | undefined, data: UserData, now: Date): boolean {
  if (!copy || copy.off || !(Date.parse(copy.remindAt) <= now.getTime())) return false;
  return copy.content !== fingerprint(data);
}
