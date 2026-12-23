/* VBCS Stats — export / import.
 * A match is exported as one small .json file that carries its own roster, so
 * the other coach can import it with AirDrop, WhatsApp, e-mail, Files…
 */
import { APP_ID, SCHEMA, uid, normalizeMatch, todayISO } from './model.js';
import { store } from './store.js';
import { t, tn, addStrings } from './i18n.js';
import { toast, chooseDialog } from './ui.js';
import { slug } from './fmt.js';
import { folderSupported, folderStatus, saveToFolder, readFromFolder } from './folder.js';

addStrings({
  fr: {
    'io.shared': 'Fichier prêt à être partagé',
    'io.downloaded': 'Fichier enregistré dans les téléchargements',
    'io.folder.saved': 'Enregistré dans le dossier « {folder} » : {file}',
    'io.bad': 'Ce fichier n’est pas un export {app}.',
    'io.newer': 'Ce fichier vient d’une version plus récente de l’app. Mettez l’app à jour puis réessayez.',
    'io.match.imported': 'Match importé : {name}',
    'io.team.imported': 'Équipe importée : {name}',
    'io.backup.imported': 'Importé : {what}',
    'io.backup.nothing': 'Rien de nouveau dans ce fichier.',
    'io.exists.title': 'Ce match existe déjà',
    'io.exists.text': 'Un match identique ({name}) est déjà sur cette tablette.',
    'io.exists.replace': 'Remplacer par le fichier importé',
    'io.exists.replace.newer': 'Le fichier importé est plus récent.',
    'io.exists.replace.older': 'Attention : le fichier importé est plus ancien.',
    'io.exists.both': 'Garder les deux',
    'io.exists.both.hint': 'Le match importé est ajouté comme copie.',
    'io.exists.cancel': 'Ne rien importer',
    'io.cancelled': 'Import annulé',
  },
  en: {
    'io.shared': 'File ready to share',
    'io.downloaded': 'File saved to downloads',
    'io.folder.saved': 'Saved in the folder “{folder}”: {file}',
    'io.bad': 'This file is not a {app} export.',
    'io.newer': 'This file comes from a newer version of the app. Update the app and try again.',
    'io.match.imported': 'Match imported: {name}',
    'io.team.imported': 'Team imported: {name}',
    'io.backup.imported': 'Imported: {what}',
    'io.backup.nothing': 'Nothing new in this file.',
    'io.exists.title': 'This match already exists',
    'io.exists.text': 'The same match ({name}) is already on this tablet.',
    'io.exists.replace': 'Replace with the imported file',
    'io.exists.replace.newer': 'The imported file is more recent.',
    'io.exists.replace.older': 'Careful: the imported file is older.',
    'io.exists.both': 'Keep both',
    'io.exists.both.hint': 'The imported match is added as a copy.',
    'io.exists.cancel': 'Import nothing',
    'io.cancelled': 'Import cancelled',
  },
});

const envelope = (kind, payload) => ({
  app: APP_ID,
  kind,
  schema: SCHEMA,
  exportedAt: new Date().toISOString(),
  by: store.settings.coach || '',
  ...payload,
});

/** Hands a file to the system share sheet (AirDrop, Mail, Files…) or downloads it. */
export async function shareFile(filename, text, mime = 'application/json') {
  const file = new File([text], filename, { type: mime });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return 'shared';
    } catch (err) {
      if (err?.name === 'AbortError') return 'cancelled';
      /* fall through to a plain download */
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast(t('io.downloaded'));
  return 'downloaded';
}

/** Ids of the matches (or of the roster) a file holds. */
function contentIds(text) {
  const d = JSON.parse(text);
  return [d.match, d.kind === 'team' ? d.team : null, ...(d.matches || [])].filter(Boolean).map((x) => x.id);
}

/**
 * A name under which writing loses nothing: two matches against the same team on
 * the same day, or two different selections, would otherwise replace each other.
 */
async function freeName(filename, text) {
  const ids = new Set(contentIds(text));
  for (let n = 1; ; n++) {
    const name = n === 1 ? filename : filename.replace(/\.json$/, `_${n}.json`);
    const old = await readFromFolder(name);
    if (old == null) return name;
    try {
      if (contentIds(old).every((id) => ids.has(id))) return name;
    } catch {
      /* not one of ours: leave it alone */
    }
  }
}

async function toFolder(filename, text) {
  const { state, name: folder } = await folderStatus();
  if (state !== 'ready') return shareFile(filename, text);
  const file = await freeName(filename, text);
  if (!(await saveToFolder(file, text))) return shareFile(filename, text);
  toast(t('io.folder.saved', { folder, file }), { tone: 'good', ms: 5000 });
  return 'folder';
}

/**
 * Into the chosen folder when there is one, otherwise share sheet or download.
 * Without folder support nothing is awaited first: Safari only opens the share
 * sheet straight from the tap.
 */
const deliver = (filename, text) => (folderSupported() ? toFolder(filename, text) : shareFile(filename, text));

