/* VBCS Stats — settings: language, backup, demo data, install help. */
import { store } from '../store.js';
import { t, addStrings, setLang, getLang } from '../i18n.js';
import { html, on, icon, toast, confirmDialog } from '../ui.js';
import { exportBackup, pickAndImport } from '../io.js';
import { loadDemo } from './home.js';
import { offlineStatus } from '../offline.js';

export const APP_VERSION = '1.0.0';

addStrings({
  fr: {
    'set.title': 'Réglages',
    'set.lang': 'Langue',
    'set.coach': 'Votre nom',
    'set.coach.hint': 'Ajouté aux fichiers exportés, pour savoir qui a suivi le match.',
    'set.coach.ph': 'p. ex. Marie',
    'set.data': 'Données',
    'set.data.text': 'Tout est enregistré sur cette tablette uniquement : rien n’est envoyé sur Internet. Faites une sauvegarde de temps en temps, et avant de changer de tablette.',
    'set.data.count': '{m} match(s) · {t} équipe(s)',
    'set.export': 'Exporter une sauvegarde',
    'set.import': 'Importer un fichier',
    'set.storage.ok': 'Stockage protégé par le navigateur',
    'set.storage.no': 'Stockage standard : pensez aux sauvegardes',
    'set.storage.mem': 'Stockage indisponible (navigation privée ?) : rien ne sera conservé',
    'set.share': 'Partager un match avec l’autre coach',
    'set.share.text': 'Ouvrez le match, touchez « Exporter », puis envoyez le fichier par AirDrop, WhatsApp ou e-mail. L’autre coach le rouvre ici avec « Importer » : le match, ses points et l’effectif arrivent d’un coup.',
    'set.install': 'Installer sur l’iPad',
    'set.install.1': 'Ouvrez cette page dans Safari.',
    'set.install.2': 'Touchez le bouton Partager, puis « Sur l’écran d’accueil ».',
    'set.install.3': 'Lancez l’app depuis son icône : elle s’ouvre en plein écran et fonctionne sans connexion.',
    'set.install.done': 'L’app est installée sur cet appareil.',
    'set.demo': 'Démonstration',
    'set.demo.text': 'Une équipe fictive et trois matchs simulés pour découvrir l’app.',
    'set.demo.load': 'Charger la démo',
    'set.demo.remove': 'Supprimer la démo',
    'set.demo.removed': 'Démo supprimée',
    'set.demo.remove.title': 'Supprimer les données de démonstration ?',
    'set.about': 'VBCS Stats · version {v}',
    'set.offline': 'Sans réseau',
    'set.offline.ready': 'Prête hors ligne : l’app et toutes vos données sont sur cette tablette. Aucun réseau n’est nécessaire pour suivre un match.',
    'set.offline.pending': 'Enregistrement de l’app sur la tablette en cours… Gardez la connexion encore un instant.',
    'set.offline.off': 'Pas encore prête hors ligne. Ouvrez l’app une fois avec une connexion (Wi-Fi ou 4G) avant d’aller à la salle.',
    'set.offline.unsupported': 'Ce navigateur ne permet pas le mode hors ligne. Utilisez Safari sur l’iPad.',
    'set.offline.tip': 'Avant un match : ouvrez l’app une fois chez vous avec du réseau, pour récupérer la dernière version.',
  },
  en: {
    'set.title': 'Settings',
    'set.lang': 'Language',
    'set.coach': 'Your name',
    'set.coach.hint': 'Added to exported files, so you know who tracked the match.',
    'set.coach.ph': 'e.g. Marie',
    'set.data': 'Data',
    'set.data.text': 'Everything is stored on this tablet only: nothing is sent to the Internet. Make a backup from time to time, and before changing tablets.',
    'set.data.count': '{m} match(es) · {t} team(s)',
    'set.export': 'Export a backup',
    'set.import': 'Import a file',
    'set.storage.ok': 'Storage protected by the browser',
    'set.storage.no': 'Standard storage: remember to back up',
    'set.storage.mem': 'Storage unavailable (private browsing?): nothing will be kept',
    'set.share': 'Share a match with the other coach',
    'set.share.text': 'Open the match, tap “Export”, then send the file by AirDrop, WhatsApp or e-mail. The other coach opens it here with “Import”: the match, its points and the roster arrive in one go.',
    'set.install': 'Install on the iPad',
    'set.install.1': 'Open this page in Safari.',
    'set.install.2': 'Tap the Share button, then “Add to Home Screen”.',
    'set.install.3': 'Launch the app from its icon: it opens full screen and works offline.',
    'set.install.done': 'The app is installed on this device.',
    'set.demo': 'Demo',
    'set.demo.text': 'A fictional team and three simulated matches to explore the app.',
    'set.demo.load': 'Load the demo',
    'set.demo.remove': 'Remove the demo',
    'set.demo.removed': 'Demo removed',
    'set.demo.remove.title': 'Remove the demo data?',
    'set.about': 'VBCS Stats · version {v}',
    'set.offline': 'Without a network',
    'set.offline.ready': 'Ready offline: the app and all your data are on this tablet. No network is needed to track a match.',
    'set.offline.pending': 'Storing the app on the tablet… Keep the connection for a moment.',
    'set.offline.off': 'Not ready offline yet. Open the app once with a connection (Wi-Fi or 4G) before going to the gym.',
    'set.offline.unsupported': 'This browser cannot work offline. Use Safari on the iPad.',
    'set.offline.tip': 'Before a match: open the app once at home with a connection, to get the latest version.',
  },
});

