/** Help texts (helpScreens). Same keys as src/locales/fr/helpScreens.ts. */
import type { Message } from '../../lib/i18n.svelte';
import type { helpScreens as fr } from '../fr/helpScreens';

export const helpScreens: Record<keyof typeof fr, Message> = {
  // Pool.
  'help.screen.mastery':
    'Mastery says how comfortable you are: main (+3), comfortable (+1.5) or backup (0). This bonus is added to the score of each suggested pick, so a main comes first when matchups are even.',
  'help.screen.poolEmpty':
    'Your pool is empty. Add the champions you play below: Scrybe only suggests picks among them, and their own rules apply when you play them.',

  // Champions.
  'help.screen.tags':
    'Tags describe champions (class, role, profile, damage type). Rule conditions test them, for example “Lane opponent has the tag Tank”. The group only sorts them in a champion’s sheet.',
  'help.screen.lanes':
    'Click the lanes in the order the champion plays them most. When the client does not say who goes where, Scrybe guesses lanes starting from each champion’s first one.',
  'help.screen.championsNone':
    'No champion matches. Check the spelling or clear the search and the tag filter.',

  // Rules.
  'help.screen.rulesNone':
    'You have no rules yet. Create one with “New rule”, or import a pack in Settings, “Guides and packs”.',
  'help.screen.rulesNoMatch':
    'No rule matches. Clear the search or the filters, or create a new rule.',
  'help.screen.clearFilters': 'Clear filters',
  'help.screen.scope':
    'A rule tied to a champion only applies when you play it. “All champions” makes it a general rule, whatever your pick. At equal priority, the champion’s rule comes before the general rule.',
  'help.screen.priority':
    'For summoner spells, runes and the build, only one rule wins: the one with the highest priority. On a tie, the champion’s rule comes before general rules, then the one with the most conditions. Items and tips all add up.',
  'help.screen.conditions':
    'All conditions must be true at the same time for the rule to apply. With no condition, the rule always applies: it is your default choice.',
  'help.screen.kind':
    'The effect says what the rule suggests: summoner spells, one of your rune pages, one of your builds, an item adjustment, a game tip, or a bonus or penalty to the ranking of a pick from your pool.',
  'help.screen.ruleItems':
    'When the rule applies, these items show under the build and are sent to the client, in a block named after the rule. The text stays a tip shown in the draft.',
  'help.screen.ruleSet':
    'A runes or build rule points to a page or build you made in the “Runes & builds” tab. Only those for the same champion, or for all champions, are offered.',

  // Rune pages and builds.
  'help.screen.sets':
    'A rune page or a build never applies by itself: a runes or build rule picks it. “used by N rules” counts these rules; at 0, it will never be suggested.',
  'help.screen.setsNone':
    'You have no rune pages or builds yet. Create one with the buttons above, then pick it in a rule.',
  'help.screen.setsNoMatch':
    'Nothing matches. Clear the search or the filters, or create a new page or build.',

  // Settings.
  'help.screen.grimoire':
    'When you click “Send to client”, Scrybe writes its own “Grimoire” rune page and “Grimoire – …” item sets, and puts Flash on the key chosen here. Your other pages and sets are never touched.',
  'help.screen.backups':
    'A copy of your data is made at each start and before each risky operation (import, restore, pack removal, new patch). Restoring replaces your current data, after making a copy of it.',
  'help.screen.packs':
    'A pack adds rules, rune pages and builds. Removing it deletes the ones you did not change; the ones you changed become yours and stay. A backup is made just before.',
} as const;
