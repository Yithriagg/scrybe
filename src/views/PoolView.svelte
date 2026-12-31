<script lang="ts">
  import ChampIcon from '../components/ChampIcon.svelte';
  import HelpTip from '../components/HelpTip.svelte';
  import Picker from '../components/Picker.svelte';
  import { gameData } from '../lib/gameData.svelte';
  import { t } from '../lib/i18n.svelte';
  import { MASTERY_LABELS, type Mastery } from '../lib/model';
  import { userData } from '../lib/userData.svelte';

  const data = $derived(userData.data!);
  let level = $state<Mastery>('conf');
  const levels = Object.entries(MASTERY_LABELS) as [Mastery, string][];
  const candidates = $derived(
    gameData
      .sortedChampions()
      .filter((c) => !data.pool.some((p) => p.champ === c.id))
      .map((c) => ({ value: c.id, name: c.name, icon: c.icon })),
  );

  function add(id: string) {
    userData.change((d) => {
      if (!d.pool.some((p) => p.champ === id)) d.pool.push({ champ: id, lvl: level });
    });
  }

  function setLevel(index: number, lvl: Mastery) {
    userData.change((d) => {
      d.pool[index]!.lvl = lvl;
    });
  }

  function remove(index: number) {
    userData.change((d) => {
      d.pool.splice(index, 1);
    });
  }

  const rules = (id: string) => data.rules.filter((r) => r.champ === id).length;
</script>

<section class="card" data-tour="pool-list">
  <h2>{t('edit.pool.title')} <HelpTip text={t('help.screen.mastery')} /></h2>
  <p class="muted">{t('edit.pool.intro')}</p>
  {#if data.pool.length}
    <ul>
      {#each data.pool as entry, i (entry.champ)}
        <li>
          <ChampIcon id={entry.champ} size={40} />
          <span class="name">
            <strong>{gameData.championName(entry.champ)}</strong>
            <small class="muted">{t('edit.pool.ownRules', { count: rules(entry.champ) })}</small>
          </span>
          <select
            value={entry.lvl}
            aria-label={t('edit.pool.masteryOf', { champion: gameData.championName(entry.champ) })}
            onchange={(e) => setLevel(i, e.currentTarget.value as Mastery)}
          >
            {#each levels as [value, label] (value)}<option {value}>{label}</option>{/each}
          </select>
          <button class="btn small danger" onclick={() => remove(i)}>
            {t('edit.pool.remove')}
          </button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="empty">{t('help.screen.poolEmpty')}</p>
  {/if}
  <div class="toolbar" data-tour="pool-add">
    <div class="add">
      <Picker
        options={candidates}
        label={t('edit.pool.addLabel')}
        placeholder={t('edit.common.addChampionPlaceholder')}
        onpick={(id) => add(String(id))}
      />
    </div>
    <select bind:value={level} aria-label={t('edit.pool.addedMastery')}>
      {#each levels as [value, label] (value)}<option {value}>{label}</option>{/each}
    </select>
  </div>
</section>

<style>
  p {
    margin: 8px 0 0;
  }

  ul {
    display: grid;
    gap: 6px;
    margin: 14px 0 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    gap: 12px;
    align-items: center;
    padding: 6px 10px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--panel-2);
  }

  .name {
    display: grid;
    flex: 1;
  }

  li select {
    min-height: 40px;
    padding: 4px 8px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--panel);
  }

  .add {
    flex: 1 1 240px;
  }

  .empty {
    padding: 12px 14px;
    border: 1px dashed var(--line);
    border-radius: var(--radius);
  }
</style>
