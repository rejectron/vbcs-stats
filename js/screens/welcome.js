/* Welcome: what the app is, on one screen. Shown once per device, and again from Réglages. */
import { store } from '../store.js';
import { t, addStrings, setLang, getLang } from '../i18n.js';
import { html, raw, on, icon } from '../ui.js';
import { APP_NAME, APP_VERSION, APP_AUTHOR } from '../appinfo.js';

addStrings({
  fr: {
    'wl.club': 'Volleyball Club Sierre',
    'wl.tagline': 'Chaque point compte.',
    'wl.lead': 'Suivez vos matchs de volley en direct, sans papier et sans réseau.',
    'wl.f1': 'Deux touches par échange',
    'wl.f1.d': 'La joueuse, puis ce qu’elle a fait.',
    'wl.f2': 'Hors ligne, partout',
    'wl.f2.d': 'Tout reste sur la tablette, même en sous-sol.',
    'wl.f3': 'Statistiques immédiates',
    'wl.f3.d': 'Par joueuse, par set, sur la saison, et en PDF.',
    'wl.f4': 'À deux coachs',
    'wl.f4.d': 'Exportez un match, l’autre coach l’importe.',
    'wl.guide': 'Comment utiliser l’app',
    'wl.open': 'Ouvrir mes matchs',
    'wl.team': 'Créer mon équipe',
    'wl.demo': 'Essayer avec la démo',
    'wl.import': 'J’ai reçu un fichier de l’autre coach',
    'wl.by': 'Conçue et développée par {name}',
    'wl.version': 'version {v}',
    'wl.lang': 'Langue',
  },
  en: {
    'wl.club': 'Volleyball Club Sierre',
    'wl.tagline': 'Every point counts.',
    'wl.lead': 'Track your volleyball matches live, with no paper and no network.',
    'wl.f1': 'Two taps per rally',
    'wl.f1.d': 'The player, then what she did.',
    'wl.f2': 'Offline, everywhere',
    'wl.f2.d': 'Everything stays on the tablet, even underground.',
    'wl.f3': 'Instant statistics',
    'wl.f3.d': 'Per player, per set, over the season, and as a PDF.',
    'wl.f4': 'Two coaches, one match',
    'wl.f4.d': 'Export a match, the other coach imports it.',
    'wl.guide': 'How to use the app',
    'wl.open': 'Open my matches',
    'wl.team': 'Create my team',
    'wl.demo': 'Try it with the demo',
    'wl.import': 'I received a file from the other coach',
    'wl.by': 'Designed and developed by {name}',
    'wl.version': 'version {v}',
    'wl.lang': 'Language',
  },
});

/* No network: a wifi sign struck through (the shared icon set has none). */
const OFFLINE = raw(
  '<svg class="ico" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M8.6 15.6a5 5 0 0 1 6.8 0"/><path d="M5.2 12.2a9.6 9.6 0 0 1 4.2 -2.5"/><path d="M13.6 9.3a9.6 9.6 0 0 1 5.2 2.9"/><path d="M2 8.7a14.6 14.6 0 0 1 4 -2.8"/><path d="M10.2 4.8a14.6 14.6 0 0 1 11.8 3.9"/><circle cx="12" cy="19.2" r="1"/></svg>'
);
const FEATURES = [
  ['wl.f1', () => icon('ball', 24)],
  ['wl.f2', () => OFFLINE],
  ['wl.f3', () => icon('chart', 24)],
  ['wl.f4', () => icon('share', 24)],
];

/* A court seen from the stands and a ball crossing the net: decoration only.
 * Drawn with X = 250 + 36x + 14y, Y = 400 − 6x + 27y − 36z (x along the court, y across, z up, metres). */
