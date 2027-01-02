/**
 * Items that the draft calls for on top of the chosen build (SPEC §5): the `item` rules that apply
 * and name real items. Also finds the items named in the texts of older rules, for the user to
 * confirm. Pure.
 */

import { isLegacy, type AnySet, type Condition, type Rule } from '../lib/model';

/** More blocks than this would bury the build in the client's shop. */
export const MAX_BLOCKS = 3;

export interface Situational {
  rule: Rule;
  /** `inBuild`: already in the starting items, core or boots of the build. */
  items: { id: string; inBuild: boolean }[];
}

const TEAM: Condition['t'][] = ['e_has', 'e_count', 'a_count', 'e_dmg', 'a_dmg'];
/** What a rule is about in the teams, for example `e_count:HL:>=`. */
const topics = (rule: Rule) =>
  rule.conds
    .filter((c) => TEAM.includes(c.t) && c.t !== 'e_has')
    .map((c) => `${c.t}:${c.tag ?? c.dmg}:${c.op}`);
const aboutTeams = (rule: Rule) => rule.conds.some((c) => TEAM.includes(c.t));

/**
 * The items to add to the build, one entry per rule. Rules about the teams come first (the build
 * already answers the lane opponent), the champion's own before the general ones. A general rule
 * is left out when a rule of the champion that applies is about the same thing.
 * @param rules the `item` rules that apply, best first
 * @param usable false for an item that is no longer sold
 */
export function situational(
  rules: Rule[],
  build: AnySet | undefined,
  usable: (id: string) => boolean,
): Situational[] {
  const own = new Set(rules.filter((r) => r.champ !== '*').flatMap(topics));
  const covered = (rule: Rule) => {
    const about = topics(rule);
    return rule.champ === '*' && about.length > 0 && about.every((topic) => own.has(topic));
  };
  const lists = build && build.kind === 'build' && !isLegacy(build) ? build.items : null;
  const inBuild = new Set(lists ? [...lists.start, ...lists.core, ...lists.boots] : []);
  const seen = new Set<string>();
  const out: Situational[] = [];
  let blocks = 0;
  const ordered = rules
    .filter((r) => r.items?.length && !covered(r))
    .sort(
      (a, b) =>
        Number(aboutTeams(b)) - Number(aboutTeams(a)) ||
        Number(b.champ !== '*') - Number(a.champ !== '*'),
    );
  for (const rule of ordered) {
    const items = [...new Set(rule.items)]
      .filter((id) => usable(id) && !seen.has(id))
      .map((id) => ({ id, inBuild: inBuild.has(id) }));
    if (!items.length) continue;
    if (items.some((item) => !item.inBuild)) {
      if (blocks === MAX_BLOCKS) continue;
      blocks++;
    }
    items.forEach((item) => seen.add(item.id));
    out.push({ rule, items });
  }
  return out;
}

// ---- Items named in texts ----------------------------------------------------------------------

export interface NamedItem {
  id: string;
  nameFr: string;
  nameEn: string;
}

export interface Mention {
  id: string;
  /** False when the text seems to advise against the item, or only in some cases. */
  likely: boolean;
}

export interface ItemProposal {
  rule: Rule;
  mentions: Mention[];
}

const fold = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/[’ʼ]/g, "'");

const AGAINST =
  /\b(seulement|uniquement|pas|sauf|jamais|evite\w*|only|not|never|avoid|except)\b|n't\b/;
/** "A plutôt que B": what follows is the item not to take. */
const RATHER = /\b(?:(?:mieux|plutot) qu|(?:better|rather) than\b|instead of\b)/g;
/** Item names that are too often ordinary words. */
const COMMON = ['bottes', 'boots', 'dague', 'dagger', 'pioche', 'pickaxe', 'zele', 'zeal', 'atlas'];

/** Finds the items named in a text, in French or English, longest names first. */
export function itemFinder(items: NamedItem[]): (text: string) => Mention[] {
  const ids = new Map<string, string>();
  for (const item of items) {
    for (const name of [item.nameFr, item.nameEn]) {
      const key = fold(name);
      if (key && !COMMON.includes(key) && !ids.has(key)) ids.set(key, item.id);
    }
  }
  const names = [...ids.keys()].sort((a, b) => b.length - a.length);
  if (!names.length) return () => [];
  const escaped = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`(?<![a-z0-9])(?:${escaped.join('|')})(?![a-z0-9])`, 'g');
  return (text) => {
    const found = new Map<string, boolean>();
    // The names are marked first: some hold the characters that separate clauses.
    const marks: string[] = [];
    const marked = fold(text).replace(
      pattern,
      (name) => `\u0001${marks.push(ids.get(name)!) - 1}\u0002`,
    );
    for (const clause of marked.replace(RATHER, '; not ').split(/[.,;:!?()\n]/)) {
      const likely = !AGAINST.test(clause);
      // eslint-disable-next-line no-control-regex
      for (const [, mark] of clause.matchAll(/\u0001(\d+)\u0002/g)) {
        const id = marks[Number(mark)]!;
        found.set(id, (found.get(id) ?? false) || likely);
      }
    }
    return [...found].map(([id, likely]) => ({ id, likely }));
  };
}

/** False for a rule that applies in every game (or on every game of a lane). */
const aboutDraft = (rule: Rule) => rule.conds.some((c) => c.t !== 'my_lane' && c.t !== 'me_tag');

/**
 * The `item` rules never looked at (no `items` at all) whose text names items. Nothing is likely
 * in a rule that does not depend on the draft: the build already holds what is always bought.
 */
export function itemProposals(rules: Rule[], find: (text: string) => Mention[]): ItemProposal[] {
  return rules
    .filter((r) => r.kind === 'item' && r.items === undefined && r.text)
    .map((rule) => ({
      rule,
      mentions: find(rule.text!).map((m) => ({ ...m, likely: m.likely && aboutDraft(rule) })),
    }))
    .filter((p) => p.mentions.length > 0);
}
