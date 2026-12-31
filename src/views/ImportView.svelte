<script lang="ts">
  /**
   * First launch, or "Repartir de zéro" from the settings (PLAN phase 8): start from the starter
   * pack, with or without the example champions, or import a file.
   */
  import { invoke } from '@tauri-apps/api/core';
  import departEn from '../../data/starter/depart.en.json';
  import departFr from '../../data/starter/depart.json';
  import PackImport from '../components/PackImport.svelte';
  import { mergePack, readPack, type PackFile } from '../engine/pack';
  import { gameData } from '../lib/gameData.svelte';
  import { fromBackend, i18n, t } from '../lib/i18n.svelte';
  import { emptyData, newId, type UserData } from '../lib/model';
  import { userData } from '../lib/userData.svelte';

  /** Example packs by language: `exemple-x.json` in French, `exemple-x.en.json` in English. */
  const exampleFiles = Object.entries(
    import.meta.glob<PackFile>('../../data/starter/exemple-*.json', {
      eager: true,
      import: 'default',
    }),
  );
  // The starter content in the interface language (PLAN phase 10).
  const depart = $derived((i18n.lang === 'en' ? departEn : departFr) as PackFile);
  const examples = $derived(
    exampleFiles
      .filter(([path]) => path.endsWith('.en.json') === (i18n.lang === 'en'))
      .map(([, file]) => file)
      .sort((a, b) => a.title.localeCompare(b.title, i18n.locale)),
  );

  let chosen = $state<string[]>([]);
  let busy = $state(false);
  let problem = $state('');

  /** The starter pack with the chosen examples, as fresh user data. */
  function starter(withExamples: string[]): UserData {
    const lookup = gameData.lookup!;
    let data = emptyData();
    for (const file of [depart, ...examples.filter((e) => withExamples.includes(e.id))]) {
      const pack = readPack(
        file,
        lookup,
        data.tags.map((tag) => tag.c),
        gameData.snapshot,
      );
      data = mergePack(data, pack, { replace: new Set() }, newId).data;
    }
    data.gameVersion = gameData.version || undefined;
    // A fresh start shows the getting started checklist (PLAN phase 11).
    data.settings.onboarding = { done: [], hidden: false };
    return data;
  }

  /** What a file is added to at first launch: the starter pack, for its tags and champions. */
  const base = $derived(gameData.lookup ? starter([]) : emptyData());

  async function start() {
    busy = true;
    problem = '';
    try {
      // Even without data on screen: a file that could not be read is kept too.
      await invoke('backup_user_data', { reason: 'avant-depart' });
      await userData.replace(starter(chosen));
      location.hash = 'draft';
    } catch (error) {
      problem = t('imports.welcome.createFailed', { error: String(error) });
    } finally {
      busy = false;
    }
  }
</script>

<div class="welcome">
  <section class="card">
    <h2>{userData.reimport ? t('imports.welcome.startOver') : t('imports.welcome.title')}</h2>
    {#if userData.reimport}
      <p class="warn">
        {t('imports.welcome.reimportBefore')}
        <strong>{t('imports.welcome.reimportStrong')}</strong>{t('imports.welcome.reimportAfter')}
      </p>
    {:else}
      <p>
        {t('imports.welcome.introBefore')}
        <strong>{t('imports.welcome.introStrong')}</strong>{t('imports.welcome.introAfter')}
      </p>
      <!-- First launch: what the app does with data and Riot's notice, before anything else. -->
      <p class="muted small">{t('settings.about.privacy')}</p>
      <p class="muted small" lang="en">{t('imports.welcome.riot')}</p>
    {/if}
  </section>

  <section class="card">
    <h2>{t('imports.welcome.starterHeading')}</h2>
    <p>
      {t('imports.welcome.starterText', {
        champions: t('imports.count.champions', {
          count: Object.keys(depart.champions ?? {}).length,
        }),
        count: depart.rules?.length ?? 0,
      })}
    </p>
    <fieldset>
      <legend>{t('imports.welcome.examplesLegend')}</legend>
      {#each examples as example (example.id)}
        <label class="check">
          <input type="checkbox" value={example.id} bind:group={chosen} />
          <span>
            {example.title.replace(/^(Exemple|Example)\s*:\s*/, '')}
            <span class="muted">
              {t('imports.welcome.exampleCounts', {
                rules: t('imports.count.rules', { count: example.rules?.length ?? 0 }),
                sets: t('imports.count.pagesBuilds', {
                  count: (example.runePages?.length ?? 0) + (example.builds?.length ?? 0),
                }),
              })}
            </span>
          </span>
        </label>
      {/each}
    </fieldset>
    {#if !gameData.lookup}
      {#if gameData.status.state === 'error'}
        <p class="warn" role="alert">{fromBackend(gameData.status.message)}</p>
      {:else}
        <p class="muted">{t('imports.welcome.loading')}</p>
      {/if}
    {/if}
    <div class="row">
      {#if userData.reimport}
        <button class="btn" onclick={() => (userData.reimport = false)} disabled={busy}>
          {t('imports.action.cancel')}
        </button>
      {/if}
      <button class="btn primary" onclick={start} disabled={busy || !gameData.lookup}>
        {t('imports.welcome.start')}
      </button>
    </div>
    {#if problem}<p class="warn" role="alert">{problem}</p>{/if}
  </section>

  <section class="card">
    <h2>{t('imports.welcome.importHeading')}</h2>
    <p class="muted">{t('imports.welcome.importText')}</p>
    <PackImport target={base} welcome />
    {#if userData.reimport}
      <div class="row">
        <button class="btn" onclick={() => (userData.reimport = false)}>
          {t('imports.action.cancel')}
        </button>
      </div>
    {/if}
  </section>
</div>

<style>
  .small {
    font-size: 13px;
  }

  .welcome {
    display: grid;
    gap: 16px;
  }

  p {
    margin: 10px 0 0;
  }

  fieldset {
    margin: 14px 0 0;
    padding: 0;
    border: 0;
  }

  legend {
    font-weight: 600;
  }

  .check {
    display: flex;
    gap: 10px;
    align-items: center;
    margin-top: 8px;
  }

  .row {
    display: flex;
    gap: 8px;
    margin-top: 14px;
  }

  .warn {
    color: var(--warn);
  }
</style>
