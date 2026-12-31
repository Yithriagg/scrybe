import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import base from '../../data/champions-base.json';
import { makeCatalog, type Catalog } from '../engine/importData';
import { makeLookup, type Lookup } from '../engine/pack';
import { inShop, snapshot, type Snapshot } from '../engine/patch';
import { i18n, t } from './i18n.svelte';
import { SHARDS } from './model';

/** Mirrors `DdStatus` in src-tauri/src/ddragon.rs. */
export type DdStatus =
  | { state: 'loading'; done: number; total: number }
  | { state: 'ready'; version: string; checked: boolean }
  | { state: 'error'; message: string };

export interface Champion {
  /** Numeric id used by the client. */
  key: number;
  /** Data Dragon id, for example `DrMundo`: the id stored in user data. */
  id: string;
  /** Official name in the current language. */
  readonly name: string;
  nameFr: string;
  nameEn: string;
  icon: string;
  /** Default lanes from champions-base.json, most played first (the user's own are in user data). */
  lanes: readonly string[];
}

export interface Item {
  id: string;
  /** Official name in the current language. */
  readonly name: string;
  nameFr: string;
  nameEn: string;
  icon: string;
  gold: number;
  /** Sold in the Summoner's Rift shop (SPEC §1 filter): the ones offered in pickers. */
  shop: boolean;
}

export interface Rune {
  id: number;
  /** Official name in the current language. */
  readonly name: string;
  nameFr: string;
  nameEn: string;
  icon: string;
}

export interface Tree extends Rune {
  /** slots[0] holds the keystones. */
  slots: Rune[][];
}

export interface Spell {
  key: number;
  /** Official name in the current language. */
  readonly name: string;
  nameFr: string;
  nameEn: string;
  icon: string;
}

/** The `dd` scheme served by the Rust side: Windows exposes custom schemes over http. */
export const DD_BASE = navigator.userAgent.includes('Windows')
  ? 'http://dd.localhost'
  : 'dd://localhost';

interface DdEntries<T> {
  data: Record<string, T>;
}
interface DdChampion {
  key: string;
  id: string;
  name: string;
  image: { full: string };
  tags?: string[];
  info?: { attack?: number; magic?: number };
}
interface DdItem {
  name: string;
  image: { full: string };
  gold: { total: number; purchasable: boolean };
  maps: Record<string, boolean>;
  inStore?: boolean;
  requiredChampion?: string;
  requiredAlly?: string;
  tags?: string[];
}
interface DdTree {
  id: number;
  name: string;
  icon: string;
  slots: { runes: { id: number; name: string; icon: string }[] }[];
}
interface DdSpell {
  key: string;
  name: string;
  image: { full: string };
  modes: string[];
}

/** Rune trees in the client's order: Précision, Domination, Sorcellerie, Volonté, Inspiration. */
const TREE_ORDER = [8000, 8100, 8200, 8400, 8300];

const baseLanes = new Map(base.champions.map((c) => [c.name.toLowerCase(), c.lanes]));

const shop = inShop;

/**
 * Gives `obj` the official names in both languages and a `name` that follows the interface
 * language (PLAN phase 10). Game data is replaced as a whole per patch, so plain objects held in
 * raw state are enough.
 */
function named<T extends object>(obj: T, nameFr: string, nameEn: string) {
  return Object.defineProperty(Object.assign(obj, { nameFr, nameEn }), 'name', {
    enumerable: true,
    get: () => (i18n.lang === 'en' ? nameEn : nameFr),
  }) as T & { readonly name: string; nameFr: string; nameEn: string };
}

class GameData {
  status = $state<DdStatus>({ state: 'loading', done: 0, total: 0 });
  version = $state('');
  /** By numeric key (client) and by Data Dragon id (user data). */
  champions = $state(new Map<number, Champion>());
  championsById = $state(new Map<string, Champion>());
  items = $state(new Map<string, Item>());
  trees = $state.raw<Tree[]>([]);
  runes = $state(new Map<number, Rune>());
  spells = $state.raw<Spell[]>([]);
  catalog = $state<Catalog | null>(null);
  /** French or English names to ids, for guides and packs (PLAN phase 8). */
  lookup = $state<Lookup | null>(null);
  /** The current patch and the one it replaced (when kept), to check the user's data. */
  snapshot = $state<Snapshot | null>(null);
  previous = $state<Snapshot | null>(null);
  /** Message when the files are there but cannot be read. */
  problem = $state<string | null>(null);

  async start() {
    let updated = false;
    await listen<DdStatus>('ddragon-status', (event) => {
      updated = true;
      void this.#apply(event.payload);
    });
    const current = await invoke<DdStatus>('ddragon_status');
    if (!updated) await this.#apply(current);
  }

  refresh() {
    return invoke('ddragon_refresh');
  }

  url(file: string): string {
    return `${DD_BASE}/${this.version}/${file}`;
  }

