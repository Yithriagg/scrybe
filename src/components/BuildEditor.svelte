<script lang="ts">
  /** The 4 item lists of a build, with autocomplete, reorder and remove. Edits `build` in place. */
  import { gameData } from '../lib/gameData.svelte';
  import { i18n, t } from '../lib/i18n.svelte';
  import { BUILD_LISTS, isItemId, type BuildList, type BuildSet } from '../lib/model';
  import Picker from './Picker.svelte';

  let { build }: { build: BuildSet } = $props();

  const options = $derived(
    [...gameData.items.values()]
      .filter((i) => i.shop)
      .sort((a, b) => a.name.localeCompare(b.name, i18n.locale))
      .map((i) => ({
        value: i.id,
        name: i.name,
        icon: i.icon,
        hint: t('edit.common.gold', { gold: i.gold }),
      })),
  );
  const item = (entry: string) => (isItemId(entry) ? gameData.items.get(entry) : undefined);
  const unknown = $derived(
    Object.values(build.items)
      .flat()
      .filter((e) => !item(e)),
  );

  function move(list: BuildList, i: number, by: number) {
    const items = build.items[list];
    const j = i + by;
    if (j < 0 || j >= items.length) return;
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
</script>

{#each BUILD_LISTS as [list, label] (list)}
  <div class="field">
    <span class="label">{label}</span>
    <div class="items">
      {#each build.items[list] as entry, i (entry + i)}
        {@const known = item(entry)}
        <span class="item" class:bad={!known}>
          {#if list === 'core'}<b>{i + 1}</b>{/if}
          {#if known}
            <img src={known.icon} alt="" width="32" height="32" />
            {known.name}
          {:else}
            <span class="placeholder" aria-hidden="true">?</span>
            {entry}
            <small>
              {isItemId(entry) ? t('edit.buildEditor.unknownItem') : t('edit.buildEditor.text')}
            </small>
          {/if}
          <span class="tools">
            <button
              onclick={() => move(list, i, -1)}
              disabled={i === 0}
              aria-label={t('edit.buildEditor.moveUp', { name: known?.name ?? entry })}
            >
              ‹
            </button>
            <button
              onclick={() => move(list, i, 1)}
              disabled={i === build.items[list].length - 1}
              aria-label={t('edit.buildEditor.moveDown', { name: known?.name ?? entry })}
            >
              ›
            </button>
            <button
              onclick={() => build.items[list].splice(i, 1)}
              aria-label={t('edit.common.removeNamed', { name: known?.name ?? entry })}
            >
              ✕
            </button>
          </span>
        </span>
      {:else}
        <span class="muted">{t('edit.buildEditor.empty')}</span>
      {/each}
    </div>
    <Picker
      {options}
      label={t('edit.buildEditor.addTo', { list: label })}
      placeholder={t('edit.buildEditor.itemPlaceholder')}
      allowText
      onpick={(v) => build.items[list].push(String(v))}
    />
  </div>
{/each}
<p class:warn-text={unknown.length} role="status">
  {unknown.length
    ? t('edit.buildEditor.unknown', { count: unknown.length, items: unknown.join(', ') })
    : t('edit.buildEditor.allKnown')}
</p>

<style>
  .items {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 4px;
  }

  .item {
    display: inline-flex;
    gap: 6px;
    align-items: center;
    padding: 3px 4px 3px 6px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--panel-2);
    font-size: 14px;
  }

  .item.bad {
    border-color: var(--warn);
  }

  .item img,
  .placeholder {
    border-radius: 2px;
  }

  .placeholder {
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    background: var(--line);
    font-weight: 700;
  }

  .item b {
    color: var(--accent);
  }

  .tools {
    display: inline-flex;
  }

  .tools button {
    min-width: 26px;
    min-height: 30px;
    border: 0;
    background: none;
    color: var(--muted);
  }

  .tools button:disabled {
    opacity: 0.3;
  }

  p {
    margin: 10px 0 0;
  }
</style>
