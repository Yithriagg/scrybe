/**
 * Turns the champion select sent by the client into the draft board (SPEC §3).
 * Pure: no Tauri, no Svelte, so it can be tested on fixtures.
 */

export const LANES = ['top', 'jungle', 'mid', 'bot', 'support'] as const;
export type Lane = (typeof LANES)[number];

/** Mirrors `Seat` in src-tauri/src/lcu/champ_select.rs. */
export interface Seat {
  cellId: number;
  championId: number;
  locked: boolean;
  intentId: number;
  position: string | null;
  spell1Id: number;
  spell2Id: number;
}

/** Mirrors `ChampSelect` in src-tauri/src/lcu/champ_select.rs. */
export interface ChampSelect {
  localCellId: number;
  myTeam: Seat[];
  theirTeam: Seat[];
  myBans: number[];
  theirBans: number[];
  timerPhase: string;
  /** Time left in the timer phase when the session was read (ms). */
  timeLeftMs: number;
  isCustomGame: boolean;
  queueId: number;
  /** Blind pick (everyone picks at once): enemy champions stay hidden until the loading screen. */
  blind: boolean;
}

export interface Slot {
  cellId: number;
  /** Champion to show: the locked pick, else the hover, else the declared intent (0 = none). */
  championId: number;
  /**
   * `locked`: final pick. `hover`: shown in the client but not locked. `intent`: declared before
   * the turn. `supposed`: an enemy the user set by hand in blind pick (not a real pick).
   */
  state: 'locked' | 'hover' | 'intent' | 'supposed' | 'empty';
  isMe: boolean;
}

export type Column = (Slot | null)[];

export interface Board {
  ally: Column;
  enemy: Column;
  /** Lane index of the user, or -1 while unknown. */
  me: number;
  /** True when the client gave the allies' positions (ranked and normal draft). */
  allyFromClient: boolean;
  /** Blind pick: the enemy column only holds the champions the user supposed by hand. */
  blind: boolean;
  myBans: number[];
  theirBans: number[];
}

/** Lanes fixed by hand: cell id → lane index. */
export type Overrides = Record<number, number>;

/** Enemies set by hand in blind pick: lane index → champion id. */
export type Supposed = Record<number, number>;

/** A champion's usual lanes, most played first. Unknown champions return []. */
export type LanesOf = (championId: number) => readonly string[];

const POSITIONS: Record<string, number> = { top: 0, jungle: 1, middle: 2, bottom: 3, utility: 4 };
const LANE_SCORE = [6, 3, 2, 1, 1];

function score(lanes: readonly string[], lane: number): number {
  const rank = lanes.indexOf(LANES[lane]!);
  return rank < 0 ? 0 : (LANE_SCORE[rank] ?? 0);
}

function* permutations<T>(items: T[]): Generator<T[]> {
  if (items.length <= 1) {
    yield items;
    return;
  }
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const tail of permutations(rest)) yield [items[i]!, ...tail];
  }
}

/**
 * Best lane for each champion among `free` lanes (SPEC §3, lane guessing).
 * Returns lane indexes in the order of `champions`. Ties go to the first permutation found.
 */
export function guessLanes(
  champions: readonly (readonly string[])[],
  free: number[] = [0, 1, 2, 3, 4],
): number[] {
  if (champions.length === 0) return [];
  let best: number[] = [];
  let bestScore = -1;
  for (const order of permutations(free)) {
    const total = champions.reduce((sum, lanes, i) => sum + score(lanes, order[i]!), 0);
    if (total > bestScore) {
      bestScore = total;
      best = order.slice(0, champions.length);
    }
  }
  return best;
}

function slotOf(seat: Seat, isEnemy: boolean, localCellId: number): Slot {
  const [championId, state]: [number, Slot['state']] =
    seat.championId > 0
      ? [seat.championId, seat.locked || isEnemy ? 'locked' : 'hover']
      : !isEnemy && seat.intentId > 0
        ? [seat.intentId, 'intent']
        : [0, 'empty'];
  return { cellId: seat.cellId, championId, state, isMe: !isEnemy && seat.cellId === localCellId };
}

/** Places one team on the 5 lanes. */
function placeTeam(
  seats: Seat[],
  isEnemy: boolean,
  localCellId: number,
  lanesOf: LanesOf,
  overrides: Overrides,
  useClient: boolean,
): Column {
  const column: Column = [null, null, null, null, null];
  const slots = seats.map((seat) => ({ seat, slot: slotOf(seat, isEnemy, localCellId) }));
  const waiting: typeof slots = [];
  const put = (lane: number, slot: Slot) => {
    if (lane >= 0 && lane < 5 && column[lane] === null) {
      column[lane] = slot;
      return true;
    }
    return false;
  };
  // 1. Lanes fixed by hand, 2. positions from the client, 3. guessing for the others.
  for (const entry of slots) {
    const manual = overrides[entry.seat.cellId];
    const fromClient =
      useClient && entry.seat.position ? POSITIONS[entry.seat.position] : undefined;
    if (
      !(manual !== undefined && put(manual, entry.slot)) &&
      !(fromClient !== undefined && put(fromClient, entry.slot))
    ) {
      waiting.push(entry);
    }
  }
  const known = waiting.filter((e) => e.slot.championId > 0);
  const free = [0, 1, 2, 3, 4].filter((lane) => column[lane] === null);
  guessLanes(
    known.map((e) => lanesOf(e.slot.championId)),
    free,
  ).forEach((lane, i) => put(lane, known[i]!.slot));
  // Allies without a champion still have a seat (the user may be one of them); enemies do not show.
  if (!isEnemy) {
    for (const entry of waiting.filter((e) => e.slot.championId === 0)) {
      const lane = column.indexOf(null);
      if (lane >= 0) column[lane] = entry.slot;
    }
  }
  return column;
}

