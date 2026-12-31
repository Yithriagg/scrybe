<script lang="ts">
  import { scale } from 'svelte/transition';
  import Dialog from '../components/Dialog.svelte';
  import GettingStarted from '../components/GettingStarted.svelte';
  import HelpTip from '../components/HelpTip.svelte';
  import { onboarding } from '../lib/onboarding.svelte';
  import Picker from '../components/Picker.svelte';
  import { LANES, progress, type Slot } from '../engine/draft';
  import { analyse, rankPool, recommend } from '../engine/recommend';
  import type { Stage } from '../engine/stage';
  import type { Names } from '../lib/describe';
  import { draft } from '../lib/draft.svelte';
  import { gameData } from '../lib/gameData.svelte';
  import { t, type MessageKey, fromBackend } from '../lib/i18n.svelte';
  import { LANE_LABELS } from '../lib/model';
  import { motion } from '../lib/motion';
  import { userData } from '../lib/userData.svelte';
  import DraftAnalysis from './DraftAnalysis.svelte';
  import DraftPicks from './DraftPicks.svelte';
  import DraftRecos from './DraftRecos.svelte';
  import DraftSources from './DraftSources.svelte';

  type Side = 'ally' | 'enemy';

  const TIMER: Record<string, MessageKey> = {
    PLANNING: 'draft.timer.PLANNING',
    BAN_PICK: 'draft.timer.BAN_PICK',
    FINALIZATION: 'draft.timer.FINALIZATION',
    GAME_STARTING: 'draft.timer.GAME_STARTING',
  };

  const ENDED: Record<Stage, MessageKey> = {
    select: 'draft.board.ended',
    game: 'draft.board.inGame',
    over: 'draft.board.over',
    cancelled: 'draft.board.cancelled',
  };

  // ---- Timer (PLAN phase 9): counted down locally from the time left at the last update ----
  let now = $state(Date.now());
  let deadline = $state(0);
  $effect(() => {
    const select = draft.select;
    deadline = select ? Date.now() + (select.timeLeftMs ?? 0) : 0;
  });
  $effect(() => {
    const id = setInterval(() => (now = Date.now()), 250);
    return () => clearInterval(id);
  });
  const timeLeft = $derived.by(() => {
    if (!draft.live || !deadline) return '';
    const s = Math.max(0, Math.ceil((deadline - now) / 1000));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  });

  /** Lane picked first in a tap-to-swap. */
  let picked = $state<{ side: Side; lane: number } | null>(null);
  /** Blind pick: the enemy lane whose supposed champion is being chosen. */
  let supposing = $state(0);
  let supposeOpen = $state(false);
  const champions = $derived(
    gameData.sortedChampions().map((c) => ({ value: c.key, name: c.name, icon: c.icon })),
  );

  // ---- Recommendations (phase 4) ----
  const data = $derived(userData.data);
  const names: Names = $derived({
    champion: (id) => gameData.championName(id),
    spell: (key) => gameData.spells.find((s) => s.key === key)?.name ?? `#${key}`,
    tags: data?.tags ?? [],
  });
  const analysis = $derived(data && draft.lanes ? analyse(draft.lanes, data.champions) : null);
  const ranked = $derived(
    data && draft.lanes ? rankPool(data.pool, draft.lanes, data.champions, data.rules) : [],
  );
  const recos = $derived(
    data && draft.lanes ? recommend(draft.lanes, data.champions, data.rules) : null,
  );
  const meSlot = $derived(draft.board?.ally.find((slot) => slot?.isMe) ?? null);
  const oppSlot = $derived(
    draft.board && draft.board.me >= 0 ? draft.board.enemy[draft.board.me] : null,
  );

  /** Why results may still change, or '' once the draft is complete. */
  const provisional = $derived.by(() => {
    if (!draft.board || !draft.select) return '';
    const p = progress(draft.board, draft.select);
    if (p.complete) return '';
    const parts: string[] = [];
    if (!p.meLocked) parts.push(t('draft.provisional.meNotLocked'));
    if (p.alliesLocked < p.allySeats) {
      parts.push(t('draft.provisional.allies', { count: p.alliesLocked, total: p.allySeats }));
    }
    if (draft.board.blind) {
      const supposed = draft.board.enemy.filter((slot) => slot?.state === 'supposed').length;
      parts.push(
        supposed
          ? t('draft.provisional.blindEnemiesSupposed', { count: supposed })
          : t('draft.provisional.blindEnemies'),
      );
    } else if (p.enemiesKnown < p.enemySeats) {
      parts.push(t('draft.provisional.enemies', { count: p.enemiesKnown, total: p.enemySeats }));
    }
    return t('draft.provisional.message', { parts: parts.join(' · ') });
  });

  const pickSubtitle = $derived.by(() => {
    const lane = draft.board && draft.board.me >= 0 ? LANE_LABELS[LANES[draft.board.me]!] : '';
    const opp = oppSlot?.championId
      ? t(oppSlot.state === 'supposed' ? 'draft.pick.vsSupposed' : 'draft.pick.vs', {
          name: name(oppSlot.championId),
        })
      : t('draft.pick.oppUnknown');
    return [lane || t('draft.pick.laneUnknown'), opp].join(' · ');
  });

  function name(key: number): string {
    return gameData.champion(key)?.name ?? t('draft.championNumber', { key: String(key) });
  }

  function tap(side: Side, lane: number) {
    if (side === 'enemy' && draft.board?.blind) {
      picked = null;
      supposing = lane;
      supposeOpen = true;
      return;
    }
    if (picked && picked.side === side) {
      draft.swap(side, picked.lane, lane);
      picked = null;
    } else {
      picked = { side, lane };
    }
  }

  function drop(event: DragEvent, side: Side, lane: number) {
    const [fromSide, fromLane] = (event.dataTransfer?.getData('text/plain') ?? '').split(':');
    if (fromSide === side) {
      event.preventDefault();
      draft.swap(side, Number(fromLane), lane);
      picked = null;
    }
  }

  function stateLabel(slot: Slot): string {
    if (slot.state === 'hover') return t('draft.slot.hover');
    if (slot.state === 'intent') return t('draft.slot.intent');
    if (slot.state === 'supposed') return t('draft.slot.supposed');
    return '';
  }

  /** What a screen reader says for a slot: side, lane, champion, the user, the state. */
  function slotLabel(
    side: 'ally' | 'enemy',
    lane: (typeof LANES)[number],
    slot: Slot | null,
    blind: boolean,
  ): string {
    const where = {
      team: t(side === 'ally' ? 'draft.team.ally' : 'draft.team.enemy'),
      lane: LANE_LABELS[lane],
    };
    if (!slot || !slot.championId)
      return t(
        side === 'enemy' && blind ? 'draft.slot.labelBlind' : 'draft.slot.labelEmpty',
        where,
      );
    const extra = [slot.isMe ? t('draft.slot.you') : '', stateLabel(slot)]
      .filter(Boolean)
      .join(', ');
    const champion = name(slot.championId);
    return extra
      ? t('draft.slot.labelExtra', { ...where, champion, extra })
      : t('draft.slot.label', { ...where, champion });
  }
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && (picked = null)} />

