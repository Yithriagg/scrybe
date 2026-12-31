<script lang="ts">
  /** "Quel champion jouer ?": the user's pool ranked for the current draft (SPEC §6). */
  import ChampIcon from '../components/ChampIcon.svelte';
  import HelpTip from '../components/HelpTip.svelte';
  import type { Unavailable } from '../engine/draft';
  import type { PickScore } from '../engine/recommend';
  import { gameData } from '../lib/gameData.svelte';
  import { t } from '../lib/i18n.svelte';

  let {
    ranked,
    gone,
    subtitle,
    provisional,
  }: {
    ranked: PickScore[];
    /** Champions that can no longer be picked: kept in the list, but small and grey. */
    gone: Record<string, Unavailable>;
    subtitle: string;
    provisional: string;
  } = $props();

  const best = $derived(ranked.find((pick) => !gone[pick.champ])?.champ);
  const GONE = {
    banned: 'draft.picks.banned',
    ally: 'draft.picks.takenByAlly',
    enemy: 'draft.picks.takenByEnemy',
  } as const;

  const sign = (v: number) => (v > 0 ? `+${v}` : `${v}`);
</script>

<section class="card" data-tour="draft-picks">
  <div class="head">
    <h2>{t('draft.picks.title')}</h2>
    <HelpTip text={t('help.tip.picks')} />
    {#if provisional}<span class="badge" title={provisional}>
        {t('draft.provisionalBadge')}
      </span>{/if}
    <a class="btn small" href="#pool">{t('common.tab.pool')}</a>
  </div>
  <p class="muted small">{subtitle}</p>
  {#if ranked.length && !best}
    <p class="small none-left">{t('draft.picks.noneLeft')}</p>
  {/if}
  {#if ranked.length}
    <ol>
      {#each ranked as pick (pick.champ)}
        {@const why = gone[pick.champ]}
        <li class:best={pick.champ === best} class:gone={why}>
          <div class="row">
            <ChampIcon id={pick.champ} size={why ? 20 : 32} />
            <strong>{gameData.championName(pick.champ)}</strong>
            {#if why}<span class="why-gone">{t(GONE[why])}</span>{/if}
            <span class="score" class:neg={pick.score < 0}>{sign(pick.score)}</span>
          </div>
          {#if !why}
            <ul class="why">
              <!-- The first reason is the mastery (or an unknown champion): always shown. -->
              {#each pick.why.filter((w, k) => w.value || k === 0) as w, j (j)}
                <li class:pos={w.value > 0} class:neg={w.value < 0}>
                  {w.label}{#if w.value}&nbsp;<b>{sign(w.value)}</b>{/if}
                </li>
              {/each}
            </ul>
          {/if}
        </li>
      {/each}
    </ol>
  {:else}
    <p class="muted">{t('draft.picks.empty', { tab: t('common.tab.pool') })}</p>
  {/if}
</section>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: baseline;
  }

  .head .btn {
    margin-left: auto;
    color: inherit;
    text-decoration: none;
  }

  .badge {
    padding: 2px 8px;
    border-radius: var(--radius);
    background: var(--warn-bg);
    color: var(--warn);
    font-size: 13px;
    font-weight: 700;
  }

  .small {
    margin: 4px 0 0;
    font-size: 14px;
  }

  ol {
    display: grid;
    gap: 8px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  ol > li {
    padding: 10px 12px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--panel-2);
  }

  ol > li.best {
    border-color: var(--accent);
    box-shadow: inset 4px 0 0 var(--accent);
  }

  ol > li.gone {
    padding: 4px 12px;
    background: none;
    color: var(--muted);
    font-size: 14px;
  }

  .gone strong {
    text-decoration: line-through;
  }

  .gone :global(img) {
    filter: grayscale(1);
    opacity: 0.6;
  }

  .gone .score {
    color: var(--muted);
    font-size: 14px;
  }

  .why-gone {
    font-size: 13px;
  }

  .none-left {
    color: var(--warn);
  }

  .row {
    display: flex;
    gap: 10px;
    align-items: center;
  }

  .score {
    margin-left: auto;
    font-size: 18px;
    font-weight: 700;
    color: var(--accent);
  }

  .score.neg {
    color: var(--enemy);
  }

  .why {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }

  .why li {
    padding: 2px 8px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    font-size: 13px;
  }

  .why li.pos b {
    color: var(--accent);
  }

  .why li.neg b {
    color: var(--enemy);
  }
</style>
