<script lang="ts">
  import { getVersion } from '@tauri-apps/api/app';
  import { invoke } from '@tauri-apps/api/core';
  import { gameData } from '../lib/gameData.svelte';
  import Backups from '../components/Backups.svelte';
  import HelpTip from '../components/HelpTip.svelte';
  import { fromBackend, i18n, t, type Lang, type MessageKey } from '../lib/i18n.svelte';
  import { onboarding } from '../lib/onboarding.svelte';
  import { userData } from '../lib/userData.svelte';
  import PacksSettings from './PacksSettings.svelte';
  import RecoveryView from './RecoveryView.svelte';

  let dataMessage = $state<{ ok: boolean; text: string } | null>(null);
  let showBackups = $state(false);

  async function exportData() {
    dataMessage = null;
    try {
      await userData.flush();
      const path = await invoke<string>('export_user_data');
      dataMessage = { ok: true, text: t('settings.data.exported', { path }) };
    } catch (error) {
      dataMessage = {
        ok: false,
        text: t('settings.data.exportFailed', { error: fromBackend(String(error)) }),
      };
    }
  }

  function setFlash(key: 'D' | 'F') {
    userData.change((d) => {
      d.settings.flashKey = key;
    });
    onboarding.mark('flash');
  }

  function reopenGettingStarted() {
    onboarding.reopen();
    location.hash = 'help';
  }

  const LANG_LABELS: Record<Lang, MessageKey> = {
    fr: 'settings.lang.fr',
    en: 'settings.lang.en',
  };

  function setLang(lang: Lang) {
    i18n.lang = lang;
    userData.change((d) => {
      d.settings.lang = lang;
    });
  }

  /** The tagline around the app name, which is shown in bold. */
  const tagline = $derived(t('settings.about.tagline').split('{app}'));

  let exporting = $state(false);
  let result = $state<{ ok: boolean; text: string } | null>(null);

  async function exportJournal() {
    exporting = true;
    result = null;
    try {
      const path = await invoke<string>('export_journal');
      result = { ok: true, text: t('settings.journal.exported', { path }) };
    } catch (error) {
      result = {
        ok: false,
        text: t('settings.journal.exportFailed', { error: fromBackend(String(error)) }),
      };
    } finally {
      exporting = false;
    }
  }
</script>

