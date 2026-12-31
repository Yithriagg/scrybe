import { describe, expect, it } from 'vitest';
import { statusLabel } from './lcu';

describe('statusLabel', () => {
  it('describes the connection in French', () => {
    expect(statusLabel({ state: 'closed' })).toBe('Client fermé');
    expect(statusLabel({ state: 'connected', phase: 'ChampSelect' })).toBe(
      'Client connecté · sélection des champions',
    );
  });

  it('shows unknown phases as is', () => {
    expect(statusLabel({ state: 'connected', phase: 'NewPhase' })).toBe(
      'Client connecté · NewPhase',
    );
  });
});
