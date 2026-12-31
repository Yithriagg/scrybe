<script lang="ts">
  import { gameData } from '../lib/gameData.svelte';

  let { id, size = 28 }: { id: string; size?: number } = $props();
  let champion = $derived(gameData.championsById.get(id));
</script>

{#if champion}
  <img src={champion.icon} alt="" width={size} height={size} />
{:else}
  <span class="none" style:width="{size}px" style:height="{size}px" aria-hidden="true"></span>
{/if}

<style>
  img,
  .none {
    flex: none;
    border-radius: 2px;
    vertical-align: middle;
  }

  .none {
    display: inline-block;
    background: var(--line);
  }
</style>
