import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import {
  buildBoard,
  swapLanes,
  swapSupposed,
  type Board,
  type ChampSelect,
  type Overrides,
  type Supposed,
} from '../engine/draft';
import type { LaneDraft } from '../engine/rules';
import { nextStage, type Stage } from '../engine/stage';
import { demoSelect } from './demo';
import { gameData } from './gameData.svelte';
import type { LcuStatus } from './lcu';
import { userData } from './userData.svelte';

type Side = 'ally' | 'enemy';
export type PickKind = 'sorts' | 'runes' | 'build';

class DraftStore {
  /** The current champion select, or the last one once it has ended. */
  select = $state<ChampSelect | null>(null);
  live = $state(false);
  /** Once it has ended: whether its game is running, finished, or never started. */
  stage = $state<Stage>('select');
  /** The demo draft is shown (PLAN phase 11): nothing may be sent to the client. */
  demo = $state(false);
  overrides = $state<{ ally: Overrides; enemy: Overrides }>({ ally: {}, enemy: {} });
  /** Enemies the user set by hand in blind pick, forgotten when a new champion select starts. */
  supposed = $state<Supposed>({});
  /**
   * Alternatives the user picked in the recommendations (rule ids), for one champion of the user.
   * Forgotten when a new champion select starts or the user's champion changes.
   */
  picks = $state<{ champ: string | null; rules: Partial<Record<PickKind, string>> }>({
    champ: null,
    rules: {},
  });

  board: Board | null = $derived(
    this.select
      ? buildBoard(this.select, (key) => this.#lanes(key), this.overrides, this.supposed)
      : null,
  );

  /**
   * The board as champion ids per lane, for the rules. Hovered and intended picks count too, and
   * so do the enemies supposed in blind pick.
   */
  lanes: LaneDraft | null = $derived(
    this.board
      ? {
          ally: this.board.ally.map((slot) => this.#id(slot?.championId)),
          enemy: this.board.enemy.map((slot) => this.#id(slot?.championId)),
          me: this.board.me,
        }
      : null,
  );

  /** The user's lanes for a champion (editable in Champions et tags), else the defaults. */
  #lanes(key: number): readonly string[] {
    const champion = gameData.champion(key);
    if (!champion) return [];
    return userData.data?.champions[champion.id]?.lanes ?? champion.lanes;
  }

  #id(key: number | undefined): string | null {
    return key ? (gameData.champion(key)?.id ?? null) : null;
  }

  async start() {
    let updated = false;
    await listen<ChampSelect | null>('champ-select', (event) => {
      updated = true;
      this.#apply(event.payload);
    });
    const current = await invoke<ChampSelect | null>('champ_select');
    if (!updated) this.#apply(current);
  }

  /** Shows the demo draft, unless a real champion select is going on. */
  startDemo() {
    if (this.live || !userData.data) return;
    const data = userData.data;
    const select = demoSelect(
      data.pool,
      (champ) => gameData.championsById.get(champ)?.key,
      (champ) => data.champions[champ]?.lanes ?? gameData.championsById.get(champ)?.lanes ?? [],
    );
    this.#reset();
    this.demo = true;
    this.select = select;
  }

  /** Follows the game after champion select, from the client's status. */
  follow(status: LcuStatus) {
    const phase = status.state === 'connected' ? status.phase : null;
    this.stage = nextStage(this.stage, this.live, phase);
  }

  /** Clears the last draft from the screen, once its champion select is over. */
  dismiss() {
    if (this.live || this.demo) return;
    this.select = null;
    this.#reset();
  }

  stopDemo() {
    if (!this.demo) return;
    this.demo = false;
    this.select = null;
    this.#reset();
  }

  #reset() {
    this.overrides = { ally: {}, enemy: {} };
    this.supposed = {};
    this.picks = { champ: null, rules: {} };
  }

  #apply(select: ChampSelect | null) {
    if (!select) {
      this.live = false;
      return;
    }
    if (!this.live) {
      // A new champion select starts; it replaces the demo.
      this.demo = false;
      this.#reset();
    }
    this.live = true;
    this.stage = 'select';
    this.select = select;
  }

  manual(side: Side): boolean {
    return Object.keys(this.overrides[side]).length > 0;
  }

  swap(side: Side, a: number, b: number) {
    if (!this.board || a === b) return;
    if (side === 'enemy' && this.board.blind) {
      this.supposed = swapSupposed(this.supposed, a, b);
      return;
    }
    this.overrides = { ...this.overrides, [side]: swapLanes(this.board[side], a, b) };
  }

  /** The alternative the user picked for a kind, if it was picked for this champion. */
  picked(champ: string, kind: PickKind): string | undefined {
    return this.picks.champ === champ ? this.picks.rules[kind] : undefined;
  }

  /** Picks an alternative (or goes back to the rules' choice with `undefined`). */
  pick(champ: string, kind: PickKind, ruleId: string | undefined) {
    const rules = this.picks.champ === champ ? { ...this.picks.rules } : {};
    if (ruleId) rules[kind] = ruleId;
    else delete rules[kind];
    this.picks = { champ, rules };
  }

  /** Sets (or clears, with 0) the enemy supposed on a lane in blind pick. */
  suppose(lane: number, championId: number) {
    const next: Supposed = { ...this.supposed };
    for (const [other, id] of Object.entries(next)) {
      if (id === championId) delete next[Number(other)]; // One champion per team.
    }
    if (championId > 0) next[lane] = championId;
    else delete next[lane];
    this.supposed = next;
  }

  reset(side: Side) {
    this.overrides = { ...this.overrides, [side]: {} };
  }
}

export const draft = new DraftStore();
