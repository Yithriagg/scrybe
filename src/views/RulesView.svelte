<script lang="ts">
  import ChampIcon from '../components/ChampIcon.svelte';
  import Dialog from '../components/Dialog.svelte';
  import ItemPicks from '../components/ItemPicks.svelte';
  import RuleEditor from '../components/RuleEditor.svelte';
  import { ownCopy, ownIfChanged } from '../engine/pack';
  import { context, ruleApplies } from '../engine/rules';
  import { conditionText, spellsText, type Names } from '../lib/describe';
  import { draft } from '../lib/draft.svelte';
  import { gameData } from '../lib/gameData.svelte';
  import { i18n, t } from '../lib/i18n.svelte';
  import { KIND_LABELS, newId, type Rule, type RuleKind } from '../lib/model';
  import { userData } from '../lib/userData.svelte';

  const PAGE = 60;
  const data = $derived(userData.data!);
  let champFilter = $state('');
  let kindFilter = $state<RuleKind | ''>('');
  let query = $state('');
  let shown = $state(PAGE);
  let editing = $state<Rule | null>(null);
  let dialogOpen = $state(false);
  let confirmDelete = $state<string | null>(null);

  const names: Names = $derived({
    champion: (id) => gameData.championName(id),
    spell: (key) => gameData.spells.find((s) => s.key === key)?.name ?? `#${key}`,
    tags: data.tags,
  });
  const live = $derived(draft.live && draft.lanes ? context(draft.lanes, data.champions) : null);
  const used = $derived(
    [...new Set(data.rules.map((r) => r.champ).filter((c) => c !== '*'))].sort((a, b) =>
      gameData.championName(a).localeCompare(gameData.championName(b), i18n.locale),
    ),
  );
  const fold = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const kinds = Object.keys(KIND_LABELS) as RuleKind[];
  const filtered = $derived(
    data.rules
      .filter(
        (r) =>
          (!champFilter || r.champ === champFilter) &&
          (!kindFilter || r.kind === kindFilter) &&
          (!query || fold(`${r.name} ${r.text ?? ''}`).includes(fold(query))),
      )
      .sort(
        (a, b) =>
          gameData
            .championName(a.champ)
            .localeCompare(gameData.championName(b.champ), i18n.locale) ||
          kinds.indexOf(a.kind) - kinds.indexOf(b.kind) ||
          b.prio - a.prio,
      ),
  );

  $effect(() => {
    void [champFilter, kindFilter, query];
    shown = PAGE;
  });

  function setName(id?: string) {
    const set = id ? data.sets.find((s) => s.id === id) : undefined;
    return id ? (set?.name ?? t('edit.rules.deletedSet')) : '';
  }

  function edit(rule: Rule | null) {
    const me = live?.me;
    editing = rule
      ? structuredClone($state.snapshot(rule))
      : {
          id: newId('r'),
          name: '',
          champ: champFilter || me || '*',
          prio: 1,
          conds: [],
          kind: 'conseil',
        };
    dialogOpen = true;
  }

  function clearFilters() {
    query = '';
    champFilter = '';
    kindFilter = '';
  }

  function save(rule: Rule) {
    userData.change((d) => {
      const i = d.rules.findIndex((r) => r.id === rule.id);
      if (i < 0) d.rules.push(rule);
      else d.rules[i] = ownIfChanged($state.snapshot(d.rules[i]), rule);
    });
    dialogOpen = false;
  }

  function duplicate(rule: Rule) {
    const copy = {
      ...ownCopy(structuredClone($state.snapshot(rule))),
      id: newId('r'),
      name: t('edit.common.copyName', { name: rule.name }),
    };
    userData.change((d) => {
      d.rules.splice(d.rules.findIndex((r) => r.id === rule.id) + 1, 0, copy);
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
      d.rules = d.rules.filter((r) => r.id !== id);
    });
    confirmDelete = null;
  }
</script>

