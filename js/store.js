/* VBCS Stats — on-device storage.
 * Everything lives in IndexedDB on the tablet (nothing is sent anywhere).
 * Teams and matches are small, so they are all kept in memory after init().
 */

import { normalizeMatch } from './model.js';

const DB_NAME = 'vbcs-stats';
const DB_VERSION = 1;

let db = null;
let memoryOnly = false;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains('teams')) d.createObjectStore('teams', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('matches')) d.createObjectStore('matches', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB blocked'));
  });
}

function tx(storeName, mode, fn) {
  if (memoryOnly || !db) return Promise.resolve(undefined);
  return new Promise((resolve, reject) => {
    const t = db.transaction(storeName, mode);
    const s = t.objectStore(storeName);
    let result;
    const r = fn(s);
    if (r) r.onsuccess = () => (result = r.result);
    t.oncomplete = () => resolve(result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

const listeners = new Set();
const emit = (what) => listeners.forEach((fn) => fn(what));

export const store = {
  teams: [],
  matches: [],
  settings: { lang: 'fr', coach: '', lastTeamId: '' },
  /** Teams created on another tablet that the coach said are ours: { [their team id]: { teamId, players: { [their id]: our id } } } */
  links: {},
  persisted: false,
  memoryOnly: false,

  async init() {
    try {
      db = await openDB();
      this.teams = (await tx('teams', 'readonly', (s) => s.getAll())) || [];
      this.matches = (await tx('matches', 'readonly', (s) => s.getAll())) || [];
      const saved = await tx('kv', 'readonly', (s) => s.get('settings'));
      if (saved) Object.assign(this.settings, saved);
      this.links = (await tx('kv', 'readonly', (s) => s.get('teamLinks'))) || {};
      // Matches recorded with an earlier version of the app follow today's rules
      // from now on. Their date stamp is kept, so they do not look "newer" than
      // the same match on the other coach's tablet.
      for (const m of this.matches) {
        if (normalizeMatch(m)) await tx('matches', 'readwrite', (s) => s.put(m));
      }
    } catch (err) {
      console.warn('Storage unavailable, data will not be kept', err);
      memoryOnly = true;
      this.memoryOnly = true;
    }
    // Ask the browser not to evict our data when storage runs low.
    try {
      if (navigator.storage?.persist) this.persisted = (await navigator.storage.persisted()) || (await navigator.storage.persist());
    } catch {
      /* not supported */
    }
    return this;
  },

  onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },

  /* teams */
  getTeam(id) {
    return this.teams.find((t) => t.id === id) || null;
  },
  /** keepStamp: for a roster that comes from a file — only a coach's own edit changes its date */
  async saveTeam(team, { keepStamp = false } = {}) {
    if (!keepStamp) team.updatedAt = Date.now();
    const i = this.teams.findIndex((t) => t.id === team.id);
    if (i >= 0) this.teams[i] = team;
    else this.teams.push(team);
    await tx('teams', 'readwrite', (s) => s.put(team));
    emit('teams');
  },
  async deleteTeam(id) {
    this.teams = this.teams.filter((t) => t.id !== id);
    await tx('teams', 'readwrite', (s) => s.delete(id));
    // an answer that pointed at this team has nothing to point at any more
    const left = Object.fromEntries(Object.entries(this.links).filter(([, l]) => l.teamId !== id));
    if (Object.keys(left).length !== Object.keys(this.links).length) await this.saveLinks(left);
    emit('teams');
  },

  /* teams of another tablet that are one of ours (see teamlink.js) */
  /** The link for their team id, when the team it points at still exists. */
  getLink(theirTeamId) {
    const link = this.links[theirTeamId];
    return link && this.getTeam(link.teamId) ? link : null;
  },
  async saveLinks(links) {
    this.links = links;
    await tx('kv', 'readwrite', (s) => s.put(links, 'teamLinks'));
  },
  saveLink(theirTeamId, link) {
    return this.saveLinks({ ...this.links, [theirTeamId]: link });
  },
  /** Their team ids that were said to be this team of ours. */
  linksTo(teamId) {
    return Object.keys(this.links).filter((id) => this.links[id].teamId === teamId);
  },

  /* matches */
  getMatch(id) {
    return this.matches.find((m) => m.id === id) || null;
  },
  /** Saves a match. Pass { keepStamp: true } when importing so updatedAt is preserved. */
  async saveMatch(match, { keepStamp = false } = {}) {
    if (!keepStamp) match.updatedAt = Date.now();
    const i = this.matches.findIndex((m) => m.id === match.id);
    if (i >= 0) this.matches[i] = match;
    else this.matches.push(match);
    await tx('matches', 'readwrite', (s) => s.put(match));
    emit('matches');
  },
  async deleteMatch(id) {
    this.matches = this.matches.filter((m) => m.id !== id);
    await tx('matches', 'readwrite', (s) => s.delete(id));
    emit('matches');
  },
  /**
   * Brings the roster stored inside an unfinished match up to date with the
   * team (new players, corrected names or numbers). Finished matches keep the
   * roster they were played with. Returns true when something changed.
   */
  syncRoster(match) {
    if (match.done) return false;
    const team = this.getTeam(match.teamId);
    if (!team) return false;
    let changed = false;
    if (match.team.name !== team.name) {
      match.team.name = team.name;
      changed = true;
    }
    for (const p of team.players) {
      const mine = match.team.players.find((q) => q.id === p.id);
      if (!mine) {
        match.team.players.push({ ...p });
        // she was just added to the pool, most likely for this very match
        if (Array.isArray(match.roster) && p.active !== false) match.roster.push(p.id);
        changed = true;
      } else if (mine.number !== p.number || mine.name !== p.name || mine.pos !== p.pos || mine.active !== p.active) {
        Object.assign(mine, { number: p.number, name: p.name, pos: p.pos, active: p.active });
        changed = true;
      }
    }
    return changed;
  },
  /** Matches sorted newest first. */
  sortedMatches() {
    return [...this.matches].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.createdAt - a.createdAt);
  },

  /* other on-device values (e.g. the chosen backup folder) */
  getKV(key) {
    return tx('kv', 'readonly', (s) => s.get(key));
  },
  setKV(key, value) {
    return tx('kv', 'readwrite', (s) => s.put(value, key));
  },
  delKV(key) {
    return tx('kv', 'readwrite', (s) => s.delete(key));
  },

  /* settings */
  async saveSettings(patch = {}) {
    Object.assign(this.settings, patch);
    await tx('kv', 'readwrite', (s) => s.put({ ...this.settings }, 'settings'));
    emit('settings');
  },
};
