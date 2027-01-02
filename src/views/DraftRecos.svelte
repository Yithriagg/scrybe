<script lang="ts">
  /**
   * Recommendations for the user's champion, laid out like the client (SPEC §5), with the
   * "Appliquer dans le client" button (SPEC §7). Alternatives can be picked instead of the
   * rules' choice: what is shown is what is sent.
   */
  import { fly } from 'svelte/transition';
  import ChampIcon from '../components/ChampIcon.svelte';
  import Dialog from '../components/Dialog.svelte';
  import HelpTip from '../components/HelpTip.svelte';
  import SetDetail from '../components/SetDetail.svelte';
  import * as build from '../engine/push';
  import {
    choose,
    skillKeys,
    spellSlots,
    type Choice,
    type Recommendations,
  } from '../engine/recommend';
  import { situational } from '../engine/situational';
  import { conditionText, spellsText, type Names } from '../lib/describe';
  import { draft, type PickKind } from '../lib/draft.svelte';
  import { gameData } from '../lib/gameData.svelte';
  import { t } from '../lib/i18n.svelte';
  import { KIND_LABELS, LANE_LABELS, type AnySet, type Rule } from '../lib/model';
  import { motion } from '../lib/motion';
  import { push } from '../lib/push.svelte';

  let {
    recos,
    sets,
    names,
    flashKey,
    provisional,
    choosing,
    oppSupposed,
    championKey,
    inChampSelect,
  }: {
    recos: Recommendations;
    sets: AnySet[];
    names: Names;
    flashKey: 'D' | 'F';
    provisional: string;
    /** The user's champion is only hovered or intended, not locked. */
    choosing: boolean;
    /** The lane opponent was supposed by hand (blind pick). */
    oppSupposed: boolean;
    /** Numeric id of the user's champion, for the item set. */
    championKey: number | undefined;
    /** Spells can only be changed during a live champion select. */
    inChampSelect: boolean;
  } = $props();

  const TIPS_SHOWN = 6;
  /** "Envoyé" shown on the main button for a moment after a push that fully worked. */
  let sent = $state(false);
  let sentTimer: ReturnType<typeof setTimeout> | undefined;
  let allTips = $state(false);
  let slotChoice = $state<number | null>(null);

  const x = $derived(recos.context);
  const me = $derived(x.me ?? '');
  const meName = $derived(gameData.championName(me));
  const count = $derived(recos.matched.length);
  const spells = $derived(choose(recos.spells, draft.picked(me, 'sorts')));
  const runes = $derived(choose(recos.runes, draft.picked(me, 'runes')));
  const builds = $derived(choose(recos.build, draft.picked(me, 'build')));

  const setOf = (rule: Rule | undefined) => sets.find((s) => s.id === rule?.set);
  /** The row of a primary rune in its tree (0 to 2), under the keystones. */
  const rowOf = (rune: number) => {
    for (const tree of gameData.trees) {
      const row = tree.slots.findIndex((slot) => slot.some((r) => r.id === rune));
      if (row >= 0) return row - 1;
    }
    return -1;
  };
  const runesToSend = $derived(build.runePage(setOf(runes.rule), rowOf));
  const missing = $derived(build.isProblem(runesToSend) ? 0 : build.missingRunes(runesToSend));
  const spell = (key: number) => gameData.spells.find((s) => s.key === key);
  const conds = (rule: Rule) =>
    rule.conds.length
      ? rule.conds.map((c) => conditionText(c, names)).join(' · ')
      : t('draft.recos.condNone');
  const label = (kind: PickKind, rule: Rule) =>
    kind === 'sorts' ? spellsText(rule, names) : (setOf(rule)?.name ?? rule.name);

  /** Items that the draft calls for on top of the build shown. */
  const extra = $derived(
    situational(recos.items, setOf(builds.rule), (id) => gameData.items.get(id)?.shop ?? false),
  );

  type Part = build.Part;

  /** The skill order of the build shown, next to the summoner spells. */
  const skills = $derived.by(() => {
    const set = setOf(builds.rule);
    return set && 'sorts' in set && set.sorts ? set.sorts : '';
  });

  /** What "Envoyer" would send now, to compare with what was sent. */
  const now = $derived.by(() => {
    const out: build.Sent = {};
    if (!build.isProblem(runesToSend)) out.runes = JSON.stringify(runesToSend);
    const set = championKey ? build.itemSet(setOf(builds.rule), championKey, extra) : null;
    if (set && !build.isProblem(set)) {
      out.itemSet = JSON.stringify({ ...set, skipped: undefined });
    }
    const pair = build.spells(spells.rule, flashKey);
    if (!build.isProblem(pair)) out.spells = JSON.stringify(pair);
    return out;
  });
  /** Sent earlier in this draft, but the recommendation has changed since. */
  const outdated = $derived(inChampSelect ? build.changedParts(draft.sent, now) : []);
  const PART_LABELS = {
    spells: 'draft.recos.part.spells',
    runes: 'draft.recos.part.runes',
    itemSet: 'draft.recos.part.itemSet',
  } as const;

  /** Builds the request for the asked parts; what cannot be sent becomes a ✗ line. */
  async function apply(parts: Part[]) {
    if (draft.demo) {
      push.lines = [{ ok: false, text: t('help.demo.noPush') }];
      return;
    }
    const request: build.PushRequest = {};
    const notes: { ok: boolean; text: string }[] = [];
    if (parts.includes('runes')) {
      const page = runesToSend;
      if (build.isProblem(page))
        notes.push({ ok: false, text: t('draft.recos.runesProblem', { problem: page.problem }) });
      else request.runes = page;
    }
    if (parts.includes('itemSet')) {
      const set = championKey
        ? build.itemSet(setOf(builds.rule), championKey, extra)
        : { problem: t('draft.recos.unknownChampion') };
      if (build.isProblem(set)) {
        notes.push({ ok: false, text: t('draft.recos.itemSetProblem', { problem: set.problem }) });
      } else {
        const { skipped, ...itemSet } = set;
        request.itemSet = itemSet;
        if (skipped.length) {
          notes.push({
            ok: false,
            text: t('draft.recos.skippedItems', { items: skipped.join(', ') }),
          });
        }
      }
    }
    if (parts.includes('spells')) {
      const s = build.spells(spells.rule, flashKey);
      if (build.isProblem(s))
        notes.push({ ok: false, text: t('draft.recos.spellsProblem', { problem: s.problem }) });
      else if (!inChampSelect) {
        notes.push({
          ok: false,
          text: t('draft.recos.spellsOnlyInChampSelect'),
        });
      } else request.spells = s;
    }
    if (!request.runes && !request.itemSet && !request.spells) {
      push.lines = notes;
      return;
    }
    await push.send(request, notes);
    if (push.lines.length && push.lines.every((line) => line.ok)) {
      sent = true;
      clearTimeout(sentTimer);
      sentTimer = setTimeout(() => (sent = false), 2500);
    }
  }

  /** Ctrl + Entrée sends everything, unless the user is typing or a dialog is open. */
  function shortcut(event: KeyboardEvent) {
    if (!event.ctrlKey || event.key !== 'Enter' || push.busy || push.slot || draft.demo) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [contenteditable], dialog')) return;
    event.preventDefault();
    void apply(['runes', 'itemSet', 'spells']);
  }

  /** Entrance of a tile; `key` changes when the recommendation changes, to replay it. */
  const enter = (i: number) => ({ x: -16, duration: motion(320), delay: motion(i * 70) });
