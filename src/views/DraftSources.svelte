<script lang="ts">
  /** "Comparer avec internet": source pages for the current matchup (SPEC §8, phase 7). */
  import { invoke } from '@tauri-apps/api/core';
  import HelpTip from '../components/HelpTip.svelte';
  import { roleWarnings, sourceGroups, type SourceChamp } from '../engine/sources';
  import { gameData } from '../lib/gameData.svelte';
  import { fromBackend, t } from '../lib/i18n.svelte';
  import type { Lane } from '../lib/model';
  import { userData } from '../lib/userData.svelte';

  interface Props {
    /** Client keys of the user's champion and lane opponent (0 or undefined when unknown). */
    meKey?: number;
    oppKey?: number;
    oppSupposed: boolean;
    lane: Lane | null;
  }
  let { meKey, oppKey, oppSupposed, lane }: Props = $props();

  let error = $state('');
  let opened = $state('');

  function source(key: number | undefined): SourceChamp | null {
    const c = key ? gameData.champion(key) : undefined;
    if (!c) return null;
    const lanes = userData.data?.champions[c.id]?.lanes ?? c.lanes;
    return { id: c.id, nameEn: c.nameEn, name: c.name, lanes };
  }

  const me = $derived(source(meKey));
  const opp = $derived(source(oppKey));
  const groups = $derived(me && lane ? sourceGroups(me, opp, lane) : []);
  const warnings = $derived(me && lane ? roleWarnings(me, opp, lane) : []);

  async function open(url: string, title: string) {
    error = '';
    try {
      await invoke('open_source', { url, title });
      opened = url;
    } catch (e) {
      error = fromBackend(String(e));
    }
  }
</script>

<section class="card" data-tour="draft-sources">
  <h2>{t('draft.sources.title')} <HelpTip text={t('help.tip.sources')} /></h2>
  {#if !me}
    <p class="muted">{t('draft.sources.pickFirst')}</p>
  {:else if !lane}
    <p class="muted">{t('draft.sources.noLane')}</p>
  {:else}
    <p class="muted small">{t('draft.sources.help')}</p>
    {#if oppSupposed}
      <p class="warn-text small">{t('draft.sources.oppSupposed')}</p>
    {/if}
    {#each warnings as warning (warning)}
      <p class="warn-text small">⚠ {warning}</p>
    {/each}
    {#each groups as group (group.title)}
      <div class="group">
        <h3>{group.title}</h3>
        <div class="links">
          {#each group.links as link (link.url)}
            <button
              class="btn small"
              class:current={opened === link.url}
              title={link.url}
              onclick={() => open(link.url, `${link.site} · ${group.title}`)}
            >
              {link.label}
            </button>
          {/each}
        </div>
        {#if group.note}<p class="muted small">{group.note}</p>{/if}
      </div>
    {/each}
    {#if error}<p class="error small" role="alert">{error}</p>{/if}
  {/if}
</section>

<style>
  h3 {
    margin: 0 0 6px;
    font-size: 14px;
  }

  .group {
    margin-top: 12px;
  }

  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .current {
    border-color: var(--accent);
  }

  .small {
    margin: 6px 0 0;
    font-size: 13px;
  }
</style>
