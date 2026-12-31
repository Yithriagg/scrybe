import { describe, expect, it } from 'vitest';
import {
  beforePicks,
  buildBoard,
  guessLanes,
  movingLane,
  opponentToConfirm,
  progress,
  swapLanes,
  swapSupposed,
  unavailable,
  type ChampSelect,
  type Seat,
} from './draft';

// Champion ids → usual lanes, as in champions-base.json.
const LANES: Record<number, string[]> = {
  83: ['top'], // Yorick
  64: ['jungle', 'top'], // Lee Sin
  103: ['mid'], // Ahri
  222: ['bot'], // Jinx
  89: ['support'], // Leona
  122: ['top'], // Darius
  254: ['jungle'], // Vi
  61: ['mid'], // Orianna
  51: ['bot'], // Caitlyn
  117: ['support', 'mid'], // Lulu
  104: ['jungle', 'top'], // Graves
  14: ['top', 'support'], // Sion
};
const lanesOf = (id: number) => LANES[id] ?? [];
const none = { ally: {}, enemy: {} };

function seat(cellId: number, championId = 0, extra: Partial<Seat> = {}): Seat {
  return {
    cellId,
    championId,
    locked: championId > 0,
    intentId: 0,
    position: null,
    spell1Id: 0,
    spell2Id: 0,
    ...extra,
  };
}

function select(myTeam: Seat[], theirTeam: Seat[], localCellId = 0, blind = false): ChampSelect {
  return {
    localCellId,
    myTeam,
    theirTeam,
    myBans: [],
    theirBans: [],
    timerPhase: 'BAN_PICK',
    timeLeftMs: 30000,
    isCustomGame: false,
    queueId: 400,
    blind,
  };
}

const ids = (column: ReturnType<typeof buildBoard>['ally']) =>
  column.map((slot) => slot?.championId ?? null);

describe('guessLanes', () => {
  it('puts a standard team on its usual lanes, whatever the pick order', () => {
    expect(guessLanes([LANES[51]!, LANES[117]!, LANES[122]!, LANES[61]!, LANES[254]!])).toEqual([
      3, 4, 0, 2, 1,
    ]);
  });

  it('works with fewer than 5 champions and uses second lanes when needed', () => {
    // Graves and Lee Sin both want jungle: one goes top (ties: first found).
    expect(guessLanes([LANES[104]!, LANES[64]!])).toEqual([0, 1]);
    expect(guessLanes([])).toEqual([]);
  });

  it('only uses the free lanes', () => {
    expect(guessLanes([LANES[122]!], [1, 2, 3])).toHaveLength(1);
    expect([1, 2, 3]).toContain(guessLanes([LANES[122]!], [1, 2, 3])[0]);
  });
});

describe('buildBoard', () => {
  it('uses the client positions for allies and guesses enemies', () => {
    const board = buildBoard(
      select(
        [
          seat(0, 83, { position: 'top', locked: false }),
          seat(1, 64, { position: 'jungle' }),
          seat(2, 103, { position: 'middle' }),
          seat(3, 0, { position: 'bottom', intentId: 222 }),
          seat(4, 0, { position: 'utility' }),
        ],
        [seat(5, 51), seat(6, 0), seat(7, 122), seat(8, 254), seat(9, 0)],
      ),
      lanesOf,
      none,
    );
    expect(board.allyFromClient).toBe(true);
    expect(ids(board.ally)).toEqual([83, 64, 103, 222, 0]);
    expect(board.ally[0]).toMatchObject({ isMe: true, state: 'hover' });
    expect(board.ally[3]?.state).toBe('intent');
    expect(board.me).toBe(0);
    expect(ids(board.enemy)).toEqual([122, 254, null, 51, null]);
  });

  it('guesses allies too in blind or custom games', () => {
    const board = buildBoard(select([seat(0, 222), seat(1, 0), seat(2, 83)], [], 2), lanesOf, none);
    expect(board.allyFromClient).toBe(false);
    expect(ids(board.ally)).toEqual([83, 0, null, 222, null]);
    expect(board.me).toBe(0);
  });

  it('reads the real custom game: one player, top', () => {
    const board = buildBoard(select([seat(0, 45, { position: 'top' })], [seat(1)]), lanesOf, none);
    expect(board.me).toBe(0);
    expect(ids(board.enemy)).toEqual([null, null, null, null, null]);
  });

  it('keeps hand-fixed lanes, and still guesses later picks', () => {
    const allies = [seat(0, 83, { position: 'top' })];
    let board = buildBoard(select(allies, [seat(5, 122), seat(6, 14)]), lanesOf, none);
    expect(ids(board.enemy)).toEqual([122, null, null, null, 14]);
    // The user says Sion is top and Darius is support.
    const enemy = swapLanes(board.enemy, 0, 4);
    board = buildBoard(select(allies, [seat(5, 122), seat(6, 14)]), lanesOf, { ally: {}, enemy });
    expect(ids(board.enemy)).toEqual([14, null, null, null, 122]);
    // Vi locks later: she is guessed among the free lanes, the fixed ones do not move.
    board = buildBoard(select(allies, [seat(5, 122), seat(6, 14), seat(7, 254)]), lanesOf, {
      ally: {},
      enemy,
    });
    expect(ids(board.enemy)).toEqual([14, 254, null, null, 122]);
  });

  it('swaps a champion with an empty lane', () => {
    const board = buildBoard(select([], [seat(5, 122)]), lanesOf, none);
    const enemy = swapLanes(board.enemy, 0, 2);
    expect(ids(buildBoard(select([], [seat(5, 122)]), lanesOf, { ally: {}, enemy }).enemy)).toEqual(
      [null, null, 122, null, null],
    );
  });

  it('shows the enemies supposed by hand in blind pick, and only there', () => {
    const allies = [seat(0, 83, { position: 'top' })];
    const hidden = [seat(5), seat(6)];
    const blind = buildBoard(select(allies, hidden, 0, true), lanesOf, none, { 0: 122, 3: 51 });
    expect(blind.blind).toBe(true);
    expect(ids(blind.enemy)).toEqual([122, null, null, 51, null]);
    expect(blind.enemy[0]?.state).toBe('supposed');
    // Outside blind pick a supposed enemy is ignored: the real picks are coming.
    const draft = buildBoard(select(allies, hidden), lanesOf, none, { 0: 122 });
    expect(ids(draft.enemy)).toEqual([null, null, null, null, null]);
  });

  it('swaps supposed enemies, empty lanes included', () => {
    expect(swapSupposed({ 0: 122, 3: 51 }, 0, 3)).toEqual({ 0: 51, 3: 122 });
    expect(swapSupposed({ 0: 122 }, 0, 2)).toEqual({ 2: 122 });
  });
});