<section class="card">
  <div class="head">
    <h2>{t('edit.rules.title')}</h2>
    <button class="btn primary" data-tour="rules-new" onclick={() => edit(null)}>
      {t('edit.rules.new')}
    </button>
  </div>
  <p class="muted">{t('edit.rules.intro')}</p>
  <ItemPicks />
  <div class="toolbar" data-tour="rules-filters">
    <input
      type="search"
      bind:value={query}
      placeholder={t('edit.rules.searchPlaceholder')}
      aria-label={t('edit.rules.searchLabel')}
    />
    <select bind:value={champFilter} aria-label={t('edit.common.filterByChampion')}>
      <option value="">{t('edit.common.allChampions')}</option>
      {#each used as id (id)}<option value={id}>{gameData.championName(id)}</option>{/each}
      <option value="*">{t('edit.rules.generalRules')}</option>
    </select>
    <select bind:value={kindFilter} aria-label={t('edit.rules.filterByKind')}>
      <option value="">{t('edit.rules.allKinds')}</option>
      {#each kinds as k (k)}<option value={k}>{KIND_LABELS[k]}</option>{/each}
    </select>
  </div>
  <p class="muted small">
    {live?.me
      ? t('edit.rules.countLive', {
          count: filtered.length,
          champion: gameData.championName(live.me),
        })
      : t('edit.common.ruleCount', { count: filtered.length })}
  </p>

  <ul class="rules" data-tour="rules-list">
    {#each filtered.slice(0, shown) as rule (rule.id)}
      {@const applies = live ? ruleApplies(rule, live, data.champions) : false}
      <li class:applies>
        <div class="main">
          <h3>
            {#if rule.champ !== '*'}<ChampIcon id={rule.champ} size={24} />{/if}
            {rule.name}
          </h3>
          <div class="meta">
            {t('edit.rules.meta', { champion: gameData.championName(rule.champ), prio: rule.prio })}
            {#if applies}· <span class="ok">{t('edit.rules.appliesNow')}</span>{/if}
          </div>
          <ul class="conds">
            {#each rule.conds as c, i (i)}<li>{conditionText(c, names)}</li>{:else}<li>
                {t('edit.rules.noCondition')}
              </li>{/each}
          </ul>
          <div class="effect">
            <span class="kind">{KIND_LABELS[rule.kind]}</span>
            {#if rule.kind === 'sorts'}<b>{spellsText(rule, names)}</b>{/if}
            {#if rule.kind === 'pick'}<b>
                {(rule.bonus ?? 0) > 0 ? '+' : ''}{rule.bonus ?? 0}
              </b>{/if}
            {rule.set && rule.text
              ? t('edit.rules.setWithText', { set: setName(rule.set), text: rule.text })
              : setName(rule.set) || (rule.text ?? '')}
          </div>
          {#if rule.items?.length}
            <div class="items">
              {#each rule.items as id (id)}
                {@const item = gameData.items.get(id)}
                {#if item}
                  <img src={item.icon} alt={item.name} title={item.name} width="28" height="28" />
                {/if}
              {/each}
            </div>
          {/if}
          {#if rule.source}<div class="source">
              {t('edit.common.source', { source: rule.source })}
            </div>{/if}
        </div>
        <div class="actions">
          <button class="btn small" onclick={() => edit(rule)}>{t('edit.common.edit')}</button>
          <button class="btn small" onclick={() => duplicate(rule)}>
            {t('edit.common.duplicate')}
          </button>
          <button class="btn small danger" onclick={() => remove(rule.id)}>
            {confirmDelete === rule.id ? t('edit.common.confirm') : t('edit.common.delete')}
          </button>
        </div>
      </li>
    {:else}
      <li class="empty muted">
        {#if data.rules.length}
          <p>{t('help.screen.rulesNoMatch')}</p>
          <div class="empty-actions">
            <button class="btn small" onclick={clearFilters}>
              {t('help.screen.clearFilters')}
            </button>
            <button class="btn small" onclick={() => edit(null)}>{t('edit.rules.new')}</button>
          </div>
        {:else}
          <p>{t('help.screen.rulesNone')}</p>
          <div class="empty-actions">
            <button class="btn small primary" onclick={() => edit(null)}>
              {t('edit.rules.new')}
            </button>
          </div>
        {/if}
      </li>
    {/each}
  </ul>
  {#if filtered.length > shown}
    <button class="btn more" onclick={() => (shown += PAGE)}>
      {t('edit.rules.showMore', { count: filtered.length - shown })}
    </button>
  {/if}
</section>

<Dialog
  title={editing && data.rules.some((r) => r.id === editing!.id)
    ? t('edit.rules.editTitle')
    : t('edit.rules.new')}
  bind:open={dialogOpen}
  wide
>
  {#if editing}
    <RuleEditor rule={editing} {live} onsave={save} oncancel={() => (dialogOpen = false)} />
  {/if}
</Dialog>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
  }

  p {
    margin: 8px 0 0;
  }

  .small {
    font-size: 13px;
  }

  .rules {
    display: grid;
    gap: 10px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  .rules > li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px;
    padding: 12px 14px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--panel-2);
  }

  .rules > li.applies {
    border-color: var(--accent);
  }

  .rules > li.empty {
    display: block;
  }

  .empty p {
    margin: 0;
  }

  .empty-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 8px;
  }

  h3 {
    display: flex;
    gap: 8px;
    align-items: center;
    font-size: 18px;
  }

  .meta,
  .source {
    font-size: 13px;
    color: var(--muted);
  }

  .source {
    margin-top: 6px;
    font-style: italic;
  }

  .ok {
    color: var(--accent);
    font-weight: 600;
  }

  .conds {
    margin: 6px 0 0;
    padding-left: 18px;
    font-size: 14px;
  }

  .effect {
    margin-top: 6px;
    font-size: 14px;
  }

  .items {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;
  }

  .items img {
    border-radius: 2px;
  }

  .kind {
    display: inline-block;
    margin-right: 6px;
    padding: 2px 8px;
    border-radius: 2px;
    background: var(--accent);
    color: var(--accent-ink);
    font-size: 12px;
    font-weight: 700;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .more {
    margin-top: 12px;
  }

  @media (max-width: 600px) {
    .rules > li {
      grid-template-columns: 1fr;
    }

    .actions {
      flex-direction: row;
      flex-wrap: wrap;
    }
  }
</style>