const ART = raw(`<svg class="wl-art" viewBox="200 120 860 560" fill="none" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
  <path class="wl-art-floor" d="M250 400 L898 292 L1024 535 L376 643 Z"/>
  <path class="wl-art-lines" d="M574 346 L700 589 M466 364 L592 607 M682 328 L808 571"/>
  <path class="wl-art-band" d="M574 258.5 L700 501.5 L700 537.5 L574 294.5 Z"/>
  <path class="wl-art-mesh" d="M595 299 L595 335 M616 339.5 L616 375.5 M637 380 L637 416 M658 420.5 L658 456.5 M679 461 L679 497 M574 276.5 L700 519.5"/>
  <path class="wl-art-posts" d="M574 346 L574 254.2 M700 589 L700 497.2"/>
  <path class="wl-art-arc" d="M385 451.9 C 470 170, 720 130, 842 422.8"/>
  <ellipse class="wl-art-shadow" cx="842" cy="448" rx="22" ry="7"/>
  <g transform="translate(842 422.8)"><g class="wl-art-ball">
    <circle r="24"/>
    <path d="M-2 -12 a40 40 0 0 1 25 9 M0 0 a31 31 0 0 1 -20 12 M12 4 a40 40 0 0 1 -21 17 M20 12 a31 31 0 0 0 -20 -12 a32 32 0 0 1 0 -23 M-13 -19 a40 40 0 0 0 4 27"/>
  </g></g>
</svg>`);

export function mount(root, ctx) {
  const hasData = () => store.teams.length > 0 || store.matches.length > 0;

  function render() {
    const lang = getLang();
    const guide = html`<button class="wl-btn" type="button" data-act="guide">${icon('info', 22)}${t('wl.guide')}</button>`;
    root.innerHTML = html`
      <div class="wl-root">
        ${ART}
        <div class="wl-top">
          <div class="wl-club"><img src="icons/club-logo.png" alt="" width="44" height="44"><span>${t('wl.club')}</span></div>
          <div class="wl-lang" role="group" aria-label="${t('wl.lang')}">
            <button type="button" class="${lang === 'fr' ? 'active' : ''}" data-lang="fr">FR</button>
            <button type="button" class="${lang === 'en' ? 'active' : ''}" data-lang="en">EN</button>
          </div>
        </div>
        <div class="wl-main">
          <h1 class="wl-name">${APP_NAME}</h1>
          <p class="wl-tagline">${t('wl.tagline')}</p>
          <p class="wl-lead">${t('wl.lead')}</p>
          <ul class="wl-features">
            ${FEATURES.map(([k, ico]) => html`<li><span class="wl-ico">${ico()}</span><div><strong>${t(k)}</strong><span>${t(k + '.d')}</span></div></li>`)}
          </ul>
          <div class="wl-actions">
            ${hasData()
              ? html`<button class="wl-btn wl-btn-main" type="button" data-act="open">${t('wl.open')}${icon('forward', 22)}</button>${guide}`
              : html`<button class="wl-btn wl-btn-main" type="button" data-act="team">${icon('users', 22)}${t('wl.team')}</button>
                  <button class="wl-btn" type="button" data-act="demo">${icon('play', 18)}${t('wl.demo')}</button>`}
          </div>
          ${hasData() ? '' : html`<div class="wl-actions wl-actions-2">${guide}<button class="wl-link" type="button" data-act="import">${icon('import', 18)}${t('wl.import')}</button></div>`}
        </div>
        <p class="wl-foot">${t('wl.by', { name: APP_AUTHOR })} · ${t('wl.version', { v: APP_VERSION })}</p>
      </div>`;
  }

  /** The welcome screen has done its job on this device. */
  const seen = async () => {
    if (!store.settings.welcomeSeen) await store.saveSettings({ welcomeSeen: true });
  };

  const off = on(root, 'click', 'button', async (e, b) => {
    if (b.dataset.lang) {
      await store.saveSettings({ lang: b.dataset.lang });
      setLang(b.dataset.lang);
      return render();
    }
    const act = b.dataset.act;
    if (!act) return;
    if (act === 'guide') return ctx.navigate('/guide'); // its back button returns here
    b.disabled = true;
    await seen();
    if (act === 'demo') {
      const { loadDemo } = await import('./home.js');
      await loadDemo();
    }
    ctx.navigate(act === 'team' ? '/team' : act === 'import' ? '/data' : '/', { replace: true });
  });

  render();
  return off;
}
