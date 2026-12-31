<script lang="ts">
  import { statusLabel } from '../lib/lcu';
  import { lcu } from '../lib/lcuStatus.svelte';
</script>

<p role="status" class={lcu.status.state}>{statusLabel(lcu.status)}</p>

<style>
  p {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    color: var(--muted);
    font-size: 14px;
  }

  p::before {
    content: '';
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #6b6b78;
  }

  .connecting::before {
    background: var(--warn);
  }

  .connected::before {
    background: var(--accent);
    box-shadow: 0 0 8px var(--accent);
  }

  .error::before {
    background: var(--enemy);
  }
</style>
