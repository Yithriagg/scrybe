<script lang="ts">
  import { ruleApplies, type Context } from '../engine/rules';
  import { gameData } from '../lib/gameData.svelte';
  import { i18n, t } from '../lib/i18n.svelte';
  import {
    CONDITION_TYPES,
    KIND_LABELS,
    LANE_LABELS,
    LANES,
    OP_LABELS,
    isLegacy,
    type Condition,
    type ConditionType,
    type Op,
    type Rule,
    type RuleKind,
  } from '../lib/model';
  import { userData } from '../lib/userData.svelte';
  import ChampIcon from './ChampIcon.svelte';
  import HelpTip from './HelpTip.svelte';
  import Picker from './Picker.svelte';

  let {
    rule,
    live,
    onsave,
    oncancel,
  }: { rule: Rule; live: Context | null; onsave: (rule: Rule) => void; oncancel: () => void } =
    $props();

  // The editor works on its own copy, given by the caller.
  // svelte-ignore state_referenced_locally
  let r = $state(rule);
  const data = $derived(userData.data!);
  const champions = $derived(gameData.sortedChampions());
  const championOptions = $derived(
    champions.map((c) => ({ value: c.id, name: c.name, icon: c.icon })),
  );
  const types = Object.entries(CONDITION_TYPES) as [ConditionType, { label: string }][];
  const kinds = Object.entries(KIND_LABELS) as [RuleKind, string][];
  const sets = $derived(
    data.sets
      .filter(
        (s) => s.kind === r.kind && (r.champ === '*' || s.champ === r.champ || s.champ === '*'),
      )
      .sort((a, b) => a.name.localeCompare(b.name, i18n.locale)),
  );
  const applies = $derived(live?.me ? ruleApplies(r, live, data.champions) : null);
  const defaultSpells: [number, number] = [4, 12];

  function addCondition() {
    r.conds.push({ t: 'opp_is', ids: [] });
  }

  /** Changes a condition's type, keeping the fields both types share. */
  function setType(i: number, type: ConditionType) {
    const old = r.conds[i]!;
    const next: Condition = { t: type };
    for (const f of CONDITION_TYPES[type].fields) {
      if (old[f] !== undefined) (next as unknown as Record<string, unknown>)[f] = old[f];
    }
    const fields = CONDITION_TYPES[type].fields;
    if (fields.includes('tag')) next.tag ??= data.tags[0]?.c;
    if (fields.includes('lane')) next.lane ??= 'top';
    if (fields.includes('ids')) next.ids ??= [];
    if (fields.includes('op')) next.op ??= '>=';
    if (fields.includes('n')) next.n ??= type.endsWith('dmg') ? 50 : 1;
    if (fields.includes('dmg')) next.dmg ??= 'AP';
    r.conds[i] = next;
  }

  function setKind(kind: RuleKind) {
    r.kind = kind;
    if (kind !== 'runes' && kind !== 'build') delete r.set;
    else if (!sets.some((s) => s.id === r.set)) r.set = sets[0]?.id;
    if (kind === 'sorts') r.spells ??= [...defaultSpells];
    else delete r.spells;
    if (kind === 'pick') r.bonus ??= 1;
    else delete r.bonus;
    if (kind !== 'item') delete r.items;
  }

  function save() {
    const rule = $state.snapshot(r);
    rule.name = rule.name.trim() || t('edit.ruleEditor.unnamed');
    rule.text = rule.text?.trim();
    if (!rule.text) delete rule.text;
    if ((rule.kind === 'runes' || rule.kind === 'build') && !rule.set) delete rule.set;
    onsave(rule);
  }

  const itemOptions = $derived(
    [...gameData.items.values()]
      .filter((i) => i.shop && !r.items?.includes(i.id))
      .sort((a, b) => a.name.localeCompare(b.name, i18n.locale))
      .map((i) => ({
        value: i.id,
        name: i.name,
        icon: i.icon,
        hint: t('edit.common.gold', { gold: i.gold }),
      })),
  );
  const champ = (id: string) => gameData.championsById.get(id);
</script>

<div class="field">
  <label for="re-name">{t('edit.common.name')}</label>
  <input id="re-name" bind:value={r.name} placeholder={t('edit.ruleEditor.namePlaceholder')} />
