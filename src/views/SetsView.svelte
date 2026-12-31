<script lang="ts">
  import BuildEditor from '../components/BuildEditor.svelte';
  import ChampIcon from '../components/ChampIcon.svelte';
  import Dialog from '../components/Dialog.svelte';
  import HelpTip from '../components/HelpTip.svelte';
  import RuneEditor from '../components/RuneEditor.svelte';
  import { ownCopy, ownIfChanged } from '../engine/pack';
  import { draft } from '../lib/draft.svelte';
  import { gameData } from '../lib/gameData.svelte';
  import { i18n, t } from '../lib/i18n.svelte';
  import {
    isItemId,
    isLegacy,
    KIND_LABELS,
    newId,
    type AnySet,
    type BuildSet,
    type RuneSet,
  } from '../lib/model';
  import { userData } from '../lib/userData.svelte';

  const PAGE = 40;
  const data = $derived(userData.data!);
  let champFilter = $state('');
  let kindFilter = $state<'' | 'runes' | 'build' | 'review'>('');
  let query = $state('');
  let shown = $state(PAGE);
  let editing = $state<AnySet | null>(null);
  let dialogOpen = $state(false);
  let confirmDelete = $state<string | null>(null);

  const fold = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const used = $derived(
    [...new Set(data.sets.map((s) => s.champ).filter((c) => c !== '*'))].sort((a, b) =>
      gameData.championName(a).localeCompare(gameData.championName(b), i18n.locale),
    ),
  );
  const uses = $derived(
    data.rules.reduce<Record<string, number>>((acc, r) => {
      if (r.set) acc[r.set] = (acc[r.set] ?? 0) + 1;
      return acc;
    }, {}),
  );
  const reviewCount = $derived(data.sets.filter((s) => s.review).length);
  const filtered = $derived(
    data.sets
      .filter(
        (s) =>
          (!champFilter || s.champ === champFilter) &&
          (!kindFilter || (kindFilter === 'review' ? !!s.review : s.kind === kindFilter)) &&
          (!query || fold(`${s.name} ${s.desc ?? ''}`).includes(fold(query))),
      )
      .sort(
        (a, b) =>
          gameData
            .championName(a.champ)
            .localeCompare(gameData.championName(b.champ), i18n.locale) ||
          a.kind.localeCompare(b.kind) ||
          a.name.localeCompare(b.name, i18n.locale),
      ),
  );

  $effect(() => {
    void [champFilter, kindFilter, query];
    shown = PAGE;
  });

  function blank(
    kind: 'runes' | 'build',
    base: { id?: string; champ?: string; name?: string } = {},
  ): AnySet {
    const common = {
      id: base.id ?? newId(kind === 'runes' ? 'rs' : 'bs'),
      champ: base.champ ?? (champFilter || draft.lanes?.ally[draft.lanes.me] || '*'),
      name: base.name ?? '',
    };
    return kind === 'runes'
      ? {
          ...common,
          kind,
          p: 8000,
          key: null,
          pr: [null, null, null],
          s: 8400,
          sr: [],
          sh: [5008, 5008, 5011],
        }
      : { ...common, kind, items: { start: [], core: [], boots: [], sit: [] } };
  }

  function edit(set: AnySet) {
    editing = structuredClone($state.snapshot(set));
    dialogOpen = true;
  }

  /** A set in the old prototype format is redone from scratch, keeping its id, name and text. */
  function redo(set: AnySet) {
    if (!editing) return;
    editing = {
      ...blank(set.kind, set),
      ...(set.desc && { desc: set.desc }),
      ...(set.source && { source: set.source }),
    };
  }

  function clearFilters() {
    query = '';
    champFilter = '';
    kindFilter = '';
  }

  function save() {
    const set = $state.snapshot(editing);
    if (!set) return;
    set.name = set.name.trim() || t('edit.sets.unnamed');
    if (set.desc !== undefined && !set.desc.trim()) delete set.desc;
    userData.change((d) => {
      const i = d.sets.findIndex((s) => s.id === set.id);
      if (i < 0) d.sets.push(set);
      else d.sets[i] = ownIfChanged($state.snapshot(d.sets[i]), set);
    });
    dialogOpen = false;
  }

  function duplicate(set: AnySet) {
    const copy = {
      ...ownCopy(structuredClone($state.snapshot(set))),
      id: newId('s'),
      name: t('edit.common.copyName', { name: set.name }),
    };
    userData.change((d) => {
      d.sets.splice(d.sets.findIndex((s) => s.id === set.id) + 1, 0, copy);
    });
  }

  function remove(id: string) {
    if (confirmDelete !== id) {
      confirmDelete = id;
      setTimeout(() => {
        if (confirmDelete === id) confirmDelete = null;
      }, 3000);
      return;
    }
    userData.change((d) => {
      d.sets = d.sets.filter((s) => s.id !== id);
    });
    confirmDelete = null;
  }

  function verified() {
    if (editing) delete editing.review;
  }

  const runeIcons = (s: RuneSet) =>
    [s.key, ...s.pr, ...s.sr]
      .map((id) => (id ? gameData.runes.get(id) : undefined))
      .filter((r) => !!r);
  const buildIcons = (s: BuildSet) =>
    [...s.items.core, ...s.items.boots].map((e) =>
      isItemId(e) ? gameData.items.get(e) : undefined,
    );
