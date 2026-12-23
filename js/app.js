/* VBCS Stats — bootstrap, router and app shell. */
import { store } from './store.js';
import { setLang, t } from './i18n.js';
import { html, icon, toast } from './ui.js';
import { registerOffline, updateReady, applyUpdate } from './offline.js';
import { startFolderBackup, folderStatus } from './folder.js';

/* Routes. `rail` = which side-rail entry is highlighted; no rail = full-screen. */
const ROUTES = [
  { re: /^\/welcome$/, load: () => import('./screens/welcome.js') },
  { re: /^\/guide$/, load: () => import('./screens/guide.js') },
  { re: /^\/$/, load: () => import('./screens/home.js'), rail: 'home' },
  { re: /^\/season$/, load: () => import('./screens/season.js'), rail: 'season' },
  { re: /^\/team$/, load: () => import('./screens/team.js'), rail: 'team' },
  { re: /^\/data$/, load: () => import('./screens/data.js'), rail: 'data' },
  { re: /^\/settings$/, load: () => import('./screens/settings.js'), rail: 'settings' },
  { re: /^\/match\/([^/]+)$/, load: () => import('./screens/matchstats.js'), rail: 'home' },
  { re: /^\/match\/([^/]+)\/lineup$/, load: () => import('./screens/lineup.js') },
  { re: /^\/match\/([^/]+)\/live$/, load: () => import('./screens/live.js') },
  { re: /^\/match\/([^/]+)\/report$/, load: () => import('./screens/report.js') },
];

const RAIL = [
  { id: 'home', path: '/', icon: 'list', label: 'nav.matches' },
  { id: 'season', path: '/season', icon: 'trend', label: 'nav.season' },
  { id: 'team', path: '/team', icon: 'users', label: 'nav.team' },
  { id: 'data', path: '/data', icon: 'data', label: 'nav.data' },
  { id: 'settings', path: '/settings', icon: 'sliders', label: 'nav.settings' },
];

const appEl = document.getElementById('app');
let cleanup = null;
let renderToken = 0;
let shownPath = null; // the screen on display, and the one it was opened from
let fromPath = null;

export function navigate(path, { replace = false } = {}) {
  const target = '#' + path;
  if (location.hash === target) return render();
  if (replace) location.replace(target);
  else location.hash = target;
}

const currentPath = () => (location.hash.replace(/^#/, '') || '/').split('?')[0];

async function render() {
  const token = ++renderToken;
  const path = currentPath();
  const route = ROUTES.find((r) => r.re.test(path));
  if (!route) return navigate('/', { replace: true });
  const params = path.match(route.re).slice(1).map(decodeURIComponent);
  if (path !== shownPath) [fromPath, shownPath] = [shownPath, path];

  if (cleanup) {
    try {
      cleanup();
    } catch (e) {
      console.error(e);
    }
    cleanup = null;
  }

  let mod;
  try {
    mod = await route.load();
  } catch (err) {
    console.error(err);
    if (token !== renderToken) return;
    appEl.innerHTML = html`<div class="empty"><h3>Oups</h3><p>Impossible de charger cet écran. Vérifiez la connexion puis rouvrez l’app.</p>
      <a class="btn btn-primary" href="#/">${t('nav.matches')}</a></div>`;
    return;
  }
  if (token !== renderToken) return;

  let root;
  if (route.rail) {
    appEl.innerHTML = html`
      <div class="shell">
        <nav class="rail">
          <a class="rail-logo" href="#/welcome" aria-label="${t('nav.welcome')}" title="${t('nav.welcome')}"><img src="icons/club-logo.png" alt="" width="64" height="64"></a>
          ${RAIL.map(
            (r) => html`<a class="rail-btn ${r.id === route.rail ? 'active' : ''}" href="#${r.path}">${icon(r.icon, 24)}<span>${t(r.label)}</span></a>`
          )}
          <div class="rail-spacer"></div>
        </nav>
        <main class="page" id="screen"></main>
      </div>`;
    root = appEl.querySelector('#screen');
  } else {
    appEl.innerHTML = '<div id="screen" class="fullscreen"></div>';
    root = appEl.querySelector('#screen');
  }

  const ctx = { params, navigate, refresh: render, from: fromPath };
  try {
    cleanup = (await mod.mount(root, ctx)) || null;
  } catch (err) {
    console.error(err);
    root.innerHTML = html`<div class="empty"><h3>Oups</h3><p>${String(err?.message || err)}</p>
      <a class="btn btn-primary" href="#/">${t('nav.matches')}</a></div>`;
  }
}

async function boot() {
  await store.init();
  setLang(store.settings.lang || 'fr');
  // First launch on this device (or first launch since the welcome screen exists): say hello once.
  // Only when the app opens on its home page, so a link to a match is never hijacked.
  if (!store.settings.welcomeSeen && currentPath() === '/') history.replaceState(null, '', '#/welcome');
  window.addEventListener('hashchange', render);
  // iOS only applies :active styles when a touch listener exists
  document.addEventListener('touchstart', () => {}, { passive: true });
  // stop pinch / double-tap zoom so fast tapping never zooms the page
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('dblclick', (e) => e.preventDefault());
  await render();

  // On a computer the coach may have chosen a folder that receives a copy of everything.
  // After a browser restart the permission can be gone: say so once, never during a match.
  startFolderBackup();
  folderStatus().then(({ state, name }) => {
    if (state !== 'locked' || /\/live$/.test(location.hash)) return;
    toast(t('app.folderLocked', { name }), { action: t('nav.data'), onAction: () => navigate('/data'), ms: 12000 });
  });

  // keep the whole app on the tablet: gyms often have no network
  // A new version is announced once, and never on top of a match being tracked: it waits
  // until the coach leaves the match screen. Réglages keeps a button for it meanwhile.
  let announced = false;
  const announceUpdate = () => {
    if (announced || !updateReady() || /\/live$/.test(location.hash)) return;
    announced = true;
    toast(t('app.update'), { action: t('app.reload'), onAction: applyUpdate, ms: 15000 });
  };
  window.addEventListener('hashchange', () => setTimeout(announceUpdate, 400));
  registerOffline({
    onReady: () => toast(t('app.offlineReady'), { ms: 6000 }),
    onUpdate: announceUpdate,
  });
}

boot();
