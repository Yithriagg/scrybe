<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    title,
    open = $bindable(false),
    wide = false,
    children,
    actions,
  }: {
    title: string;
    open: boolean;
    wide?: boolean;
    children: Snippet;
    actions?: Snippet;
  } = $props();

  let dialog: HTMLDialogElement | undefined = $state();

  $effect(() => {
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  });
</script>

<dialog bind:this={dialog} class:wide onclose={() => (open = false)} aria-label={title}>
  {#if open}
    <h2>{title}</h2>
    <div class="body">{@render children()}</div>
    {#if actions}
      <div class="actions">{@render actions()}</div>
    {/if}
  {/if}
</dialog>

<style>
  dialog {
    width: min(640px, calc(100vw - 32px));
    max-height: calc(100vh - 48px);
    overflow-x: hidden;
    padding: 20px;
    border: 1px solid var(--line);
    border-top: 3px solid var(--accent);
    border-radius: var(--radius);
    background: var(--panel);
    color: var(--ink);
  }

  dialog[open] {
    animation: pop 0.18s var(--ease);
  }

  @keyframes pop {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.98);
    }
  }

  dialog.wide {
    width: min(980px, calc(100vw - 32px));
  }

  dialog::backdrop {
    background: rgb(0 0 0 / 70%);
  }

  .body {
    margin-top: 14px;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    justify-content: flex-end;
    margin-top: 18px;
  }
</style>