</script>

{#snippet alternatives(kind: PickKind, choice: Choice)}
  {#if choice.others.length || choice.picked}
    <div class="alts">
      <span class="muted">{t('draft.recos.alsoPossible')}</span>
      {#each choice.others as rule (rule.id)}
        <button class="chip-btn" onclick={() => draft.pick(me, kind, rule.id)} title={conds(rule)}>
          {label(kind, rule)}
        </button>
      {/each}
      {#if choice.picked}
        <button class="chip-btn back" onclick={() => draft.pick(me, kind, undefined)}>
          {t('draft.recos.backToRules')}
        </button>
      {/if}
    </div>
  {/if}
{/snippet}

{#snippet why(rule: Rule, set?: AnySet)}
  <details>
    <summary>{t('draft.recos.why')}</summary>
    <p>{t('draft.recos.ruleWhy', { name: rule.name, conds: conds(rule) })}</p>
    {#if rule.text}<p>{rule.text}</p>{/if}
    {#if set?.desc}<p>{set.desc}</p>{/if}
    {#if set?.review}<p class="warn-text">
        {t('draft.recos.toCheck', { review: set.review })}
      </p>{/if}
    {#if rule.source}<p class="src">{t('draft.recos.source', { source: rule.source })}</p>{/if}
  </details>
{/snippet}

{#snippet none(kind: PickKind)}
  <p class="muted small">
    {t('draft.recos.none', { kind: KIND_LABELS[kind], champion: meName })}
  </p>
{/snippet}

{#snippet sendButton(part: Part, title: string, disabled = false)}
  <button
    class="btn small"
    onclick={() => apply([part])}
    disabled={push.busy || disabled || draft.demo}
    {title}
  >
    {t('draft.recos.send')}
  </button>
{/snippet}

<svelte:window onkeydown={shortcut} />

<section class="card recos" data-tour="draft-recos">
  <div class="head">
    <h2 class="matchup">
      <ChampIcon id={me} size={48} />
      <span>{meName}</span>
      {#if x.opp}
        <span class="vs">VS</span>
        <ChampIcon id={x.opp} size={48} />
        <span class="opp">{gameData.championName(x.opp)}</span>
        {#if oppSupposed}<span class="muted supposed">{t('draft.recos.supposed')}</span>{/if}
      {/if}
    </h2>
    {#if provisional}<span class="badge" title={provisional}>
        {t('draft.provisionalBadge')}
      </span><HelpTip text={t('help.tip.provisional')} />{/if}
    <div class="apply" data-tour="draft-send">
      <button
        class="btn primary send"
        class:sent
        onclick={() => apply(['runes', 'itemSet', 'spells'])}
        disabled={push.busy || draft.demo}
        aria-keyshortcuts="Control+Enter"
      >
        {t(push.busy ? 'draft.recos.sending' : sent ? 'draft.recos.sent' : 'draft.recos.sendAll')}
      </button>
      <span class="hint">
        {draft.demo ? t('help.demo.noPush') : t('draft.recos.shortcut')}
        <HelpTip text={t('help.tip.grimoire')} />
      </span>
    </div>
  </div>
  <p class="muted small">
    {x.myLane ? LANE_LABELS[x.myLane] : t('draft.recos.laneUnknown')} · {t(
      'draft.recos.ruleCount',
      {
        count,
      },
    )}
    {#if !x.opp}· {t('draft.recos.oppUnknown')}{/if}
    {#if choosing}· {t('draft.recos.notLocked')}{/if}
  </p>
  {#if provisional}<p class="muted small">{provisional}</p>{/if}

  {#if outdated.length}
    <div class="outdated" role="status">
      <p>
        <strong>{t('draft.recos.outdated')}</strong>
        {t('draft.recos.outdatedParts', {
          parts: outdated.map((part) => t(PART_LABELS[part])).join(', '),
        })}
      </p>
      <button class="btn primary" onclick={() => apply(outdated)} disabled={push.busy}>
        {t('draft.recos.resend')}
      </button>
    </div>
  {/if}

  {#if push.lines.length && !(outdated.length && push.lines.every((line) => line.ok && !line.warn))}
    <ul class="report" aria-live="polite">
      {#each push.lines as line, i (i)}
        <li class:ok={line.ok} class:warn-text={line.warn}>
          {line.warn ? '⚠' : line.ok ? '✓' : '✗'}
          {line.text}
        </li>
      {/each}
      <li class="close">
        <button class="link" onclick={() => push.clear()}>{t('draft.recos.hide')}</button>
      </li>
    </ul>
  {/if}

  <div class="tiles">
    {#key spells.rule?.id}
      <div class="block tile" in:fly={enter(0)}>
        <div class="block-head">
          <h3>{KIND_LABELS.sorts}</h3>
          {#if spells.rule}
            {@render sendButton(
              'spells',
              t(inChampSelect ? 'draft.recos.sendSpells' : 'draft.recos.onlyInChampSelect'),
              !inChampSelect,
            )}
          {/if}
        </div>
        {#if spells.rule}
          {@const slots = spellSlots(spells.rule.spells ?? [], flashKey)}
          {#if slots}
            <ul class="spells">
              {#each slots as key, i (i)}
                {@const s = spell(key)}
                <li>
                  <kbd>{i === 0 ? 'D' : 'F'}</kbd>
                  {#if s}<img src={s.icon} alt="" width="40" height="40" />{/if}
                  <strong>{s?.name ?? t('draft.recos.spellNumber', { key: String(key) })}</strong>
                </li>
              {/each}
            </ul>
          {/if}
          {@render alternatives('sorts', spells)}
          {@render why(spells.rule)}
        {:else}
          {@render none('sorts')}
        {/if}
        {#if skills}
          {@const keys = skillKeys(skills)}
          <div class="skills">
            <h4>{t('draft.recos.skillOrder')}</h4>
            {#if keys}
              <p class="keys">
                {#each keys as key, i (i)}
                  {#if i}<span aria-hidden="true">›</span>{/if}
                  <kbd class="skill">{key}</kbd>
                {/each}
              </p>
            {:else}
              <p>{skills}</p>
            {/if}
          </div>
        {/if}
      </div>
    {/key}

    {#each [{ kind: 'runes', part: 'runes', title: KIND_LABELS.runes, choice: runes }, { kind: 'build', part: 'itemSet', title: KIND_LABELS.build, choice: builds }] as group, i (group.kind)}
      {@const rule = group.choice.rule}
      {@const set = setOf(rule)}
      {#key rule?.id}
        <div class="block tile" in:fly={enter(i + 1)}>
          <div class="block-head">
            <h3>{group.title}</h3>
            {#if set?.review}<span class="badge" title={set.review}>
                {t('draft.recos.toCheckBadge')}
              </span><HelpTip text={t('help.tip.toCheck')} />{/if}
            {#if rule}
              {@render sendButton(
                group.part as Part,
                t(group.kind === 'runes' ? 'draft.recos.sendRunes' : 'draft.recos.sendItemSet'),
              )}
            {/if}
          </div>
          {#if rule}
            <p class="set-name">{set?.name ?? t('draft.recos.setMissing')}</p>
            {#if set}<SetDetail {set} skills={false} />{/if}
            {#if group.kind === 'runes' && missing}
              <p class="warn-text small">{t('draft.recos.missingRunes', { count: missing })}</p>
            {/if}
            {#if group.kind === 'build' && extra.length}
              <div class="extra">
                <h4>{t('draft.recos.extra')} <HelpTip text={t('help.tip.extra')} /></h4>
                <ul>
                  {#each extra as { rule: reason, items } (reason.id)}
                    <li title={reason.text}>
                      <span>{reason.name}</span>
                      <span class="extra-items">
                        {#each items as { id, inBuild } (id)}
                          {@const item = gameData.items.get(id)}
                          {#if item}
                            {@const label = inBuild
                              ? t('draft.recos.extraInBuild', { item: item.name })
                              : item.name}
                            <img
                              src={item.icon}
                              alt={label}
                              title={label}
                              width="34"
                              height="34"
                              class:in-build={inBuild}
                            />
                          {/if}
                        {/each}
                        {#if items.every((item) => item.inBuild)}
                          <small class="muted">{t('draft.recos.extraAllInBuild')}</small>
                        {/if}
                      </span>
                    </li>
                  {/each}
                </ul>
              </div>
            {/if}
            {@render alternatives(group.kind as PickKind, group.choice)}
            {@render why(rule, set)}
          {:else}
            {@render none(group.kind as PickKind)}
          {/if}
        </div>
      {/key}
    {/each}
  </div>

  {#if recos.items.length || recos.tips.length}
    <div class="two">
      {#each [{ title: t('draft.recos.items'), list: recos.items, cap: Infinity }, { title: t('draft.recos.plan'), list: recos.tips, cap: allTips ? Infinity : TIPS_SHOWN }] as group (group.title)}
        <div class="block plan">
          <h3>{group.title}</h3>
          {#if group.list.length}
            <ul class="list">
              {#each group.list.slice(0, group.cap) as rule (rule.id)}
                <li title={t('draft.recos.ruleWhy', { name: rule.name, conds: conds(rule) })}>
                  {rule.text || rule.name}
                </li>
              {/each}
            </ul>
            {#if group.list.length > group.cap}
              <button class="link" onclick={() => (allTips = true)}>
                {t('draft.recos.seeAllTips', { count: group.list.length })}
              </button>
            {/if}
          {:else}
            <p class="muted small">{t('draft.recos.nothing')}</p>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
</section>

<Dialog
  title={t('draft.pageSlot.title')}
  bind:open={() => push.slot !== null, (open) => !open && (push.slot = null)}
>
  <p>
    {t('draft.pageSlot.text')}
  </p>
  <fieldset class="pages">
    <legend class="muted">{t('draft.pageSlot.legend')}</legend>
    {#each push.slot?.pages ?? [] as page (page.id)}
      <label>
        <input type="radio" name="slot" value={page.id} bind:group={slotChoice} />
        {page.name || t('draft.pageSlot.unnamed')}
      </label>
    {/each}
  </fieldset>
  {#snippet actions()}
    <button class="btn" onclick={() => (push.slot = null)}>{t('draft.cancel')}</button>
    <button
      class="btn danger"
      disabled={slotChoice === null || push.busy}
      onclick={() => slotChoice !== null && push.replace(slotChoice)}
    >
      {t('draft.pageSlot.replace')}
    </button>
  {/snippet}
</Dialog>

<style>
  .head {
    display: flex;
    flex-wrap: wrap;
    gap: 12px 16px;
    align-items: center;
  }

  .matchup {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    align-items: center;
    font-size: 40px;
    line-height: 1;
  }

  .vs {
    color: var(--enemy);
  }

  .opp {
    color: var(--ink);
  }

  .supposed {
    font-size: 18px;
    text-transform: none;
  }

  .apply {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    margin-left: auto;
  }

  .send {
    min-height: 56px;
    padding: 0 28px;
    font-size: 22px;
  }

  .send.sent {
    animation: pulse 0.6s var(--ease);
  }

  @keyframes pulse {
    from {
      box-shadow: 0 0 0 0 rgb(212 255 63 / 70%);
    }
    to {
      box-shadow: 0 0 0 14px rgb(212 255 63 / 0%);
    }
  }

  .hint {
    font-size: 13px;
    color: var(--muted);
  }

  .small {
    margin: 6px 0 0;
    font-size: 14px;
  }

  .report {
    margin: 12px 0 0;
    padding: 10px 14px;
    border-radius: var(--radius);
    background: var(--panel-2);
    list-style: none;
    font-size: 14px;
    color: var(--enemy);
  }

  .report li.ok {
    color: var(--accent);
  }

  .report li.warn-text {
    color: var(--warn);
  }

  .report li + li {
    margin-top: 4px;
  }

  .report .close {
    text-align: right;
  }

  .tiles {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 12px;
    margin-top: 16px;
  }

  .tile {
    padding: 14px 16px;
    border-top: 3px solid var(--accent);
    border-radius: var(--radius);
    background: var(--panel-2);
  }

  .two {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
    gap: 12px;
    margin-top: 12px;
  }

  .plan {
    padding: 14px 16px;
    border-radius: var(--radius);
    background: var(--panel-2);
  }

  .plan h3 {
    color: var(--enemy);
    margin-bottom: 8px;
  }

  .block-head {
    display: flex;
    gap: 10px;
    align-items: center;
    margin-bottom: 10px;
  }

  .block-head .btn {
    margin-left: auto;
  }

  h3 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 17px;
    font-weight: 600;
    letter-spacing: 0.06em;
    color: var(--accent);
  }

  .set-name {
    margin: 0 0 10px;
    font-weight: 600;
  }

  .spells {
    display: flex;
    flex-wrap: wrap;
    gap: 10px 24px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .spells li {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .spells img {
    border-radius: 2px;
  }

  kbd {
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--panel-3);
    font-size: 13px;
    font-weight: 700;
  }

  .skills {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }

  .skills h4 {
    margin: 0 0 8px;
    color: var(--muted);
    font-size: 14px;
    font-weight: 600;
  }

  .skills p {
    margin: 0;
    font-weight: 600;
  }

  .skills .keys {
    display: flex;
    gap: 8px;
    align-items: center;
    color: var(--muted);
    font-size: 22px;
  }

  kbd.skill {
    width: 38px;
    height: 38px;
    border-color: var(--accent);
    color: var(--accent);
    font-size: 20px;
  }

  .extra {
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }

  .extra h4 {
    margin: 0 0 8px;
    color: var(--warn);
    font-size: 14px;
    font-weight: 600;
  }

  .extra ul {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .extra li {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 12px;
    align-items: center;
    justify-content: space-between;
    font-size: 14px;
  }

  .extra-items {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
  }

  .extra img {
    display: block;
    border: 1px solid var(--warn);
    border-radius: 2px;
  }

  .extra img.in-build {
    border-color: var(--line);
    opacity: 0.45;
  }

  .outdated {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    align-items: center;
    margin-top: 12px;
    padding: 10px 14px;
    border-left: 4px solid var(--warn);
    border-radius: var(--radius);
    background: var(--warn-bg);
  }

  .outdated p {
    flex: 1 1 260px;
    margin: 0;
  }

  .outdated strong {
    color: var(--warn);
  }

  .alts {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
    margin-top: 10px;
    font-size: 13px;
  }

  .chip-btn {
    padding: 3px 10px;
    border: 1px solid var(--line);
    border-radius: var(--radius);
    background: var(--panel-3);
    font: inherit;
    cursor: pointer;
  }

  .chip-btn:hover {
    border-color: var(--accent);
  }

  .chip-btn.back {
    border-style: dashed;
  }

  details {
    margin-top: 8px;
    font-size: 13px;
    color: var(--muted);
  }

  summary {
    cursor: pointer;
    width: fit-content;
  }

  details p {
    margin: 6px 0 0;
  }

  .src {
    font-style: italic;
  }

  .list {
    margin: 0;
    padding-left: 20px;
    font-size: 15px;
    line-height: 1.45;
  }

  .list li + li {
    margin-top: 6px;
  }

  .link {
    margin-top: 6px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--accent);
    font: inherit;
    font-size: 14px;
    cursor: pointer;
  }

  .pages {
    display: grid;
    gap: 6px;
    margin: 12px 0 0;
    padding: 0;
    border: 0;
  }
</style>
