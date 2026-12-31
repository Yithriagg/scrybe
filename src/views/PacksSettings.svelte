<script lang="ts">
  /** "Guides et packs" in the settings (PLAN phase 8): import, imported packs, export. */
  import { helpTarget } from '../lib/help.svelte';
  import { invoke } from '@tauri-apps/api/core';
  import Dialog from '../components/Dialog.svelte';
  import HelpTip from '../components/HelpTip.svelte';
  import PackImport from '../components/PackImport.svelte';
  import { exportPack, removePack, type ExportSelection } from '../engine/pack';
  import { gameData } from '../lib/gameData.svelte';
  import { i18n, t, fromBackend } from '../lib/i18n.svelte';
  import type { UserData } from '../lib/model';
  import { userData } from '../lib/userData.svelte';

  let { data }: { data: UserData } = $props();

  let message = $state<{ ok: boolean; text: string } | null>(null);
  let removing = $state<string | null>(null);
  let exportOpen = $state(false);
  let exportChamps = $state<string[]>([]);
  let exportTitle = $state('');

  const packs = $derived(
    Object.entries(data.imports.packs ?? {}).map(([id, p]) => ({
      id,
      ...p,
      rules: data.rules.filter((r) => r.origin === id).length,
      sets: data.sets.filter((s) => s.origin === id).length,
    })),
  );
  /** Champions with rules or sets (the user's own and those of imported packs they may have edited). */
  const ownChamps = $derived(
    [...new Set([...data.rules, ...data.sets].map((x) => x.champ))].sort((a, b) =>
      a === '*'
        ? -1
        : b === '*'
          ? 1
          : gameData.championName(a).localeCompare(gameData.championName(b), i18n.locale),
    ),
  );
  const label = (id: string) =>
    id === '*' ? t('imports.packs.generalRules') : gameData.championName(id);
  const slug = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 50) || 'pack';

  async function save(selection: ExportSelection, title: string, id: string) {
    message = null;
    try {
      await userData.flush();
      const file = exportPack($state.snapshot(data) as UserData, selection, {
        id,
        title,
        ...(gameData.version && { patch: gameData.version }),
      });
      const path = await invoke<string>('save_pack', {
        fileName: `scrybe-${id}.json`,
        content: `${JSON.stringify(file, null, 2)}\n`,
      });
      message = { ok: true, text: t('imports.packs.saved', { path }) };
    } catch (error) {
      message = {
        ok: false,
        text: t('imports.packs.exportFailed', { error: fromBackend(String(error)) }),
      };
    }
  }

  function openExport() {
    exportChamps = [];
    exportTitle = '';
    exportOpen = true;
  }

  async function exportOwn() {
    const title =
      exportTitle.trim() ||
      t('imports.packs.defaultTitle', { champions: exportChamps.map(label).join(', ') });
    exportOpen = false;
    await save({ champions: [...exportChamps] }, title, slug(title));
  }

  async function remove(id: string) {
    if (removing !== id) {
      removing = id;
      return;
    }
    removing = null;
    try {
      await invoke('backup_user_data', { reason: 'avant-retrait-pack' });
      await userData.replace(removePack($state.snapshot(data) as UserData, id));
      message = { ok: true, text: t('imports.packs.removed') };
    } catch (error) {
      message = { ok: false, text: t('imports.packs.removeFailed', { error: String(error) }) };
    }
  }
</script>

<section class="card" data-tour="settings-packs">
  <h2>{t('imports.packs.title')}</h2>
  <p class="muted">{t('imports.packs.intro')}</p>
  <button class="btn small" onclick={() => helpTarget.open('import')}>
    {t('imports.packs.how')}
  </button>
  <h3>{t('imports.action.import')}</h3>
  <PackImport target={data} />

  <h3>{t('imports.packs.imported')} <HelpTip text={t('help.screen.packs')} /></h3>
  {#if packs.length}
    <ul class="packs">
      {#each packs as p (p.id)}
        <li>
          <div>
            <strong>{p.title}</strong>
            <span class="muted">
              {[
                p.author && t('imports.packImport.by', { author: p.author }),
                t('imports.packs.contents', {
                  rules: t('imports.count.rules', { count: p.rules }),
                  sets: t('imports.count.pagesBuilds', { count: p.sets }),
                }),
                t('imports.packs.importedOn', {
                  date: new Date(p.at).toLocaleDateString(i18n.locale),
                }),
              ]
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>
          <div class="row">
            <button class="btn small" onclick={() => save({ origin: p.id }, p.title, p.id)}>
              {t('imports.action.export')}
            </button>
            <button class="btn small" class:danger={removing === p.id} onclick={() => remove(p.id)}>
              {removing === p.id
                ? t('imports.packs.confirmRemove', { count: p.rules + p.sets })
                : t('imports.packs.remove')}
            </button>
          </div>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="muted">{t('imports.packs.none')}</p>
  {/if}

  <h3>{t('imports.packs.shareHeading')}</h3>
  <p class="muted">{t('imports.packs.shareIntro')}</p>
  <button class="btn" onclick={openExport} disabled={!ownChamps.length}>
    {t('imports.packs.exportMine')}
  </button>
  <div role="status">
    {#if message}<p class:error={!message.ok}>{message.text}</p>{/if}
  </div>
</section>

<Dialog title={t('imports.packs.exportTitle')} bind:open={exportOpen}>
  <label class="field">
    {t('imports.packs.packTitle')}
    <input
      type="text"
      bind:value={exportTitle}
      placeholder={t('imports.packs.titlePlaceholder')}
      maxlength="120"
    />
  </label>
  <fieldset>
    <legend>{t('imports.packs.champions')}</legend>
    {#each ownChamps as champ (champ)}
      <label class="check">
        <input type="checkbox" value={champ} bind:group={exportChamps} />
        {label(champ)}
      </label>
    {/each}
  </fieldset>
  <p class="muted">{t('imports.packs.exportNote')}</p>
  {#snippet actions()}
    <button class="btn" onclick={() => (exportOpen = false)}>
      {t('imports.action.cancel')}
    </button>
    <button class="btn primary" disabled={!exportChamps.length} onclick={exportOwn}>
      {t('imports.action.export')}
    </button>
  {/snippet}
</Dialog>

<style>
  h3 {
    margin: 18px 0 8px;
    font-size: 16px;
  }

  .packs {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .packs li {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: space-between;
    align-items: center;
    padding: 8px 0;
    border-bottom: 1px solid var(--line);
  }

  .packs li > div:first-child {
    display: grid;
  }

  .row {
    display: flex;
    gap: 6px;
  }

  .field {
    display: grid;
    gap: 4px;
  }

  fieldset {
    display: grid;
    gap: 4px;
    margin: 12px 0 0;
    padding: 0;
    border: 0;
    max-height: 260px;
    overflow: auto;
  }

  .check {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .danger {
    border-color: var(--enemy);
    color: var(--enemy);
  }
</style>
