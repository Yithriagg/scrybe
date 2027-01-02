<script lang="ts">
  /** Reminder to export a copy of the data, and the result of that export. Never during a draft. */
  import { dataCopy } from '../lib/dataCopy.svelte';
  import { draft } from '../lib/draft.svelte';
  import { i18n, t } from '../lib/i18n.svelte';
  import { userData } from '../lib/userData.svelte';

  /** Exported from here: the result replaces the question. */
  let asked = $state(false);

  const last = $derived(userData.data?.settings.copy?.last);

  async function save() {
    asked = true;
    await dataCopy.export();
  }
</script>

{#if (dataCopy.due || (asked && dataCopy.message)) && !draft.live}
  <section class="banner" role="status">
    <p>
      {#if dataCopy.due}
        <strong>{t('settings.copy.title')}</strong>
        {last
          ? t('settings.copy.old', { date: new Date(last).toLocaleDateString(i18n.locale) })
          : t('settings.copy.none')}
      {/if}
      {#if asked && dataCopy.message}
        <span class:error={!dataCopy.message.ok}>{dataCopy.message.text}</span>
      {/if}
    </p>
    <div class="row">
      {#if dataCopy.due}
        <button class="btn small primary" onclick={save}>{t('settings.data.export')}</button>
        <button class="btn small" onclick={() => dataCopy.later()}>
          {t('settings.copy.later')}
        </button>
        <button class="btn small" onclick={() => dataCopy.never()}>
          {t('settings.copy.never')}
        </button>
      {:else}
        <button class="btn small" onclick={() => (asked = false)}>
          {t('settings.patchBanner.hide')}
        </button>
      {/if}
    </div>
  </section>
{/if}

<style>
  .banner {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 16px;
    align-items: center;
    margin: 0 0 16px;
    padding: 12px 16px;
    border: 1px solid var(--line);
    border-left: 4px solid var(--accent);
    border-radius: var(--radius);
    background: var(--panel);
    font-size: 14px;
  }

  p {
    flex: 1 1 320px;
    margin: 0;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .error {
    color: var(--enemy);
  }
</style>
