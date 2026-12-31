import type { Message } from '../lib/i18n.svelte';
import { backend } from './en/backend';
import { common } from './en/common';
import { draft } from './en/draft';
import { edit } from './en/edit';
import { imports } from './en/imports';
import { help } from './en/help';
import { helpPage } from './en/helpPage';
import { helpScreens } from './en/helpScreens';
import { settings } from './en/settings';
import type { fr } from './fr';

/** English catalog: the type makes a missing key an error. */
export const en: Record<keyof typeof fr, Message> = {
  ...common,
  ...draft,
  ...edit,
  ...imports,
  ...settings,
  ...backend,
  ...help,
  ...helpScreens,
  ...helpPage,
};
