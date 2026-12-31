import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import type { LcuStatus } from './lcu';

class LcuStore {
  status = $state<LcuStatus>({ state: 'connecting' });

  async start() {
    let updated = false;
    // Listen before reading the current value, so that no change is lost in between.
    await listen<LcuStatus>('lcu-status', (event) => {
      updated = true;
      this.status = event.payload;
    });
    const current = await invoke<LcuStatus>('lcu_status');
    if (!updated) this.status = current;
  }
}

export const lcu = new LcuStore();
