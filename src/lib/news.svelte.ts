import { getVersion } from '@tauri-apps/api/app';
import { FIRST_VERSION, RELEASES, unread, type Release } from '../engine/news';
import { userData } from './userData.svelte';

/** The "Nouveautés" window: once after an update, or when asked from the settings. */
class NewsStore {
  /** What to read, or empty. */
  releases = $state.raw<readonly Release[]>([]);
  #version = '';
  /** No data at start: a new user, for whom nothing is new. */
  #newUser = false;

  /** Looks for news once the data is there. Safe to call often. */
  async check() {
    if (!userData.loaded) return;
    if (!userData.data) {
      this.#newUser = true;
      return;
    }
    this.#version ||= await getVersion();
    const seen = userData.data.settings.seenVersion;
    if (seen === this.#version) return;
    const releases = this.#newUser ? [] : unread(seen ?? FIRST_VERSION, this.#version);
    if (releases.length) this.releases = releases;
    else this.read();
  }

  /** Shows every version again. */
  async showAll() {
    this.#version ||= await getVersion();
    this.releases = unread('0', this.#version, RELEASES);
  }

  /** The user closed the window. */
  read() {
    this.releases = [];
    if (this.#version && userData.data?.settings.seenVersion !== this.#version) {
      userData.change((d) => (d.settings.seenVersion = this.#version));
    }
  }
}

export const news = new NewsStore();
