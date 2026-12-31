import { invoke } from '@tauri-apps/api/core';
import { missingRunes, type PushRequest } from '../engine/push';
import { draft } from './draft.svelte';
import { fromBackend, t } from './i18n.svelte';

/** Mirrors `PageInfo` in src-tauri/src/lcu/push.rs. */
export interface PageInfo {
  id: number;
  name: string;
}

/** Mirrors `PartResult` in src-tauri/src/lcu/push.rs: `message` is a message key for `fromBackend`. */
export type PartResult =
  | { status: 'done'; message: string }
  | { status: 'error'; message: string }
  | { status: 'needSlot'; pages: PageInfo[] };

/** Mirrors `PushReport` in src-tauri/src/lcu/push.rs. */
export interface PushReport {
  runes: PartResult | null;
  itemSet: PartResult | null;
  spells: PartResult | null;
}

/** "Apply in client": sends what the user asked for and keeps the outcome for the UI. */
class PushStore {
  busy = $state(false);
  /** Lines to show after a push, ✓ or ✗, already translated. */
  lines = $state<{ ok: boolean; text: string; warn?: boolean }[]>([]);
  /** Every rune page slot is used: the pages the user can choose to replace. */
  slot = $state<{ pages: PageInfo[]; request: PushRequest } | null>(null);

  async send(request: PushRequest, notes: typeof this.lines = []) {
    this.busy = true;
    this.slot = null;
    try {
      const report = await invoke<PushReport>('apply_to_client', { request });
      const lines = [...notes];
      for (const part of ['runes', 'itemSet', 'spells'] as const) {
        if (report[part]?.status === 'done') draft.sent[part] = JSON.stringify(request[part]);
      }
      for (const part of [report.runes, report.spells, report.itemSet]) {
        if (!part) continue;
        if (part.status === 'needSlot') {
          this.slot = { pages: part.pages, request: { runes: request.runes } };
          lines.push({ ok: false, text: t('settings.push.runesPending') });
        } else {
          const ok = part.status === 'done';
          lines.push({ ok, text: fromBackend(part.message) });
          const missing = part === report.runes && request.runes ? missingRunes(request.runes) : 0;
          if (ok && missing) {
            lines.push({ ok, warn: true, text: t('draft.push.finishRunes', { count: missing }) });
          }
        }
      }
      this.lines = lines;
    } catch (error) {
      this.lines = [...notes, { ok: false, text: fromBackend(String(error)) }];
    } finally {
      this.busy = false;
    }
  }

  /** The user chose the page that becomes "Grimoire". */
  async replace(pageId: number) {
    const request = this.slot?.request;
    if (!request) return;
    await this.send({ ...request, replacePageId: pageId });
  }

  clear() {
    this.lines = [];
    this.slot = null;
  }
}

export const push = new PushStore();
draft.onReset = () => push.clear();
