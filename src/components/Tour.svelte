<script lang="ts">
  /**
   * The guided tour (PLAN phase 11): dims the screen around one element at a time and explains
   * it. Arrows or the buttons move between steps; Escape closes it.
   */
  import { tick } from 'svelte';
  import { t } from '../lib/i18n.svelte';
  import { motion } from '../lib/motion';
  import { tour } from '../lib/tour.svelte';
  import type { TourStep } from '../lib/tours';

  const PAD = 6;
  const WIDTH = 340;

  /** The steps whose element is on screen, found once the tab is shown. */
  let steps = $state<TourStep[]>([]);
  let rect = $state<DOMRect | null>(null);
  let box = $state<HTMLElement>();

  const target = (s: TourStep | undefined) =>
    s ? document.querySelector<HTMLElement>(`[data-tour="${s.anchor}"]`) : null;

  $effect(() => {
    if (!tour.tab) return;
    const all = tour.steps;
    void tick().then(() => {
      steps = all.filter((s) => target(s));
    });
  });

  const current = $derived(steps[tour.index]);

  // Scroll the element into view, then follow it while the page moves.
  $effect(() => {
    const el = target(current);
    if (!el) {
      rect = null;
      return;
    }
    el.scrollIntoView({ block: 'center', behavior: motion(1) ? 'smooth' : 'auto' });
    let frame = requestAnimationFrame(function follow() {
      rect = el.getBoundingClientRect();
      frame = requestAnimationFrame(follow);
    });
    void tick().then(() => box?.focus());
    return () => cancelAnimationFrame(frame);
  });

  /** Below the element when there is room, else above; inside the window. */
  const place = $derived.by(() => {
    if (!rect) return { left: 0, top: 0 };
    const left = Math.max(12, Math.min(rect.left, window.innerWidth - WIDTH - 12));
    const below = rect.bottom + PAD + 12;
    const top = below + 200 < window.innerHeight ? below : Math.max(12, rect.top - PAD - 212);
    return { left, top };
  });

  function go(delta: number) {
    const next = tour.index + delta;
    if (next >= steps.length) tour.stop();
    else if (next >= 0) tour.index = next;
  }

  function keys(event: KeyboardEvent) {
    if (!tour.tab) return;
    if (event.key === 'Escape') tour.stop();
    else if (event.key === 'ArrowRight') go(1);
    else if (event.key === 'ArrowLeft') go(-1);
    else return;
    event.preventDefault();
  }
</script>

<svelte:window onkeydown={keys} />

{#if tour.tab}
  {#if rect && current}
    <div
      class="spot"
      aria-hidden="true"
      style:left="{rect.left - PAD}px"
      style:top="{rect.top - PAD}px"
      style:width="{rect.width + PAD * 2}px"
      style:height="{rect.height + PAD * 2}px"
    ></div>
  {:else}
    <div class="shade" aria-hidden="true"></div>
  {/if}
  <div
    bind:this={box}
    class="box"
    role="dialog"
    aria-labelledby="tour-title"
    aria-describedby="tour-text"
    tabindex="-1"
    style:left={current ? `${place.left}px` : '50%'}
    style:top={current ? `${place.top}px` : '40%'}
    class:center={!current}
  >
    {#if current}
      <p class="step">{t('help.tour.step', { n: tour.index + 1, total: steps.length })}</p>
      <h3 id="tour-title">{t(current.title)}</h3>
      <p id="tour-text">{t(current.text)}</p>
      <div class="actions">
        <button class="btn small" onclick={() => tour.stop()}>{t('help.tour.close')}</button>
        <span class="grow"></span>
        {#if tour.index > 0}
          <button class="btn small" onclick={() => go(-1)}>{t('help.tour.prev')}</button>
        {/if}
        <button class="btn small primary" onclick={() => go(1)}>
          {t(tour.index + 1 < steps.length ? 'help.tour.next' : 'help.tour.end')}
        </button>
      </div>
    {:else}
      <p id="tour-text">{t('help.tour.nothing')}</p>
      <div class="actions">
        <span class="grow"></span>
        <button class="btn small primary" onclick={() => tour.stop()}>{t('help.tour.end')}</button>
      </div>
    {/if}
  </div>
{/if}

<style>
  .shade,
  .spot {
    position: fixed;
    z-index: 50;
    pointer-events: none;
  }

  .shade {
    inset: 0;
    background: rgb(0 0 0 / 0.6);
  }

  .spot {
    border: 2px solid var(--accent);
    border-radius: var(--radius);
    box-shadow: 0 0 0 9999px rgb(0 0 0 / 0.6);
    transition:
      left 0.2s var(--ease),
      top 0.2s var(--ease),
      width 0.2s var(--ease),
      height 0.2s var(--ease);
  }

  .box {
    position: fixed;
    z-index: 51;
    width: 340px;
    padding: 14px 16px;
    border: 1px solid var(--line);
    border-top: 3px solid var(--accent);
    border-radius: var(--radius);
    background: var(--panel-2);
    box-shadow: 0 12px 32px rgb(0 0 0 / 0.6);
  }

  .box.center {
    transform: translate(-50%, -50%);
  }

  .box:focus {
    outline: none;
  }

  .step {
    margin: 0;
    color: var(--accent);
    font-family: var(--font-display);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  h3 {
    margin: 4px 0 6px;
  }

  #tour-text {
    margin: 0;
    line-height: 1.5;
  }

  .actions {
    display: flex;
    gap: 6px;
    margin-top: 14px;
  }

  .grow {
    flex: 1;
  }

  @media (prefers-reduced-motion: reduce) {
    .spot {
      transition: none;
    }
  }
</style>
