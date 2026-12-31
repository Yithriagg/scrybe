/** Descriptions of conditions and rule effects, shared by the editors and the draft. */

import { t } from './i18n.svelte';
import { LANE_LABELS, OP_LABELS, type Condition, type Rule, type TagDef } from './model';

export interface Names {
  champion(id: string): string;
  spell(key: number): string;
  tags: TagDef[];
}

export function conditionText(c: Condition, names: Names): string {
  const tag = names.tags.find((def) => def.c === c.tag)?.l ?? c.tag ?? '?';
  const op = OP_LABELS[c.op ?? '>='];
  const champs = (sep: string) => (c.ids ?? []).map((id) => names.champion(id)).join(sep) || '?';
  const n = c.n ?? 0;
  switch (c.t) {
    case 'me_tag':
      return t('draft.cond.meTag', { tag });
    case 'my_lane':
      return t('draft.cond.myLane', { lane: c.lane ? LANE_LABELS[c.lane] : '?' });
    case 'opp_is':
      return t('draft.cond.oppIs', { champions: champs(', ') });
    case 'opp_tag':
      return t('draft.cond.oppTag', { tag });
    case 'opp_nottag':
      return t('draft.cond.oppNotTag', { tag });
    case 'e_has':
      return t('draft.cond.eHas', { champions: champs(t('draft.cond.orSeparator')) });
    case 'e_count':
      return t('draft.cond.eCount', { tag, op, n });
    case 'a_count':
      return t('draft.cond.aCount', { tag, op, n });
    case 'e_dmg':
      return t('draft.cond.eDmg', { dmg: c.dmg ?? 'AP', op, n });
    case 'a_dmg':
      return t('draft.cond.aDmg', { dmg: c.dmg ?? 'AP', op, n });
    default:
      return '?';
  }
}

export function spellsText(rule: Rule, names: Names): string {
  return (rule.spells ?? []).map((k) => names.spell(k)).join(' + ');
}
