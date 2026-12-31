import type { ChampSelect, Seat } from '../engine/draft';
import type { Lane, PoolEntry } from './model';

/**
 * The demo draft (PLAN phase 11): the recorded draft of `fixtures/champ-select-draft-synthetic.json`,
 * with the user playing the first champion of their pool on its first lane, so that the
 * recommendations show their own rules. Nothing of it is ever sent to the client.
 */
const POSITIONS: Record<Lane, string> = {
  top: 'top',
  jungle: 'jungle',
  mid: 'middle',
  bot: 'bottom',
  support: 'utility',
};
const ORDER = { main: 0, conf: 1, dep: 2 } as const;

const seat = (
  cellId: number,
  championId: number,
  position: string | null,
  locked = true,
): Seat => ({
  cellId,
  championId,
  locked,
  intentId: 0,
  position,
  spell1Id: 4,
  spell2Id: 12,
});

/**
 * @param keyOf the champion's numeric key from its id (`Yorick` → 83), or undefined
 * @param lanesOf the champion's lanes, in order of preference
 */
export function demoSelect(
  pool: readonly PoolEntry[],
  keyOf: (champ: string) => number | undefined,
  lanesOf: (champ: string) => readonly string[],
): ChampSelect {
  const allies = [
    seat(0, 83, 'top', false), // Yorick, hovered
    seat(1, 64, 'jungle'), // Lee Sin
    seat(2, 103, 'middle'), // Ahri
    { ...seat(3, 0, 'bottom'), intentId: 222 }, // Jinx, declared
    { ...seat(4, 0, 'utility'), intentId: 89 }, // Leona, declared
  ];
  const mine = [...pool]
    .sort((a, b) => ORDER[a.lvl] - ORDER[b.lvl])
    .find((entry) => keyOf(entry.champ) !== undefined);
  if (mine) {
    const key = keyOf(mine.champ)!;
    const lane = lanesOf(mine.champ).find((l): l is Lane => l in POSITIONS) ?? 'top';
    const position = POSITIONS[lane];
    // The ally who had that lane takes top; the same champion cannot be on both teams.
    const other = allies.find((s) => s.position === position)!;
    other.position = 'top';
    allies[0] = { ...seat(0, key, position, false) };
    for (const s of allies.slice(1))
      if (s.championId === key || s.intentId === key) s.championId = s.intentId = 0;
  }
  // Darius, Vi, Caitlyn; their lanes are guessed.
  const enemies = [
    seat(5, 122, ''),
    seat(6, 254, ''),
    seat(7, 0, ''),
    seat(8, 51, ''),
    seat(9, 0, ''),
  ];
  return {
    localCellId: 0,
    myTeam: allies,
    theirTeam: enemies.map((s) =>
      mine && s.championId === keyOf(mine.champ) ? { ...s, championId: 0 } : s,
    ),
    myBans: [39, 23],
    theirBans: [92, 58],
    timerPhase: 'BAN_PICK',
    timeLeftMs: 0,
    isCustomGame: false,
    queueId: 400,
    blind: false,
  };
}
