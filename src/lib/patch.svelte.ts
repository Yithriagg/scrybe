import { invoke } from '@tauri-apps/api/core';
import { markReport, patchReport, type PatchReport } from '../engine/patch';
import { gameData } from './gameData.svelte';
import { userData } from './userData.svelte';

/**
 * Checks the user's builds and rune pages once per game patch (PLAN phase 6). Sets with a problem
 * are marked "À vérifier", after a backup; the report stays visible until dismissed.
 */
class PatchStore {
  /** The check of this session, or null. */
  last = $state<PatchReport | null>(null);
  dismissed = $state(false);
  #running = false;

  /** Champions of the current patch the user's data does not have yet (always up to date). */
  newChampions = $derived.by(() => {
    const now = gameData.snapshot;
    const data = userData.data;
    if (!now || !data) return [];
    return patchReport({ ...data, sets: [] }, now, null).newChampions;
  });

  /** Runs the check if the patch changed since the last one. Safe to call often. */
  async check() {
    const now = gameData.snapshot;
    const data = userData.data;
    if (!now || !data || data.gameVersion === now.version || this.#running) return;
    this.#running = true;
    try {
      const report = patchReport($state.snapshot(data), now, gameData.previous);
      if (report.sets.length) await invoke('backup_user_data', { reason: 'avant-patch' });
      userData.change((d) => markReport(d, report));
      this.last = report;
      this.dismissed = false;
    } catch (error) {
      console.error('patch check', error);
    } finally {
      this.#running = false;
    }
  }
}

export const patch = new PatchStore();