export function buildBoard(
  select: ChampSelect,
  lanesOf: LanesOf,
  overrides: { ally: Overrides; enemy: Overrides },
  supposed: Supposed = {},
): Board {
  const allyFromClient =
    select.myTeam.length > 0 && select.myTeam.every((s) => s.position && s.position in POSITIONS);
  const ally = placeTeam(
    select.myTeam,
    false,
    select.localCellId,
    lanesOf,
    overrides.ally,
    allyFromClient,
  );
  const enemy = placeTeam(
    select.theirTeam,
    true,
    select.localCellId,
    lanesOf,
    overrides.enemy,
    false,
  );
  if (select.blind) {
    // Real enemies are hidden, so the supposed ones take the lanes left free (all of them, in
    // practice). They are only display and rule input, never sent to the client.
    for (const [lane, championId] of Object.entries(supposed)) {
      const index = Number(lane);
      if (championId > 0 && enemy[index] === null) {
        enemy[index] = { cellId: -1 - index, championId, state: 'supposed', isMe: false };
      }
    }
  }
  return {
    ally,
    enemy,
    me: ally.findIndex((slot) => slot?.isMe ?? false),
    allyFromClient,
    blind: select.blind,
    myBans: select.myBans,
    theirBans: select.theirBans,
  };
}

/**
 * Swaps two lanes of a column by hand. Every champion shown in the column is frozen on its
 * current lane, so that later picks do not move it (SPEC §3: manual stops auto-guessing).
 */
export function swapLanes(column: Column, a: number, b: number): Overrides {
  const overrides: Overrides = {};
  column.forEach((slot, lane) => {
    if (slot && slot.championId > 0) overrides[slot.cellId] = lane;
  });
  const [slotA, slotB] = [column[a], column[b]];
  if (slotA) overrides[slotA.cellId] = b;
  if (slotB) overrides[slotB.cellId] = a;
  return overrides;
}

/** Swaps two lanes of the supposed enemies (blind pick), empty lanes included. */
export function swapSupposed(supposed: Supposed, a: number, b: number): Supposed {
  const next: Supposed = { ...supposed };
  delete next[a];
  delete next[b];
  if (supposed[a]) next[b] = supposed[a];
  if (supposed[b]) next[a] = supposed[b];
  return next;
}

/** How far the draft is, to mark recommendations made on an incomplete draft as provisional. */
export interface Progress {
  /** The user's champion is locked in. */
  meLocked: boolean;
  alliesLocked: number;
  allySeats: number;
  /** Real enemy picks shown by the client (supposed enemies do not count). */
  enemiesKnown: number;
  enemySeats: number;
  complete: boolean;
}

export function progress(board: Board, select: ChampSelect): Progress {
  const allies = board.ally.filter((slot): slot is Slot => slot !== null);
  const alliesLocked = allies.filter((slot) => slot.state === 'locked').length;
  const enemiesKnown = board.enemy.filter((slot) => slot?.state === 'locked').length;
  const meLocked = allies.some((slot) => slot.isMe && slot.state === 'locked');
  const allySeats = Math.max(allies.length, select.myTeam.length);
  const enemySeats = select.theirTeam.length;
  return {
    meLocked,
    alliesLocked,
    allySeats,
    enemiesKnown,
    enemySeats,
    complete: meLocked && alliesLocked >= allySeats && enemiesKnown >= enemySeats,
  };
}

/** A slot chosen to be moved: followed by its seat, since guessed lanes can change meanwhile. */
export interface Moving {
  lane: number;
  /** The seat of the champion being moved, or null for an empty lane. */
  cellId: number | null;
}

/** Where the slot being moved is now, or -1 once it is no longer on the board. */
export function movingLane(column: Column, moving: Moving): number {
  if (moving.cellId === null) return column[moving.lane] ? -1 : moving.lane;
  return column.findIndex((slot) => slot?.cellId === moving.cellId);
}

/** Why a champion can no longer be picked by the user. */
export type Unavailable = 'banned' | 'ally' | 'enemy';

/** Bans and picks only: a champion an ally hovers or declares can still be picked. */
export function unavailable(championId: number, select: ChampSelect): Unavailable | null {
  if (championId <= 0) return null;
  if (select.myBans.includes(championId) || select.theirBans.includes(championId)) return 'banned';
  if (select.theirTeam.some((seat) => seat.championId === championId)) return 'enemy';
  const ally = select.myTeam.some(
    (seat) => seat.championId === championId && seat.locked && seat.cellId !== select.localCellId,
  );
  return ally ? 'ally' : null;
}

/**
 * The lane opponent to confirm, or 0 when there is nothing to ask: once every enemy is known, their
 * lanes are still guessed, and a wrong opponent means wrong runes and items.
 */
export function opponentToConfirm(board: Board, select: ChampSelect, confirmed: number): number {
  if (board.blind || board.me < 0) return 0;
  const { enemiesKnown, enemySeats } = progress(board, select);
  if (!enemySeats || enemiesKnown < enemySeats) return 0;
  const opponent = board.enemy[board.me]?.championId ?? 0;
  return opponent === confirmed ? 0 : opponent;
}

/** Bans are suggested until someone has picked: intents, then the ban phase. */
export function beforePicks(select: ChampSelect): boolean {
  if (select.blind || !['PLANNING', 'BAN_PICK'].includes(select.timerPhase)) return false;
  return (
    !select.myTeam.some((seat) => seat.locked && seat.championId > 0) &&
    !select.theirTeam.some((seat) => seat.championId > 0)
  );
}
