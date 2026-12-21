/* VBCS Stats — import with a preview: shows what a backup file holds before anything is written. */
import { t, addStrings, getLang } from './i18n.js';
import { html, on, toast, openSheet, fmtDate } from './ui.js';
import { pickFile, readImportFile, importFromFile, applyImport } from './io.js';
import { usName, oppName, setsText } from './fmt.js';

addStrings({
  fr: {
    'imp.title': 'Contenu du fichier',
    'imp.exported': 'Exporté le {date}',
    'imp.by': ' par {by}',
    'imp.status.new': 'Nouveau',
    'imp.status.newer': 'Plus récent que sur cette tablette',
    'imp.status.same': 'Déjà sur cette tablette',
    'imp.status.older': 'Plus ancien que sur cette tablette',
    'imp.team.new': 'Effectif {name} : nouveau',
    'imp.team.newer': 'Effectif {name} : plus récent, sera mis à jour',
    'imp.team.same': 'Effectif {name} : déjà à jour',
    'imp.team.older': 'Effectif {name} : plus ancien, conservé tel quel',
    'imp.cancel': 'Annuler',
    'imp.go': 'Importer ({n})',
    'imp.done': 'Importé : {m} match(s), {t} équipe(s)',
    'imp.empty': 'Aucun match dans ce fichier.',
  },
  en: {
    'imp.title': 'File contents',
    'imp.exported': 'Exported on {date}',
    'imp.by': ' by {by}',
    'imp.status.new': 'New',
    'imp.status.newer': 'More recent than on this tablet',
    'imp.status.same': 'Already on this tablet',
    'imp.status.older': 'Older than on this tablet',
    'imp.team.new': 'Roster {name}: new',
    'imp.team.newer': 'Roster {name}: more recent, will be updated',
    'imp.team.same': 'Roster {name}: already up to date',
    'imp.team.older': 'Roster {name}: older, kept as is',
    'imp.cancel': 'Cancel',
    'imp.go': 'Import ({n})',
    'imp.done': 'Imported: {m} match(es), {t} team(s)',
    'imp.empty': 'No match in this file.',
  },
});

const exportedDate = (iso) => (iso ? fmtDate(String(iso).slice(0, 10), getLang()) : '');

function preview(pv) {
  return new Promise((resolve) => {
    const checked = new Set(pv.matches.filter((x) => x.status === 'new' || x.status === 'newer').map((x) => x.match.id));
    let result = null;
    const sheet = openSheet({
      title: t('imp.title'),
      wide: true,
      cls: 'dt-imp-sheet',
      content: '',
      onClose: () => resolve(result),
    });
    const render = () => {
      const date = exportedDate(pv.exportedAt);
      sheet.body.innerHTML = html`
        <p class="dt-imp-meta muted">${date ? t('imp.exported', { date }) : ''}${pv.by ? t('imp.by', { by: pv.by }) : ''}</p>
        <div class="dt-list">
          ${pv.matches.length
            ? pv.matches.map(({ match: m, status }) => {
                const locked = status === 'same';
                return html`<label class="dt-row dt-imp-row ${locked ? 'is-locked' : ''}">
                  <span class="dt-check"><input type="checkbox" data-id="${m.id}" ${checked.has(m.id) ? 'checked' : ''} ${locked ? 'disabled' : ''}></span>
                  <span class="dt-date num">${fmtDate(m.date, getLang())}</span>
                  <span class="dt-mid"><b>${usName(m)} – ${oppName(m)}</b></span>
                  <span class="dt-res num">${setsText(m)}</span>
                  <span class="dt-imp-status dt-st-${status}">${t('imp.status.' + status)}</span>
                </label>`;
              })
            : html`<p class="muted">${t('imp.empty')}</p>`}
        </div>
        ${pv.teams.length
          ? html`<ul class="dt-imp-teams">${pv.teams.map(({ team, status }) => html`<li class="dt-st-${status}">${t('imp.team.' + status, { name: team.name })}</li>`)}</ul>`
          : ''}
        <div class="sheet-actions">
          <button class="btn btn-ghost" type="button" data-close>${t('imp.cancel')}</button>
          <button class="btn btn-primary" type="button" data-go ${checked.size ? '' : 'disabled'}>${t('imp.go', { n: checked.size })}</button>
        </div>`;
    };
    on(sheet.body, 'change', 'input[data-id]', (e, input) => {
      if (input.checked) checked.add(input.dataset.id);
      else checked.delete(input.dataset.id);
      render();
    });
    on(sheet.body, 'click', '[data-go]', async (e, btn) => {
      btn.disabled = true;
      const counts = await applyImport(pv, [...checked]);
      toast(t('imp.done', { m: counts.matches, t: counts.teams }), { tone: 'good' });
      result = { kind: 'backup', ...counts };
      sheet.close();
    });
    render();
  });
}

/** Picks a file, then imports it (backups after a preview). Resolves with the result or null. */
export async function importWithPreview() {
  const file = await pickFile();
  if (!file) return null;
  const pv = await readImportFile(file);
  if (!pv.ok) {
    toast(pv.error, { tone: 'bad', ms: 6000 });
    return null;
  }
  if (pv.kind === 'match' || pv.kind === 'team') return importFromFile(file);
  return preview(pv);
}
