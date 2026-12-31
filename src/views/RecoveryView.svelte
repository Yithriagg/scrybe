<script lang="ts">
  /**
   * Shown in place of a screen that cannot work (PLAN phase 14): the data file cannot be read, or
   * the interface failed. Never the welcome screen, which would replace the data.
   */
  import Backups from '../components/Backups.svelte';
  import { t } from '../lib/i18n.svelte';
  import { userData } from '../lib/userData.svelte';

  let { failure, retry }: { failure?: unknown; retry?: () => void } = $props();
</script>

<section class="card">
  <h2>{t(failure ? 'settings.recovery.screenTitle' : 'settings.recovery.title')}</h2>
  <p>{t(failure ? 'settings.recovery.screenText' : 'settings.recovery.text')}</p>
  {#if failure}
    <p class="muted">{String(failure)}</p>
    <button class="btn" onclick={retry}>{t('settings.recovery.retry')}</button>
  {/if}
  <h3>{t('settings.recovery.backups')}</h3>
  <Backups />
  {#if !failure}
    <h3>{t('settings.recovery.otherwise')}</h3>
    <p class="muted">{t('settings.recovery.startOverText')}</p>
    <button class="btn" onclick={() => (userData.unreadable = false)}>
      {t('settings.data.startOver')}
    </button>
  {/if}
</section>

<style>
  p,
  h3 {
    margin: 10px 0 0;
    overflow-wrap: anywhere;
  }

  h3 {
    margin-top: 20px;
  }

  button {
    margin-top: 12px;
  }
</style>
