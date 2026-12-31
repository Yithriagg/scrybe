import { backend } from './fr/backend';
import { common } from './fr/common';
import { draft } from './fr/draft';
import { edit } from './fr/edit';
import { imports } from './fr/imports';
import { help } from './fr/help';
import { helpPage } from './fr/helpPage';
import { helpScreens } from './fr/helpScreens';
import { settings } from './fr/settings';

/** French catalog: the reference, every key is defined here first. */
export const fr = {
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