</div>
<div class="fields-2">
  <div class="field">
    <span class="label">
      <label for="re-champ">{t('edit.ruleEditor.myChampion')}</label>
      <HelpTip text={t('help.screen.scope')} />
    </span>
    <select id="re-champ" bind:value={r.champ} onchange={() => setKind(r.kind)}>
      <option value="*">{t('edit.common.allChampions')}</option>
      {#each champions as c (c.id)}<option value={c.id}>{c.name}</option>{/each}
    </select>
  </div>
  <div class="field">
    <span class="label">
      <label for="re-prio">{t('edit.ruleEditor.priority')}</label>
      <HelpTip text={t('help.screen.priority')} />
    </span>
    <input id="re-prio" type="number" bind:value={r.prio} />
  </div>
</div>

<div class="field">
  <span class="label">
    {t('edit.ruleEditor.conditions')}
    <HelpTip text={t('help.screen.conditions')} />
  </span>
  {#each r.conds as c, i (i)}
    <div class="cond">
      <select
        value={c.t}
        aria-label={t('edit.ruleEditor.conditionType')}
        onchange={(e) => setType(i, e.currentTarget.value as ConditionType)}
      >
        {#each types as [type, def] (type)}<option value={type}>{def.label}</option>{/each}
      </select>
      {#if CONDITION_TYPES[c.t].fields.includes('lane')}
        <select bind:value={c.lane} aria-label={t('edit.ruleEditor.lane')}>
          {#each LANES as l (l)}<option value={l}>{LANE_LABELS[l]}</option>{/each}
        </select>
      {/if}
      {#if CONDITION_TYPES[c.t].fields.includes('tag')}
        <select bind:value={c.tag} aria-label={t('edit.ruleEditor.tag')}>
          {#each data.tags as tag (tag.c)}<option value={tag.c}>{tag.l}</option>{/each}
        </select>
      {/if}
      {#if CONDITION_TYPES[c.t].fields.includes('dmg')}
        <select bind:value={c.dmg} aria-label={t('edit.ruleEditor.damageType')}>
          <option value="AP">AP</option>
          <option value="AD">AD</option>
        </select>
      {/if}
      {#if CONDITION_TYPES[c.t].fields.includes('op')}
        <select bind:value={c.op} aria-label={t('edit.ruleEditor.comparison')}>
          {#each Object.entries(OP_LABELS) as [op, label] (op)}<option value={op as Op}>
              {label}
            </option>{/each}
        </select>
      {/if}
      {#if CONDITION_TYPES[c.t].fields.includes('n')}
        <input class="n" type="number" bind:value={c.n} aria-label={t('edit.ruleEditor.value')} />
      {/if}
      <button
        class="btn small danger"
        onclick={() => r.conds.splice(i, 1)}
        aria-label={t('edit.ruleEditor.removeCondition')}
      >
        ✕
      </button>
      {#if CONDITION_TYPES[c.t].fields.includes('ids')}
        <div class="ids">
          {#each c.ids ?? [] as id, j (id)}
            <span class="chip champ">
              <ChampIcon {id} size={20} />
              {champ(id)?.name ?? id}
              <button
                onclick={() => c.ids!.splice(j, 1)}
                aria-label={t('edit.common.removeNamed', { name: champ(id)?.name ?? id })}
              >
                ✕
              </button>
            </span>
          {/each}
          <div class="pick">
            <Picker
              options={championOptions.filter((o) => !(c.ids ?? []).includes(o.value))}
              label={t('edit.ruleEditor.addChampionToCondition')}
              placeholder={t('edit.common.addChampionPlaceholder')}
              onpick={(id) => (c.ids = [...(c.ids ?? []), String(id)])}
            />
          </div>
        </div>
      {/if}
    </div>
  {/each}
  <div>
    <button class="btn small" onclick={addCondition}>{t('edit.ruleEditor.addCondition')}</button>
  </div>
</div>

<div class="fields-2">
  <div class="field">
    <span class="label">
      <label for="re-kind">{t('edit.ruleEditor.effect')}</label>
      <HelpTip text={t('help.screen.kind')} />
    </span>
    <select
      id="re-kind"
      value={r.kind}
      onchange={(e) => setKind(e.currentTarget.value as RuleKind)}
    >
      {#each kinds as [k, label] (k)}<option value={k}>{label}</option>{/each}
    </select>
  </div>
  {#if r.kind === 'runes' || r.kind === 'build'}
    <div class="field">
      <span class="label">
        <label for="re-set">
          {r.kind === 'runes'
            ? t('edit.ruleEditor.runePageToUse')
            : t('edit.ruleEditor.buildToUse')}
        </label>
        <HelpTip text={t('help.screen.ruleSet')} />
      </span>
      <select id="re-set" bind:value={r.set}>
        {#if !sets.length}<option value={undefined}>
            {t('edit.ruleEditor.noSet')}
          </option>{/if}
        {#each sets as s (s.id)}
          <option value={s.id}>
            {[
              t('edit.ruleEditor.setOption', {
                name: s.name,
                champion: gameData.championName(s.champ),
              }),
              s.review ? t('edit.ruleEditor.optionToCheck') : '',
              isLegacy(s) ? t('edit.ruleEditor.optionToRedo') : '',
            ]
              .filter(Boolean)
              .join(' ')}
          </option>
        {/each}
      </select>
    </div>
  {:else if r.kind === 'sorts' && r.spells}
    <div class="field">
      <span class="label">{t('edit.ruleEditor.spells')}</span>
      <div class="spells">
        {#each [0, 1] as i (i)}
          {@const spell = gameData.spells.find((s) => s.key === r.spells![i])}
          {#if spell}<img src={spell.icon} alt="" width="32" height="32" />{/if}
          <select bind:value={r.spells[i]} aria-label={t('edit.ruleEditor.spell', { n: i + 1 })}>
            {#each gameData.sortedSpells() as s (s.key)}<option value={s.key}>
                {s.name}
              </option>{/each}
          </select>
        {/each}
      </div>
    </div>
  {:else if r.kind === 'pick'}
    <div class="field">
      <label for="re-bonus">{t('edit.ruleEditor.bonus')}</label>
      <input id="re-bonus" type="number" step="0.5" bind:value={r.bonus} />
    </div>
  {/if}
</div>
{#if r.kind === 'pick'}
  <p class="muted">{t('edit.ruleEditor.pickHint')}</p>
{/if}

{#if r.kind === 'item'}
  <div class="field">
    <span class="label">
      {t('edit.ruleEditor.items')}
      <HelpTip text={t('help.screen.ruleItems')} />
    </span>
    <div class="ids">
      {#each r.items ?? [] as id, i (id)}
        {@const item = gameData.items.get(id)}
        {@const name = item?.name ?? t('edit.setDetail.itemNumber', { id })}
        <span class="chip champ">
          {#if item}<img src={item.icon} alt="" width="24" height="24" />{/if}
          {name}
          <button
            onclick={() => r.items!.splice(i, 1)}
            aria-label={t('edit.common.removeNamed', { name })}
          >
            ✕
          </button>
        </span>
      {/each}
      <div class="pick">
        <Picker
          options={itemOptions}
          label={t('edit.ruleEditor.addItem')}
          placeholder={t('edit.buildEditor.itemPlaceholder')}
          onpick={(id) => (r.items = [...(r.items ?? []), String(id)])}
        />
      </div>
    </div>
  </div>
{/if}

<div class="field">
  <label for="re-text">{t('edit.ruleEditor.text')}</label>
  <textarea id="re-text" bind:value={r.text}></textarea>
</div>
{#if r.source}<p class="muted source">{t('edit.common.source', { source: r.source })}</p>{/if}
<p class="live" role="status">
  {#if applies === true}
    <span class="ok">{t('edit.ruleEditor.applies')}</span>
  {:else if applies === false}
    {t('edit.ruleEditor.notApplies')}
  {/if}
</p>

<div class="actions">
  <button class="btn" onclick={oncancel}>{t('edit.common.cancel')}</button>
  <button class="btn primary" onclick={save}>{t('edit.common.save')}</button>
</div>

<style>
  .cond {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    padding: 8px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
  }

  .cond + .cond {
    margin-top: 6px;
  }

  .cond select,
  .cond input {
    min-height: 38px;
    padding: 4px 8px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--panel-2);
  }

  .cond .n {
    width: 80px;
  }

  .ids {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    width: 100%;
  }

  .chip.champ {
    display: inline-flex;
    gap: 4px;
    align-items: center;
    font-size: 14px;
  }

  .chip button {
    padding: 0 2px;
    border: 0;
    background: none;
    color: var(--muted);
  }

  .pick {
    flex: 1 1 200px;
  }

  .spells {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .spells img {
    border-radius: 2px;
  }

  p {
    margin: 8px 0 0;
  }

  .source {
    font-style: italic;
  }

  .ok {
    color: var(--accent);
    font-weight: 600;
  }

  .actions {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
    margin-top: 16px;
  }
</style>
