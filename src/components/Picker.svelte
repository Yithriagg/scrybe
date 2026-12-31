<script lang="ts" generics="T">
  /** Text field with suggestions shown with their icon, for champions and items. */
  let {
    options,
    label,
    placeholder = '',
    onpick,
    allowText = false,
  }: {
    options: { value: T; name: string; icon?: string; hint?: string }[];
    label: string;
    placeholder?: string;
    onpick: (value: T | string) => void;
    /** Enter on a text that matches nothing returns the text itself. */
    allowText?: boolean;
  } = $props();

  const listId = `picker-${Math.random().toString(36).slice(2, 9)}`;
  let query = $state('');
  let active = $state(0);
  let open = $state(false);
  const fold = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, ''); // "ksante" finds K'Sante, "dr mundo" finds Dr. Mundo
  let matches = $derived.by(() => {
    const q = fold(query.trim());
    if (!q) return [];
    const starts = options.filter((o) => fold(o.name).startsWith(q));
    const contains = options.filter((o) => !fold(o.name).startsWith(q) && fold(o.name).includes(q));
    return [...starts, ...contains].slice(0, 12);
  });

  function pick(value: T | string) {
    onpick(value);
    query = '';
    open = false;
    active = 0;
  }

  function key(event: KeyboardEvent) {
    if (event.key === 'ArrowDown') active = Math.min(active + 1, matches.length - 1);
    else if (event.key === 'ArrowUp') active = Math.max(active - 1, 0);
    else if (event.key === 'Escape') open = false;
    else if (event.key === 'Enter') {
      event.preventDefault();
      const match = matches[active];
      if (match) pick(match.value);
      else if (allowText && query.trim()) pick(query.trim());
      return;
    } else return;
    event.preventDefault();
  }
</script>

<div class="picker">
  <input
    type="text"
    bind:value={query}
    {placeholder}
    aria-label={label}
    role="combobox"
    aria-controls={listId}
    aria-expanded={open && matches.length > 0}
    aria-autocomplete="list"
    oninput={() => {
      open = true;
      active = 0;
    }}
    onkeydown={key}
    onblur={() => setTimeout(() => (open = false), 150)}
  />
  {#if open && matches.length}
    <ul role="listbox" id={listId}>
      {#each matches as option, i (option.name + i)}
        <li role="option" aria-selected={i === active}>
          <button
            type="button"
            tabindex="-1"
            class:active={i === active}
            onmousedown={() => pick(option.value)}
          >
            {#if option.icon}<img src={option.icon} alt="" width="24" height="24" />{/if}
            <span>{option.name}</span>
            {#if option.hint}<small>{option.hint}</small>{/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .picker {
    position: relative;
  }

  input {
    width: 100%;
    min-height: 40px;
    padding: 6px 10px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--panel-2);
  }

  ul {
    position: absolute;
    z-index: 10;
    left: 0;
    right: 0;
    max-height: 320px;
    margin: 4px 0 0;
    padding: 4px;
    overflow-y: auto;
    list-style: none;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--panel);
    box-shadow: 0 8px 24px rgb(0 0 0 / 25%);
  }

  button {
    display: flex;
    gap: 8px;
    align-items: center;
    width: 100%;
    padding: 6px 8px;
    border: 0;
    border-radius: 2px;
    background: none;
    text-align: left;
  }

  button.active,
  button:hover {
    background: var(--panel-2);
  }

  img {
    border-radius: 2px;
  }

  small {
    margin-left: auto;
    color: var(--muted);
  }
</style>
