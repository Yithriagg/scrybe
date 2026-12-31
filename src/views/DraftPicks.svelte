<script lang="ts">
  /** "Quel champion jouer ?": the user's pool ranked for the current draft (SPEC §6). */
  import ChampIcon from '../components/ChampIcon.svelte';
  import HelpTip from '../components/HelpTip.svelte';
  import type { PickScore } from '../engine/recommend';
  import { gameData } from '../lib/gameData.svelte';
  import { t } from '../lib/i18n.svelte';

  let {
    ranked,
    subtitle,
    provisional,
  }: { ranked: PickScore[]; subtitle: string; provisional: string } = $props();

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
  {#if ranked.length}
    <ol>
      {#each ranked as pick, i (pick.champ)}
        <li class:best={i === 0}>
          <div class="row">
            <ChampIcon id={pick.champ} size={32} />
            <strong>{gameData.championName(pick.champ)}</strong>
            <span class="score" class:neg={pick.score < 0}>{sign(pick.score)}</span>
          </div>
          <ul class="why">
            <!-- The first reason is the mastery (or an unknown champion): always shown. -->
            {#each pick.why.filter((w, k) => w.value || k === 0) as w, j (j)}
              <li class:pos={w.value > 0} class:neg={w.value < 0}>
                {w.label}{#if w.value}&nbsp;<b>{sign(w.value)}</b>{/if}
              </li>
            {/each}
          </ul>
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
