import { describe, expect, it } from 'vitest';
import { nextStage, type Stage } from './stage';

/** Stages after champion select, phase by phase (null: client closed). */
const follow = (phases: (string | null)[], from: Stage = 'select') => {
  let stage = from;
  return phases.map((phase) => (stage = nextStage(stage, false, phase)));
};

describe('nextStage', () => {
  it('follows a normal game to its end and back to the lobby', () => {
    expect(
      follow(['GameStart', 'InProgress', 'WaitingForStats', 'PreEndOfGame', 'EndOfGame', 'Lobby']),
    ).toEqual(['game', 'game', 'over', 'over', 'over', 'over']);
  });

  it('ends a game whose end screens were skipped or missed', () => {
    expect(follow(['InProgress', 'None'])).toEqual(['game', 'over']);
    expect(follow(['InProgress', 'Matchmaking'])).toEqual(['game', 'over']);
  });

  it('ends a custom game the user quits (order seen with the real client)', () => {
    const phases = ['GameStart', 'InProgress', 'WaitingForStats', 'TerminatedInError', 'None'];
    expect(follow([...phases, 'TerminatedInError', 'None', 'Lobby']).slice(2)).toEqual(
      Array(6).fill('over'),
    );
  });

  it('tells a cancelled champion select from a finished game', () => {
    expect(follow(['Matchmaking', 'ReadyCheck'])).toEqual(['cancelled', 'cancelled']);
    expect(follow(['Lobby'])).toEqual(['cancelled']);
  });

  it('waits while the client is closed or restarting', () => {
    expect(follow(['InProgress', null, 'Reconnect', 'InProgress', null, 'EndOfGame'])).toEqual([
      'game',
      'game',
      'game',
      'game',
      'game',
      'over',
    ]);
    expect(follow([null, 'InProgress'])).toEqual(['select', 'game']);
  });

  it('keeps the stage for the phase still being ChampSelect or unknown', () => {
    expect(follow(['ChampSelect', 'SomethingNew'])).toEqual(['select', 'select']);
  });

  it('starts again with each champion select', () => {
    expect(nextStage('over', true, 'ChampSelect')).toBe('select');
  });
});
