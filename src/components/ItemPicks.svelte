<script lang="ts">
  /**
   * Item rules written before they could hold real items: finds the items their texts name and lets
   * the user tick the ones to add to the build. Shown until every such rule has been looked at.
   */
  import { itemFinder, itemProposals, type ItemProposal } from '../engine/situational';
  import { gameData } from '../lib/gameData.svelte';
  import { i18n, t } from '../lib/i18n.svelte';
  import { userData } from '../lib/userData.svelte';
  import ChampIcon from './ChampIcon.svelte';
  import Dialog from './Dialog.svelte';

  let open = $state(false);
  /** What the dialog shows: fixed while it is open. */
  let shown = $state.raw<ItemProposal[]>([]);
  /** Ticked items, as `<rule id>:<item id>`. */
  let ticked = $state<string[]>([]);

  const find = $derived(itemFinder([...gameData.items.values()].filter((item) => item.shop)));
  const proposals = $derived(itemProposals(userData.data?.rules ?? [], find));
  const key = (rule: string, item: string) => `${rule}:${item}`;

  function review() {
    const pool = (userData.data?.pool ?? []).map((entry) => entry.champ);
    // The champions the user plays first, then the general rules, then the others by name.
    const rank = (champ: string) =>
      pool.includes(champ) ? pool.indexOf(champ) : champ === '*' ? pool.length : pool.length + 1;
    shown = proposals.toSorted(
      (a, b) =>
        rank(a.rule.champ) - rank(b.rule.champ) ||
        gameData
          .championName(a.rule.champ)
          .localeCompare(gameData.championName(b.rule.champ), i18n.locale),
    );
    ticked = shown.flatMap(({ rule, mentions }) =>
      mentions.filter((m) => m.likely).map((m) => key(rule.id, m.id)),
    );
    open = true;
  }

  function save() {
    const chosen = new Set(ticked);
    const picks = new Map(
      shown.map(({ rule, mentions }) => [
        rule.id,
        mentions.map((m) => m.id).filter((id) => chosen.has(key(rule.id, id))),
      ]),
    );
    userData.change((d) => {
      for (const rule of d.rules) {
        const items = picks.get(rule.id);
        // The rule keeps its pack: it still says the same thing.
        if (items) rule.items = items;
      }
    });
    open = false;
  }
</script>

{#if proposals.length}
  <div class="banner" role="status">
    <p>{t('edit.itemPicks.banner', { count: proposals.length })}</p>
    <button class="btn small primary" onclick={review}>{t('edit.itemPicks.open')}</button>
  </div>
{/if}

<Dialog title={t('edit.itemPicks.title')} bind:open wide>
  <p class="muted">{t('edit.itemPicks.intro')}</p>
  <ul class="rules">
    {#each shown as { rule, mentions } (rule.id)}
      <li>
        <h3>
          {#if rule.champ !== '*'}<ChampIcon id={rule.champ} size={24} />{/if}
          {gameData.championName(rule.champ)} · {rule.name}
        </h3>
        <p>{rule.text}</p>
        <div class="items">
          {#each mentions as { id } (id)}
            {@const item = gameData.items.get(id)}
            <label>
              <input type="checkbox" value={key(rule.id, id)} bind:group={ticked} />
              {#if item}<img src={item.icon} alt="" width="28" height="28" />{/if}
              {item?.name ?? id}
            </label>
          {/each}
        </div>
      </li>
    {/each}
  </ul>
  {#snippet actions()}
    <button class="btn" onclick={() => (open = false)}>{t('edit.common.cancel')}</button>
    <button class="btn primary" onclick={save}>{t('edit.itemPicks.save')}</button>
  {/snippet}
</Dialog>

<style>
  .banner {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    align-items: center;
    margin-top: 12px;
    padding: 10px 14px;
    border-left: 4px solid var(--accent);
    border-radius: var(--radius);
    background: var(--panel-2);
  }

  .banner p {
    flex: 1 1 260px;
    margin: 0;
  }

  .rules {
    display: grid;
    gap: 10px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  .rules li {
    padding: 10px 14px;
    border-radius: var(--radius);
    background: var(--panel-2);
  }

  h3 {
    display: flex;
    gap: 8px;
    align-items: center;
    font-size: 16px;
  }

  .rules p {
    margin: 6px 0;
    font-size: 14px;
  }

  .items {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
  }

  label {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    min-height: 32px;
    font-size: 14px;
    cursor: pointer;
  }

  img {
    border-radius: 2px;
  }
</style>