describe('progress', () => {
  it('says what is still missing', () => {
    const allies = [
      seat(0, 83, { position: 'top' }),
      seat(1, 0, { intentId: 64, position: 'jungle' }),
    ];
    const s = select(allies, [seat(5, 122), seat(6)]);
    const p = progress(buildBoard(s, lanesOf, none), s);
    expect(p).toEqual({
      meLocked: true,
      alliesLocked: 1,
      allySeats: 2,
      enemiesKnown: 1,
      enemySeats: 2,
      complete: false,
    });
  });

  it('is complete once everyone is locked, and never counts supposed enemies', () => {
    const s = select([seat(0, 83, { position: 'top' })], [seat(5, 122)]);
    expect(progress(buildBoard(s, lanesOf, none), s).complete).toBe(true);
    const blind = select([seat(0, 83)], [seat(5)], 0, true);
    const p = progress(buildBoard(blind, lanesOf, none, { 0: 122 }), blind);
    expect([p.enemiesKnown, p.complete]).toEqual([0, false]);
  });
});

describe('moving a slot', () => {
  const slot = (cellId: number, championId = 1) =>
    ({ cellId, championId, state: 'locked', isMe: false }) as const;

  it('follows the champion when its lane is guessed again during the move', () => {
    const moving = { lane: 0, cellId: 5 };
    expect(movingLane([slot(5), slot(6), null, null, null], moving)).toBe(0);
    expect(movingLane([slot(7), slot(6), slot(5), null, null], moving)).toBe(2);
    expect(movingLane([slot(7), slot(6), null, null, null], moving)).toBe(-1);
  });

  it('keeps an empty lane until a champion takes it', () => {
    const moving = { lane: 2, cellId: null };
    expect(movingLane([slot(5), null, null, null, null], moving)).toBe(2);
    expect(movingLane([slot(5), null, slot(6), null, null], moving)).toBe(-1);
  });
});

describe('unavailable champions', () => {
  const seat = (cellId: number, championId: number, locked = true): Seat => ({
    cellId,
    championId,
    locked,
    intentId: 0,
    position: null,
    spell1Id: 0,
    spell2Id: 0,
  });
  const select: ChampSelect = {
    localCellId: 0,
    myTeam: [seat(0, 83), seat(1, 64), seat(2, 103, false)],
    theirTeam: [seat(5, 122), seat(6, 0)],
    myBans: [39],
    theirBans: [92, 0],
    timerPhase: 'BAN_PICK',
    timeLeftMs: 0,
    isCustomGame: false,
    queueId: 400,
    blind: false,
  };

  it('tells bans, enemy picks and locked allies', () => {
    expect(unavailable(39, select)).toBe('banned');
    expect(unavailable(92, select)).toBe('banned');
    expect(unavailable(122, select)).toBe('enemy');
    expect(unavailable(64, select)).toBe('ally');
  });

  it('leaves the user’s own pick, hovered champions and the others available', () => {
    expect(unavailable(83, select)).toBeNull();
    expect(unavailable(103, select)).toBeNull();
    expect(unavailable(75, select)).toBeNull();
    expect(unavailable(0, select)).toBeNull();
  });

  it('asks to confirm the lane opponent once every enemy is known', () => {
    const none = { ally: {}, enemy: {} };
    const lanesOf = (id: number) => LANES[id] ?? [];
    const mine = { ...select, myTeam: [{ ...seat(0, 83), position: 'top' }] };
    const partial = buildBoard(mine, lanesOf, none);
    expect(opponentToConfirm(partial, mine, 0)).toBe(0);
    const full = { ...mine, theirTeam: [seat(5, 122), seat(6, 254)] };
    const board = buildBoard(full, lanesOf, none);
    expect(opponentToConfirm(board, full, 0)).toBe(122);
    expect(opponentToConfirm(board, full, 122)).toBe(0);
    expect(opponentToConfirm({ ...board, blind: true }, full, 0)).toBe(0);
    expect(opponentToConfirm({ ...board, me: -1 }, full, 0)).toBe(0);
  });
  it('suggests bans until someone has picked', () => {
    const none = { ...select, myTeam: [seat(0, 83, false)], theirTeam: [seat(5, 0)] };
    expect(beforePicks(none)).toBe(true);
    expect(beforePicks({ ...none, timerPhase: 'PLANNING' })).toBe(true);
    expect(beforePicks({ ...none, blind: true })).toBe(false);
    expect(beforePicks({ ...none, timerPhase: 'FINALIZATION' })).toBe(false);
    expect(beforePicks({ ...none, theirTeam: [seat(5, 122)] })).toBe(false);
    expect(beforePicks({ ...none, myTeam: [seat(0, 83)] })).toBe(false);
  });
});
