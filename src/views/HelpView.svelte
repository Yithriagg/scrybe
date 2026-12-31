<script lang="ts">
  /**
   * The Help tab (PLAN phase 11): getting started, the guided tours of each screen, and the user
   * guide with a search.
   */
  import GettingStarted from '../components/GettingStarted.svelte';
  import ImportHelp from '../components/ImportHelp.svelte';
  import { t } from '../lib/i18n.svelte';
  import { onboarding } from '../lib/onboarding.svelte';
  import { TABS } from '../lib/tabs';
  import { tour } from '../lib/tour.svelte';
  import { TOURS } from '../lib/tours';
  import { userData } from '../lib/userData.svelte';
  import HelpGuide from './HelpGuide.svelte';

  const toured = TABS.filter((tab) => TOURS[tab.id]);
</script>

<div class="help">
  {#if userData.data}
    {#if userData.data.settings.onboarding && !userData.data.settings.onboarding.hidden}
      <GettingStarted />
    {:else}
      <section class="card">
        <h2>{t('help.start.title')}</h2>
        <p class="muted">{t('help.start.intro')}</p>
        <button class="btn" onclick={() => onboarding.reopen()}>{t('help.start.reopen')}</button>
      </section>
    {/if}

    <section class="card">
      <h2>{t('help.tours.title')}</h2>
      <p class="muted">{t('help.tours.intro')}</p>
      <div class="tours">
        {#each toured as tab (tab.id)}
          <button class="btn" onclick={() => tour.start(tab.id)}>{t(tab.label)}</button>
        {/each}
      </div>
    </section>
  {/if}

  <ImportHelp />

  <HelpGuide />
</div>

<style>
  .help {
    display: grid;
    gap: 16px;
  }

  .tours {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
  }
</style>
