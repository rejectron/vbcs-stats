/* VBCS Stats — service worker.
 *
 * Gyms are often underground with no network, so the whole app is stored on the
 * tablet the first time it is opened with a connection. After that every file is
 * served from this cache and the app never needs the network to start or to track
 * a match. (Matches and rosters live in IndexedDB, not here.)
 *
 * BUILD and FILES are written by tools/update_sw.py — run it after changing any
 * file of the app; tests/sw.test.mjs fails if they are out of date. A new BUILD is
 * what makes tablets download the new version.
 */
const BUILD = '8093777565';
const FILES = [
  'css/base.css',
  'css/data.css',
  'css/guide.css',
  'css/live.css',
  'css/report.css',
  'css/screens.css',
  'css/season.css',
  'css/stats.css',
  'css/welcome.css',
  'icons/apple-touch-icon.png',
  'icons/club-logo.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'img/guide/en-court.webp',
  'img/guide/en-data.webp',
  'img/guide/en-graphs.webp',
  'img/guide/en-lineup.webp',
  'img/guide/en-live.webp',
  'img/guide/en-roster.webp',
  'img/guide/en-season.webp',
  'img/guide/en-share.webp',
  'img/guide/en-stats.webp',
  'img/guide/en-tap1.webp',
  'img/guide/en-tap2.webp',
  'img/guide/en-tap3.webp',
  'img/guide/en-team.webp',
  'img/guide/fr-court.webp',
  'img/guide/fr-data.webp',
  'img/guide/fr-graphs.webp',
  'img/guide/fr-lineup.webp',
  'img/guide/fr-live.webp',
  'img/guide/fr-roster.webp',
  'img/guide/fr-season.webp',
  'img/guide/fr-share.webp',
  'img/guide/fr-stats.webp',
  'img/guide/fr-tap1.webp',
  'img/guide/fr-tap2.webp',
  'img/guide/fr-tap3.webp',
  'img/guide/fr-team.webp',
  'index.html',
  'js/app.js',
  'js/appinfo.js',
  'js/court.js',
  'js/demo.js',
  'js/evolution.js',
  'js/fmt.js',
  'js/folder.js',
  'js/guideshots.js',
  'js/i18n.js',
  'js/importer.js',
  'js/io.js',
  'js/model.js',
  'js/offline.js',
  'js/screens/data.js',
  'js/screens/guide.js',
  'js/screens/home.js',
  'js/screens/lineup.js',
  'js/screens/live.js',
  'js/screens/matchstats.js',
  'js/screens/report.js',
  'js/screens/roster.js',
  'js/screens/scores.js',
  'js/screens/season.js',
  'js/screens/settings.js',
  'js/screens/statparts.js',
  'js/screens/team.js',
  'js/screens/welcome.js',
  'js/seasons.js',
  'js/stats.js',
  'js/store.js',
  'js/teamlink.js',
  'js/teammatch.js',
  'js/ui.js',
  'manifest.webmanifest',
];

const PREFIX = 'vbcs-stats-';
const CACHE = PREFIX + BUILD;

self.addEventListener('install', (event) => {
  // all or nothing: if one file fails, this version is not installed and the
  // previous one keeps working
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(['./', ...FILES].map((f) => new Request(f, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  // sent when the coach taps "reload" on the "new version" message
  if (event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (req.mode === 'navigate') {
        const shell = await cache.match('./');
        if (shell) return shell;
      }
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      try {
        return await fetch(req);
      } catch (err) {
        const shell = req.mode === 'navigate' ? await cache.match('./') : null;
        return shell || Response.error();
      }
    })()
  );
});
