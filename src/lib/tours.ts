import type { MessageKey } from './i18n.svelte';
import type { TabId } from './tabs';

/**
 * Guided tours (PLAN phase 11): for each screen, the elements to highlight in order. An element
 * is found by its `data-tour` attribute; a step whose element is not on screen is left out.
 */
export interface TourStep {
  anchor: string;
  title: MessageKey;
  text: MessageKey;
}

const step = (anchor: string): TourStep => {
  const key = anchor.replace('-', '.');
  return {
    anchor,
    title: `help.tour.${key}.title` as MessageKey,
    text: `help.tour.${key}.text` as MessageKey,
  };
};

export const TOURS: Partial<Record<TabId, TourStep[]>> = {
  draft: [
    'draft-board',
    'draft-recos',
    'draft-send',
    'draft-picks',
    'draft-analysis',
    'draft-sources',
  ].map(step),
  pool: ['pool-list', 'pool-add'].map(step),
  champions: ['champions-tags', 'champions-list'].map(step),
  rules: ['rules-new', 'rules-filters', 'rules-list'].map(step),
  sets: ['sets-new', 'sets-list'].map(step),
  settings: ['settings-prefs', 'settings-packs', 'settings-data'].map(step),
};

/** Every anchor a screen must carry, for the tests. */
export const ANCHORS = Object.values(TOURS).flatMap((steps) => steps.map((s) => s.anchor));
