<script lang="ts">
  /** Rune page picker laid out like the client (SPEC §9). Edits `page` in place. */
  import { gameData, type Rune } from '../lib/gameData.svelte';
  import { t } from '../lib/i18n.svelte';
  import { SHARD_ROWS, type RuneSet } from '../lib/model';

  let { page }: { page: RuneSet } = $props();

  const primary = $derived(gameData.trees.find((tree) => tree.id === page.p));
  const secondary = $derived(gameData.trees.find((tree) => tree.id === page.s));
  const rune = (id: number) => gameData.runes.get(id);

  function setPrimary(id: number) {
    if (id === page.p) return;
    if (id === page.s) {
      page.s = page.p;
      page.sr = [];
    }
    page.p = id;
    page.key = null;
    page.pr = [null, null, null];
  }

  function setSecondary(id: number) {
    if (id === page.s || id === page.p) return;
    page.s = id;
    page.sr = [];
  }

  /** Two secondary runes on different rows: a rune replaces the one of its row, else the oldest. */
  function toggleSecondary(id: number) {
    const rows = secondary?.slots ?? [];
    const rowOf = (r: number) => rows.findIndex((row) => row.some((x) => x.id === r));
    if (page.sr.includes(id)) {
      page.sr = page.sr.filter((x) => x !== id);
      return;
    }
    const same = page.sr.findIndex((x) => rowOf(x) === rowOf(id));
    if (same >= 0) page.sr[same] = id;
    else page.sr = [...page.sr, id].slice(-2);
  }

  const missing = $derived(
    [
      !page.key && t('edit.runeEditor.missingKeystone'),
      page.pr.some((v) => !v) && t('edit.runeEditor.missingPrimary'),
      page.sr.length < 2 && t('edit.runeEditor.missingSecondary'),
      page.sh.length < 3 && t('edit.runeEditor.missingShards'),
    ].filter(Boolean),
  );
</script>

{#snippet runeButton(r: Rune | undefined, on: boolean, onclick: () => void, big = false)}
  {#if r}
    <button class="rune" class:on class:big aria-pressed={on} title={r.name} {onclick}>
      <img src={r.icon} alt="" width={big ? 44 : 32} height={big ? 44 : 32} />
      <span>{r.name}</span>
    </button>
  {/if}
{/snippet}

<div class="pages">
  <div class="tree">
    <span class="label">{t('edit.runeEditor.primary')}</span>
    <div class="styles">
      {#each gameData.trees as tree (tree.id)}
        {@render runeButton(tree, tree.id === page.p, () => setPrimary(tree.id))}
      {/each}
    </div>
    {#if primary}
      {#each primary.slots as row, i (i)}
        <div class="row" class:keys={i === 0}>
          {#each row as r (r.id)}
            {@render runeButton(
              r,
              i === 0 ? page.key === r.id : page.pr[i - 1] === r.id,
              () => (i === 0 ? (page.key = r.id) : (page.pr[i - 1] = r.id)),
              i === 0,
            )}
          {/each}
        </div>
      {/each}
    {/if}
  </div>

  <div class="tree">
    <span class="label">{t('edit.runeEditor.secondary')}</span>
    <div class="styles">
      {#each gameData.trees.filter((tree) => tree.id !== page.p) as tree (tree.id)}
        {@render runeButton(tree, tree.id === page.s, () => setSecondary(tree.id))}
      {/each}
    </div>
    {#if secondary}
      {#each secondary.slots.slice(1) as row, i (i)}
        <div class="row">
          {#each row as r (r.id)}
            {@render runeButton(r, page.sr.includes(r.id), () => toggleSecondary(r.id))}
          {/each}
        </div>
      {/each}
    {/if}
    <span class="label">{t('edit.runeEditor.shards')}</span>
    {#each SHARD_ROWS as row, i (i)}
      <div class="row">
        {#each row as id (id)}
          {@render runeButton(rune(id), page.sh[i] === id, () => (page.sh[i] = id))}
        {/each}
      </div>
    {/each}
  </div>
</div>
<p class:warn-text={missing.length} role="status">
  {missing.length
    ? t('edit.runeEditor.incomplete', { missing: missing.join(', ') })
    : t('edit.runeEditor.complete')}
</p>

<style>
  .pages {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 16px;
    margin-top: 12px;
  }

  .tree {
    display: grid;
    gap: 6px;
    align-content: start;
  }

  .label {
    margin-top: 6px;
    font-size: 14px;
    font-weight: 600;
    color: var(--muted);
  }

  .styles,
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }

  .row.keys {
    padding-bottom: 6px;
    border-bottom: 1px solid var(--line);
  }

  .rune {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    gap: 2px;
    align-items: center;
    min-width: 64px;
    padding: 4px;
    border: 1px solid transparent;
    border-radius: var(--radius);
    background: none;
    font-size: 11px;
    line-height: 1.2;
    text-align: center;
    color: var(--muted);
  }

  .rune img {
    border-radius: 50%;
    filter: grayscale(1) opacity(0.55);
  }

  .rune.on {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 14%, transparent);
    color: var(--ink);
    font-weight: 600;
  }

  .rune.on img,
  .rune:hover img {
    filter: none;
  }

  p {
    margin: 10px 0 0;
  }
</style>
