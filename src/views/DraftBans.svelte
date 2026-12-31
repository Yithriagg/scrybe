<script lang="ts">
  /** "Bans conseillés": the hardest lane opponents, from the user's own rules (SPEC §6). */
  import ChampIcon from '../components/ChampIcon.svelte';
  import HelpTip from '../components/HelpTip.svelte';
  import type { BanAdvice } from '../engine/bans';
  import { gameData } from '../lib/gameData.svelte';
  import { t } from '../lib/i18n.svelte';

  let { bans, focus }: { bans: BanAdvice[]; focus: string | null } = $props();

  const SHOWN = 5;
  const why = (ban: BanAdvice) =>
    focus
      ? ban.against[0]!.text
      : t('draft.banAdvice.hardFor', {
          champions: ban.against.map((a) => gameData.championName(a.champ)).join(', '),
        });
</script>

<section class="card">
  <div class="head">
    <h2>{t('draft.banAdvice.title')}</h2>
    <HelpTip text={t('help.tip.bans')} />
    <span class="muted">
      {focus
        ? t('draft.banAdvice.forChampion', { name: gameData.championName(focus) })
        : t('draft.banAdvice.forPool')}
    </span>
  </div>
  <ol>
    {#each bans.slice(0, SHOWN) as ban (ban.champ)}
      <li>
        <ChampIcon id={ban.champ} size={40} />
        <div>
          <strong>{gameData.championName(ban.champ)}</strong>
          <small class="muted">{why(ban)}</small>
        </div>
        <span class="hard" title={t('draft.banAdvice.difficulty')}>−{ban.hard}</span>
      </li>
    {/each}
  </ol>
</section>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    align-items: baseline;
  }

  ol {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 8px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    gap: 10px;
    align-items: center;
    padding: 8px 12px 8px 8px;
    border-left: 4px solid var(--enemy);
    border-radius: var(--radius);
    background: var(--panel-2);
  }

  li div {
    display: grid;
    min-width: 0;
  }

  small {
    font-size: 13px;
    line-height: 1.3;
  }

  .hard {
    margin-left: auto;
    color: var(--enemy);
    font-size: 18px;
    font-weight: 700;
    white-space: nowrap;
  }
</style>
