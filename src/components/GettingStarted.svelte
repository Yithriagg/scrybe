<script lang="ts">
  /**
   * The getting started checklist (PLAN phase 11): from a fresh install to a first
   * recommendation. Each step is done by itself or by the user, and can be skipped.
   */
  import { draft } from '../lib/draft.svelte';
  import { t, type MessageKey } from '../lib/i18n.svelte';
  import { statusLabel } from '../lib/lcu';
  import { lcu } from '../lib/lcuStatus.svelte';
  import { onboarding, STEPS, type StepId } from '../lib/onboarding.svelte';
  import { tour } from '../lib/tour.svelte';
  import { userData } from '../lib/userData.svelte';

  /** `hideable`: shown on the draft tab, with a button to hide it. */
  let { hideable = false }: { hideable?: boolean } = $props();

  const key = (step: StepId, part: 'title' | 'text') => `help.start.${step}.${part}` as MessageKey;
  /** The first step left: the one shown open. */
  const next = $derived(STEPS.find((s) => !onboarding.done(s)));

  function setFlash(value: 'D' | 'F') {
    userData.change((d) => {
      d.settings.flashKey = value;
    });
    onboarding.mark('flash');
  }

  function demo() {
    draft.startDemo();
    location.hash = 'draft';
  }

  function open(tab: string, step: StepId) {
    if (step === 'champions') onboarding.mark(step);
    location.hash = tab;
  }
</script>

<section class="card start" aria-labelledby="start-title">
  <div class="head">
    <h2 id="start-title">{t('help.start.title')}</h2>
    <span class="count">
      {t('help.start.progress', { done: onboarding.count, total: STEPS.length })}
    </span>
    <span class="grow"></span>
    <button class="btn small" onclick={() => tour.start('draft')}>{t('help.start.tour')}</button>
    {#if hideable}
      <button class="btn small" onclick={() => onboarding.hide()}>{t('help.start.hide')}</button>
    {/if}
  </div>
  <p class="muted">{next ? t('help.start.intro') : t('help.start.finished')}</p>
  <div class="bar" aria-hidden="true">
    <span style:width="{(onboarding.count / STEPS.length) * 100}%"></span>
  </div>

  <ol>
    {#each STEPS as step, i (step)}
      {@const done = onboarding.done(step)}
      <li class:done class:open={step === next}>
        <span class="mark" aria-hidden="true">{done ? '✓' : i + 1}</span>
        <div class="body">
          <h3>
            {t(key(step, 'title'))}
            {#if done && onboarding.skipped(step)}
              <span class="muted small">· {t('help.start.skipped')}</span>
            {/if}
          </h3>
          {#if step === next}
            <p class="muted">{t(key(step, 'text'))}</p>
            {#if step === 'client'}
              <p class="small">
                {t('help.start.client.now', { status: statusLabel(lcu.status) })}
              </p>
            {/if}
            <div class="actions">
              {#if step === 'pool'}
                <button class="btn small primary" onclick={() => open('pool', step)}>
                  {t('help.start.pool.open')}
                </button>
              {:else if step === 'champions'}
                <button class="btn small primary" onclick={() => open('champions', step)}>
                  {t('help.start.champions.open')}
                </button>
                <button class="btn small" onclick={() => onboarding.mark(step)}>
                  {t('help.start.done')}
                </button>
              {:else if step === 'flash'}
                <fieldset>
                  <legend class="sr-only">{t('help.start.flash.title')}</legend>
                  {#each ['D', 'F'] as const as value (value)}
                    <button
                      class="btn small"
                      class:primary={userData.data?.settings.flashKey === value}
                      aria-pressed={userData.data?.settings.flashKey === value}
                      onclick={() => setFlash(value)}
                    >
                      {value}
                    </button>
                  {/each}
                </fieldset>
              {:else if step === 'draft'}
                <button class="btn small primary" onclick={demo}>
                  {t('help.start.draft.demo')}
                </button>
              {/if}
              {#if step !== 'flash'}
                <button class="btn small ghost" onclick={() => onboarding.skip(step)}>
                  {t('help.start.skip')}
                </button>
              {/if}
            </div>
          {:else if step === 'client' && done}
            <p class="muted small">{t('help.start.client.ok')}</p>
          {/if}
        </div>
      </li>
    {/each}
  </ol>
</section>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: baseline;
  }

  .count {
    color: var(--accent);
    font-family: var(--font-display);
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .grow {
    flex: 1;
  }

  .bar {
    height: 4px;
    margin: 10px 0 4px;
    border-radius: 2px;
    background: var(--panel-3);
    overflow: hidden;
  }

  .bar span {
    display: block;
    height: 100%;
    background: var(--accent);
    transition: width 0.3s var(--ease);
  }

  ol {
    display: grid;
    gap: 4px;
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    gap: 12px;
    padding: 8px 10px;
    border-left: 2px solid transparent;
    border-radius: var(--radius);
  }

  li.open {
    border-left-color: var(--accent);
    background: var(--panel-2);
  }

  .mark {
    flex: none;
    display: grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border: 1px solid var(--line);
    border-radius: 50%;
    color: var(--muted);
    font-family: var(--font-display);
    font-weight: 700;
  }

  li.done .mark {
    border-color: var(--accent);
    background: var(--accent);
    color: var(--accent-ink);
  }

  li.done h3 {
    color: var(--muted);
  }

  h3 {
    margin: 2px 0 0;
    font-size: 17px;
  }

  .body p {
    margin: 6px 0 0;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 10px;
  }

  fieldset {
    display: flex;
    gap: 6px;
    margin: 0;
    padding: 0;
    border: 0;
  }

  .small {
    font-size: 13px;
  }

  @media (prefers-reduced-motion: reduce) {
    .bar span {
      transition: none;
    }
  }
</style>
