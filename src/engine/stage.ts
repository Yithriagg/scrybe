/**
 * Where the draft on screen stands (PLAN phase 14), from the client's gameflow phase. The last
 * draft stays on screen once champion select is over: this says whether its game is still running,
 * finished, or never started.
 */
export type Stage = 'select' | 'game' | 'over' | 'cancelled';

const PLAYING = ['GameStart', 'InProgress', 'Reconnect'];
const FINISHED = ['WaitingForStats', 'PreEndOfGame', 'EndOfGame', 'TerminatedInError'];
const OUT = ['None', 'Lobby', 'Matchmaking', 'ReadyCheck', 'CheckedIntoTournament'];

/**
 * The stage after a phase. `phase` is null while the client is closed or not read yet: the client
 * may be restarting in the middle of a game, so nothing is concluded from it.
 */
export function nextStage(stage: Stage, live: boolean, phase: string | null): Stage {
  if (live) return 'select';
  if (phase === null) return stage;
  if (PLAYING.includes(phase)) return 'game';
  if (FINISHED.includes(phase)) return stage === 'cancelled' ? stage : 'over';
  // Back in the client: a custom or practice game may skip the end of game screens.
  if (OUT.includes(phase)) {
    if (stage === 'game') return 'over';
    if (stage === 'select') return 'cancelled';
  }
  return stage;
}
