/* VBCS Stats — data management: where the data lives, export, import, delete. */
import { store } from '../store.js';
import { t, tn, addStrings, getLang } from '../i18n.js';
import { html, raw, on, icon, toast, confirmDialog, fmtDate } from '../ui.js';
import { exportMatch, exportMatches, exportTeam, exportBackup } from '../io.js';
import { importWithPreview } from '../importer.js';
import { usName, oppName, setsText } from '../fmt.js';
import { matchScore } from '../model.js';
import { inSeason, seasonsOf, seasonLabel, groupBySeason } from '../seasons.js';
import { isStandalone, isIOS } from '../offline.js';
import { folderSupported, folderStatus, folderLastWrite, chooseFolder, unlockFolder, forgetFolder, onFolderChange, BACKUP_FILE } from '../folder.js';

addStrings({
  fr: {
    'data.title': 'Données',
    'data.import': 'Importer un fichier',
    'data.where': 'Où sont mes données ?',
    'data.where.app': 'Dans l’app',
    'data.where.app.text': 'Les équipes et les matchs sont enregistrés dans ce navigateur (ou cette app installée), sur cet appareil. Pas de compte, rien sur Internet. Un autre navigateur ou un autre appareil a sa propre copie, séparée.',
    'data.where.files': 'Les fichiers',
    'data.where.files.text': 'Un export crée un fichier .json. Sur iPad, la feuille de partage s’ouvre : avec « Enregistrer dans Fichiers » vous choisissez le dossier, ou envoyez-le par AirDrop ou WhatsApp. Sur un ordinateur, il va dans le dossier des téléchargements du navigateur, ou dans le dossier de sauvegarde choisi ci-dessous.',
    'data.folder': 'Dossier de sauvegarde',
    'data.folder.none': 'L’app y garde une copie complète, mise à jour à chaque changement, et y range vos exports.',
    'data.folder.choose': 'Choisir un dossier…',
    'data.folder.ready': 'Dossier « {name} »',
    'data.folder.written': 'Dernière copie écrite : {date} (fichier {file})',
    'data.folder.pending': 'Aucune copie écrite pour l’instant.',
    'data.folder.change': 'Changer de dossier',
    'data.folder.forget': 'Ne plus utiliser ce dossier',
    'data.folder.forgotten': 'Dossier abandonné. Les fichiers déjà écrits y restent.',
    'data.folder.locked': 'Le navigateur demande à nouveau votre accord. En attendant, aucune copie n’est écrite dans le dossier.',
    'data.folder.unlock': 'Autoriser l’accès au dossier « {name} »',
    'data.folder.ios': 'Sur iPad et iPhone, Safari ne permet pas à une app web d’écrire seule dans un dossier. Le dossier se choisit à chaque export : « Tout exporter », puis « Enregistrer dans Fichiers ».',
    'data.folder.brave': 'Dans Brave, cette fonction est désactivée par défaut. Copiez l’adresse ci-dessous dans la barre d’adresse, activez l’option et relancez Brave. Vous pouvez aussi utiliser Chrome ou Edge.',
    'data.folder.other': 'Ce navigateur ne permet pas de choisir un dossier. Chrome ou Edge sur un ordinateur le permettent.',
    'data.storage.ok': 'Stockage protégé par le navigateur',
    'data.storage.no': 'Stockage standard : pensez aux sauvegardes',
    'data.storage.mem': 'Stockage indisponible (navigation privée ?) : rien ne sera conservé',
    'data.backup.last': 'Dernière sauvegarde complète : {date}',
    'data.backup.none': 'Aucune sauvegarde complète',
    'data.browser': '<b>Vous êtes dans le navigateur.</b> L’app installée sur l’écran d’accueil garde ses données à part : ce que vous saisissez ici n’y apparaît pas, et inversement. Pour tout emmener : « Tout exporter » ci-dessous, puis « Importer un fichier » dans l’app installée.',
    'data.browser.pc': '<b>Vous êtes dans un navigateur.</b> Les données sont liées à ce navigateur, sur cet appareil : un autre navigateur ou une fenêtre privée ne les voit pas, et effacer les données de navigation les supprime. Gardez une sauvegarde complète.',
    'data.ios.note': 'Safari peut aussi effacer les données d’un site resté sept jours sans visite ; l’app installée n’a pas cette limite.',
    'data.installed': '<b>App installée.</b> Vos données restent sur cette tablette tant que l’icône n’est pas supprimée de l’écran d’accueil. Faites une sauvegarde complète de temps en temps.',
    'data.matches': 'Matchs',
    'data.season': 'Saison {s}',
    'data.allSeasons': 'Toutes les saisons',
    'data.allTeams': 'Toutes les équipes',
    'data.selAll': 'Tout sélectionner',
    'data.selNone': 'Tout désélectionner',
    'data.exportSel': 'Exporter la sélection ({n})',
    'data.deleteSel': 'Supprimer ({n})',
    'data.done': 'Terminé',
    'data.live': 'En cours',
    'data.none': 'Aucun match pour l’instant.',
    'data.exportOne': 'Exporter ce match',
    'data.deleteOne': 'Supprimer ce match',
    'data.del.title.one': 'Supprimer ce match ?',
    'data.del.title.many': 'Supprimer {n} matchs ?',
    'data.del.one': 'Le match « {name} » sera supprimé de cette tablette. Cette action est irréversible.',
    'data.del.many': '{n} matchs seront supprimés de cette tablette. Cette action est irréversible.',
    'data.deleted': 'Match supprimé|{n} matchs supprimés',
    'data.teams': 'Équipes',
    'data.teams.hint': 'Envoyez l’effectif à l’autre coach avant le premier match : les joueuses auront les mêmes fiches sur les deux tablettes.',
    'data.team.export': 'Exporter l’effectif',
    'data.teams.none': 'Aucune équipe pour l’instant.',
    'data.full': 'Sauvegarde complète',
    'data.full.text': 'Un seul fichier avec toutes les équipes et tous les matchs. Rangez-le dans Fichiers ou iCloud Drive.',
    'data.full.export': 'Tout exporter',
  },
  en: {
    'data.title': 'Data',
    'data.import': 'Import a file',
    'data.where': 'Where is my data?',
    'data.where.app': 'In the app',
    'data.where.app.text': 'Teams and matches are stored in this browser (or this installed app), on this device. No account, nothing on the Internet. Another browser or another device has its own separate copy.',
    'data.where.files': 'The files',
    'data.where.files.text': 'An export creates a .json file. On iPad the share sheet opens: with “Save to Files” you pick the folder, or send it by AirDrop or WhatsApp. On a computer it goes to the browser’s download folder, or to the backup folder chosen below.',
    'data.folder': 'Backup folder',
    'data.folder.none': 'The app keeps a full copy there, updated after every change, and puts your exports in it.',
    'data.folder.choose': 'Choose a folder…',
    'data.folder.ready': 'Folder “{name}”',
    'data.folder.written': 'Last copy written: {date} (file {file})',
    'data.folder.pending': 'No copy written yet.',
    'data.folder.change': 'Change folder',
    'data.folder.forget': 'Stop using this folder',
    'data.folder.forgotten': 'Folder no longer used. The files already written stay there.',
    'data.folder.locked': 'The browser asks for your permission again. Until then, no copy is written into the folder.',
    'data.folder.unlock': 'Allow access to the folder “{name}”',
    'data.folder.ios': 'On iPad and iPhone, Safari does not let a web app write into a folder by itself. You choose the folder at each export: “Export everything”, then “Save to Files”.',
    'data.folder.brave': 'In Brave this function is switched off by default. Copy the address below into the address bar, enable the option and relaunch Brave. You can also use Chrome or Edge.',
    'data.folder.other': 'This browser cannot choose a folder. Chrome or Edge on a computer can.',
    'data.storage.ok': 'Storage protected by the browser',
    'data.storage.no': 'Standard storage: remember to back up',
    'data.storage.mem': 'Storage unavailable (private browsing?): nothing will be kept',
    'data.backup.last': 'Last full backup: {date}',
    'data.backup.none': 'No full backup yet',
    'data.browser': '<b>You are in the browser.</b> The app installed on the Home Screen keeps its data separately: what you enter here does not appear there, and the other way round. To take everything along: “Export everything” below, then “Import a file” in the installed app.',
    'data.browser.pc': '<b>You are in a browser.</b> The data belongs to this browser on this device: another browser or a private window does not see it, and clearing the browsing data deletes it. Keep a full backup.',
    'data.ios.note': 'Safari may also erase the data of a site not visited for seven days; the installed app has no such limit.',
    'data.installed': '<b>Installed app.</b> Your data stays on this tablet as long as the icon is not removed from the Home Screen. Make a full backup from time to time.',
    'data.matches': 'Matches',
    'data.season': 'Season {s}',
    'data.allSeasons': 'All seasons',
    'data.allTeams': 'All teams',
    'data.selAll': 'Select all',
    'data.selNone': 'Deselect all',
    'data.exportSel': 'Export selection ({n})',
    'data.deleteSel': 'Delete ({n})',
    'data.done': 'Finished',
    'data.live': 'In progress',
    'data.none': 'No match yet.',
    'data.exportOne': 'Export this match',
    'data.deleteOne': 'Delete this match',
    'data.del.title.one': 'Delete this match?',
    'data.del.title.many': 'Delete {n} matches?',
    'data.del.one': 'The match “{name}” will be deleted from this tablet. This cannot be undone.',
    'data.del.many': '{n} matches will be deleted from this tablet. This cannot be undone.',
    'data.deleted': 'Match deleted|{n} matches deleted',
    'data.teams': 'Teams',
    'data.teams.hint': 'Send the roster to the other coach before the first match: the players will have the same records on both tablets.',
    'data.team.export': 'Export the roster',
    'data.teams.none': 'No team yet.',
    'data.full': 'Full backup',
    'data.full.text': 'A single file with all teams and all matches. Keep it in Files or iCloud Drive.',
    'data.full.export': 'Export everything',
  },
});

