<script lang="ts">
  /**
   * The user guide inside the app, with a search (PLAN phase 11). The guide is the same Markdown
   * file as in docs/user, in the interface language, rendered by our own small renderer.
   */
  import { invoke } from '@tauri-apps/api/core';
  import guideEn from '../../docs/user/GUIDE.en.md?raw';
  import guideFr from '../../docs/user/GUIDE.fr.md?raw';
  import { fromBackend, i18n, t } from '../lib/i18n.svelte';
  import { escapeHtml, highlight, matchesAll, renderGuide, searchWords } from '../lib/markdown';

  /** The line that points to the other language's file: the app has its own language setting. */
  const OTHER_LANGUAGE = /^_[^\n]*\]\(GUIDE\.\w+\.md\)\._[ \t]*$/m;

  const guide = $derived(
    renderGuide((i18n.lang === 'en' ? guideEn : guideFr).replace(OTHER_LANGUAGE, '')),
  );

  let query = $state('');
  const words = $derived(searchWords(query));
  const shown = $derived(
    guide.sections.filter((section) => matchesAll(`${section.title} ${section.text}`, words)),
  );

  function goTo(id: string) {
    const target = document.getElementById(id);
    if (!target) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    target.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
  }

  let exporting = $state(false);
  let result = $state<{ ok: boolean; text: string } | null>(null);

  async function exportJournal() {
    exporting = true;
    result = null;
    try {
      const path = await invoke<string>('export_journal');
      result = { ok: true, text: t('settings.journal.exported', { path }) };
    } catch (error) {
      result = {
        ok: false,
        text: t('settings.journal.exportFailed', { error: fromBackend(String(error)) }),
      };
    } finally {
      exporting = false;
    }
  }
</script>

<section class="card guide" data-tour="help-guide">
  <h2>{guide.title}</h2>

  <div class="field search">
    <label for="guide-search">{t('help.page.search')}</label>
    <div class="row">
      <input
        id="guide-search"
        type="search"
        placeholder={t('help.page.searchPlaceholder')}
        bind:value={query}
      />
      {#if query}
        <button class="btn small ghost" onclick={() => (query = '')}>
          {t('help.page.clear')}
        </button>
      {/if}
    </div>
  </div>

  <p class="muted" role="status">
    {#if words.length}
      {shown.length
        ? t('help.page.results', { count: shown.length, query: query.trim() })
        : t('help.page.noResult', { query: query.trim() })}
    {/if}
  </p>

  {#if shown.length}
    <nav aria-label={t('help.page.contents')}>
      <h3 class="contents-title">{t('help.page.contents')}</h3>
      <ul class="contents">
        {#each shown as section (section.id)}
          <li>
            <button class="link" onclick={() => goTo(section.id)}>{section.title}</button>
          </li>
        {/each}
      </ul>
    </nav>
  {/if}

  <div class="body">
    {#if !words.length}
      <!-- eslint-disable-next-line svelte/no-at-html-tags (our own guide, escaped by markdown.ts) -->
      <div class="intro">{@html guide.intro}</div>
    {/if}
    {#each shown as section (section.id)}
      <section id={section.id} class="part">
        <!-- eslint-disable-next-line svelte/no-at-html-tags (escaped by markdown.ts) -->
        <h3 tabindex="-1">{@html highlight(escapeHtml(section.title), words)}</h3>
        <!-- eslint-disable-next-line svelte/no-at-html-tags (escaped by markdown.ts) -->
        {@html highlight(section.html, words)}
      </section>
    {/each}
  </div>

  <aside class="problem">
    <h3>{t('help.page.problem')}</h3>
    <p class="muted">{t('settings.journal.intro')}</p>
    <button class="btn" onclick={exportJournal} disabled={exporting}>
      {t('settings.journal.export')}
    </button>
    <div role="status">
      {#if result}
        <p class:error={!result.ok}>{result.text}</p>
      {/if}
    </div>
  </aside>
</section>

<style>
  .search .row {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .search input {
    flex: 1 1 auto;
    max-width: 60ch;
  }

  .contents-title {
    margin: 8px 0 4px;
    font-family: var(--font-display);
    font-size: 15px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--muted);
  }

  .contents {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    margin: 0 0 8px;
    padding: 0;
    list-style: none;
  }

  .link {
    padding: 4px 0;
    border: 0;
    background: none;
    color: var(--accent);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .link:hover {
    text-decoration: underline;
  }

  .body {
    max-width: 80ch;
    line-height: 1.55;
  }

  .part {
    padding-top: 8px;
    border-top: 1px solid var(--line);
    margin-top: 16px;
    scroll-margin-top: 104px; /* Below the fixed top bar, on two lines at most. */
  }

  .body :global(h3),
  .body :global(h4) {
    font-family: var(--font-display);
    letter-spacing: 0.02em;
    color: var(--ink);
  }

  .body :global(h3) {
    margin: 8px 0;
    font-size: 22px;
    text-transform: uppercase;
  }

  .body :global(h4) {
    margin: 16px 0 4px;
    font-size: 18px;
    color: var(--accent);
  }

  .body :global(p),
  .body :global(li) {
    color: var(--ink);
  }

  .body :global(ul),
  .body :global(ol) {
    padding-left: 24px;
  }

  .body :global(li) {
    margin: 4px 0;
  }

  .body :global(strong) {
    color: var(--ink);
    font-weight: 700;
  }

  .body :global(code) {
    padding: 1px 5px;
    border-radius: var(--radius);
    background: var(--panel-2);
    font-size: 0.92em;
  }

  .body :global(blockquote) {
    margin: 12px 0;
    padding: 4px 12px;
    border-left: 3px solid var(--accent);
    background: var(--panel-2);
    color: var(--muted);
  }

  .body :global(blockquote p) {
    color: var(--muted);
  }

  .body :global(mark) {
    padding: 0 1px;
    border-radius: 2px;
    background: var(--accent);
    color: var(--accent-ink);
  }

  .problem {
    max-width: 80ch;
    margin-top: 24px;
    padding: 12px 16px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--panel-2);
  }

  .problem h3 {
    margin: 0 0 4px;
    font-family: var(--font-display);
    font-size: 18px;
    text-transform: uppercase;
  }

  .error {
    color: var(--enemy);
  }
</style>
