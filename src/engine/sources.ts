/**
 * Internet sources for the current matchup (SPEC §8): page addresses and role warnings. Pure.
 * The app only opens these pages; it never reads them.
 */

import { t } from '../lib/i18n.svelte';
import { LANE_LABELS, type Lane } from '../lib/model';

/** A champion as the URL builders need it. */
export interface SourceChamp {
  /** Data Dragon id, for example `MonkeyKing`. */
  id: string;
  /** English name, for example `Wukong`. */
  nameEn: string;
  /** Name in the interface language, for the labels. */
  name: string;
  /** The user's lanes for this champion, most played first. */
  lanes: readonly string[];
}

export interface SourceLink {
  site: 'U.GG' | 'OP.GG' | 'Lolalytics' | 'OneTricks';
  label: string;
  url: string;
}

export interface SourceGroup {
  title: string;
  note?: string;
  links: SourceLink[];
}

/** Hosts the sources window may open (checked again on the Rust side). */
export const SOURCE_HOSTS = ['u.gg', 'op.gg', 'lolalytics.com', 'www.onetricks.gg'];

const UGG_ROLE: Record<Lane, string> = {
  top: 'top',
  jungle: 'jungle',
  mid: 'mid',
  bot: 'adc',
  support: 'support',
};
const LOLALYTICS_LANE: Record<Lane, string> = {
  top: 'top',
  jungle: 'jungle',
  mid: 'middle',
  bot: 'bottom',
  support: 'support',
};

/**
 * U.GG and Lolalytics slug: the English name in lower case letters and digits, as in the
 * prototype (`Wukong` → `wukong`, `Kai'Sa` → `kaisa`, `Nunu & Willump` → `nunu`).
 */
export function nameSlug(nameEn: string): string {
  const s = nameEn
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  return { nunuwillump: 'nunu', renataglasc: 'renata' }[s] ?? s;
}

/** OP.GG slug: the Data Dragon id in lower case (`MonkeyKing` → `monkeyking`), verified Dec 2026. */
export function idSlug(id: string): string {
  return id.toLowerCase();
}

export function sourceGroups(me: SourceChamp, opp: SourceChamp | null, lane: Lane): SourceGroup[] {
  const m = nameSlug(me.nameEn);
  const o = opp ? nameSlug(opp.nameEn) : '';
  const role = UGG_ROLE[lane];
  const ll = LOLALYTICS_LANE[lane];
  const where = LANE_LABELS[lane];
  const groups: SourceGroup[] = [
    {
      title: opp
        ? t('draft.sources.titleMatchup', { me: me.name, opp: opp.name, lane: where })
        : t('draft.sources.titleAlone', { me: me.name, lane: where }),
      note: opp ? undefined : t('draft.sources.noOpp'),
      links: [
        {
          site: 'U.GG',
          label: 'U.GG',
          url: `https://u.gg/lol/champions/${m}/build/${role}${opp ? `?opp=${o}` : ''}`,
        },
        {
          site: 'OP.GG',
          label: 'OP.GG',
          url: `https://op.gg/lol/champions/${idSlug(me.id)}/build/${role}${opp ? `?target_champion=${idSlug(opp.id)}` : ''}`,
        },
        {
          site: 'Lolalytics',
          label: 'Lolalytics',
          url: opp
            ? `https://lolalytics.com/lol/${m}/vs/${o}/build/?lane=${ll}`
            : `https://lolalytics.com/lol/${m}/build/?lane=${ll}`,
        },
      ],
    },
    {
      title: t('draft.sources.around', { me: me.name }),
      note: t('draft.sources.oneTricksNote'),
      links: [
        {
          site: 'U.GG',
          label: t('draft.sources.counters', { me: me.name }),
          url: `https://u.gg/lol/champions/${m}/counter?role=${role}`,
        },
        {
          site: 'OneTricks',
          label: 'OneTricks',
          url: `https://www.onetricks.gg/champions/builds/${encodeURIComponent(me.id)}`,
        },
      ],
    },
  ];
  if (opp) {
    groups.push({
      title: t('draft.sources.bestAgainst', { opp: opp.name }),
      links: [
        {
          site: 'U.GG',
          label: 'U.GG',
          url: `https://u.gg/lol/champions/${o}/counter?role=${role}`,
        },
        {
          site: 'Lolalytics',
          label: 'Lolalytics',
          url: `https://lolalytics.com/lol/${o}/counters/?lane=${ll}`,
        },
      ],
    });
  }
  return groups;
}

/**
 * Warnings when a champion is not on its usual lane (SPEC §8): the stats of such a
 * matchup are rarer and less reliable. Uses the user's lanes; no warning when they are unknown.
 */
export function roleWarnings(me: SourceChamp, opp: SourceChamp | null, lane: Lane): string[] {
  const out: string[] = [];
  const where = LANE_LABELS[lane];
  const check = (c: SourceChamp, isMe: boolean) => {
    if (!c.lanes.length || c.lanes[0] === lane) return;
    const params = { name: c.name, lane: where };
    if (c.lanes.includes(lane)) {
      out.push(t(isMe ? 'draft.sources.meNotMain' : 'draft.sources.oppNotMain', params));
    } else {
      out.push(t(isMe ? 'draft.sources.meOffRole' : 'draft.sources.oppOffRole', params));
    }
  };
  check(me, true);
  if (opp) check(opp, false);
  return out;
}