<div class="settings">
  {#if userData.data}
    <section class="card" data-tour="settings-prefs">
      <h2>{t('settings.prefs.title')}</h2>
      <fieldset>
        <legend>{t('settings.lang.legend')}</legend>
        {#each ['fr', 'en'] as const as lang (lang)}
          <label {lang}>
            <input
              type="radio"
              name="lang"
              value={lang}
              checked={i18n.lang === lang}
              onchange={() => setLang(lang)}
            />
            {t(LANG_LABELS[lang])}
          </label>
        {/each}
      </fieldset>
      <fieldset>
        <legend>{t('settings.flash.legend')}</legend>
        {#each ['D', 'F'] as const as key (key)}
          <label>
            <input
              type="radio"
              name="flash"
              value={key}
              checked={userData.data.settings.flashKey === key}
              onchange={() => setFlash(key)}
            />
            {key}
          </label>
        {/each}
      </fieldset>
      <p class="muted">
        {t('settings.flash.hint')}
        <HelpTip text={t('help.screen.grimoire')} />
      </p>
      <button class="btn" onclick={reopenGettingStarted}>{t('help.start.reopen')}</button>
    </section>

    <PacksSettings data={userData.data} />

    <section class="card" data-tour="settings-data">
      <h2>{t('settings.data.title')} <HelpTip text={t('help.screen.backups')} /></h2>
      <p class="muted">{t('settings.data.intro')}</p>
      <p class="muted">{t('settings.data.uninstall')}</p>
      <div class="row">
        <button class="btn" onclick={exportData}>{t('settings.data.export')}</button>
        <button
          class="btn"
          onclick={() => (showBackups = !showBackups)}
          aria-expanded={showBackups}
        >
          {t('settings.data.showBackups')}
        </button>
        <button class="btn" onclick={() => (userData.reimport = true)}>
          {t('settings.data.startOver')}
        </button>
      </div>
      <div role="status">
        {#if dataMessage}<p class:error={!dataMessage.ok}>{dataMessage.text}</p>{/if}
      </div>
      {#if showBackups}<Backups />{/if}
    </section>
  {:else if userData.unreadable}
    <RecoveryView />
  {/if}

  <section class="card">
    <h2>{t('settings.game.title')}</h2>
    <p class="muted">{t('settings.game.intro')}</p>
    <p role="status">
      {#if gameData.status.state === 'ready'}
        {gameData.status.checked
          ? t('settings.game.upToDate', { version: gameData.status.version })
          : t('settings.game.notChecked', { version: gameData.status.version })}
        {#if userData.data?.gameVersion}
          {t('settings.game.setsChecked', { version: userData.data.gameVersion })}
        {/if}
      {:else if gameData.status.state === 'loading'}
        {t('settings.game.loading')}
        {#if gameData.status.total}
          {t('settings.game.files', { done: gameData.status.done, total: gameData.status.total })}
        {/if}
      {:else}
        <span class="error">{fromBackend(gameData.status.message)}</span>
      {/if}
    </p>
    <button
      class="btn"
      onclick={() => gameData.refresh()}
      disabled={gameData.status.state === 'loading'}
    >
      {t('settings.game.refresh')}
    </button>
  </section>

  <section class="card">
    <h2>{t('settings.journal.title')}</h2>
    <p class="muted">{t('settings.journal.intro')}</p>
    <button class="btn" onclick={exportJournal} disabled={exporting}>
      {t('settings.journal.export')}
    </button>
    <div role="status">
      {#if result}
        <p class:error={!result.ok}>{result.text}</p>
      {/if}
    </div>
  </section>

  <section class="card">
    <h2>{t('settings.about.title')}</h2>
    <p>
      {tagline[0]}<strong>Scrybe</strong>{tagline[1]}
      <span class="muted">
        {#await getVersion() then version}
          {t('settings.about.version', { version })}
        {:catch}
          {t('settings.about.noVersion')}
        {/await}
      </span>
    </p>
    <h3>{t('settings.about.privacyTitle')}</h3>
    <p class="muted">{t('settings.about.privacy')}</p>
    <!-- i18n-ignore-start: Riot's legal notice, the official English text, in both languages. -->
    <p class="muted legal" lang="en">
      Scrybe isn’t endorsed by Riot Games and doesn’t reflect the views or opinions of Riot Games or
      anyone officially involved in producing or managing Riot Games properties. Riot Games, and all
      associated properties are trademarks or registered trademarks of Riot Games, Inc.
    </p>
    {#if i18n.lang === 'fr'}
      <!-- French translation of the notice, only in French. -->
      <p class="muted legal" lang="fr">
        Scrybe n’est pas approuvé par Riot Games et ne reflète pas les opinions de Riot Games ni de
        quiconque participe officiellement à la production ou à la gestion de ses jeux. Riot Games
        et tous les éléments associés sont des marques commerciales ou déposées de Riot Games, Inc.
      </p>
    {/if}
    <!-- i18n-ignore-end -->
  </section>
</div>

<style>
  .settings {
    display: grid;
    gap: 16px;
  }

  section + section {
    margin-top: 16px;
  }

  p {
    margin: 8px 0 0;
    overflow-wrap: anywhere;
  }

  button {
    margin-top: 12px;
  }

  .error {
    color: var(--enemy);
  }

  fieldset {
    display: flex;
    gap: 18px;
    margin: 10px 0 0;
    padding: 0;
    border: 0;
  }

  legend {
    margin-bottom: 6px;
    font-weight: 600;
  }

  fieldset label {
    display: flex;
    gap: 6px;
    align-items: center;
    min-height: 40px;
    font-size: 18px;
  }

  fieldset input {
    width: 20px;
    height: 20px;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .row button {
    margin-top: 12px;
  }

  .legal {
    font-size: 13px;
  }
</style>
