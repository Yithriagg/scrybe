import { draft } from './draft.svelte';
import { lcu } from './lcuStatus.svelte';
import { userData } from './userData.svelte';

/** Getting started steps (PLAN phase 11), in order. */
export const STEPS = ['client', 'pool', 'champions', 'flash', 'draft'] as const;
export type StepId = (typeof STEPS)[number];

/**
 * Whether a step is done by itself: the client found, a champion in the pool, a champion select
 * seen. The others are done when the user says so.
 */
export function doneByItself(
  step: StepId,
  state: { connected: boolean; poolSize: number; draftSeen: boolean },
): boolean {
  if (step === 'client') return state.connected;
  if (step === 'pool') return state.poolSize > 0;
  if (step === 'draft') return state.draftSeen;
  return false;
}

class OnboardingStore {
  get #state() {
    return userData.data?.settings.onboarding;
  }

  /** Shown when the user has not hidden it and some step is left. */
  get visible(): boolean {
    const state = this.#state;
    return !!state && !state.hidden && STEPS.some((s) => !this.done(s));
  }

  done(step: StepId): boolean {
    return (
      !!this.#state?.done.includes(step) ||
      doneByItself(step, {
        connected: lcu.status.state === 'connected',
        poolSize: userData.data?.pool.length ?? 0,
        draftSeen: draft.live || draft.demo,
      })
    );
  }

  /** Skipped by the user. */
  skipped(step: StepId): boolean {
    return !!this.#state?.skipped?.includes(step);
  }

  get count(): number {
    return STEPS.filter((s) => this.done(s)).length;
  }

  mark(step: StepId) {
    userData.change((d) => {
      const state = (d.settings.onboarding ??= { done: [], hidden: false });
      if (!state.done.includes(step)) state.done.push(step);
    });
  }

  skip(step: StepId) {
    this.mark(step);
    userData.change((d) => {
      const state = d.settings.onboarding!;
      state.skipped = [...(state.skipped ?? []).filter((s) => s !== step), step];
    });
  }

  hide(hidden = true) {
    userData.change((d) => {
      const state = (d.settings.onboarding ??= { done: [], hidden });
      state.hidden = hidden;
    });
  }

  /**
   * Keeps the steps the app saw by itself, so that they stay ticked once the client is closed or
   * the demo left. Only while the checklist is in use.
   */
  remember() {
    const state = this.#state;
    if (!state || state.hidden) return;
    for (const step of STEPS) if (!state.done.includes(step) && this.done(step)) this.mark(step);
  }

  /** Starts again from the first step ("Revoir les premiers pas"). */
  reopen() {
    userData.change((d) => {
      d.settings.onboarding = { done: [], hidden: false };
    });
  }
}

export const onboarding = new OnboardingStore();