export const matchFileName = (m) => `VBCS_${m.date || 'match'}_${slug(m.team?.name)}_vs_${slug(m.opponent)}.json`;

export function exportMatch(match) {
  return deliver(matchFileName(match), JSON.stringify(envelope('match', { match })));
}

export function exportTeam(team) {
  return deliver(`VBCS_equipe_${slug(team.name)}.json`, JSON.stringify(envelope('team', { team })));
}

/** Several matches in one file. Kind stays `backup` so tablets on the previous version can import it. */
export function exportMatches(matches) {
  const d = todayISO();
  const ids = new Set(matches.map((m) => m.teamId));
  const teams = [...ids].map((id) => store.getTeam(id)).filter(Boolean);
  return deliver(`VBCS_${matches.length}-matchs_${d}.json`, JSON.stringify(envelope('backup', { teams, matches })));
}

/** The full backup as text, without sharing it. */
export const backupText = () => JSON.stringify(envelope('backup', { teams: store.teams, matches: store.matches }));

export function exportBackup() {
  return deliver(`VBCS_sauvegarde_${todayISO()}.json`, backupText());
}

/** Opens the system file picker. Resolves with a File or null. */
export function pickFile() {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json,text/plain';
    input.style.display = 'none';
    input.addEventListener('change', () => {
      resolve(input.files?.[0] || null);
      input.remove();
    });
    input.addEventListener('cancel', () => {
      resolve(null);
      input.remove();
    });
    document.body.append(input);
    input.click();
  });
}

const norm = (s) => String(s || '').trim().toLowerCase();

function isMatch(m) {
  return m && typeof m.id === 'string' && m.team && Array.isArray(m.team.players) && Array.isArray(m.sets);
}
function isTeam(tm) {
  return tm && typeof tm.id === 'string' && Array.isArray(tm.players);
}

/** Rewrites every player id inside a match according to `map` (old id → new id). */
export function remapPlayers(match, map) {
  const m = (id) => map.get(id) || id;
  for (const p of match.team.players) p.id = m(p.id);
  if (Array.isArray(match.roster)) match.roster = [...new Set(match.roster.map(m))];
  for (const set of match.sets) {
    if (set.lineup) set.lineup = set.lineup.map(m);
    if (set.liberos) set.liberos = set.liberos.map(m);
    for (const ev of set.events) {
      if (ev.playerId) ev.playerId = m(ev.playerId);
      if (ev.in) ev.in = m(ev.in);
      if (ev.out) ev.out = m(ev.out);
    }
  }
}

/**
 * Makes sure the match's team exists on this tablet.
 * - same team id          → add any players we do not know yet
 * - same team name        → the two coaches typed the roster separately: match players
 *                           by jersey number so season statistics line up
 * - unknown team          → create it from the roster stored in the match
 */
async function reconcileTeam(match) {
  let team = store.getTeam(match.teamId);
  if (!team) {
    const same = store.teams.find((x) => norm(x.name) && norm(x.name) === norm(match.team.name));
    if (same) {
      const map = new Map();
      for (const p of match.team.players) {
        const local = same.players.find((q) => q.number !== '' && String(q.number) === String(p.number));
        if (local) map.set(p.id, local.id);
      }
      remapPlayers(match, map);
      match.teamId = same.id;
      match.team.id = same.id;
      team = same;
    } else {
      // built from the copy kept in the match: of unknown age, so any roster file replaces it
      team = { id: match.teamId, name: match.team.name, players: match.team.players.map((p) => ({ ...p })), updatedAt: 0 };
      await store.saveTeam(team, { keepStamp: true });
      return;
    }
  }
  const known = new Set(team.players.map((p) => p.id));
  const extra = match.team.players.filter((p) => !known.has(p.id));
  if (extra.length) {
    team.players.push(...extra.map((p) => ({ ...p })));
    await store.saveTeam(team, { keepStamp: true });
  }
}

async function importMatch(match, { silent = false } = {}) {
  if (!isMatch(match)) throw new Error(t('io.bad'));
  normalizeMatch(match); // the file may come from an earlier version of the app
  await reconcileTeam(match);
  const existing = store.getMatch(match.id);
  if (existing) {
    if (silent) {
      if ((match.updatedAt || 0) <= (existing.updatedAt || 0)) return false;
    } else {
      const newer = (match.updatedAt || 0) > (existing.updatedAt || 0);
      const choice = await chooseDialog({
        title: t('io.exists.title'),
        text: t('io.exists.text', { name: `${match.team.name} – ${match.opponent || '?'}` }),
        options: [
          { value: 'replace', label: t('io.exists.replace'), hint: t(newer ? 'io.exists.replace.newer' : 'io.exists.replace.older'), tone: newer ? 'primary' : '' },
          { value: 'both', label: t('io.exists.both'), hint: t('io.exists.both.hint') },
          { value: 'cancel', label: t('io.exists.cancel') },
        ],
      });
      if (!choice || choice === 'cancel') return false;
      if (choice === 'both') match.id = uid();
    }
  }
  await store.saveMatch(match, { keepStamp: true });
  return true;
}

