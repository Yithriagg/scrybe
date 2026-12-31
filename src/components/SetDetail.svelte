<script lang="ts">
  /**
   * Compact read-only view of a rune page or a build, laid out like the client: icons first,
   * names on hover (the keystone keeps its name).
   */
  import { gameData } from '../lib/gameData.svelte';
  import { labels, t } from '../lib/i18n.svelte';
  import { BUILD_LISTS, isItemId, isLegacy, type AnySet } from '../lib/model';

  let {
    set,
    skills = true,
  }: {
    set: AnySet;
    /** Show the skill order (the draft shows it elsewhere, larger). */
    skills?: boolean;
  } = $props();

  const LEGACY_LABELS: Record<string, string> = labels({
    p: 'edit.setDetail.primary',
    k: 'edit.setDetail.keystone',
    r1: 'edit.setDetail.primaryRunes',
    s: 'edit.setDetail.secondary',
    r2: 'edit.setDetail.secondaryRunes',
    f: 'edit.runeEditor.shards',
    dep: 'common.buildList.start',
    core: 'edit.setDetail.core',
    sit: 'common.buildList.sit',
    sorts: 'edit.sets.skillOrder',
  });
  const SHORT: Record<string, string> = labels({
    start: 'common.buildList.start',
    core: 'edit.setDetail.core',
    boots: 'common.buildList.boots',
    sit: 'common.buildList.sit',
  });

  const rune = (id: number | null | undefined) => (id ? gameData.runes.get(id) : undefined);
  const tree = (id: number) => gameData.trees.find((tr) => tr.id === id);
  const item = (entry: string) => (isItemId(entry) ? gameData.items.get(entry) : undefined);
  const itemName = (entry: string) =>
    isItemId(entry)
      ? (gameData.items.get(entry)?.name ?? t('edit.setDetail.itemNumber', { id: entry }))
      : entry;
</script>

{#snippet runeIcon(id: number | null | undefined, size: number, round = true)}
  {@const r = rune(id)}
  {#if r}
    <img src={r.icon} alt={r.name} title={r.name} width={size} height={size} class:round />
  {:else}
    <span
      class="missing"
      style:width="{size}px"
      style:height="{size}px"
      title={t('edit.setDetail.missingRune')}
    ></span>
  {/if}
{/snippet}

{#if isLegacy(set)}
  <dl class="legacy">
    {#each Object.entries(set.raw).filter(([k, v]) => LEGACY_LABELS[k] && typeof v === 'string' && v) as [k, v] (k)}
      <dt>{LEGACY_LABELS[k]}</dt>
      <dd>{v}</dd>
    {/each}
  </dl>
  <p class="note">{t('edit.setDetail.legacyNote')}</p>
{:else if set.kind === 'runes'}
  {@const keystone = rune(set.key)}
  <div class="runes">
    <div class="tree">
      <div class="tree-name">
        {#if tree(set.p)}<img src={tree(set.p)?.icon} alt="" width="22" height="22" />{/if}
        {tree(set.p)?.name ?? '?'}
      </div>
      <div class="keystone">
        {@render runeIcon(set.key, 52)}
        <strong>{keystone?.name ?? t('edit.setDetail.missingKeystone')}</strong>
      </div>
      <div class="row">
        {#each set.pr as id, i (i)}{@render runeIcon(id, 34)}{/each}
      </div>
    </div>
    <div class="tree">
      <div class="tree-name">
        {#if tree(set.s)}<img src={tree(set.s)?.icon} alt="" width="22" height="22" />{/if}
        {tree(set.s)?.name ?? '?'}
      </div>
      <div class="row">
        {#each set.sr as id, i (i)}{@render runeIcon(id, 34)}{/each}
      </div>
      <div class="row shards">
        {#each set.sh as id, i (i)}{@render runeIcon(id, 24)}{/each}
      </div>
    </div>
  </div>
{:else}
  {@const cost = set.items.core.reduce((sum, e) => sum + (item(e)?.gold ?? 0), 0)}
  <div class="build">
    {#each BUILD_LISTS.filter(([list]) => set.items[list]?.length) as [list] (list)}
      <div class="line">
        <span class="label">{SHORT[list]}</span>
        <ul>
          {#each set.items[list] as entry, i (i)}
            {@const it = item(entry)}
            <li title={itemName(entry)}>
              {#if it}
                <img src={it.icon} alt={it.name} width="40" height="40" />
              {:else}
                <span class="unknown">{entry}</span>
              {/if}
              {#if list === 'core'}<i>{i + 1}</i>{/if}
            </li>
          {/each}
        </ul>
      </div>
    {/each}
    {#if (skills && set.sorts) || cost}
      <p class="meta">
        {#if skills && set.sorts}{t('edit.setDetail.skills', { skills: set.sorts })}{/if}
        {#if skills && set.sorts && cost}·{/if}
        {#if cost}{t('edit.setDetail.coreCost', { gold: cost })}{/if}
      </p>
    {/if}
  </div>
{/if}

<style>
  img {
    display: block;
    border-radius: 2px;
  }

  img.round {
    border-radius: 50%;
  }

  .missing {
    display: inline-block;
    border: 2px dashed var(--warn);
    border-radius: 50%;
  }

  .runes {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 28px;
  }

  .tree {
    display: grid;
    gap: 8px;
    align-content: start;
  }

  .tree-name {
    display: flex;
    gap: 6px;
    align-items: center;
    font-size: 13px;
    font-weight: 700;
    color: var(--muted);
  }

  .keystone {
    display: flex;
    gap: 10px;
    align-items: center;
  }

  .row {
    display: flex;
    gap: 8px;
  }

  .shards {
    gap: 6px;
  }

  .build {
    display: grid;
    gap: 8px;
  }

  .line {
    display: grid;
    grid-template-columns: 88px 1fr;
    gap: 8px;
    align-items: center;
  }

  .label {
    font-size: 13px;
    color: var(--muted);
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    position: relative;
  }

  li i {
    position: absolute;
    right: -3px;
    bottom: -3px;
    min-width: 16px;
    padding: 0 3px;
    border-radius: var(--radius);
    background: var(--panel);
    border: 1px solid var(--line);
    font-size: 11px;
    font-style: normal;
    font-weight: 700;
    text-align: center;
  }

  .unknown {
    display: inline-flex;
    align-items: center;
    height: 40px;
    padding: 0 8px;
    border: 1px dashed var(--warn);
    border-radius: 2px;
    color: var(--warn);
    font-size: 13px;
  }

  .meta,
  .note {
    margin: 0;
    font-size: 13px;
    color: var(--muted);
  }

  .legacy {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 4px 12px;
    margin: 0;
    font-size: 14px;
  }

  .legacy dt {
    color: var(--muted);
  }

  .legacy dd {
    margin: 0;
  }
</style>
