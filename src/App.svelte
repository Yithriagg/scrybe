<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { onboarding } from './lib/onboarding.svelte';
  import { invoke } from '@tauri-apps/api/core';
  import { i18n, pickLang, t } from './lib/i18n.svelte';
  import { TABS, tabFromHash, tabFromShortcut } from './lib/tabs';
  import { draft } from './lib/draft.svelte';
  import { gameData } from './lib/gameData.svelte';
  import { lcu } from './lib/lcuStatus.svelte';
  import { dataCopy } from './lib/dataCopy.svelte';
  import { news } from './lib/news.svelte';
  import { patch } from './lib/patch.svelte';
  import { userData } from './lib/userData.svelte';
  import DraftView from './views/DraftView.svelte';
  import ChampionsView from './views/ChampionsView.svelte';
  import EmptyView from './views/EmptyView.svelte';
  import CopyBanner from './views/CopyBanner.svelte';
  import News from './views/News.svelte';
  import PatchBanner from './views/PatchBanner.svelte';
  import ImportView from './views/ImportView.svelte';
  import PoolView from './views/PoolView.svelte';
  import RulesView from './views/RulesView.svelte';
  import SetsView from './views/SetsView.svelte';
  import RecoveryView from './views/RecoveryView.svelte';
  import SettingsView from './views/SettingsView.svelte';
  import StatusBadge from './views/StatusBadge.svelte';
  import HelpView from './views/HelpView.svelte';
  import Tour from './components/Tour.svelte';
  import { tour } from './lib/tour.svelte';
  import { TOURS } from './lib/tours';

  let current = $state(tabFromHash(location.hash));

  /** The League client's language, once it has been read (`fr_FR`…). */
  let clientLocale = $state<string | null>(null);

  // The interface language (PLAN phase 10): the user's choice, else the client's, else Windows'.
  $effect(() => {
    i18n.lang = userData.data?.settings.lang ?? pickLang(clientLocale, navigator.language);
  });

  // Asked again at each connection: the client may have been restarted in another language.
  $effect(() => {
    if (lcu.status.state !== 'connected' || userData.data?.settings.lang) return;
    void invoke<string | null>('client_locale')
      .then((locale) => (clientLocale = locale))
      .catch(() => {});
  });

  // Getting started (PLAN phase 11): a client found or a draft seen stays ticked.
  $effect(() => {
    void [lcu.status.state, draft.live, draft.demo, userData.data?.pool.length];
    untrack(() => onboarding.remember());
  });

  // After champion select: game running, finished or cancelled (PLAN phase 14).
  $effect(() => {
    void draft.live;
    const status = lcu.status;
    untrack(() => draft.follow(status));
  });

  // Once per patch, when both the game data and the user's data are there (PLAN phase 6).
  $effect(() => {
    void [gameData.snapshot, userData.data?.gameVersion];
    void patch.check();
  });

  // Once the data is there (or known to be missing): news of an update, reminder to make a copy.
  const hasData = $derived(userData.loaded && !!userData.data);
  $effect(() => {
    void [userData.loaded, hasData];
    untrack(() => {
      void news.check();
      dataCopy.check();
    });
  });

  /** Ctrl + 1 to 7 open the tabs, unless a dialog or the tour is open. */
  function shortcut(event: KeyboardEvent) {
    const tab = tabFromShortcut(event);
    if (!tab || tour.tab || document.querySelector('dialog[open]')) return;
    event.preventDefault();
    location.hash = tab;
  }

  onMount(() => {
    void lcu.start();
    void gameData.start();
    void draft.start();
    void userData.start();
  });
</script>

<svelte:window onhashchange={() => (current = tabFromHash(location.hash))} onkeydown={shortcut} />

<a class="skip" href="#contenu">{t('common.app.skip')}</a>