async function importTeam(team) {
  if (!isTeam(team)) throw new Error(t('io.bad'));
  const existing = store.getTeam(team.id);
  if (existing && (existing.updatedAt || 0) > (team.updatedAt || 0)) return false;
  await store.saveTeam(team, { keepStamp: true });
  return true;
}

/**
 * Imports a previously exported file. Returns { kind, matchId? } or null when
 * nothing was imported. Shows its own messages.
 */
export async function importFromFile(file) {
  if (!file) return null;
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    toast(t('io.bad'), { tone: 'bad' });
    return null;
  }
  if (!data || data.app !== APP_ID) {
    toast(t('io.bad'), { tone: 'bad' });
    return null;
  }
  if ((data.schema || 1) > SCHEMA) {
    toast(t('io.newer'), { tone: 'bad', ms: 6000 });
    return null;
  }
  try {
    if (data.kind === 'match') {
      const ok = await importMatch(data.match);
      if (!ok) {
        toast(t('io.cancelled'));
        return null;
      }
      toast(t('io.match.imported', { name: `${data.match.team.name} – ${data.match.opponent || '?'}` }), { tone: 'good' });
      return { kind: 'match', matchId: data.match.id };
    }
    if (data.kind === 'team') {
      await importTeam(data.team);
      toast(t('io.team.imported', { name: data.team.name }), { tone: 'good' });
      return { kind: 'team', teamId: data.team.id };
    }
    if (data.kind === 'backup') {
      let nt = 0;
      let nm = 0;
      for (const team of data.teams || []) if (isTeam(team) && (await importTeam(team))) nt++;
      for (const match of data.matches || []) if (isMatch(match) && (await importMatch(match, { silent: true }))) nm++;
      toast(importedText(nm, nt), { tone: nm || nt ? 'good' : '', ms: 5000 });
      return { kind: 'backup' };
    }
  } catch (err) {
    toast(String(err?.message || err), { tone: 'bad' });
    return null;
  }
  toast(t('io.bad'), { tone: 'bad' });
  return null;
}

/** Convenience: pick a file then import it. */
export async function pickAndImport() {
  return importFromFile(await pickFile());
}

/** How the file's copy compares with the stored one: 'new' | 'newer' | 'same' | 'older'. */
/** "Importé : 2 matchs, 1 effectif" — or that the file held nothing new. */
export function importedText(matches, rosters) {
  const what = [matches ? tn('n.matches', matches) : '', rosters ? tn('n.rosters', rosters) : ''].filter(Boolean).join(', ');
  return what ? t('io.backup.imported', { what }) : t('io.backup.nothing');
}

export function copyStatus(incoming, existing) {
  if (!existing) return 'new';
  const a = incoming?.updatedAt || 0;
  const b = existing.updatedAt || 0;
  return a > b ? 'newer' : a < b ? 'older' : 'same';
}

/** Reads and checks a file without writing anything, so the user can see what it holds first. */
export async function readImportFile(file) {
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    return { ok: false, error: t('io.bad') };
  }
  if (!data || data.app !== APP_ID) return { ok: false, error: t('io.bad') };
  if ((data.schema || 1) > SCHEMA) return { ok: false, error: t('io.newer') };
  const base = { ok: true, kind: data.kind, by: data.by || '', exportedAt: data.exportedAt || '', teams: [], matches: [] };
  const withMatch = (match) => {
    normalizeMatch(match); // only the in-memory copy: needed to show the score of an older file
    return { match, status: copyStatus(match, store.getMatch(match.id)) };
  };
  const withTeam = (team) => ({ team, status: copyStatus(team, store.getTeam(team.id)) });
  if (data.kind === 'match') {
    if (!isMatch(data.match)) return { ok: false, error: t('io.bad') };
    return { ...base, matches: [withMatch(data.match)] };
  }
  if (data.kind === 'team') {
    if (!isTeam(data.team)) return { ok: false, error: t('io.bad') };
    return { ...base, teams: [withTeam(data.team)] };
  }
  if (data.kind === 'backup') {
    return {
      ...base,
      teams: (data.teams || []).filter(isTeam).map(withTeam),
      matches: (data.matches || []).filter(isMatch).map(withMatch),
    };
  }
  return { ok: false, error: t('io.bad') };
}

/** Writes what the user ticked in the preview. Returns the counts. */
export async function applyImport(preview, matchIds) {
  let nt = 0;
  let nm = 0;
  for (const { team, status } of preview.teams) {
    if ((status === 'new' || status === 'newer') && (await importTeam(team))) nt++;
  }
  const wanted = new Set(matchIds);
  for (const { match } of preview.matches) {
    if (!wanted.has(match.id)) continue;
    normalizeMatch(match);
    await reconcileTeam(match);
    await store.saveMatch(match, { keepStamp: true });
    nm++;
  }
  return { matches: nm, teams: nt };
}
