<script lang="ts">
  /** The automatic backups, with a button to put one back (settings and recovery screen). */
  import { invoke } from '@tauri-apps/api/core';
  import { onMount } from 'svelte';
  import { fromBackend, i18n, t, type MessageKey } from '../lib/i18n.svelte';
  import { userData } from '../lib/userData.svelte';

  interface Backup {
    name: string;
    bytes: number;
  }

  let backups = $state<Backup[] | null>(null);
  let confirming = $state<string | null>(null);
  let message = $state<{ ok: boolean; text: string } | null>(null);

  onMount(() => void show());

  async function show() {
    try {
      await userData.flush();
      backups = await invoke<Backup[]>('list_backups');
    } catch (error) {
      message = {
        ok: false,
        text: t('settings.data.listFailed', { error: fromBackend(String(error)) }),
      };
    }
  }

  async function restore(name: string) {
    if (confirming !== name) {
      confirming = name;
      return;
    }
    confirming = null;
    try {
      await userData.restore(name);
      message = { ok: true, text: t('settings.data.restored', { when: backupDate(name) }) };
      await show();
    } catch (error) {
      message = {
        ok: false,
        text: t('settings.data.restoreFailed', { error: fromBackend(String(error)) }),
      };
    }
  }

  /** Why a backup was made: the suffix of its file name (stored value, never translated). */
  const REASONS: Record<string, MessageKey> = {
    demarrage: 'settings.backup.reason.start',
    'avant-import': 'settings.backup.reason.import',
    'avant-restauration': 'settings.backup.reason.restore',
    'avant-depart': 'settings.backup.reason.startOver',
    'avant-retrait-pack': 'settings.backup.reason.packRemoval',
    'avant-patch': 'settings.backup.reason.patch',
    illisible: 'settings.backup.reason.damaged',
  };
  /** The copy of a file that could not be read (`DAMAGED` in store.rs). */
  const damaged = (name: string) => name.endsWith('-illisible.json');

  /** `2026-12-30_14-05-09-demarrage.json` → `30/12/2026 à 14:05 (démarrage)`. */
  function backupDate(name: string): string {
    const m = /^(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-\d{2}-?(.*)\.json$/.exec(name);
    if (!m) return name;
    const at = new Date(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!);
    const when = t('settings.backup.when', {
      date: at.toLocaleDateString(i18n.locale),
      time: at.toLocaleTimeString(i18n.locale, { hour: '2-digit', minute: '2-digit' }),
    });
    if (!m[6]) return when;
    const key = REASONS[m[6]];
    return t('settings.backup.withReason', { when, reason: key ? t(key) : m[6] });
  }
</script>

<div role="status">
  {#if message}<p class:error={!message.ok}>{message.text}</p>{/if}
</div>
{#if backups?.length}
  <ul>
    {#each backups as b (b.name)}
      <li>
        <span>
          {t('settings.backup.line', {
            when: backupDate(b.name),
            kb: Math.round(b.bytes / 1024),
          })}
        </span>
        {#if !damaged(b.name)}
          <button class="btn small" onclick={() => restore(b.name)}>
            {confirming === b.name ? t('settings.backup.confirm') : t('settings.backup.restore')}
          </button>
        {/if}
      </li>
    {/each}
  </ul>
{:else if backups}
  <p class="muted">{t('settings.backup.none')}</p>
{/if}

<style>
  p {
    margin: 8px 0 0;
    overflow-wrap: anywhere;
  }

  .error {
    color: var(--enemy);
  }

  ul {
    display: grid;
    gap: 4px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
    justify-content: space-between;
    padding: 4px 0;
    border-bottom: 1px solid var(--line);
  }
</style>
