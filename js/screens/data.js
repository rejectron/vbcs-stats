/* VBCS Stats — data management: where the data lives, export, import, delete. */
import { store } from '../store.js';
import { t, addStrings, getLang } from '../i18n.js';
import { html, raw, on, icon, toast, confirmDialog, fmtDate } from '../ui.js';
import { exportMatch, exportMatches, exportTeam, exportBackup } from '../io.js';
import { importWithPreview } from '../importer.js';
import { usName, oppName, setsText } from '../fmt.js';
import { matchScore } from '../model.js';
import { isStandalone, isIOS } from '../offline.js';

addStrings({
  fr: {
    'data.title': 'Données',
    'data.import': 'Importer un fichier',
    'data.where': 'Où sont mes données ?',
    'data.where.text': 'Tout est enregistré sur cette tablette, dans cette app, et nulle part ailleurs : rien n’est envoyé sur Internet.',
    'data.count': '{m} match(s) · {t} équipe(s)',
    'data.storage.ok': 'Stockage protégé par le navigateur',
    'data.storage.no': 'Stockage standard : pensez aux sauvegardes',
    'data.storage.mem': 'Stockage indisponible (navigation privée ?) : rien ne sera conservé',
    'data.backup.last': 'Dernière sauvegarde complète : {date}',
    'data.backup.none': 'Aucune sauvegarde complète',
    'data.browser': '<b>Vous êtes dans le navigateur.</b> L’app installée sur l’écran d’accueil garde ses données à part : ce que vous saisissez ici n’y apparaît pas, et inversement. Pour tout emmener : « Tout exporter » ci-dessous, puis « Importer un fichier » dans l’app installée.',
    'data.ios.note': 'Safari peut aussi effacer les données d’un site resté sept jours sans visite ; l’app installée n’a pas cette limite.',
    'data.installed': '<b>App installée.</b> Vos données restent sur cette tablette tant que l’icône n’est pas supprimée de l’écran d’accueil. Faites une sauvegarde complète de temps en temps.',
    'data.matches': 'Matchs',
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
    'data.deleted': 'Supprimé : {n} match(s)',
    'data.teams': 'Équipes',
    'data.teams.hint': 'Envoyez l’effectif à l’autre coach avant le premier match : les joueuses auront les mêmes fiches sur les deux tablettes.',
    'data.team.line': '{n} joueuses · {m} match(s)',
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
    'data.where.text': 'Everything is stored on this tablet, in this app, and nowhere else: nothing is sent to the Internet.',
    'data.count': '{m} match(es) · {t} team(s)',
    'data.storage.ok': 'Storage protected by the browser',
    'data.storage.no': 'Standard storage: remember to back up',
    'data.storage.mem': 'Storage unavailable (private browsing?): nothing will be kept',
    'data.backup.last': 'Last full backup: {date}',
    'data.backup.none': 'No full backup yet',
    'data.browser': '<b>You are in the browser.</b> The app installed on the Home Screen keeps its data separately: what you enter here does not appear there, and the other way round. To take everything along: “Export everything” below, then “Import a file” in the installed app.',
    'data.ios.note': 'Safari may also erase the data of a site not visited for seven days; the installed app has no such limit.',
    'data.installed': '<b>Installed app.</b> Your data stays on this tablet as long as the icon is not removed from the Home Screen. Make a full backup from time to time.',
    'data.matches': 'Matches',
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
    'data.deleted': 'Deleted: {n} match(es)',
    'data.teams': 'Teams',
    'data.teams.hint': 'Send the roster to the other coach before the first match: the players will have the same records on both tablets.',
    'data.team.line': '{n} players · {m} match(es)',
    'data.team.export': 'Export the roster',
    'data.teams.none': 'No team yet.',
    'data.full': 'Full backup',
    'data.full.text': 'A single file with all teams and all matches. Keep it in Files or iCloud Drive.',
    'data.full.export': 'Export everything',
  },
});

const STALE_DAYS = 14;

export function mount(root, ctx) {
  const selected = new Set();
  let teamFilter = '';

  const visible = () => store.sortedMatches().filter((m) => !teamFilter || m.teamId === teamFilter);

  function backupBadge() {
    const at = store.settings.lastBackupAt;
    const stale = store.matches.length > 0 && (!at || Date.now() - at > STALE_DAYS * 864e5);
    const label = at ? t('data.backup.last', { date: new Date(at).toLocaleDateString(getLang() === 'en' ? 'en-GB' : 'fr-CH', { day: 'numeric', month: 'short', year: 'numeric' }) }) : t('data.backup.none');
    return html`<span class="badge ${stale ? 'dt-badge-warn' : ''}">${label}</span>`;
  }

  function notice() {
    if (isStandalone()) return html`<div class="dt-notice dt-notice-ok">${icon('check', 22)}<p>${raw(t('data.installed'))}</p></div>`;
    return html`<div class="dt-notice dt-notice-warn">${icon('alert', 22)}<div><p>${raw(t('data.browser'))}</p>${isIOS() ? html`<p>${t('data.ios.note')}</p>` : ''}</div></div>`;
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
          <p class="st-text">${t('data.where.text')}</p>
          <div class="row row-wrap st-badges">
            <span class="badge badge-brand">${t('data.count', { m: store.matches.length, t: store.teams.length })}</span>
            <span class="badge ${storage[0] ? 'badge-' + storage[0] : ''}">${t(storage[1])}</span>
            ${backupBadge()}
          </div>
          ${notice()}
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
            <button class="btn btn-sm btn-soft" type="button" data-act="toggle-all" ${list.length ? '' : 'disabled'}>${t(allOn ? 'data.selNone' : 'data.selAll')}</button>
            <span class="grow"></span>
            <button class="btn btn-sm btn-primary" type="button" data-act="export-sel" ${n ? '' : 'disabled'}>${icon('share', 18)}${t('data.exportSel', { n })}</button>
            <button class="btn btn-sm btn-danger-soft" type="button" data-act="delete-sel" ${n ? '' : 'disabled'}>${icon('trash', 18)}${t('data.deleteSel', { n })}</button>
          </div>
          ${list.length ? html`<div class="dt-list">${list.map(matchRow)}</div>` : html`<p class="empty dt-empty">${t('data.none')}</p>`}
        </section>

        <section class="card">
          <div class="card-title">${t('data.teams')}</div>
          <p class="st-text">${t('data.teams.hint')}</p>
          ${store.teams.length
            ? html`<div class="dt-list">${store.teams.map(
                (tm) => html`<div class="dt-row dt-team-row">
                  <span class="dt-mid"><b>${tm.name || '—'}</b></span>
                  <span class="muted">${t('data.team.line', { n: tm.players.length, m: store.matches.filter((m) => m.teamId === tm.id).length })}</span>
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
    toast(t('data.deleted', { n: ms.length }));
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
      case 'delete-sel':
        return remove([...selected]);
      case 'export-all': {
        const res = await exportBackup();
        if (res === 'shared' || res === 'downloaded') {
          await store.saveSettings({ lastBackupAt: Date.now() });
          render();
        }
      }
    }
  });
  const offChange = on(root, 'change', 'input[data-sel], select[data-f="team"]', (e, el) => {
    if (el.dataset.sel) {
      if (el.checked) selected.add(el.dataset.sel);
      else selected.delete(el.dataset.sel);
    } else teamFilter = el.value;
    render();
  });
  const offStore = store.onChange(() => render());

  render();
  return () => {
    offClick();
    offChange();
    offStore();
  };
}
