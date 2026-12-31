<script lang="ts">
  import base from '../../data/champions-base.json';
  import ChampIcon from '../components/ChampIcon.svelte';
  import Dialog from '../components/Dialog.svelte';
  import HelpTip from '../components/HelpTip.svelte';
  import Picker from '../components/Picker.svelte';
  import { baseChampion } from '../engine/importData';
  import { gameData } from '../lib/gameData.svelte';
  import { i18n, t } from '../lib/i18n.svelte';
  import {
    DAMAGE_TAGS,
    LANE_LABELS,
    LANES,
    TAG_GROUPS,
    tagGroupFromLabel,
    tagGroupLabel,
    type ChampionData,
    type Lane,
  } from '../lib/model';
  import { onboarding } from '../lib/onboarding.svelte';
  import { userData } from '../lib/userData.svelte';

  const data = $derived(userData.data!);
  let query = $state('');
  let tagFilter = $state('');
  let editing = $state<{ id: string; lanes: Lane[]; tags: string[] } | null>(null);
  let dialogOpen = $state(false);
  let confirmTag = $state<string | null>(null);

  const fold = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const groups = $derived([
    ...TAG_GROUPS,
    ...new Set(data.tags.map((tag) => tag.g).filter((g) => !TAG_GROUPS.includes(g))),
  ]);
  const tagLabel = (code: string) => data.tags.find((tag) => tag.c === code)?.l ?? code;

  const rows = $derived(
    Object.entries(data.champions)
      .map(([id, c]) => ({
        id,
        c,
        name: gameData.championName(id),
        en: gameData.championsById.get(id)?.nameEn ?? id,
      }))
      .filter(
        (r) =>
          (!query || fold(r.name).includes(fold(query)) || fold(r.en).includes(fold(query))) &&
          (!tagFilter || r.c.tags.includes(tagFilter)),
      )
      .sort((a, b) => a.name.localeCompare(b.name, i18n.locale)),
  );
  const missing = $derived(
    gameData
      .sortedChampions()
      .filter((c) => !data.champions[c.id])
      .map((c) => ({ value: c.id, name: c.name, icon: c.icon })),
  );

  function edit(id: string, c: ChampionData) {
    editing = { id, lanes: [...c.lanes], tags: [...c.tags] };
    dialogOpen = true;
  }

  function toggleLane(lane: Lane) {
    if (!editing) return;
    editing.lanes = editing.lanes.includes(lane)
      ? editing.lanes.filter((l) => l !== lane)
      : [...editing.lanes, lane];
  }

  function toggleTag(code: string) {
    if (!editing) return;
    editing.tags = editing.tags.includes(code)
      ? editing.tags.filter((tag) => tag !== code)
      : [...editing.tags, code];
  }

  function save() {
    const e = editing;
    if (!e) return;
    const before = data.champions[e.id];
    const changed =
      !before ||
      before.lanes.join() !== e.lanes.join() ||
      [...before.tags].sort().join() !== [...e.tags].sort().join();
    userData.change((d) => {
      d.champions[e.id] = { lanes: e.lanes, tags: e.tags, edited: true };
    });
    if (changed) onboarding.mark('champions');
    dialogOpen = false;
  }

  function reset() {
    const e = editing;
    const original = e && gameData.catalog ? baseChampion(base, gameData.catalog, e.id) : undefined;
    if (!e || !original) return;
    userData.change((d) => {
      d.champions[e.id] = original;
    });
    dialogOpen = false;
  }

  function remove() {
    const e = editing;
    if (!e) return;
    userData.change((d) => {
      delete d.champions[e.id];
    });
    dialogOpen = false;
  }

  function addChampion(id: string) {
    userData.change((d) => {
      d.champions[id] = { lanes: [], tags: [], edited: true };
    });
    edit(id, { lanes: [], tags: [] });
  }

  /** Renames a tag code everywhere it is used (prototype behaviour). */
  function renameTag(index: number, field: 'c' | 'l' | 'g', value: string) {
    const v = value.trim();
    const tag = data.tags[index];
    if (!v || !tag || (field === 'c' && data.tags.some((tag) => tag.c === v))) return;
    userData.change((d) => {
      const tag = d.tags[index]!;
      if (field === 'c') {
        const old = tag.c;
        for (const c of Object.values(d.champions)) c.tags = c.tags.map((x) => (x === old ? v : x));
        for (const r of d.rules) for (const c of r.conds) if (c.tag === old) c.tag = v;
      }
      tag[field] = v;
    });
  }

  function deleteTag(code: string) {
    if (confirmTag !== code) {
      confirmTag = code;
      return;
    }
    userData.change((d) => {
      d.tags = d.tags.filter((tag) => tag.c !== code);
      for (const c of Object.values(d.champions)) c.tags = c.tags.filter((x) => x !== code);
    });
    confirmTag = null;
  }

  function addTag() {
    let k = 1;
    while (data.tags.some((tag) => tag.c === `T${k}`)) k++;
    userData.change((d) => d.tags.push({ c: `T${k}`, l: t('edit.champions.newTag'), g: 'Profil' }));
  }

  const usedBy = (code: string) =>
    data.rules.filter((r) => r.conds.some((c) => c.tag === code)).length;