const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

export function mount(root, ctx) {
  let offline = 'pending';
  let alive = true;
  const offlineLine = () =>
    html`<p class="st-text st-offline st-off-${offline}">${icon(offline === 'ready' ? 'check' : 'alert', 20)}<span>${t('set.offline.' + offline)}</span></p>`;
  async function checkOffline(tries = 0) {
    const s = await offlineStatus();
    if (!alive) return;
    if (s !== offline) {
      offline = s;
      const el = root.querySelector('.st-offline');
      if (el) el.outerHTML = offlineLine();
    }
    // the app is stored a few seconds after the first start: keep looking for a while
    if ((s === 'pending' || s === 'off') && tries < 20) setTimeout(() => checkOffline(tries + 1), 1500);
  }

  function render() {
    const hasDemo = store.teams.some((x) => x.demo) || store.matches.some((m) => m.demo);
    const storage = store.memoryOnly ? ['bad', 'set.storage.mem'] : store.persisted ? ['good', 'set.storage.ok'] : ['', 'set.storage.no'];
    root.innerHTML = html`
      <header class="page-head"><div class="grow"><h1>${t('set.title')}</h1></div></header>
      <div class="page-body">
        <div class="st-grid">
          <section class="card">
            <div class="card-title">${t('set.lang')}</div>
            <div class="seg"><button type="button" class="${getLang() === 'fr' ? 'active' : ''}" data-lang="fr">Français</button><button type="button" class="${getLang() === 'en' ? 'active' : ''}" data-lang="en">English</button></div>
            <label class="field st-coach"><span>${t('set.coach')}</span>
              <input class="input" data-f="coach" value="${store.settings.coach || ''}" placeholder="${t('set.coach.ph')}" autocapitalize="words" autocomplete="off">
              <small class="muted">${t('set.coach.hint')}</small></label>
          </section>

          <section class="card">
            <div class="card-title">${t('set.data')}</div>
            <p class="st-text">${t('set.data.text')}</p>
            <div class="row row-wrap st-badges">
              <span class="badge badge-brand">${t('set.data.count', { m: store.matches.length, t: store.teams.length })}</span>
              <span class="badge ${storage[0] ? 'badge-' + storage[0] : ''}">${t(storage[1])}</span>
            </div>
            <div class="row row-wrap">
              <button class="btn btn-primary" type="button" data-act="export">${icon('share', 20)}${t('set.export')}</button>
              <button class="btn btn-white st-outline" type="button" data-act="import">${icon('import', 20)}${t('set.import')}</button>
            </div>
          </section>

          <section class="card">
            <div class="card-title">${t('set.share')}</div>
            <p class="st-text">${t('set.share.text')}</p>
          </section>

          <section class="card">
            <div class="card-title">${t('set.offline')}</div>
            ${offlineLine()}
            <p class="st-text muted">${t('set.offline.tip')}</p>
          </section>

          <section class="card">
            <div class="card-title">${t('set.install')}</div>
            ${isStandalone()
              ? html`<p class="st-text st-ok">${icon('check', 20)}${t('set.install.done')}</p>`
              : html`<ol class="st-steps"><li>${t('set.install.1')}</li><li>${t('set.install.2')}</li><li>${t('set.install.3')}</li></ol>`}
          </section>

          <section class="card">
            <div class="card-title">${t('set.demo')}</div>
            <p class="st-text">${t('set.demo.text')}</p>
            <div class="row row-wrap">
              ${hasDemo
                ? html`<button class="btn btn-danger-soft" type="button" data-act="demo-remove">${icon('trash', 20)}${t('set.demo.remove')}</button>`
                : html`<button class="btn btn-soft" type="button" data-act="demo-load">${icon('play', 18)}${t('set.demo.load')}</button>`}
            </div>
          </section>
        </div>
        <p class="st-about muted"><img src="icons/club-logo.png" alt="" width="34" height="34">${t('set.about', { v: APP_VERSION })}</p>
      </div>`;
  }

  const offClick = on(root, 'click', 'button', async (e, b) => {
    if (b.dataset.lang) {
      await store.saveSettings({ lang: b.dataset.lang });
      setLang(b.dataset.lang);
      return ctx.refresh();
    }
    switch (b.dataset.act) {
      case 'export':
        return exportBackup();
      case 'import':
        await pickAndImport();
        return render();
      case 'demo-load':
        await loadDemo();
        return render();
      case 'demo-remove': {
        const ok = await confirmDialog({ title: t('set.demo.remove.title'), ok: t('common.delete'), cancel: t('common.cancel'), danger: true });
        if (!ok) return;
        for (const m of store.matches.filter((x) => x.demo)) await store.deleteMatch(m.id);
        for (const tm of store.teams.filter((x) => x.demo)) await store.deleteTeam(tm.id);
        toast(t('set.demo.removed'));
        return render();
      }
    }
  });
  const offInput = on(root, 'change', '[data-f="coach"]', (e, input) => store.saveSettings({ coach: input.value.trim() }));

  render();
  checkOffline();
  return () => {
    alive = false;
    offClick();
    offInput();
  };
}
