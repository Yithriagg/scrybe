<script lang="ts">
  /** Both teams at a glance: damage profile, key tags and alerts (SPEC §4). */
  import type { Analysis } from '../engine/recommend';
  import type { TeamStats } from '../engine/rules';
  import { t } from '../lib/i18n.svelte';
  import type { TagDef } from '../lib/model';

  let { analysis, tags, provisional }: { analysis: Analysis; tags: TagDef[]; provisional: string } =
    $props();

  const KEYS = ['FL', 'EG', 'CC', 'PE', 'HL', 'SH', 'AS', 'PK', 'SP', 'RG'];
  const label = (code: string) => tags.find((tag) => tag.c === code)?.l ?? code;
  const teams = $derived([
    {
      side: 'ally',
      title: t('draft.team.ally'),
      stats: analysis.ally,
      alerts: analysis.allyAlerts,
    },
    {
      side: 'enemy',
      title: t('draft.team.enemy'),
      stats: analysis.enemy,
      alerts: analysis.enemyAlerts,
    },
  ] as { side: string; title: string; stats: TeamStats; alerts: string[] }[]);
</script>

<section class="card" data-tour="draft-analysis">
  <div class="head">
    <h2>{t('draft.analysis.title')}</h2>
    {#if provisional}<span class="badge" title={provisional}>
        {t('draft.provisionalBadge')}
      </span>{/if}
  </div>
  {#if provisional}<p class="muted small">{provisional}</p>{/if}
  <div class="teams">
    {#each teams as team (team.side)}
      {@const s = team.stats}
      <div>
        <h3 class={team.side}>{team.title}</h3>
        {#if s.n === 0}
          <p class="muted small">{t('draft.analysis.noChampion')}</p>
        {:else}
          <div
            class="dmg"
            role="img"
            aria-label={t('draft.analysis.damageAria', { ad: s.ad, ap: s.ap })}
          >
            <i class="ad" style:width="{s.raw ? s.ad : 0}%"></i>
            <i class="ap" style:width="{s.raw ? s.ap : 0}%"></i>
          </div>
          <div class="dl">
            <span>{t('draft.analysis.ad', { pct: s.raw ? s.ad : 0 })}</span><span>
              {t('draft.analysis.ap', { pct: s.raw ? s.ap : 0 })}
            </span>
          </div>
          <ul class="chips">
            {#each KEYS as code (code)}
              <li class:zero={!s.count[code]}>{label(code)} <b>{s.count[code] ?? 0}</b></li>
            {/each}
          </ul>
          {#if team.alerts.length}
            <ul class="alerts">
              {#each team.alerts as alert (alert)}<li>{alert}</li>{/each}
            </ul>
          {/if}
        {/if}
      </div>
    {/each}
  </div>
</section>

<style>
  .head {
    display: flex;
    gap: 12px;
    align-items: baseline;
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

  .teams {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 16px 32px;
    margin-top: 12px;
  }

  h3 {
    margin: 0 0 8px;
    font-size: 18px;
  }

  h3.ally {
    color: var(--ally);
  }

  h3.enemy {
    color: var(--enemy);
  }

  .dmg {
    display: flex;
    height: 10px;
    overflow: hidden;
    border-radius: 2px;
    background: var(--line);
  }

  .dmg .ad {
    background: #ffb547;
  }

  .dmg .ap {
    background: #9f8cff;
  }

  .dl {
    display: flex;
    justify-content: space-between;
    margin-top: 2px;
    font-size: 13px;
    color: var(--muted);
  }

  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 10px 0 0;
    padding: 0;
    list-style: none;
  }

  .chips li {
    padding: 2px 8px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    font-size: 13px;
  }

  .chips li.zero {
    opacity: 0.45;
  }

  .alerts {
    margin: 10px 0 0;
    padding-left: 20px;
    color: var(--warn);
    font-size: 14px;
  }
</style>