</script>

<details class="card tags" data-tour="champions-tags">
  <summary>{t('edit.champions.manageTags', { count: data.tags.length })}</summary>
  <p class="muted">
    {t('edit.champions.tagsIntro')}
    <HelpTip text={t('help.screen.tags')} />
  </p>
  <div class="tag-rows">
    {#each data.tags as tag, i (tag.c)}
      <div class="tag-row">
        <input
          value={tag.c}
          aria-label={t('edit.champions.code')}
          disabled={DAMAGE_TAGS.includes(tag.c)}
          onchange={(e) => renameTag(i, 'c', e.currentTarget.value)}
        />
        <input
          value={tag.l}
          aria-label={t('edit.champions.label')}
          onchange={(e) => renameTag(i, 'l', e.currentTarget.value)}
        />
        <input
          value={tagGroupLabel(tag.g)}
          aria-label={t('edit.champions.group')}
          list="tag-groups"
          onchange={(e) => renameTag(i, 'g', tagGroupFromLabel(e.currentTarget.value))}
        />
        <span class="muted small">{t('edit.common.ruleCount', { count: usedBy(tag.c) })}</span>
        {#if !DAMAGE_TAGS.includes(tag.c)}
          <button class="btn small danger" onclick={() => deleteTag(tag.c)}>
            {confirmTag === tag.c ? t('edit.common.confirm') : t('edit.common.delete')}
          </button>
        {/if}
      </div>
    {/each}
  </div>
  <datalist id="tag-groups">
    {#each groups as g (g)}<option value={tagGroupLabel(g)}></option>{/each}
  </datalist>
  <button class="btn" onclick={addTag}>{t('edit.champions.addTag')}</button>
</details>

<section class="card" data-tour="champions-list">
  <h2>{t('edit.champions.title')}</h2>
  <p class="muted">{t('edit.champions.intro')}</p>
  <div class="toolbar">
    <input
      type="search"
      bind:value={query}
      placeholder={t('edit.champions.searchPlaceholder')}
      aria-label={t('edit.champions.searchLabel')}
    />
    <select bind:value={tagFilter} aria-label={t('edit.champions.filterByTag')}>
      <option value="">{t('edit.champions.allTags')}</option>
      {#each data.tags as tag (tag.c)}<option value={tag.c}>{tag.l}</option>{/each}
    </select>
    {#if missing.length}
      <div class="add">
        <Picker
          options={missing}
          label={t('edit.champions.addLabel')}
          placeholder={t('edit.common.addChampionPlaceholder')}
          onpick={(id) => addChampion(String(id))}
        />
      </div>
    {/if}
  </div>
  <p class="muted small">{t('edit.champions.count', { count: rows.length })}</p>
  <ul class="champ-list">
    {#each rows as row (row.id)}
      <li>
        <button class="row" onclick={() => edit(row.id, row.c)}>
          <ChampIcon id={row.id} size={36} />
          <span class="name">
            <strong>{row.name}</strong>{#if row.c.edited}<small>
                {t('edit.champions.edited')}
              </small>{/if}
          </span>
          <span class="lanes">
            {row.c.lanes.map((l) => LANE_LABELS[l]).join(' › ') || t('edit.champions.noLane')}
          </span>
          <span class="chips">
            {#each row.c.tags as code (code)}<span class="chip">{tagLabel(code)}</span>{/each}
          </span>
        </button>
      </li>
    {:else}
      <li class="empty muted">
        {t('help.screen.championsNone')}
        <button
          class="btn small"
          onclick={() => {
            query = '';
            tagFilter = '';
          }}
        >
          {t('help.screen.clearFilters')}
        </button>
      </li>
    {/each}
  </ul>
</section>

<Dialog title={editing ? gameData.championName(editing.id) : ''} bind:open={dialogOpen}>
  {#if editing}
    <div class="field">
      <span class="label">
        {t('edit.champions.lanesLabel')}
        <HelpTip text={t('help.screen.lanes')} />
      </span>
      <div class="lane-buttons">
        {#each LANES as lane (lane)}
          {@const rank = editing.lanes.indexOf(lane)}
          <button
            class="btn"
            class:on={rank >= 0}
            aria-pressed={rank >= 0}
            onclick={() => toggleLane(lane)}
          >
            {#if rank >= 0}<b>{rank + 1}</b>{/if}
            {LANE_LABELS[lane]}
          </button>
        {/each}
      </div>
    </div>
    {#each groups as g (g)}
      {@const tags = data.tags.filter((tag) => tag.g === g)}
      {#if tags.length}
        <div class="field">
          <span class="label">{tagGroupLabel(g)}</span>
          <div class="tag-checks">
            {#each tags as tag (tag.c)}
              <label>
                <input
                  type="checkbox"
                  checked={editing.tags.includes(tag.c)}
                  onchange={() => toggleTag(tag.c)}
                />{tag.l}
              </label>
            {/each}
          </div>
        </div>
      {/if}
    {/each}
  {/if}
  {#snippet actions()}
    {#if editing && gameData.catalog && baseChampion(base, gameData.catalog, editing.id)}
      <button class="btn" onclick={reset}>{t('edit.champions.reset')}</button>
    {:else}
      <button class="btn danger" onclick={remove}>{t('edit.champions.removeFromList')}</button>
    {/if}
    <button class="btn" onclick={() => (dialogOpen = false)}>{t('edit.common.cancel')}</button>
    <button class="btn primary" onclick={save}>{t('edit.common.save')}</button>
  {/snippet}
</Dialog>

<style>
  .tags {
    margin-bottom: 16px;
  }

  summary {
    cursor: pointer;
    font-weight: 600;
  }

  p {
    margin: 8px 0 0;
  }

  .small {
    font-size: 13px;
  }

  .tag-rows {
    display: grid;
    gap: 6px;
    margin: 12px 0;
  }

  .tag-row {
    display: grid;
    grid-template-columns: 80px minmax(0, 1fr) minmax(0, 1fr) 90px auto;
    gap: 6px;
    align-items: center;
  }

  .tag-row input {
    min-height: 36px;
    padding: 4px 8px;
    border: 1px solid var(--line);
    border-radius: 2px;
    background: var(--panel-2);
  }

  .add {
    flex: 1 1 220px;
  }

  .empty {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    padding: 12px 10px;
  }

  .champ-list {
    display: grid;
    gap: 4px;
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }

  .row {
    display: grid;
    grid-template-columns: 36px minmax(120px, 1fr) minmax(120px, 1fr) minmax(0, 2fr);
    gap: 12px;
    align-items: center;
    width: 100%;
    padding: 6px 10px;
    border: 1px solid transparent;
    border-radius: var(--radius);
    background: none;
    text-align: left;
  }

  .row:hover {
    border-color: var(--line);
    background: var(--panel-2);
  }

  .name small {
    color: var(--accent);
  }

  .lanes {
    color: var(--muted);
    font-size: 14px;
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .lane-buttons,
  .tag-checks {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
  }

  .lane-buttons {
    gap: 6px;
  }

  .lane-buttons .on {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 18%, var(--panel-2));
  }

  .lane-buttons b {
    margin-right: 4px;
    color: var(--accent);
  }

  .tag-checks input {
    width: 20px;
    height: 20px;
  }

  .tag-checks label {
    display: flex;
    gap: 6px;
    align-items: center;
    min-height: 32px;
  }

  @media (max-width: 700px) {
    .row {
      grid-template-columns: 36px minmax(0, 1fr);
    }

    .tag-row {
      grid-template-columns: 70px minmax(0, 1fr) minmax(0, 1fr);
    }
  }
</style>