</script>

<section class="card">
  <div class="head">
    <h2>{t('edit.sets.title')} <HelpTip text={t('help.screen.sets')} /></h2>
    <div class="buttons" data-tour="sets-new">
      <button class="btn" onclick={() => edit(blank('runes'))}>{t('edit.sets.newRunes')}</button>
      <button class="btn" onclick={() => edit(blank('build'))}>{t('edit.sets.newBuild')}</button>
    </div>
  </div>
  <div class="toolbar">
    <input
      type="search"
      bind:value={query}
      placeholder={t('edit.sets.searchPlaceholder')}
      aria-label={t('edit.sets.searchLabel')}
    />
    <select bind:value={champFilter} aria-label={t('edit.common.filterByChampion')}>
      <option value="">{t('edit.common.allChampions')}</option>
      {#each used as id (id)}<option value={id}>{gameData.championName(id)}</option>{/each}
      <option value="*">{t('edit.sets.genericSets')}</option>
    </select>
    <select bind:value={kindFilter} aria-label={t('edit.sets.filterByType')}>
      <option value="">{t('edit.sets.allTypes')}</option>
      <option value="runes">{t('edit.sets.runePages')}</option>
      <option value="build">{t('edit.sets.builds')}</option>
      <option value="review">{t('edit.sets.toCheckCount', { count: reviewCount })}</option>
    </select>
  </div>
  <p class="muted small">{t('edit.sets.count', { count: filtered.length })}</p>

  <ul class="sets" data-tour="sets-list">
    {#each filtered.slice(0, shown) as set (set.id)}
      <li>
        <div class="main">
          <h3>
            {#if set.champ !== '*'}<ChampIcon id={set.champ} size={24} />{/if}
            <span class="kind">{KIND_LABELS[set.kind]}</span>
            {set.name}
            {#if set.review}<span class="badge">{t('edit.sets.toCheck')}</span>{/if}
            {#if isLegacy(set)}<span class="badge">{t('edit.sets.toRedo')}</span>{/if}
          </h3>
          <div class="meta">
            {t('edit.sets.usedBy', {
              champion: gameData.championName(set.champ),
              count: uses[set.id] ?? 0,
            })}
          </div>
          <div class="preview">
            {#if !isLegacy(set) && set.kind === 'runes'}
              {#each runeIcons(set) as r, i (i)}<img
                  src={r.icon}
                  alt={r.name}
                  title={r.name}
                  width="28"
                  height="28"
                  class="round"
                />{/each}
            {:else if !isLegacy(set) && set.kind === 'build'}
              {#each buildIcons(set) as it, i (i)}
                {#if it}<img
                    src={it.icon}
                    alt={it.name}
                    title={it.name}
                    width="28"
                    height="28"
                  />{:else}<span class="unknown" title={t('edit.sets.unknownItem')}>?</span>{/if}
              {/each}
            {/if}
          </div>
          {#if set.review}<p class="review">{set.review}</p>{/if}
        </div>
        <div class="actions">
          <button class="btn small" onclick={() => edit(set)}>{t('edit.common.edit')}</button>
          <button class="btn small" onclick={() => duplicate(set)}>
            {t('edit.common.duplicate')}
          </button>
          <button class="btn small danger" onclick={() => remove(set.id)}>
            {confirmDelete === set.id
              ? uses[set.id]
                ? t('edit.sets.confirmUsed', { count: uses[set.id] ?? 0 })
                : t('edit.common.confirm')
              : t('edit.common.delete')}
          </button>
        </div>
      </li>
    {:else}
      <li class="empty muted">
        {#if data.sets.length}
          <p>{t('help.screen.setsNoMatch')}</p>
          <div class="empty-actions">
            <button class="btn small" onclick={clearFilters}>
              {t('help.screen.clearFilters')}
            </button>
          </div>
        {:else}
          <p>{t('help.screen.setsNone')}</p>
        {/if}
      </li>
    {/each}
  </ul>
  {#if filtered.length > shown}
    <button class="btn more" onclick={() => (shown += PAGE)}>
      {t('edit.sets.showMore', { count: filtered.length - shown })}
    </button>
  {/if}
</section>

<Dialog
  title={editing ? (editing.kind === 'runes' ? t('edit.sets.runePage') : t('edit.sets.build')) : ''}
  bind:open={dialogOpen}
  wide
>
  {#if editing}
    <div class="fields-2">
      <div class="field">
        <label for="se-name">{t('edit.common.name')}</label>
        <input
          id="se-name"
          bind:value={editing.name}
          placeholder={editing.kind === 'runes'
            ? t('edit.sets.runesPlaceholder')
            : t('edit.sets.buildPlaceholder')}
        />
      </div>
      <div class="field">
        <label for="se-champ">{t('edit.common.champion')}</label>
        <select id="se-champ" bind:value={editing.champ}>
          <option value="*">{t('edit.common.allChampions')}</option>
          {#each gameData.sortedChampions() as c (c.id)}<option value={c.id}>
              {c.name}
            </option>{/each}
        </select>
      </div>
    </div>
    {#if editing.review}
      <div class="review-box">
        <p><strong>{t('edit.sets.toCheckLabel')}</strong> {editing.review}</p>
        <button class="btn small" onclick={verified}>{t('edit.sets.markVerified')}</button>
      </div>
    {/if}
    {#if isLegacy(editing)}
      <div class="review-box">
        <p>{t('edit.sets.legacy')}</p>
        <pre>{JSON.stringify(editing.raw, null, 1)}</pre>
        <button class="btn small" onclick={() => redo(editing!)}>{t('edit.sets.redo')}</button>
      </div>
    {:else if editing.kind === 'runes'}
      <RuneEditor page={editing} />
    {:else}
      <BuildEditor build={editing} />
      <div class="field">
        <label for="se-skills">{t('edit.sets.skillOrder')}</label>
        <input id="se-skills" bind:value={editing.sorts} placeholder="Q > E > W" />
      </div>
    {/if}
    <div class="field">
      <label for="se-desc">{t('edit.sets.desc')}</label>
      <textarea id="se-desc" bind:value={editing.desc}></textarea>
    </div>
    {#if editing.source}<p class="muted source">
        {t('edit.common.source', { source: editing.source })}
      </p>{/if}
  {/if}
  {#snippet actions()}
    <button class="btn" onclick={() => (dialogOpen = false)}>{t('edit.common.cancel')}</button>
    <button class="btn primary" onclick={save}>{t('edit.common.save')}</button>
  {/snippet}
</Dialog>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .small {
    font-size: 13px;
  }

  .sets {
    display: grid;
    gap: 10px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  .sets > li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;
    padding: 12px 14px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--panel-2);
  }

  .sets > li.empty {
    display: block;
  }

  .empty p {
    margin: 0;
  }

  .empty-actions {
    display: flex;
    gap: 6px;
    margin-top: 8px;
  }

  h3 {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    font-size: 18px;
  }

  .kind {
    padding: 2px 8px;
    border-radius: 2px;
    background: var(--accent);
    color: var(--accent-ink);
    font-size: 12px;
    font-weight: 700;
  }

  .badge {
    padding: 2px 8px;
    border: 1px solid var(--warn);
    border-radius: 2px;
    color: var(--warn);
    font-size: 12px;
    font-weight: 700;
  }

  .meta {
    font-size: 13px;
    color: var(--muted);
  }

  .preview {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    margin-top: 8px;
  }

  .preview img {
    border-radius: 2px;
  }

  .preview .round {
    border-radius: 50%;
  }

  .unknown {
    display: inline-grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 2px;
    background: var(--line);
  }

  .review {
    margin: 6px 0 0;
    font-size: 14px;
    color: var(--warn);
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .more {
    margin-top: 12px;
  }

  .review-box {
    margin-top: 12px;
    padding: 10px 12px;
    border: 1px solid var(--warn);
    border-radius: var(--radius);
  }

  .review-box p {
    margin: 0 0 8px;
  }

  pre {
    max-height: 160px;
    overflow: auto;
    font-size: 12px;
    white-space: pre-wrap;
  }

  .source {
    margin: 8px 0 0;
    font-style: italic;
  }

  @media (max-width: 600px) {
    .sets > li {
      grid-template-columns: 1fr;
    }

    .actions {
      flex-direction: row;
      flex-wrap: wrap;
    }
  }
</style>
