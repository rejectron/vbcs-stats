/* VBCS Stats — backup folder chosen by the coach (File System Access API).
 * Chrome and Edge on a computer can do it, Brave behind a flag, Safari / iPadOS
 * and Firefox cannot. When a folder is chosen and allowed, the app keeps a full
 * copy of its data there and writes its exports into it.
 */
import { APP_ID } from './model.js';
import { store } from './store.js';
import { backupText } from './io.js';
import { t, addStrings } from './i18n.js';
import { toast } from './ui.js';

addStrings({
  fr: {
    'folder.choose.failed': 'Impossible d’utiliser ce dossier.',
    'folder.write.failed': 'La copie dans le dossier de sauvegarde n’a pas pu être écrite. Vérifiez le dossier dans « Données ».',
    'folder.kept': 'Ce dossier contenait déjà une sauvegarde différente : elle est gardée sous « {file} ».',
  },
  en: {
    'folder.choose.failed': 'This folder cannot be used.',
    'folder.write.failed': 'The copy in the backup folder could not be written. Check the folder under “Data”.',
    'folder.kept': 'This folder already held a different backup: it is kept as “{file}”.',
  },
});

export const BACKUP_FILE = 'VBCS_sauvegarde.json';
const HANDLE_KEY = 'backupFolder';
const WRITTEN_KEY = 'backupFolderAt';
const QUIET_MS = 2000;

let handle = null;
let queue = Promise.resolve(); // one write at a time
let timer = 0;
let started = false;
let warned = false;

const listeners = new Set();
const notify = () => listeners.forEach((fn) => fn());

/** Called when the folder, its permission or the last copy changes. Returns a function that stops it. */
export function onFolderChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const folderSupported = () => typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';

async function loadHandle() {
  if (!handle) {
    try {
      handle = (await store.getKV(HANDLE_KEY)) || null;
    } catch (err) {
      console.warn('Backup folder not readable', err);
    }
  }
  return handle;
}

/** { state: 'unsupported' | 'none' | 'ready' | 'locked', name } */
export async function folderStatus() {
  if (!folderSupported()) return { state: 'unsupported', name: '' };
  const dir = await loadHandle();
  if (!dir) return { state: 'none', name: '' };
  let permission = 'prompt';
  try {
    permission = await dir.queryPermission({ mode: 'readwrite' });
  } catch (err) {
    console.warn(err);
  }
  return { state: permission === 'granted' ? 'ready' : 'locked', name: dir.name };
}

/** When the full copy was last written into the folder (ms), or 0. */
export async function folderLastWrite() {
  try {
    return (await store.getKV(WRITTEN_KEY)) || 0;
  } catch {
    return 0;
  }
}

async function readFrom(dir, filename) {
  try {
    return await (await (await dir.getFileHandle(filename)).getFile()).text();
  } catch (err) {
    if (err?.name === 'NotFoundError') return null;
    throw err;
  }
}

async function writeTo(dir, filename, text) {
  const writable = await (await dir.getFileHandle(filename, { create: true })).createWritable();
  try {
    await writable.write(text);
    await writable.close(); // the file is only replaced here
  } catch (err) {
    await writable.abort().catch(() => {});
    throw err;
  }
}

/** Text of a file of the folder, or null when there is none (or it cannot be read). */
export async function readFromFolder(filename) {
  try {
    const dir = await loadHandle();
    return dir ? await readFrom(dir, filename) : null;
  } catch (err) {
    console.warn(err);
    return null;
  }
}

/** Writes (or replaces) a file in the folder. Resolves true or false, never throws. */
export function saveToFolder(filename, text) {
  const job = queue.then(async () => {
    try {
      const dir = await loadHandle();
      if (!dir) return false;
      await writeTo(dir, filename, text);
      return true;
    } catch (err) {
      console.warn('Could not write into the backup folder', err);
      return false;
    }
  });
  queue = job;
  return job;
}

/** Writes the full copy now, if the folder is ready. */
async function writeBackup() {
  clearTimeout(timer);
  try {
    if ((await folderStatus()).state !== 'ready') return false;
    const dir = handle;
    const ok = await saveToFolder(BACKUP_FILE, backupText());
    if (handle !== dir) return false; // changed or forgotten meanwhile
    if (ok) {
      await store.setKV(WRITTEN_KEY, Date.now());
      notify();
    } else if (!warned) {
      warned = true;
      toast(t('folder.write.failed'), { tone: 'bad', ms: 6000 });
    }
    return ok;
  } catch (err) {
    console.warn('Backup copy failed', err);
    return false;
  }
}

/** True when writing our data over this file would lose something it holds. */
function holdsMore(text) {
  if (!text) return false;
  try {
    const data = JSON.parse(text);
    if (data.app !== APP_ID) return true;
    const lost = (items, get) =>
      (items || []).some((x) => {
        const mine = get(x.id);
        return !mine || (x.updatedAt || 0) > (mine.updatedAt || 0);
      });
    return lost(data.teams, (id) => store.getTeam(id)) || lost(data.matches, (id) => store.getMatch(id));
  } catch {
    return true;
  }
}

/**
 * A backup already in the chosen folder may be the only copy left (browser data
 * erased, another computer): set it aside before the first write replaces it.
 */
async function keepOlderCopy(dir) {
  const old = await readFrom(dir, BACKUP_FILE);
  if (!holdsMore(old)) return '';
  const d = new Date();
  const two = (n) => String(n).padStart(2, '0');
  const name = `VBCS_sauvegarde_avant_${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}_${two(d.getHours())}${two(d.getMinutes())}${two(d.getSeconds())}.json`;
  await writeTo(dir, name, old);
  return name;
}

/** Call from a click. Resolves true when a folder was chosen; a cancelled picker is not an error. */
export async function chooseFolder() {
  let kept = '';
  try {
    const picked = await window.showDirectoryPicker({ mode: 'readwrite', id: 'vbcs-stats' });
    await queue;
    kept = await keepOlderCopy(picked);
    handle = picked;
    await store.setKV(HANDLE_KEY, picked);
    await store.delKV(WRITTEN_KEY);
  } catch (err) {
    if (err?.name !== 'AbortError') {
      console.warn(err);
      toast(t('folder.choose.failed'), { tone: 'bad' });
    }
    return false;
  }
  warned = false;
  await writeBackup();
  if (kept) toast(t('folder.kept', { file: kept }), { ms: 9000 });
  notify();
  return true;
}

/** Call from a click: asks the browser for the permission again. */
export async function unlockFolder() {
  const dir = handle || (await loadHandle());
  if (!dir) return false;
  let ok = false;
  try {
    ok = (await dir.requestPermission({ mode: 'readwrite' })) === 'granted';
  } catch (err) {
    console.warn(err);
  }
  if (ok) await writeBackup(); // catch up on what changed while it was locked
  notify();
  return ok;
}

/** The files already written stay where they are. */
export async function forgetFolder() {
  clearTimeout(timer);
  handle = null;
  try {
    await store.delKV(HANDLE_KEY);
    await store.delKV(WRITTEN_KEY);
  } catch (err) {
    console.warn(err);
  }
  notify();
}

function schedule() {
  clearTimeout(timer);
  timer = setTimeout(writeBackup, QUIET_MS);
}

/** Call once at app start, after store.init(): keeps the folder's full copy up to date. */
export function startFolderBackup() {
  if (started || !folderSupported()) return;
  started = true;
  store.onChange((what) => {
    if (what === 'teams' || what === 'matches') schedule();
  });
  schedule(); // the app may have been closed before the last change was copied
}