{#if onboarding.visible}
  <div class="start"><GettingStarted hideable /></div>
{/if}

{#if !draft.board || !draft.select}
  <section class="card">
    <h2>{t('draft.empty.title')}</h2>
    <p class="muted">{t('draft.empty.text')}</p>
    {#if userData.data}
      <div class="demo-offer">
        <p class="muted">{t('help.demo.tryText')}</p>
        <button class="btn" onclick={() => draft.startDemo()} disabled={!gameData.lookup}>
          {t('help.demo.try')}
        </button>
      </div>
    {/if}
    {#if gameData.status.state === 'loading'}
      <p class="muted">
        {t('draft.empty.downloading')}
        {#if gameData.status.total}{gameData.status.done} / {gameData.status.total}{/if}
      </p>
    {:else if gameData.status.state === 'error'}
      <p class="warn">{fromBackend(gameData.status.message)}</p>
    {/if}
  </section>
{:else}
  {@const board = draft.board}
  {@const select = draft.select}
  {#if draft.demo}
    <div class="demo-banner" role="status">
      <strong>{t('help.demo.banner')}</strong>
      <span>{t('help.demo.bannerText')}</span>
      <button class="btn small" onclick={() => draft.stopDemo()}>{t('help.demo.quit')}</button>
    </div>
  {/if}
  <section class="card board-card" data-tour="draft-board">
    <div class="top">
      <h2>{t('draft.board.title')}</h2>
      <p class="muted">
        {#if draft.demo}
          {t('help.demo.banner')}
        {:else if draft.live}
          {t(select.isCustomGame ? 'draft.board.customGame' : 'draft.board.game')}
          {#if TIMER[select.timerPhase]}· {t(TIMER[select.timerPhase]!)}{/if}
        {:else}
          {t(ENDED[draft.stage])}
        {/if}
      </p>
      {#if !draft.live && !draft.demo && draft.stage !== 'game'}
        <button class="btn small" onclick={() => draft.dismiss()}>
          {t('draft.board.dismiss')}
        </button>
      {/if}
    </div>

    {#if gameData.problem}
      <p class="warn">{gameData.problem}</p>
    {/if}

    {#if board.myBans.length || board.theirBans.length}
      <div class="bans">
        {#each [{ label: t('draft.bans.mine'), list: board.myBans }, { label: t('draft.bans.theirs'), list: board.theirBans }] as group (group.label)}
          <div>
            <span class="muted">{group.label}</span>
            <ul>
              {#each group.list as key (key)}
                <li title={name(key)}>
                  {#if gameData.champion(key)}
                    <img
                      src={gameData.champion(key)?.icon}
                      alt={name(key)}
                      width="32"
                      height="32"
                    />
                  {:else}
                    {name(key)}
                  {/if}
                </li>
              {:else}
                <li class="muted">{t('draft.bans.none')}</li>
              {/each}
            </ul>
          </div>
        {/each}
      </div>
    {/if}

    {#if board.blind}
      <p class="blind-note">
        <strong>{t('draft.blind.title')}</strong>
        {t('draft.blind.text', { enemy: t('draft.team.enemy') })}
        <HelpTip text={t('help.tip.blind')} />
      </p>
    {/if}

    <div class="board" role="group" aria-label={t('draft.board.aria')}>
      <h3 class="ally-title">{t('draft.team.ally')}</h3>
      <div class="timer" role="timer" aria-label={t('draft.board.timeLeft')}>
        {#if timeLeft}
          <span class="clock">{timeLeft}</span>
        {:else}
          <span class="vs-mark">VS</span>
        {/if}
      </div>
      <h3 class="enemy-title">{t('draft.team.enemy')}</h3>
      {#each LANES as lane, index (lane)}
        {#each ['ally', 'enemy'] as const as side, column (side)}
          {@const slot = board[side][index] ?? null}
          {#if column === 1}
            <span class="lane">{LANE_LABELS[lane]}</span>
          {/if}
          <button
            type="button"
            class="slot {side} {slot?.state ?? 'none'}"
            class:me={slot?.isMe}
            class:picked={picked?.side === side && picked.lane === index}
            draggable={slot !== null && slot.championId > 0}
            ondragstart={(e) => e.dataTransfer?.setData('text/plain', `${side}:${index}`)}
            ondragover={(e) => e.preventDefault()}
            ondrop={(e) => drop(e, side, index)}
            onclick={() => tap(side, index)}
            aria-label={slotLabel(side, lane, slot, board.blind)}
          >
            {#if slot && slot.championId}
              {#if gameData.champion(slot.championId)}
                {#key slot.championId}
                  <img
                    src={gameData.champion(slot.championId)?.icon}
                    alt=""
                    width="46"
                    height="46"
                    in:scale={{ duration: motion(260), start: 0.6 }}
                  />
                {/key}
              {/if}
              <span class="who">
                <strong>{name(slot.championId)}</strong>
                <small>
                  {#if slot.isMe}<span class="star">{t('draft.slot.youBadge')}</span>{/if}
                  {stateLabel(slot)}
                </small>
              </span>
            {:else if side === 'enemy' && board.blind}
              <span class="who">
                <strong class="muted">{t('draft.slot.unknown')}</strong>
                <small>{t('draft.slot.clickToSuppose')}</small>
              </span>
            {:else}
              <span class="who">
                <strong class="muted">{slot ? t('draft.slot.notPicked') : '—'}</strong>
                {#if slot?.isMe}<small>
                    <span class="star">{t('draft.slot.youBadge')}</span>
                  </small>{/if}
              </span>
            {/if}
          </button>
        {/each}
      {/each}
    </div>

    <div class="help">
      <p class="muted">
        {#if board.blind}
          {t(board.allyFromClient ? 'draft.help.blindAllyClient' : 'draft.help.blindAllyGuessed')}
          {t('draft.help.blindFix')}
        {:else}
          {t(board.allyFromClient ? 'draft.help.allyClient' : 'draft.help.bothGuessed')}
          {t('draft.help.fix')}
        {/if}
      </p>
      <div class="resets">
        {#if draft.manual('ally')}
          <button
            class="btn"
            onclick={() => {
              draft.reset('ally');
              picked = null;
            }}
          >
            {t('draft.reset.ally')}
          </button>
        {/if}
        {#if draft.manual('enemy')}
          <button
            class="btn"
            onclick={() => {
              draft.reset('enemy');
              picked = null;
            }}
          >
            {t('draft.reset.enemy')}
          </button>
        {/if}
        {#if board.blind && board.enemy.some((slot) => slot?.state === 'supposed')}
          <button class="btn" onclick={() => (draft.supposed = {})}>
            {t('draft.reset.supposed')}
          </button>
        {/if}
      </div>
    </div>
  </section>

  <div class="after">
    {#if !data}
      <section class="card">
        <p class="muted">
          {t('draft.noData', { tab: t('common.tab.pool') })}
        </p>
      </section>
    {:else}
      <div class="below">
        <div class="side">
          <DraftPicks {ranked} subtitle={pickSubtitle} {provisional} />
          {#if analysis}
            <DraftAnalysis {analysis} tags={data.tags} {provisional} />
          {/if}
          <DraftSources
            meKey={meSlot?.championId || undefined}
            oppKey={oppSlot?.championId || undefined}
            oppSupposed={oppSlot?.state === 'supposed'}
            lane={draft.board && draft.board.me >= 0 ? LANES[draft.board.me]! : null}
          />
        </div>
        {#if recos}
          <DraftRecos
            {recos}
            sets={data.sets}
            {names}
            flashKey={data.settings.flashKey}
            {provisional}
            choosing={meSlot?.state !== 'locked'}
            oppSupposed={oppSlot?.state === 'supposed'}
            championKey={meSlot?.championId || undefined}
            inChampSelect={draft.live}
          />
        {:else}
          <section class="card">
            <h2>{t('draft.recos.title')}</h2>
            <p class="muted">{t('draft.recos.waiting')}</p>
          </section>
        {/if}
      </div>
    {/if}
  </div>

  <Dialog
    title={t('draft.suppose.title', { lane: LANE_LABELS[LANES[supposing]!] })}
    bind:open={supposeOpen}
  >
    {@const current = board.enemy[supposing]}
    <p>
      {#if current?.state === 'supposed'}
        {t('draft.suppose.current')} <strong>{name(current.championId)}</strong>.
      {:else}
        {t('draft.suppose.none')}
      {/if}
      {t('draft.suppose.help')}
    </p>
    <Picker
      options={champions}
      label={t('draft.suppose.label')}
      placeholder={t('draft.suppose.search')}
      onpick={(key) => {
        draft.suppose(supposing, Number(key));
        supposeOpen = false;
      }}
    />
    {#snippet actions()}
      {#if board.enemy[supposing]?.state === 'supposed'}
        <button
          class="btn danger"
          onclick={() => {
            draft.suppose(supposing, 0);
            supposeOpen = false;
          }}
        >
          {t('draft.suppose.remove')}
        </button>
      {/if}
      <button class="btn" onclick={() => (supposeOpen = false)}>{t('draft.close')}</button>
    {/snippet}
  </Dialog>
{/if}

<style>
  .start {
    margin-bottom: 16px;
  }

  .demo-offer {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    align-items: center;
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px solid var(--line);
  }

  .demo-offer p {
    flex: 1 1 320px;
    margin: 0;
  }

  .demo-banner {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 12px;
    align-items: center;
    margin-bottom: 12px;
    padding: 10px 14px;
    border: 1px solid var(--accent);
    border-left-width: 4px;
    border-radius: var(--radius);
    background: var(--panel);
  }

  .demo-banner strong {
    color: var(--accent);
    font-family: var(--font-display);
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .demo-banner span {
    flex: 1 1 300px;
    color: var(--muted);
  }

  .top {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 16px;
    align-items: baseline;
    justify-content: space-between;
  }

  p {
    margin: 8px 0 0;
  }

  .warn {
    color: var(--warn);
  }

  .bans {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 32px;
    margin-top: 14px;
    font-size: 14px;
  }

  .bans ul {
    display: flex;
    gap: 6px;
    margin: 4px 0 0;
    padding: 0;
    list-style: none;
  }

  .bans img {
    display: block;
    border-radius: 2px;
    filter: grayscale(1);
    opacity: 0.7;
  }

  .board {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 96px minmax(0, 1fr);
    gap: 6px 8px;
    align-items: stretch;
    margin-top: 16px;
  }

  .board h3 {
    align-self: end;
    font-size: 18px;
    letter-spacing: 0.08em;
  }

  .timer {
    display: grid;
    place-items: center;
    padding: 4px 0;
    background: var(--panel-2);
    border-radius: var(--radius);
  }

  .clock {
    font-family: var(--font-display);
    font-size: 34px;
    font-weight: 800;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: var(--accent);
  }

  .vs-mark {
    font-family: var(--font-display);
    font-size: 26px;
    font-weight: 800;
    color: var(--enemy);
  }

  .ally-title {
    color: var(--ally);
  }

  .enemy-title {
    color: var(--enemy);
    text-align: right;
  }

  .lane {
    align-self: center;
    text-align: center;
    color: var(--muted);
    font-family: var(--font-display);
    font-size: 15px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .slot {
    display: flex;
    gap: 12px;
    align-items: center;
    min-height: 54px;
    padding: 4px 12px 4px 4px;
    border: 1px solid transparent;
    border-radius: var(--radius);
    background: var(--panel-2);
    text-align: left;
    transition:
      background 0.2s,
      border-color 0.2s;
  }

  .slot:hover {
    border-color: var(--line);
  }

  .slot.ally {
    border-left: 4px solid var(--ally);
  }

  .slot.ally.locked {
    background: var(--ally-bg);
  }

  .slot.enemy {
    flex-direction: row-reverse;
    padding: 4px 4px 4px 12px;
    border-right: 4px solid var(--enemy);
    text-align: right;
  }

  .slot.enemy.locked {
    background: var(--enemy-bg);
  }

  .slot img {
    flex: none;
    border-radius: 2px;
  }

  .slot strong {
    font-family: var(--font-display);
    font-size: 19px;
    font-weight: 600;
    letter-spacing: 0.02em;
  }

  .slot.hover img,
  .slot.intent img {
    opacity: 0.55;
  }

  .slot.intent strong {
    font-style: italic;
  }

  .slot.supposed {
    border-style: dashed;
    border-right-style: solid;
  }

  .slot.supposed img {
    opacity: 0.7;
  }

  .after {
    display: grid;
    gap: 16px;
    margin-top: 16px;
  }

  .side {
    display: grid;
    gap: 16px;
  }

  .below {
    display: grid;
    grid-template-columns: minmax(0, 2fr) minmax(300px, 1fr);
    gap: 16px;
    align-items: start;
  }

  .below > .side {
    order: 2;
  }

  @media (max-width: 900px) {
    .below {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  .blind-note {
    margin-top: 14px;
    padding: 10px 14px;
    border-left: 4px solid var(--enemy);
    border-radius: var(--radius);
    background: var(--panel-2);
    font-size: 14px;
  }

  .slot.me {
    border-color: var(--accent);
    border-left-color: var(--accent);
    box-shadow: inset 0 0 0 1px var(--accent);
  }

  .slot.picked {
    outline: 3px solid var(--accent);
    outline-offset: 1px;
  }

  .who {
    display: grid;
    min-width: 0;
  }

  .who strong {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .who small {
    color: var(--muted);
  }

  .star {
    color: var(--accent);
    font-weight: 700;
    margin-right: 6px;
  }

  .help {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
    margin-top: 14px;
  }

  .help p {
    max-width: 70ch;
    margin: 0;
    font-size: 14px;
  }

  .resets {
    display: flex;
    gap: 8px;
  }

  @media (max-width: 640px) {
    .board {
      grid-template-columns: minmax(0, 1fr) 64px minmax(0, 1fr);
    }

    .clock {
      font-size: 24px;
    }

    .slot img {
      width: 36px;
      height: 36px;
    }
  }
</style>
