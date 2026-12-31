import { describe, expect, it } from 'vitest';
import { demoSelect } from './demo';

const KEYS: Record<string, number> = { Yorick: 83, Gnar: 150, Ahri: 103 };
const LANES: Record<string, string[]> = { Yorick: ['top'], Gnar: ['top'], Ahri: ['mid'] };
const select = (pool: Parameters<typeof demoSelect>[0]) =>
  demoSelect(
    pool,
    (c) => KEYS[c],
    (c) => LANES[c] ?? [],
  );

describe('demoSelect', () => {
  it('puts the main of the pool on its lane, hovered', () => {
    const s = select([
      { champ: 'Gnar', lvl: 'dep' },
      { champ: 'Yorick', lvl: 'main' },
    ]);
    const me = s.myTeam.find((seat) => seat.cellId === s.localCellId)!;
    expect(me).toMatchObject({ championId: 83, position: 'top', locked: false });
  });

  it('moves the ally who had the lane, and keeps one champion per draft', () => {
    const s = select([{ champ: 'Ahri', lvl: 'main' }]);
    const me = s.myTeam[0]!;
    expect(me).toMatchObject({ championId: 103, position: 'middle' });
    expect(s.myTeam.filter((seat) => seat.position === 'middle')).toHaveLength(1);
    expect(s.myTeam.filter((seat) => seat.championId === 103)).toHaveLength(1);
    expect(new Set(s.myTeam.map((seat) => seat.position)).size).toBe(5);
  });

  it('keeps the recorded draft with an empty pool', () => {
    const s = select([]);
    expect(s.myTeam[0]).toMatchObject({ championId: 83, position: 'top' });
    expect(s.blind).toBe(false);
  });
});
