<script lang="ts">
  /** How to turn a guide into a pack with an AI, in the Help tab (PLAN phase 15). */
  import { invoke } from '@tauri-apps/api/core';
  import { onMount } from 'svelte';
  import { helpTarget } from '../lib/help.svelte';
  import { fromBackend, i18n, t } from '../lib/i18n.svelte';
  import { conversionText, exampleFile } from '../lib/importDocs';

  let title: HTMLElement;
  let area = $state<HTMLTextAreaElement>();
  let open = $state(false);
  let message = $state<{ ok: boolean; text: string } | null>(null);
  const text = $derived(conversionText(i18n.lang));

  onMount(() => {
    if (helpTarget.id !== 'import') return;
    helpTarget.id = null;
    title.scrollIntoView({ block: 'start' });
    title.focus({ preventScroll: true });
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      message = { ok: true, text: t('help.import.copied') };
    } catch {
      // The clipboard may be refused: show the text, selected, to copy it by hand.
      open = true;
      message = { ok: false, text: t('help.import.copyByHand') };
      requestAnimationFrame(() => area?.select());
    }
  }

  async function saveExample() {
    const { name, content } = exampleFile(i18n.lang);
    try {
      const path = await invoke<string>('save_pack', { fileName: name, content });
      message = { ok: true, text: t('help.import.exampleSaved', { path }) };
    } catch (error) {
      message = {
        ok: false,
        text: t('help.import.exampleFailed', { error: fromBackend(String(error)) }),
      };
    }
  }
</script>

<section class="card">
  <h2 bind:this={title} tabindex="-1">{t('help.import.title')}</h2>
  <p class="muted">{t('help.import.intro')}</p>
  <ol>
    <li>{t('help.import.step1')}</li>
    <li>{t('help.import.step2')}</li>
    <li>{t('help.import.step3')}</li>
    <li>{t('help.import.step4')}</li>
  </ol>
  <div class="actions">
    <button class="btn primary" onclick={copy}>{t('help.import.copy')}</button>
    <button class="btn" onclick={saveExample}>{t('help.import.saveExample')}</button>
  </div>
  <div role="status">
    {#if message}<p class:error={!message.ok}>{message.text}</p>{/if}
  </div>
  <details bind:open>
    <summary>{t('help.import.show')}</summary>
    <textarea bind:this={area} readonly rows="14" aria-label={t('help.import.show')} value={text}
    ></textarea>
  </details>
  <p class="muted">{t('help.import.authors')}</p>
</section>

<style>
  h2 {
    scroll-margin-top: 104px; /* Below the fixed top bar, on two lines at most. */
  }

  ol {
    display: grid;
    gap: 6px;
    max-width: 80ch;
    margin: 12px 0;
    padding-left: 24px;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  p {
    margin: 10px 0 0;
    overflow-wrap: anywhere;
  }

  .error {
    color: var(--enemy);
  }

  details {
    margin-top: 12px;
  }

  summary {
    cursor: pointer;
  }

  textarea {
    width: 100%;
    margin-top: 8px;
    font-family: monospace;
    font-size: 13px;
  }
</style>
