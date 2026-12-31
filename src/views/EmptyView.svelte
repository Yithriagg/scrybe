<script lang="ts">
  import type { Snippet } from 'svelte';

  let { title, children }: { title: string; children: Snippet } = $props();
</script>

<section class="card">
  <h2>{title}</h2>
  <p class="muted">{@render children()}</p>
</section>

<style>
  p {
    margin: 8px 0 0;
  }
</style>
