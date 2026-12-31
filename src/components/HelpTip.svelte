<script lang="ts">
  /**
   * A "?" next to a concept that needs explaining (PLAN phase 11). The explanation opens on click
   * or Enter, and closes with Escape, a click elsewhere or the button again.
   */
  import { t } from '../lib/i18n.svelte';

  let { text, label }: { text: string; label?: string } = $props();

  const id = `tip-${Math.random().toString(36).slice(2, 9)}`;
  let open = $state(false);
  let button = $state<HTMLButtonElement>();
  let place = $state({ left: 0, top: 0 });

  const WIDTH = 300;

  function toggle() {
    open = !open;
    if (open && button) {
      const r = button.getBoundingClientRect();
      place = {
        left: Math.max(8, Math.min(r.left - 12, window.innerWidth - WIDTH - 8)),
        top: r.bottom + 6,
      };
    }
  }

  function outside(event: MouseEvent) {
    if (open && !button?.parentElement?.contains(event.target as Node)) open = false;
  }
</script>

<svelte:window
  onclick={outside}
  onkeydown={(e) => {
    if (open && e.key === 'Escape') {
      open = false;
      button?.focus();
    }
  }}
  onscroll={() => (open = false)}
/>

<span class="tip">
  <button
    bind:this={button}
    type="button"
    class="q"
    aria-expanded={open}
    aria-controls={id}
    aria-label={open ? t('help.tip.close') : (label ?? t('help.tip.label'))}
    onclick={toggle}
  >
    ?
  </button>
  {#if open}
    <span {id} class="bubble" role="note" style:left="{place.left}px" style:top="{place.top}px">
      {text}
    </span>
  {/if}
</span>

<style>
  .tip {
    display: inline-block;
    vertical-align: middle;
  }

  .q {
    width: 18px;
    height: 18px;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 50%;
    background: transparent;
    color: var(--muted);
    font: 700 11px/1 var(--font);
    text-transform: none;
    letter-spacing: 0;
    cursor: pointer;
  }

  .q:hover,
  .q[aria-expanded='true'] {
    border-color: var(--accent);
    color: var(--accent);
  }

  .bubble {
    position: fixed;
    z-index: 40;
    width: 300px;
    padding: 10px 12px;
    border: 1px solid var(--line);
    border-top: 2px solid var(--accent);
    border-radius: var(--radius);
    background: var(--panel-2);
    color: var(--ink);
    font-family: var(--font);
    font-size: 14px;
    font-weight: 400;
    line-height: 1.45;
    letter-spacing: 0;
    text-transform: none;
    text-align: left;
    white-space: normal;
    box-shadow: 0 8px 24px rgb(0 0 0 / 0.5);
  }
</style>
