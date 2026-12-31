/**
 * Durations for Svelte transitions (PLAN phase 9). Svelte animates with the Web Animations API,
 * which the CSS "reduce motion" rule does not reach: with the Windows setting on, every
 * transition is instant.
 */
const reduced =
  typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;

export function motion(ms: number): number {
  return reduced?.matches ? 0 : ms;
}
