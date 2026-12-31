import { draft } from './draft.svelte';
import { TOURS, type TourStep } from './tours';
import type { TabId } from './tabs';

/** The guided tour being shown, if any (PLAN phase 11). */
class TourStore {
  tab = $state<TabId | null>(null);
  index = $state(0);

  get steps(): TourStep[] {
    return this.tab ? (TOURS[this.tab] ?? []) : [];
  }

  /** Opens the tab and starts its tour. */
  start(tab: TabId) {
    if (!TOURS[tab]) return;
    if (location.hash !== `#${tab}`) location.hash = tab;
    // With no champion select to show, the draft tour runs on the demo draft.
    if (tab === 'draft' && !draft.select) draft.startDemo();
    this.index = 0;
    this.tab = tab;
  }

  stop() {
    this.tab = null;
  }
}

export const tour = new TourStore();