const STALE_DAYS = 14;
const BRAVE_FLAG = 'brave://flags/#file-system-access-api';

export function mount(root, ctx) {
  const selected = new Set();
  let teamFilter = '';
  let yearFilter = null; // start year of a season, null = all
  // null until the stored folder has been looked up
  let folder = folderSupported() ? null : { state: 'unsupported', name: '' };
  let folderAt = 0;
  let gone = false;

  const locale = () => (getLang() === 'en' ? 'en-GB' : 'fr-CH');

  async function refreshFolder() {
    const [status, at] = [await folderStatus(), await folderLastWrite()];
    if (gone) return;
    folder = status;
    folderAt = at;
    render();
  }

  const visible = () => inSeason(store.sortedMatches(), yearFilter).filter((m) => !teamFilter || m.teamId === teamFilter);

  /** The rows, under a heading per season when the list covers several. */
  function matchRows(list) {
    const groups = groupBySeason(list);
    return groups.map((g) => html`${groups.length > 1 ? html`<h3 class="dt-season">${t('data.season', { s: seasonLabel(g.season) })}<span>${tn('n.matches', g.matches.length)}</span></h3>` : ''}${g.matches.map(matchRow)}`);
  }

  function backupBadge() {
    // the copy kept in the folder is a full backup too
    const at = Math.max(store.settings.lastBackupAt || 0, folder?.state === 'ready' ? folderAt : 0);
    const stale = store.matches.length > 0 && (!at || Date.now() - at > STALE_DAYS * 864e5);
    const label = at ? t('data.backup.last', { date: new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) }) : t('data.backup.none');
    return html`<span class="badge ${stale ? 'dt-badge-warn' : ''}">${label}</span>`;
  }

  function notice() {
    if (isStandalone()) return html`<div class="dt-notice dt-notice-ok">${icon('check', 22)}<p>${raw(t('data.installed'))}</p></div>`;
    return html`<div class="dt-notice dt-notice-warn">${icon('alert', 22)}<div><p>${raw(t(isIOS() ? 'data.browser' : 'data.browser.pc'))}</p>${isIOS() ? html`<p>${t('data.ios.note')}</p>` : ''}</div></div>`;
  }

  function folderBody() {
    const { state, name } = folder;
    if (state === 'none')
      return html`<p class="st-text">${t('data.folder.none')}</p>
        <button class="btn btn-primary" type="button" data-act="folder-choose">${t('data.folder.choose')}</button>`;
    if (state === 'ready') {
      const date = folderAt && new Date(folderAt).toLocaleString(locale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      return html`<p class="dt-folder-name">${icon('check', 20)}<b>${t('data.folder.ready', { name })}</b></p>
        <p class="st-text">${date ? t('data.folder.written', { date, file: BACKUP_FILE }) : t('data.folder.pending')}</p>
        <div class="row row-wrap dt-folder-actions">
          <button class="btn btn-soft" type="button" data-act="folder-choose">${t('data.folder.change')}</button>
          <button class="btn btn-ghost" type="button" data-act="folder-forget">${t('data.folder.forget')}</button>
        </div>`;
    }
    if (state === 'locked')
      return html`<p class="st-text">${t('data.folder.locked')}</p>
        <div class="row row-wrap dt-folder-actions">
          <button class="btn btn-primary dt-folder-unlock" type="button" data-act="folder-unlock">${t('data.folder.unlock', { name })}</button>
          <button class="btn btn-ghost" type="button" data-act="folder-forget">${t('data.folder.forget')}</button>
        </div>`;
    if (isIOS()) return html`<p class="st-text">${t('data.folder.ios')}</p>`;
    if (navigator.brave)
      return html`<p class="st-text">${t('data.folder.brave')}</p>
        <code class="dt-flag">${BRAVE_FLAG}</code>`;
    return html`<p class="st-text">${t('data.folder.other')}</p>`;
  }

  function matchRow(m) {
    const s = matchScore(m);
    const sets = s.sets.map((x) => `${x.us}:${x.them}`).join(' · ');
    const on_ = selected.has(m.id);
    return html`<div class="dt-row ${on_ ? 'is-on' : ''}" data-row="${m.id}">
      <span class="dt-check"><input type="checkbox" data-sel="${m.id}" ${on_ ? 'checked' : ''}></span>
      <span class="dt-date num">${fmtDate(m.date, getLang())}</span>
      <span class="dt-mid"><b>${usName(m)} – ${oppName(m)}</b></span>
      <span class="dt-res num"><b>${setsText(m)}</b>${sets ? html`<small>${sets}</small>` : ''}</span>
      <span class="badge ${m.done ? '' : 'badge-brand'}">${t(m.done ? 'data.done' : 'data.live')}</span>
      <button class="icon-btn" type="button" data-one="export" data-id="${m.id}" aria-label="${t('data.exportOne')}">${icon('share', 22)}</button>
      <button class="icon-btn dt-danger" type="button" data-one="delete" data-id="${m.id}" aria-label="${t('data.deleteOne')}">${icon('trash', 22)}</button>
    </div>`;
  }

  function render() {
    for (const id of [...selected]) if (!store.getMatch(id)) selected.delete(id);
    if (teamFilter && !store.getTeam(teamFilter)) teamFilter = '';
    const years = seasonsOf(store.matches);
    if (yearFilter != null && !years.includes(yearFilter)) yearFilter = null;
    const list = visible();
    for (const id of [...selected]) if (!list.some((m) => m.id === id)) selected.delete(id);
    const n = selected.size;
    const allOn = list.length > 0 && list.every((m) => selected.has(m.id));
    const storage = store.memoryOnly ? ['bad', 'data.storage.mem'] : store.persisted ? ['good', 'data.storage.ok'] : ['', 'data.storage.no'];
    const focusId = document.activeElement?.dataset?.sel;
    root.innerHTML = html`
      <header class="page-head">
        <div class="grow"><h1>${t('data.title')}</h1></div>
        <button class="btn btn-primary" type="button" data-act="import">${icon('import', 20)}${t('data.import')}</button>
      </header>
      <div class="page-body dt-body">
        <section class="card">
          <div class="card-title">${t('data.where')}</div>
          <dl class="dt-where">
            <div><dt>${t('data.where.app')}</dt><dd>${t('data.where.app.text')}</dd></div>
            <div><dt>${t('data.where.files')}</dt><dd>${t('data.where.files.text')}</dd></div>
          </dl>
          <div class="row row-wrap st-badges">
            <span class="badge badge-brand">${tn('n.matches', store.matches.length)} · ${tn('n.teams', store.teams.length)}</span>
            <span class="badge ${storage[0] ? 'badge-' + storage[0] : ''}">${t(storage[1])}</span>
            ${backupBadge()}
          </div>
          ${notice()}
        </section>

        <section class="card dt-folder">
          <div class="card-title">${t('data.folder')}</div>
          ${folder ? folderBody() : ''}
        </section>

        <section class="card">
          <div class="card-title">${t('data.matches')}</div>
          <div class="dt-toolbar">
            ${store.teams.length > 1
              ? html`<select class="select dt-filter" data-f="team" aria-label="${t('data.allTeams')}">
                  <option value="">${t('data.allTeams')}</option>
                  ${store.teams.map((tm) => html`<option value="${tm.id}" ${tm.id === teamFilter ? 'selected' : ''}>${tm.name || '—'}</option>`)}
                </select>`
              : ''}
            ${years.length > 1
              ? html`<select class="select dt-filter" data-f="year" aria-label="${t('data.allSeasons')}">
                  <option value="">${t('data.allSeasons')}</option>
                  ${years.map((y) => html`<option value="${y}" ${y === yearFilter ? 'selected' : ''}>${t('data.season', { s: seasonLabel(y) })}</option>`)}
                </select>`
              : ''}
            <button class="btn btn-sm btn-soft" type="button" data-act="toggle-all" ${list.length ? '' : 'disabled'}>${t(allOn ? 'data.selNone' : 'data.selAll')}</button>
            <span class="grow"></span>
            <button class="btn btn-sm btn-primary" type="button" data-act="export-sel" ${n ? '' : 'disabled'}>${icon('share', 18)}${t('data.exportSel', { n })}</button>
            <button class="btn btn-sm btn-danger-soft" type="button" data-act="delete-sel" ${n ? '' : 'disabled'}>${icon('trash', 18)}${t('data.deleteSel', { n })}</button>
          </div>
          ${list.length ? html`<div class="dt-list">${matchRows(list)}</div>` : html`<p class="empty dt-empty">${t('data.none')}</p>`}
        </section>

        <section class="card">
          <div class="card-title">${t('data.teams')}</div>
          <p class="st-text">${t('data.teams.hint')}</p>
          ${store.teams.length
            ? html`<div class="dt-list">${store.teams.map(
                (tm) => html`<div class="dt-row dt-team-row">
                  <span class="dt-mid"><b>${tm.name || '—'}</b></span>
                  <span class="muted">${tn('n.players', tm.players.length)} · ${tn('n.matches', store.matches.filter((m) => m.teamId === tm.id).length)}</span>
                  <button class="btn btn-sm btn-white st-outline" type="button" data-team="${tm.id}">${icon('share', 18)}${t('data.team.export')}</button>
                </div>`
              )}</div>`
            : html`<p class="empty dt-empty">${t('data.teams.none')}</p>`}
        </section>

        <section class="card">
          <div class="card-title">${t('data.full')}</div>
          <p class="st-text">${t('data.full.text')}</p>
          <button class="btn btn-primary" type="button" data-act="export-all">${icon('share', 20)}${t('data.full.export')}</button>
        </section>
      </div>`;
    if (focusId) root.querySelector(`[data-sel="${focusId}"]`)?.focus({ preventScroll: true });
  }

  async function remove(ids) {
    const ms = ids.map((id) => store.getMatch(id)).filter(Boolean);
    if (!ms.length) return;
    const one = ms.length === 1;
    const ok = await confirmDialog({
      title: one ? t('data.del.title.one') : t('data.del.title.many', { n: ms.length }),
      text: one ? t('data.del.one', { name: `${usName(ms[0])} – ${oppName(ms[0])}` }) : t('data.del.many', { n: ms.length }),
      ok: t('common.delete'),
      cancel: t('common.cancel'),
      danger: true,
    });
    if (!ok) return;
    for (const m of ms) {
      selected.delete(m.id);
      await store.deleteMatch(m.id);
    }
    toast(tn('data.deleted', ms.length));
    render();
  }

  const offClick = on(root, 'click', 'button, .dt-row[data-row]', async (e, el) => {
    if (el.matches('.dt-row')) {
      // taps on the row toggle it; buttons and the checkbox itself handle their own
      if (e.target.closest('button, input')) return;
      const id = el.dataset.row;
      if (selected.has(id)) selected.delete(id);
      else selected.add(id);
      return render();
    }
    if (el.dataset.one) {
      const m = store.getMatch(el.dataset.id);
      if (!m) return;
      return el.dataset.one === 'export' ? exportMatch(m) : remove([m.id]);
    }
    if (el.dataset.team) {
      const tm = store.getTeam(el.dataset.team);
      return tm && exportTeam(tm);
    }
    switch (el.dataset.act) {
      case 'import':
        await importWithPreview();
        return render();
      case 'toggle-all': {
        const list = visible();
        const allOn = list.every((m) => selected.has(m.id));
        for (const m of list) allOn ? selected.delete(m.id) : selected.add(m.id);
        return render();
      }
      case 'export-sel': {
        const ms = [...selected].map((id) => store.getMatch(id)).filter(Boolean);
        if (ms.length === 1) return exportMatch(ms[0]);
        if (ms.length) return exportMatches(ms);
        return;
      }
      case 'folder-choose':
        return chooseFolder();
      case 'folder-unlock':
        return unlockFolder();
      case 'folder-forget':
        await forgetFolder();
        return toast(t('data.folder.forgotten'));
      case 'delete-sel':
        return remove([...selected]);
      case 'export-all': {
        const res = await exportBackup();
        if (res === 'shared' || res === 'downloaded' || res === 'folder') {
          await store.saveSettings({ lastBackupAt: Date.now() });
          render();
        }
      }
    }
  });
  const offChange = on(root, 'change', 'input[data-sel], select[data-f]', (e, el) => {
    if (el.dataset.sel) {
      if (el.checked) selected.add(el.dataset.sel);
      else selected.delete(el.dataset.sel);
    } else if (el.dataset.f === 'year') yearFilter = el.value ? Number(el.value) : null;
    else teamFilter = el.value;
    render();
  });
  const offStore = store.onChange(() => render());
  const offFolder = onFolderChange(refreshFolder);

  render();
  if (folderSupported()) refreshFolder();
  return () => {
    gone = true;
    offFolder();
    offClick();
    offChange();
    offStore();
  };
}
