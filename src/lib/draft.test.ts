import { beforeAll, expect, it, vi } from 'vitest';
import type { ChampSelect, Seat } from '../engine/draft';

let emit: (select: ChampSelect | null) => void = () => {};
vi.mock('@tauri-apps/api/event', () => ({
  listen: async (_: string, handler: (event: { payload: ChampSelect | null }) => void) => {
    emit = (payload) => handler({ payload });
  },
}));
vi.mock('@tauri-apps/api/core', () => ({
  invoke: async (command: string) =>
    command === 'apply_to_client'
      ? {
          runes: { status: 'done', message: 'backend.push.runesDone' },
          itemSet: null,
          spells: { status: 'error', message: 'backend.reason.refused' },
        }
      : null,
  convertFileSrc: (path: string) => path,
}));
const { draft } = await import('./draft.svelte');
const { push } = await import('./push.svelte');

const seat = (cellId: number, championId: number, position: string | null = null): Seat => ({
  cellId,
  championId,
  locked: true,
  intentId: 0,
  position,
  spell1Id: 0,
  spell2Id: 0,
});
const select: ChampSelect = {
  localCellId: 0,
  myTeam: [seat(0, 83, 'top')],
  theirTeam: [seat(5, 122), seat(6, 254)],
  myBans: [],
  theirBans: [],
  timerPhase: 'FINALIZATION',
  timeLeftMs: 0,
  isCustomGame: false,
  queueId: 400,
  blind: false,
};

beforeAll(async () => {
  await draft.start();
});

it('asks about the lane opponent until it is confirmed or set by hand', () => {
  emit(select);
  expect(draft.toConfirm).toBe(122);
  draft.confirmed = draft.toConfirm;
  expect(draft.toConfirm).toBe(0);
  draft.reset('enemy');
  expect(draft.toConfirm).toBe(122);
  draft.swap('enemy', 1, 0);
  expect(draft.board?.enemy[0]?.championId).toBe(254);
  expect(draft.toConfirm).toBe(0);
});

it('remembers only what was really sent, until the next champion select', async () => {
  const runes = { primaryStyleId: 1, subStyleId: 2, selectedPerkIds: [] };
  await push.send({ runes, spells: { spell1Id: 4, spell2Id: 14 } });
  expect(draft.sent).toEqual({ runes: JSON.stringify(runes) });
  expect(push.lines).toHaveLength(2);

  await push.send({ runes: { ...runes, selectedPerkIds: [1, 0, 0] } });
  expect(push.lines.map((line) => [line.ok, !!line.warn])).toEqual([
    [true, false],
    [true, true],
    [false, false],
  ]);

  emit(select); // Same champion select: nothing is forgotten.
  expect(push.lines).toHaveLength(3);

  emit(null);
  expect(draft.toConfirm).toBe(0);
  expect(push.lines).toHaveLength(3);

  emit(select);
  expect(draft.sent).toEqual({});
  expect(push.lines).toEqual([]);
  expect(draft.toConfirm).toBe(122);
});
