import { invoke } from '@tauri-apps/api/core';
import { FIRST_DAYS, copyDue, exported, inDays } from '../engine/copyReminder';
import { fromBackend, t } from './i18n.svelte';
import { userData } from './userData.svelte';

/** The copy of the data the user exports, and the reminder to do so. */
class DataCopyStore {
  due = $state(false);
  message = $state<{ ok: boolean; text: string } | null>(null);

  /** At start: is it time for a copy? The first launch only sets the date. */
  check() {
    const data = userData.data;
    if (!data) return;
    const now = new Date();
    if (data.settings.copy) this.due = copyDue(data.settings.copy, $state.snapshot(data), now);
    else this.#set({ remindAt: inDays(now, FIRST_DAYS) });
  }

  async export() {
    this.message = null;
    try {
      await userData.flush();
      const path = await invoke<string>('export_user_data');
      this.message = { ok: true, text: t('settings.data.exported', { path }) };
      const data = userData.data;
      if (data) this.#set(exported(data.settings.copy, $state.snapshot(data), new Date()));
      this.due = false;
    } catch (error) {
      this.message = {
        ok: false,
        text: t('settings.data.exportFailed', { error: fromBackend(String(error)) }),
      };
    }
  }

  later() {
    this.#set({ ...userData.data?.settings.copy, remindAt: inDays(new Date(), FIRST_DAYS) });
    this.due = false;
  }

  never() {
    const copy = userData.data?.settings.copy;
    this.#set({ ...copy, remindAt: copy?.remindAt ?? inDays(new Date(), FIRST_DAYS), off: true });
    this.due = false;
  }

  #set(copy: NonNullable<NonNullable<typeof userData.data>['settings']['copy']>) {
    userData.change((d) => (d.settings.copy = copy));
  }
}

export const dataCopy = new DataCopyStore();
