<script lang="ts">
  /**
   * Imports a file (PLAN phase 8): a guide or pack (`lol-helper-pack`), the Yorick guide file
   * (`grimoire-guide-import`), a prototype export or a full copy of the data. Always: read,
   * validate, report and preview, backup, then import. Nothing is imported silently.
   */
  import { invoke } from '@tauri-apps/api/core';
  import base from '../../data/champions-base.json';
  import {
    applyProposals,
    englishProposals,
    importGuide,
    importWeb,
    type ImportReport,
    type TextProposal,
  } from '../engine/importData';
  import {
    mergePack,
    packContents,
    PACK_MAX_BYTES,
    previousImport,
    readPack,
    type MergeSummary,
    type PreparedPack,
  } from '../engine/pack';
  import { checkUserData } from '../engine/userData';
  import { gameData } from '../lib/gameData.svelte';
  import { fromBackend, t } from '../lib/i18n.svelte';
  import { FORMAT, newId, type UserData } from '../lib/model';
  import { userData } from '../lib/userData.svelte';
  import ChampIcon from './ChampIcon.svelte';

  interface Props {
    /** The data the file is added to: the user's, or the starter pack at first launch. */
    target: UserData;
    /** First launch: a full replacement is the normal case, no warning. */
    welcome?: boolean;
    ondone?: () => void;
  }
  let { target, welcome = false, ondone }: Props = $props();

  type Preview =
    | { kind: 'pack'; pack: PreparedPack; replace: string[] }
    | { kind: 'guide'; data: UserData; report: ImportReport }
    | {
        kind: 'web';
        data: UserData;
        report: ImportReport;
        proposals: TextProposal[];
        translate: boolean;
      }
    | { kind: 'full'; data: UserData; lost: number };

  let preview = $state<Preview | null>(null);
  let fileName = $state('');
  let problem = $state('');
  let done = $state('');
  let busy = $state(false);
  let input = $state<HTMLInputElement>();

  const ready = $derived(!!gameData.lookup && !!gameData.catalog);
  const userRules = (champ: string) => target.rules.filter((r) => r.champ === champ).length;
  const champName = (id: string) =>
    id === '*' ? t('imports.packImport.generalRules') : gameData.championName(id);

  async function pick(event: Event) {
    const file = (event.currentTarget as HTMLInputElement).files?.[0];
    problem = '';
    done = '';
    preview = null;
    if (!file) return;
    fileName = file.name;
    if (file.size > PACK_MAX_BYTES) {
      problem = t('imports.packImport.tooBig', {
        size: Math.round(file.size / 1024),
        max: PACK_MAX_BYTES / 1024 / 1024,
      });
      return;
    }
    let raw: unknown;
    try {
      raw = JSON.parse(await file.text());
    } catch (error) {
      problem = t('imports.packImport.notJson', { error: String(error) });
      return;
    }
    try {
      preview = read(raw);
    } catch (error) {
      problem = error instanceof Error ? error.message : String(error);
    }
  }

  function read(raw: unknown): Preview {
    const format = (raw as { format?: unknown } | null)?.format;
    const catalog = gameData.catalog!;
    if (format === 'grimoire-guide-import') {
      const { data, report } = importGuide(
        $state.snapshot(target) as UserData,
        raw as Record<string, unknown>,
        catalog,
      );
      return { kind: 'guide', data, report };
    }
    if (format === 'grimoire-web-export') {
      const { data, report } = importWeb(raw as Record<string, unknown>, base, catalog);
      return {
        kind: 'web',
        data,
        report,
        proposals: englishProposals(data, catalog),
        translate: true,
      };
    }
    if (format === FORMAT) {
      const { data, lost } = checkUserData(raw)!;
      return { kind: 'full', data, lost };
    }
    const pack = readPack(
      raw,
      gameData.lookup!,
      target.tags.map((tag) => tag.c),
      gameData.snapshot,
    );
    return { kind: 'pack', pack, replace: [] };
  }

  function result(p: Preview): { data: UserData; summary?: MergeSummary } {
    if (p.kind === 'pack') {
      const pack = $state.snapshot(p.pack) as PreparedPack;
      return mergePack(
        $state.snapshot(target) as UserData,
        pack,
        { replace: new Set(p.replace) },
        newId,
      );
    }
    if (p.kind === 'web') {
      const data = $state.snapshot(p.data) as UserData;
      const proposals = $state.snapshot(p.proposals) as TextProposal[];
      return {
        data: p.translate
          ? applyProposals(data, proposals, new Set(proposals.map((x) => x.key)))
          : data,
      };
    }
    return { data: $state.snapshot(p.data) as UserData };
  }

  async function confirm() {
    if (!preview) return;
    busy = true;
    problem = '';
    try {
      const { data, summary } = result(preview);
      await invoke('backup_user_data', { reason: 'avant-import' });
      await userData.replace(data);
      done = summary ? doneMessage(summary) : t('imports.packImport.finished');
      preview = null;
      if (input) input.value = '';
      ondone?.();
    } catch (error) {
      problem = t('imports.packImport.failed', { error: String(error) });
    } finally {
      busy = false;
    }
  }

  function doneMessage(summary: MergeSummary): string {
    const parts = [
      t('imports.count.rules', { count: summary.addedRules }),
      t('imports.count.runePagesBuilds', { count: summary.addedSets }),
    ];
    if (summary.removedRules)
      parts.push(t('imports.count.removedRules', { count: summary.removedRules }));
    if (summary.previous) parts.push(t('imports.count.previous', { count: summary.previous }));
    if (summary.addedChampions.length)
      parts.push(t('imports.count.addedChampions', { count: summary.addedChampions.length }));
    return t('imports.packImport.done', { list: parts.join(', ') });
  }

  /** "12 rules and 3 rune pages and builds to add, 2 old rules replaced, 4 tags." */
  function guideSummary(report: ImportReport): string {
    const parts = [
      t('imports.packImport.guideToAdd', {
        rules: t('imports.count.rules', { count: report.counts.rules }),
        sets: t('imports.count.runePagesBuilds', { count: report.counts.sets }),
      }),
    ];
    if (report.counts.removedRules)
      parts.push(t('imports.count.removedRules', { count: report.counts.removedRules }));
    if (report.counts.tags) parts.push(t('imports.count.tags', { count: report.counts.tags }));
    return `${parts.join(', ')}.`;
  }

  function cancel() {
    preview = null;
    problem = '';
    if (input) input.value = '';
  }
