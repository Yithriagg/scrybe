<script lang="ts">
  /** What the last patch means for the user's data, and new champions to add (PLAN phase 6). */
  import ChampIcon from '../components/ChampIcon.svelte';
  import Dialog from '../components/Dialog.svelte';
  import { gameData } from '../lib/gameData.svelte';
  import { t } from '../lib/i18n.svelte';
  import { LANE_LABELS } from '../lib/model';
  import { patch } from '../lib/patch.svelte';
  import { userData } from '../lib/userData.svelte';

  let open = $state(false);
  let chosen = $state<string[]>([]);

  const report = $derived(patch.dismissed ? null : patch.last);
  const shown = $derived(
    !!report &&
      (report.sets.length > 0 ||
        report.itemChanges.length > 0 ||
        report.unknownChampions.length > 0),
  );
  const fresh = $derived(patch.newChampions);
  const tagLabel = (code: string) => userData.data?.tags.find((tag) => tag.c === code)?.l ?? code;
  /** The sentence around the link to the sets tab. */
  const openSets = $derived(t('settings.patchBanner.openSets').split('{link}'));

  function review() {
    chosen = fresh.map((c) => c.id);
    open = true;
  }

  function add() {
    const picked = fresh.filter((c) => chosen.includes(c.id));
    userData.change((d) => {
      for (const c of picked) d.champions[c.id] ??= structuredClone(c.proposal);
    });
    open = false;
  }
</script>

{#if shown || fresh.length}
  <section class="banner" role="status">
    {#if report && shown}
      <div class="head">
        <div>
          <strong>{t('settings.patchBanner.patch', { version: report.version })}</strong>
          {#if report.previous}<span class="muted">
              {t('settings.patchBanner.previous', { version: report.previous })}
            </span>{/if}
          {#if report.sets.length}
            · {t('settings.patchBanner.marked', { count: report.sets.length })}
            {openSets[0]}<a href="#sets">{t('common.tab.sets')}</a>{openSets[1]}
            <details>
              <summary>{t('settings.patchBanner.details')}</summary>
              <ul>
                {#each report.sets as s (s.setId)}
                  <li>
                    <b>{gameData.championName(s.champ)} – {s.name}</b>{t(
                      'settings.patchBanner.issues',
                      { issues: s.issues.join(t('settings.patch.separator')) },
                    )}
                  </li>
                {/each}
              </ul>
            </details>
          {:else}
            · {t('settings.patchBanner.nothing')}
          {/if}
          {#if report.itemChanges.length}
            <details>
              <summary>
                {t('settings.patchBanner.itemChanges', { count: report.itemChanges.length })}
              </summary>
              <ul>
                {#each report.itemChanges as change (change)}<li>{change}</li>{/each}
              </ul>
            </details>
          {/if}
          {#if report.unknownChampions.length}
            <p class="warn-text">
              {t('settings.patchBanner.unknown', { list: report.unknownChampions.join(', ') })}
            </p>
          {/if}
        </div>
        <button class="btn small" onclick={() => (patch.dismissed = true)}>
          {t('settings.patchBanner.hide')}
        </button>
      </div>
    {/if}
    {#if fresh.length}
      <div class="fresh">
        <span>
          {t('settings.patchBanner.fresh', {
            count: fresh.length,
            list: fresh.map((c) => c.name).join(', '),
          })}
        </span>
        <button class="btn small primary" onclick={review}>
          {t('settings.patchBanner.review')}
        </button>
      </div>
    {/if}
  </section>
{/if}

<Dialog title={t('settings.patchBanner.dialogTitle')} bind:open>
  <p>{t('settings.patchBanner.dialogIntro', { tab: t('common.tab.champions') })}</p>
  <ul class="list">
    {#each fresh as c (c.id)}
      <li>
        <label>
          <input type="checkbox" value={c.id} bind:group={chosen} />
          <ChampIcon id={c.id} size={32} />
          <strong>{c.name}</strong>
        </label>
        <div class="muted small">
          {t('settings.patchBanner.lanes', {
            lanes: c.proposal.lanes
              .map((l) => LANE_LABELS[l as keyof typeof LANE_LABELS] ?? l)
              .join(', '),
          })}
          · {t('settings.patchBanner.tags', { tags: c.proposal.tags.map(tagLabel).join(', ') })}
        </div>
      </li>
    {/each}
  </ul>
  {#snippet actions()}
    <button class="btn" onclick={() => (open = false)}>{t('settings.patchBanner.later')}</button>
    <button class="btn primary" disabled={!chosen.length} onclick={add}>
      {t('settings.patchBanner.add')}
    </button>
  {/snippet}
</Dialog>

<style>
  .banner {
    display: grid;
    gap: 10px;
    margin: 0 0 16px;
    padding: 12px 16px;
    border: 1px solid var(--line);
    border-left: 4px solid var(--warn);
    border-radius: var(--radius);
    background: var(--panel);
    font-size: 14px;
  }

  .head {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    justify-content: space-between;
  }

  .head > div {
    flex: 1;
  }

  .fresh {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 12px;
    align-items: center;
    justify-content: space-between;
  }

  details ul {
    margin: 6px 0 0;
    padding-left: 20px;
  }

  .list {
    display: grid;
    gap: 10px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  label {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .small {
    margin: 2px 0 0 26px;
    font-size: 13px;
  }
</style>
