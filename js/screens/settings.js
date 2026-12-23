/* VBCS Stats — settings: language, backup, demo data, install help. */
import { store } from '../store.js';
import { t, addStrings, setLang, getLang } from '../i18n.js';
import { html, on, icon, toast, confirmDialog } from '../ui.js';
import { loadDemo } from './home.js';
import { offlineStatus, isStandalone, checkForUpdate, updateReady, applyUpdate } from '../offline.js';

import { APP_VERSION, APP_AUTHOR, APP_SOURCE } from '../appinfo.js';

export { APP_VERSION }; // the number itself lives in appinfo.js

addStrings({
  fr: {
    'set.title': 'Réglages',
    'set.lang': 'Langue',
    'set.coach': 'Votre nom',
    'set.coach.hint': 'Ajouté aux fichiers exportés, pour savoir qui a suivi le match.',
    'set.coach.ph': 'p. ex. Marie',
    'set.data': 'Données',
    'set.data.text': 'Export, import, sauvegarde et suppression des matchs se font dans l’onglet Données.',
    'set.data.open': 'Ouvrir Données',
    'set.share': 'Partager un match avec l’autre coach',
    'set.share.text': 'Onglet Données : cochez un ou plusieurs matchs, touchez « Exporter la sélection », puis envoyez le fichier par AirDrop ou rangez-le dans un dossier iCloud partagé. L’autre coach touche « Importer un fichier » et choisit ce fichier.',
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
    'set.about.title': 'À propos',
    'set.about': '{app} · version {v}',
    'set.about.by': 'Conçue et développée par',
    'set.about.license': 'Code sous licence MIT ; textes et visuels sous licence CC BY 4.0. Le logo appartient au Volleyball Club Sierre.',
    'set.about.guide': 'Comment utiliser l’app',
    'set.about.welcome': 'Revoir l’écran d’accueil',
    'set.about.source': 'Code source et licences',
    'set.offline': 'Sans réseau',
    'set.offline.ready': 'Prête hors ligne : l’app et toutes vos données sont sur cette tablette. Aucun réseau n’est nécessaire pour suivre un match.',
    'set.offline.pending': 'Enregistrement de l’app sur la tablette en cours… Gardez la connexion encore un instant.',
    'set.offline.off': 'Pas encore prête hors ligne. Ouvrez l’app une fois avec une connexion (Wi-Fi ou 4G) avant d’aller à la salle.',
    'set.offline.unsupported': 'Ce navigateur ne permet pas le mode hors ligne. Utilisez Safari sur l’iPad.',
    'set.offline.tip': 'Avant un match : ouvrez l’app une fois chez vous avec du réseau, pour récupérer la dernière version.',
    'set.update.version': 'Version {v}',
    'set.update.check': 'Rechercher une mise à jour',
    'set.update.checking': 'Recherche…',
    'set.update.current': 'Vous avez déjà la dernière version ({v}).',
    'set.update.offline': 'Pas de connexion : impossible de vérifier pour l’instant.',
    'set.update.none': 'L’app n’est pas encore enregistrée sur cette tablette : ouvrez-la une fois avec une connexion.',
    'set.update.ready': 'Une nouvelle version est prête.',
  },
  en: {
    'set.title': 'Settings',
    'set.lang': 'Language',
    'set.coach': 'Your name',
    'set.coach.hint': 'Added to exported files, so you know who tracked the match.',
    'set.coach.ph': 'e.g. Marie',
    'set.data': 'Data',
    'set.data.text': 'Export, import, backup and deletion of matches are done in the Data tab.',
    'set.data.open': 'Open Data',
    'set.share': 'Share a match with the other coach',
    'set.share.text': 'Data tab: tick one or more matches, tap “Export selection”, then send the file by AirDrop or put it in a shared iCloud folder. The other coach taps “Import a file” and picks that file.',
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
    'set.about.title': 'About',
    'set.about': '{app} · version {v}',
    'set.about.by': 'Designed and developed by',
    'set.about.license': 'Code under the MIT licence; texts and visuals under CC BY 4.0. The logo belongs to Volleyball Club Sierre.',
    'set.about.guide': 'How to use the app',
    'set.about.welcome': 'See the welcome screen again',
    'set.about.source': 'Source code and licences',
    'set.offline': 'Without a network',
    'set.offline.ready': 'Ready offline: the app and all your data are on this tablet. No network is needed to track a match.',
    'set.offline.pending': 'Storing the app on the tablet… Keep the connection for a moment.',
    'set.offline.off': 'Not ready offline yet. Open the app once with a connection (Wi-Fi or 4G) before going to the gym.',
    'set.offline.unsupported': 'This browser cannot work offline. Use Safari on the iPad.',
    'set.offline.tip': 'Before a match: open the app once at home with a connection, to get the latest version.',
    'set.update.version': 'Version {v}',
    'set.update.check': 'Check for an update',
    'set.update.checking': 'Checking…',
    'set.update.current': 'You already have the latest version ({v}).',
    'set.update.offline': 'No connection: cannot check right now.',
    'set.update.none': 'The app is not stored on this tablet yet: open it once with a connection.',
    'set.update.ready': 'A new version is ready.',
  },
});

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

  let checking = false;
  const updateRow = () =>
    updateReady()
      ? html`<div class="st-update is-ready"><span class="st-update-text">${icon('check', 20)}${t('set.update.ready')}</span>
          <button class="btn btn-sm btn-primary" type="button" data-act="update-apply">${t('app.reload')}</button></div>`
      : html`<div class="st-update"><span class="st-update-text muted num">${t('set.update.version', { v: APP_VERSION })}</span>
          <button class="btn btn-sm btn-soft" type="button" data-act="update-check" ${checking ? 'disabled' : ''}>${t(checking ? 'set.update.checking' : 'set.update.check')}</button></div>`;
  const refreshUpdate = () => {
    const el = root.querySelector('.st-update');
    if (el) el.outerHTML = updateRow();
  };

  function render() {
    const hasDemo = store.teams.some((x) => x.demo) || store.matches.some((m) => m.demo);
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
            <a class="btn btn-primary" href="#/data">${icon('data', 20)}${t('set.data.open')}</a>
          </section>

          <section class="card">
            <div class="card-title">${t('set.share')}</div>
            <p class="st-text">${t('set.share.text')}</p>
          </section>

          <section class="card">
            <div class="card-title">${t('set.offline')}</div>
            ${offlineLine()}
            <p class="st-text muted">${t('set.offline.tip')}</p>
            ${updateRow()}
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

          <section class="card st-aboutcard">
            <div class="card-title">${t('set.about.title')}</div>
            <div class="st-about-row">
              <img src="icons/club-logo.png" alt="" width="60" height="60">
              <div class="grow">
                <p class="st-about">${t('set.about', { v: APP_VERSION })}</p>
                <p class="st-about-by">${t('set.about.by')} <strong>${APP_AUTHOR}</strong></p>
                <p class="st-about-lic muted">${t('set.about.license')}</p>
              </div>
            </div>
            <div class="row row-wrap">
              <a class="btn btn-soft" href="#/guide">${icon('info', 20)}${t('set.about.guide')}</a>
              <a class="btn btn-ghost" href="#/welcome">${t('set.about.welcome')}</a>
              <a class="btn btn-ghost" href="${APP_SOURCE}" target="_blank" rel="noopener">${t('set.about.source')}</a>
            </div>
          </section>
        </div>
      </div>`;
  }

  const offClick = on(root, 'click', 'button', async (e, b) => {
    if (b.dataset.lang) {
      await store.saveSettings({ lang: b.dataset.lang });
      setLang(b.dataset.lang);
      return ctx.refresh();
    }
    switch (b.dataset.act) {
      case 'update-apply':
        return applyUpdate();
      case 'update-check': {
        checking = true;
        refreshUpdate();
        const res = await checkForUpdate();
        checking = false;
        if (!alive) return;
        refreshUpdate();
        if (res !== 'ready') toast(t('set.update.' + res, { v: APP_VERSION }), { tone: res === 'current' ? 'good' : '', ms: 5000 });
        return;
      }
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
