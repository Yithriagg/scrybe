import { t, type MessageKey } from './i18n.svelte';

/** Mirrors `LcuStatus` in src-tauri/src/lcu/mod.rs. */
export type LcuStatus =
  | { state: 'closed' }
  | { state: 'connecting' }
  | { state: 'connected'; phase: string }
  | { state: 'error' };

const PHASES: Record<string, MessageKey> = {
  None: 'common.phase.None',
  Lobby: 'common.phase.Lobby',
  Matchmaking: 'common.phase.Matchmaking',
  CheckedIntoTournament: 'common.phase.CheckedIntoTournament',
  ReadyCheck: 'common.phase.ReadyCheck',
  ChampSelect: 'common.phase.ChampSelect',
  GameStart: 'common.phase.GameStart',
  FailedToLaunch: 'common.phase.FailedToLaunch',
  InProgress: 'common.phase.InProgress',
  Reconnect: 'common.phase.Reconnect',
  WaitingForStats: 'common.phase.WaitingForStats',
  PreEndOfGame: 'common.phase.PreEndOfGame',
  EndOfGame: 'common.phase.EndOfGame',
  TerminatedInError: 'common.phase.TerminatedInError',
};

export function statusLabel(status: LcuStatus): string {
  switch (status.state) {
    case 'closed':
      return t('common.status.closed');
    case 'connecting':
      return t('common.status.connecting');
    case 'connected':
      // A phase added by a patch is shown as is.
      return t('common.status.connected', {
        phase: status.phase in PHASES ? t(PHASES[status.phase]!) : status.phase,
      });
    case 'error':
      return t('common.status.error');
  }
}