  async #apply(status: DdStatus) {
    this.status = status;
    if (status.state !== 'ready' || this.version === status.version) return;
    const url = (file: string) => `${DD_BASE}/${status.version}/${file}`;
    try {
      const get = async <T>(file: string): Promise<T> => {
        const response = await fetch(url(file));
        if (!response.ok) throw new Error(`${file} : ${response.status}`);
        return (await response.json()) as T;
      };
      const [fr, en, itemsFr, itemsEn, treesFr, treesEn, spells, spellsEn] = await Promise.all([
        get<DdEntries<DdChampion>>('champion.json'),
        get<DdEntries<DdChampion>>('champion_en.json'),
        get<DdEntries<DdItem>>('item.json'),
        get<DdEntries<DdItem>>('item_en.json'),
        get<DdTree[]>('runesReforged.json'),
        get<DdTree[]>('runesReforged_en.json'),
        get<DdEntries<DdSpell>>('summoner.json'),
        // Downloaded since phase 10: missing in a cache made before, until the next patch.
        get<DdEntries<DdSpell>>('summoner_en.json').catch(() => null),
      ]);
      const runeEn = new Map(
        treesEn.flatMap((tr) => [
          [tr.id, tr.name] as [number, string],
          ...tr.slots.flatMap((s) => s.runes.map((r): [number, string] => [r.id, r.name])),
        ]),
      );
      const spellEn = new Map(
        Object.values(spellsEn?.data ?? {}).map((s): [string, string] => [s.key, s.name]),
      );
      // Built once per patch and replaced as a whole: plain maps are enough.
      const champions = Object.entries(fr.data).map(([id, c]): Champion => {
        const nameEn = en.data[id]?.name ?? c.name;
        return named(
          {
            key: Number(c.key),
            id,
            icon: url(`img/champion/${c.image.full}`),
            lanes: baseLanes.get(nameEn.toLowerCase()) ?? [],
          },
          c.name,
          nameEn,
        );
      });
      const rune = (r: { id: number; name: string; icon: string }): Rune =>
        named({ id: r.id, icon: url(`img/${r.icon}`) }, r.name, runeEn.get(r.id) ?? r.name);
      const trees = treesFr
        .map((tr): Tree =>
          Object.assign(rune(tr), { slots: tr.slots.map((s) => s.runes.map(rune)) }),
        )
        .sort((a, b) => TREE_ORDER.indexOf(a.id) - TREE_ORDER.indexOf(b.id));
      const shards = Object.entries(SHARDS).map(([id, s]): [number, Rune] => [
        Number(id),
        named(
          { id: Number(id), icon: url(`img/perk-images/StatMods/${s.icon}`) },
          s.name,
          s.nameEn,
        ),
      ]);
      this.champions = new Map(champions.map((c) => [c.key, c]));
      this.championsById = new Map(champions.map((c) => [c.id, c]));
      this.items = new Map(
        Object.entries(itemsFr.data).map(([id, item]): [string, Item] => [
          id,
          named(
            {
              id,
              icon: url(`img/item/${item.image.full}`),
              gold: item.gold.total,
              shop: shop(id, item),
            },
            item.name,
            itemsEn.data[id]?.name ?? item.name,
          ),
        ]),
      );
      this.trees = trees;
      this.runes = new Map([
        ...trees.flatMap((t) => [
          [t.id, t] as [number, Rune],
          ...t.slots.flat().map((r): [number, Rune] => [r.id, r]),
        ]),
        ...shards,
      ]);
      this.spells = Object.values(spells.data)
        .filter((s) => s.modes.includes('CLASSIC'))
        .map((s) =>
          named(
            { key: Number(s.key), icon: url(`img/spell/${s.image.full}`) },
            s.name,
            spellEn.get(s.key) ?? s.name,
          ),
        );
      this.catalog = makeCatalog(en, itemsFr, itemsEn, treesFr, treesEn);
      this.lookup = makeLookup(fr, en, itemsFr, itemsEn, treesFr, treesEn, spells);
      this.previous = await this.#previous(status.version);
      this.snapshot = snapshot(status.version, fr, itemsFr, treesFr);
      this.version = status.version;
      this.problem = null;
    } catch (error) {
      this.problem = t('common.gameData.unreadable', { error: String(error) });
    }
  }

  /** The previous patch kept by the Rust side at download time, or null (first install). */
  async #previous(version: string): Promise<Snapshot | null> {
    const get = async <T>(file: string): Promise<T | null> => {
      const response = await fetch(`${DD_BASE}/${version}/previous/${file}`).catch(() => null);
      return response?.ok ? ((await response.json()) as T) : null;
    };
    const [name, champions, items, trees] = await Promise.all([
      get<string>('version.json'),
      get<DdEntries<DdChampion>>('champion.json'),
      get<DdEntries<DdItem>>('item.json'),
      get<DdTree[]>('runesReforged.json'),
    ]);
    return name && champions && items && trees ? snapshot(name, champions, items, trees) : null;
  }

  champion(key: number): Champion | undefined {
    return this.champions.get(key);
  }

  /** Name of a champion id in the current language, or the id itself while data is loading. */
  championName(id: string): string {
    return id === '*' ? t('common.allChampions') : (this.championsById.get(id)?.name ?? id);
  }

  sortedChampions(): Champion[] {
    return [...this.championsById.values()].sort((a, b) =>
      a.name.localeCompare(b.name, i18n.locale),
    );
  }

  /** Summoner spells sorted by name in the current language. */
  sortedSpells(): Spell[] {
    return [...this.spells].sort((a, b) => a.name.localeCompare(b.name, i18n.locale));
  }
}

export const gameData = new GameData();