<header>
  <div class="inner">
    <div class="brand">
      <h1 aria-label="Scrybe">SCR<span class="y">Y</span>BE</h1>
      <span class="tagline">{t('common.app.tagline')}</span>
    </div>
    <nav aria-label={t('common.app.nav')}>
      {#each TABS as tab, i (tab.id)}
        <a
          href="#{tab.id}"
          aria-current={current === tab.id ? 'page' : undefined}
          aria-keyshortcuts="Control+{i + 1}"
          title="Ctrl + {i + 1}"
        >
          {t(tab.label)}
        </a>
      {/each}
    </nav>
    {#if TOURS[current] && userData.data && !userData.reimport}
      <button
        class="tour-button"
        onclick={() => tour.start(current)}
        aria-label={t('help.tour.button')}
        title={t('help.tour.button')}
      >
        ?
      </button>
    {/if}
    <StatusBadge />
  </div>
</header>

<main id="contenu" tabindex="-1">
  {#if userData.error}
    <p class="alert" role="alert">{userData.error}</p>
  {/if}
  <!-- One screen failing never takes the tabs or the backups away. Another tab tries again. -->
  {#key current}
    <svelte:boundary onerror={(error) => console.error(error)}>
      {#snippet failed(error, reset)}
        <RecoveryView failure={error} retry={reset} />
      {/snippet}
      {#if userData.data && !userData.reimport}
        <PatchBanner />
        <CopyBanner />
      {/if}
      {#if current === 'settings'}
        <SettingsView />
      {:else if current === 'help'}
        <HelpView />
      {:else if userData.unreadable}
        <RecoveryView />
      {:else if userData.loaded && !userData.data}
        <!-- First launch: the welcome screen on every tab until there is data (PLAN phase 8). -->
        <ImportView />
      {:else if current === 'draft'}
        <DraftView />
      {:else if !userData.loaded}
        <EmptyView title={t('common.app.loading')}>{t('common.app.loadingData')}</EmptyView>
      {:else if !userData.data || userData.reimport}
        <ImportView />
      {:else if current === 'pool'}
        <PoolView />
      {:else if current === 'champions'}
        <ChampionsView />
      {:else if current === 'rules'}
        <RulesView />
      {:else}
        <SetsView />
      {/if}
    </svelte:boundary>
  {/key}
</main>

<Tour />
<News />

<style>
  .tour-button {
    flex: none;
    width: 30px;
    height: 30px;
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 50%;
    background: transparent;
    color: var(--muted);
    font: 700 15px/1 var(--font);
    cursor: pointer;
  }

  .tour-button:hover,
  .tour-button:focus-visible {
    border-color: var(--accent);
    color: var(--accent);
  }

  .skip {
    position: absolute;
    left: 8px;
    top: -60px;
    z-index: 20;
    padding: 8px 14px;
    border-radius: var(--radius);
    background: var(--accent);
    color: var(--accent-ink);
    font-weight: 600;
  }

  .skip:focus {
    top: 8px;
  }

  main:focus {
    outline: none;
  }

  header {
    position: sticky;
    top: 0;
    z-index: 10;
    background: var(--bg);
    border-bottom: 1px solid var(--line);
  }

  .inner {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 24px;
    align-items: center;
    padding: 10px 24px;
  }

  .inner,
  main {
    max-width: 1400px;
    margin: 0 auto;
  }

  .brand {
    display: flex;
    gap: 10px;
    align-items: baseline;
  }

  h1 {
    font-size: 28px;
    letter-spacing: 0.04em;
  }

  .y {
    color: var(--accent);
  }

  .tagline {
    font-family: var(--font-display);
    font-size: 13px;
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--muted);
  }

  nav {
    display: flex;
    flex: 1 1 auto;
    gap: 2px;
    overflow-x: auto;
  }

  nav a {
    flex: none;
    padding: 8px 14px;
    border-radius: var(--radius);
    color: var(--muted);
    font-family: var(--font-display);
    font-size: 17px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    text-decoration: none;
    transition:
      background 0.15s,
      color 0.15s;
  }

  nav a:hover {
    color: var(--ink);
    background: var(--panel-2);
  }

  nav a:focus-visible {
    outline-offset: -2px;
  }

  nav a[aria-current='page'] {
    background: var(--accent);
    color: var(--accent-ink);
  }

  main {
    padding: 20px 24px 60px;
  }

  .alert {
    margin: 0 0 16px;
    padding: 10px 14px;
    border: 1px solid var(--enemy);
    border-radius: var(--radius);
    color: var(--enemy);
  }
</style>