</script>

<div class="import">
  {#if !ready}
    {#if gameData.status.state !== 'error'}
      <p class="muted">{t('imports.packImport.loading')}</p>
    {:else if !welcome}
      <p class="warn">{fromBackend(gameData.status.message)}</p>
    {/if}
  {:else}
    <label class="file">
      <span class="btn">{t('imports.packImport.chooseFile')}</span>
      <input bind:this={input} type="file" accept=".json,application/json" onchange={pick} />
      {#if fileName}<span class="muted">{fileName}</span>{/if}
    </label>
  {/if}

  {#if preview?.kind === 'pack'}
    {@const pack = preview.pack}
    {@const skipped = pack.problems.filter((p) => p.level === 'skipped')}
    {@const warnings = pack.problems.filter((p) => p.level === 'warning')}
    {@const previous = previousImport(target, pack.id)}
    <div class="preview">
      <h3>{pack.title}</h3>
      <p class="muted">
        {[
          pack.author && t('imports.packImport.by', { author: pack.author }),
          pack.source,
          pack.patch && t('imports.packImport.patch', { patch: pack.patch }),
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {#if pack.description}<p>{pack.description}</p>{/if}
      <p>{t('imports.packImport.nothingSaved')}</p>
      <table>
        <thead>
          <tr>
            <th>{t('imports.packImport.colChampion')}</th>
            <th>{t('imports.packImport.colRules')}</th>
            <th>{t('imports.packImport.colPages')}</th>
            <th>{t('imports.packImport.colBuilds')}</th>
            <th>{t('imports.packImport.colMine')}</th>
          </tr>
        </thead>
        <tbody>
          {#each packContents(pack) as row (row.champ)}
            {@const mine = userRules(row.champ)}
            <tr>
              <td class="champ">
                {#if row.champ !== '*'}<ChampIcon id={row.champ} size={24} />{/if}
                {champName(row.champ)}
              </td>
              <td>{row.rules}</td>
              <td>{row.runes}</td>
              <td>{row.builds}</td>
              <td>
                {#if mine}
                  <label class="check">
                    <input type="checkbox" value={row.champ} bind:group={preview.replace} />
                    {t('imports.packImport.replaceMine', { count: mine })}
                  </label>
                {:else}
                  <span class="muted">{t('imports.packImport.none')}</span>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
      <p class="muted small">
        {t('imports.packImport.addNote')}
        {#if pack.tags.length}
          {t('imports.packImport.packTags', { tags: pack.tags.map((tag) => tag.l).join(', ') })}
        {/if}
        {#if Object.keys(pack.champions).length}
          {t('imports.packImport.packChampions', { count: Object.keys(pack.champions).length })}
        {/if}
      </p>
      {#if previous}
        <p class="warn">
          {t('imports.packImport.alreadyImported', { count: previous })}
        </p>
      {/if}
      {#if skipped.length}
        <details open>
          <summary class="warn">
            {t('imports.packImport.skipped', { count: skipped.length })}
          </summary>
          <ul>
            {#each skipped.slice(0, 60) as p, i (i)}<li>
                <b>{p.where}</b>{t('imports.packImport.problemSeparator')}{p.message}
              </li>{/each}
          </ul>
          {#if skipped.length > 60}<p class="muted">
              {t('imports.packImport.more', { count: skipped.length - 60 })}
            </p>{/if}
        </details>
      {/if}
      {#if warnings.length}
        <details>
          <summary>{t('imports.packImport.warnings', { count: warnings.length })}</summary>
          <ul>
            {#each warnings.slice(0, 60) as p, i (i)}<li>
                <b>{p.where}</b>{t('imports.packImport.problemSeparator')}{p.message}
              </li>{/each}
          </ul>
          {#if warnings.length > 60}<p class="muted">
              {t('imports.packImport.more', { count: warnings.length - 60 })}
            </p>{/if}
        </details>
      {/if}
    </div>
  {:else if preview?.kind === 'guide'}
    <div class="preview">
      <h3>{t('imports.packImport.guideTitle')}</h3>
      <p>{guideSummary(preview.report)}</p>
      {#if preview.report.unmapped.length}
        <p class="warn">
          {t('imports.packImport.unrecognized', {
            names: preview.report.unmapped.map((u) => u.name).join(', '),
          })}
        </p>
      {/if}
    </div>
  {:else if preview?.kind === 'web'}
    <div class="preview">
      <h3>{t('imports.packImport.webTitle')}</h3>
      <p class:warn={!welcome}>
        {t('imports.packImport.webBefore')}
        <strong>{t('imports.packImport.replacesAll')}</strong>{t('imports.packImport.webAfter', {
          rules: t('imports.count.rules', { count: preview.report.counts.rules }),
          sets: t('imports.count.pagesBuilds', { count: preview.report.counts.sets }),
          champions: t('imports.count.champions', { count: preview.report.counts.champions }),
        })}
        {#if !welcome}{t('imports.packImport.backupBefore')}{/if}
      </p>
      {#if preview.proposals.length}
        <label class="check">
          <input type="checkbox" bind:checked={preview.translate} />
          {t('imports.packImport.translateNames', { count: preview.proposals.length })}
        </label>
      {/if}
      {#if preview.report.unmapped.length}
        <p class="warn">
          {t('imports.packImport.unrecognized', {
            names: preview.report.unmapped.map((u) => u.name).join(', '),
          })}
        </p>
      {/if}
    </div>
  {:else if preview?.kind === 'full'}
    <div class="preview">
      <h3>{t('imports.packImport.fullTitle')}</h3>
      <p class:warn={!welcome}>
        {t('imports.packImport.fullBefore')}
        <strong>{t('imports.packImport.replacesAll')}</strong>{t('imports.packImport.fullAfter', {
          rules: t('imports.count.rules', { count: preview.data.rules.length }),
          sets: t('imports.count.pagesBuilds', { count: preview.data.sets.length }),
        })}
        {#if !welcome}{t('imports.packImport.backupBefore')}{/if}
      </p>
      {#if preview.lost}
        <p class="warn">{t('settings.userData.lost', { count: preview.lost })}</p>
      {/if}
    </div>
  {/if}

  {#if preview}
    <div class="row">
      <button class="btn" onclick={cancel} disabled={busy}>{t('imports.action.cancel')}</button>
      <button class="btn primary" onclick={confirm} disabled={busy}>
        {t('imports.action.import')}
      </button>
    </div>
  {/if}
  <div role="status">
    {#if done}<p class="ok">{done}</p>{/if}
    {#if problem}<p class="warn" role="alert">{problem}</p>{/if}
  </div>
</div>

<style>
  .file {
    display: flex;
    gap: 10px;
    align-items: center;
  }

  .file input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  .file:focus-within .btn {
    outline: 2px solid var(--accent);
  }

  .preview {
    margin-top: 14px;
  }

  h3 {
    margin: 0;
    font-size: 18px;
  }

  p,
  ul,
  details {
    margin: 8px 0 0;
  }

  table {
    width: 100%;
    margin-top: 8px;
    border-collapse: collapse;
    font-size: 14px;
  }

  th,
  td {
    padding: 4px 8px;
    border-bottom: 1px solid var(--line);
    text-align: left;
  }

  .champ {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .check {
    display: flex;
    gap: 6px;
    align-items: center;
  }

  .row {
    display: flex;
    gap: 8px;
    margin-top: 12px;
  }

  .small {
    font-size: 13px;
  }

  .warn {
    color: var(--warn);
  }

  .ok {
    color: var(--accent);
  }
</style>
