<script lang="ts">
  /** "Nouveautés": what changed since the version the user last ran. Waits for the draft to end. */
  import Dialog from '../components/Dialog.svelte';
  import { draft } from '../lib/draft.svelte';
  import { t } from '../lib/i18n.svelte';
  import { news } from '../lib/news.svelte';
  import { tour } from '../lib/tour.svelte';

  const open = $derived(news.releases.length > 0 && !draft.live && !tour.tab);
  /** Closed by the user, not by a draft that starts. */
  const close = (value: boolean) => {
    if (!value && open) news.read();
  };
</script>

<Dialog title={t('settings.news.title')} bind:open={() => open, close}>
  {#each news.releases as release (release.version)}
    <h3>{t('settings.news.version', { version: release.version })}</h3>
    <ul>
      {#each release.notes as note (note)}<li>{t(note)}</li>{/each}
    </ul>
  {/each}
  {#snippet actions()}
    <button class="btn primary" onclick={() => news.read()}>{t('settings.news.close')}</button>
  {/snippet}
</Dialog>

<style>
  h3 {
    margin: 12px 0 8px;
    color: var(--accent);
    font-size: 18px;
  }

  ul {
    display: grid;
    gap: 8px;
    margin: 0;
    padding-left: 20px;
    line-height: 1.45;
  }
</style>
