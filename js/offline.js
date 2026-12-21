/* VBCS Stats — offline support.
   Registers the service worker (sw.js) that keeps the whole app on the tablet,
   and tells the rest of the app whether it can start without a network. */

export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
export const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const DEV_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
const supported = () => typeof navigator !== 'undefined' && 'serviceWorker' in navigator && location.protocol !== 'file:';
/** While developing on this computer the cache would hide every edit: opt in with ?sw */
const devOff = () => DEV_HOSTS.includes(location.hostname) && !new URLSearchParams(location.search).has('sw');

/**
 * 'ready'       the app is stored on this tablet and starts without a network
 * 'pending'     it is being downloaded right now
 * 'off'         not stored yet (needs one start with a connection)
 * 'unsupported' this browser cannot do it
 */
export async function offlineStatus() {
  if (!supported()) return 'unsupported';
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return 'off';
    if (reg.active) {
      const keys = await caches.keys();
      return keys.some((k) => k.startsWith('vbcs-stats-')) ? 'ready' : 'pending';
    }
    return reg.installing || reg.waiting ? 'pending' : 'off';
  } catch (err) {
    return 'off';
  }
}

let applyWaiting = null; // set once a new version is downloaded and waiting to be switched on
let lastCheck = Date.now();
const CHECK_EVERY = 15 * 60 * 1000;

/** True when a new version is downloaded and only waits for the coach's go-ahead. */
export const updateReady = () => !!applyWaiting;
/** Switches to the downloaded version and reloads the app. */
export const applyUpdate = () => applyWaiting && applyWaiting();

/**
 * Asks the site whether a newer version exists and downloads it.
 * 'ready'    a new version is downloaded (see applyUpdate)
 * 'current'  this is the latest version
 * 'offline'  the site could not be reached
 * 'none'     the app is not stored on this tablet (nothing to update)
 */
export async function checkForUpdate() {
  if (!supported() || devOff()) return 'none';
  if (applyWaiting) return 'ready';
  let reg;
  try {
    reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return 'none';
    lastCheck = Date.now();
    await reg.update();
  } catch (err) {
    return 'offline';
  }
  if (reg.waiting) return 'ready';
  const worker = reg.installing;
  if (!worker) return 'current';
  return new Promise((resolve) => {
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed') resolve('ready');
      else if (worker.state === 'redundant') resolve('offline'); // a file failed to download
    });
  });
}

/**
 * onReady()   the app has just been stored for the first time
 * onUpdate()  a new version is downloaded; applyUpdate() switches to it and reloads.
 *             Never applied on its own: a reload in the middle of a rally would be rude.
 */
export async function registerOffline({ onReady, onUpdate } = {}) {
  if (!supported()) return;
  if (devOff()) {
    for (const reg of await navigator.serviceWorker.getRegistrations()) await reg.unregister();
    return;
  }
  try {
    const first = !navigator.serviceWorker.controller;
    let applying = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (applying) location.reload();
    });
    const reg = await navigator.serviceWorker.register('sw.js');
    const waitingIs = (worker) => {
      applyWaiting = () => {
        applying = true;
        worker.postMessage('skipWaiting');
      };
      onUpdate && onUpdate();
    };
    const watch = (worker) => {
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller && !first) waitingIs(worker);
        else if (worker.state === 'activated' && first) onReady && onReady();
      });
    };
    watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    // a version downloaded during an earlier visit and still waiting
    if (reg.waiting && navigator.serviceWorker.controller) waitingIs(reg.waiting);

    // An installed app is usually brought back from the background, not restarted, and a
    // browser only looks for a new version when a page loads: look when the app comes back.
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState !== 'visible' || applyWaiting || navigator.onLine === false) return;
      if (Date.now() - lastCheck < CHECK_EVERY) return;
      lastCheck = Date.now();
      reg.update().catch(() => {});
    });
  } catch (err) {
    console.warn('Offline mode not available', err);
  }
}
