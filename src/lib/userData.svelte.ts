import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { checkUserData } from '../engine/userData';
import { fromBackend, t } from './i18n.svelte';
import type { UserData } from './model';

const SAVE_DELAY = 400;

/** The user's data: loaded at start, saved shortly after every change (src-tauri/src/store.rs). */
class UserDataStore {
  /** `null` before the first import. */
  data = $state<UserData | null>(null);
  loaded = $state(false);
  /** The file is there but cannot be read: the recovery screen is shown, not the welcome one. */
  unreadable = $state(false);
  /** The user asked to import again from the settings: the import screen is shown over the data. */
  reimport = $state(false);
  saving = $state<'idle' | 'pending' | 'error'>('idle');
  error = $state<string | null>(null);
  #timer: ReturnType<typeof setTimeout> | undefined;

  async start() {
    // The window waits for the last change to be saved before it closes (src-tauri/src/lib.rs).
    await listen('closing', () => {
      void this.flush().finally(() => invoke('ready_to_close'));
    });
    try {
      const raw = await invoke<unknown>('load_user_data');
      if (raw !== null) this.#show(raw);
    } catch (error) {
      this.unreadable = true;
      this.error = t('settings.userData.readFailed', { error: fromBackend(String(error)) });
    }
    this.loaded = true;
  }

  /** Shows a document once checked. Unusable entries are left out: the user is told. */
  #show(raw: unknown) {
    const checked = checkUserData(raw);
    if (!checked) throw new Error(t('settings.userData.notData'));
    this.data = checked.data;
    this.unreadable = false;
    this.error = checked.lost ? t('settings.userData.lost', { count: checked.lost }) : null;
  }

  /** Puts a backup back (the current data is backed up first, by the Rust side). */
  async restore(name: string) {
    await this.flush();
    this.#show(await invoke<unknown>('restore_backup', { name }));
    this.reimport = false;
  }

  /** Applies a change and schedules a save. */
  change(update: (data: UserData) => void) {
    if (!this.data) return;
    update(this.data);
    this.#schedule();
  }

  /** Replaces everything (import, restore) and saves right away. */
  async replace(data: UserData) {
    clearTimeout(this.#timer);
    this.#timer = undefined;
    this.#show($state.snapshot(data));
    this.reimport = false;
    await this.#save();
  }

  /** Saves now if a save is pending (before an export, for example). */
  async flush() {
    if (this.#timer !== undefined) {
      clearTimeout(this.#timer);
      this.#timer = undefined;
      await this.#save();
    }
  }

  #schedule() {
    if (this.saving !== 'error') this.saving = 'pending';
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => {
      this.#timer = undefined;
      void this.#save();
    }, SAVE_DELAY);
  }

  async #save() {
    if (!this.data) return;
    try {
      await invoke('save_user_data', { data: $state.snapshot(this.data) });
      // Only clears its own message: a note about unusable entries stays until the next start.
      if (this.saving === 'error') this.error = null;
      this.saving = 'idle';
    } catch (error) {
      this.saving = 'error';
      this.error = t('settings.userData.saveFailed', { error: fromBackend(String(error)) });
    }
  }
}

export const userData = new UserDataStore();
