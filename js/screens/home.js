/* VBCS Stats — matches list (home) and "new match". */
import { store } from '../store.js';
import { t, tn, addStrings, getLang } from '../i18n.js';
import { html, raw, on, icon, toast, openSheet, fmtDate } from '../ui.js';
import { newMatch, matchScore, todayISO } from '../model.js';
import { importWithPreview } from '../importer.js';
import { isIOS, isStandalone } from '../offline.js';
import { usName, oppName } from '../fmt.js';
import { demoData } from '../demo.js';
import { seasonOfDate, seasonsOf, seasonLabel, groupBySeason } from '../seasons.js';

addStrings({
  fr: {
    'home.title': 'Matchs',
    'home.sub': '{n} match suivi|{n} matchs suivis',
    'home.new': 'Nouveau match',
    'home.import': 'Importer',
    'home.live': 'En cours',
    'home.won': 'Victoire',
    'home.lost': 'Défaite',
    'home.ended': 'Terminé',
    'home.resume': 'Reprendre',
    'home.start': 'Commencer',
    'home.stats': 'Voir les stats',
    'home.welcome.title': 'Bienvenue dans {app}',
    'home.welcome.text': 'Créez votre équipe, puis suivez vos matchs point par point : qui marque, qui fait la faute, et où tombe le ballon.',
    'home.welcome.team': 'Créer mon équipe',
    'home.welcome.demo': 'Essayer avec une démo',
    'home.welcome.import': 'J’ai reçu un fichier de l’autre coach',
    'home.safari': '<b>Vous êtes dans Safari.</b> Pour suivre vos matchs, installez l’app : bouton Partager, puis « Sur l’écran d’accueil ». L’app installée a ses propres données, séparées de celles de Safari.',
    'home.safari.move': 'Transférer mes données',
    'home.safari.ok': 'Compris',
    'home.empty.title': 'Aucun match pour l’instant',
    'home.empty.text': 'Lancez votre premier match, ou importez celui suivi par l’autre coach.',
    'home.season': 'Saison {s}',
    'new.season': 'Saison {s}',
    'home.demo.loaded': 'Démo chargée : une équipe et 3 matchs',
    'new.title': 'Nouveau match',
    'new.team': 'Notre équipe',
    'new.opponent': 'Adversaire',
    'new.opponent.ph': 'Nom de l’équipe adverse',
    'new.date': 'Date',
    'new.place': 'Lieu',
    'new.place.ph': 'Salle, ville…',
    'new.format': 'Format',
    'new.bo5': '3 sets gagnants',
    'new.bo3': '2 sets gagnants',
    'new.create': 'Continuer : composition du set 1',
  },
  en: {
    'home.title': 'Matches',
    'home.sub': '{n} match tracked|{n} matches tracked',
    'home.new': 'New match',
    'home.import': 'Import',
    'home.live': 'In progress',
    'home.won': 'Win',
    'home.lost': 'Loss',
    'home.ended': 'Finished',
    'home.resume': 'Resume',
    'home.start': 'Start',
    'home.stats': 'View stats',
    'home.welcome.title': 'Welcome to {app}',
    'home.welcome.text': 'Create your team, then track your matches point by point: who scores, who makes the fault, and where the ball lands.',
    'home.welcome.team': 'Create my team',
    'home.welcome.demo': 'Try it with demo data',
    'home.welcome.import': 'I received a file from the other coach',
    'home.safari': '<b>You are in Safari.</b> To track your matches, install the app: Share button, then “Add to Home Screen”. The installed app has its own data, separate from Safari’s.',
    'home.safari.move': 'Move my data',
    'home.safari.ok': 'Got it',
    'home.empty.title': 'No match yet',
    'home.empty.text': 'Start your first match, or import the one tracked by the other coach.',
    'home.season': 'Season {s}',
    'new.season': 'Season {s}',
    'home.demo.loaded': 'Demo loaded: one team and 3 matches',
    'new.title': 'New match',
    'new.team': 'Our team',
    'new.opponent': 'Opponent',
    'new.opponent.ph': 'Name of the opposing team',
    'new.date': 'Date',
    'new.place': 'Venue',
    'new.place.ph': 'Hall, town…',
    'new.format': 'Format',
    'new.bo5': 'Best of 5',
    'new.bo3': 'Best of 3',
    'new.create': 'Continue: set 1 lineup',
  },
});

export async function loadDemo() {
  const { team, matches } = demoData();
  await store.saveTeam(team);
  for (const m of matches) await store.saveMatch(m, { keepStamp: true });
  toast(t('home.demo.loaded'), { tone: 'good' });
}

function matchCard(m) {
  const s = matchScore(m);
  const started = m.sets.length > 0;
  const badge = !m.done
    ? html`<span class="badge badge-live">${t('home.live')}</span>`
    : s.us > s.them
    ? html`<span class="badge badge-good">${t('home.won')}</span>`
    : s.them > s.us
    ? html`<span class="badge badge-bad">${t('home.lost')}</span>`
    : html`<span class="badge">${t('home.ended')}</span>`;
  return html`
    <article class="mc ${m.done ? '' : 'mc-live'}">
      <a class="mc-main" href="#/match/${m.id}">
        <div class="mc-top"><span class="mc-date">${fmtDate(m.date, getLang(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>${badge}</div>
        <div class="mc-teams">
          <span class="mc-us">${usName(m)}</span>
          <span class="mc-score num"><b class="${s.us > s.them ? 'lead' : ''}">${s.us}</b><i>–</i><b class="${s.them > s.us ? 'lead' : ''}">${s.them}</b></span>
          <span class="mc-opp">${oppName(m)}</span>
        </div>
        <div class="mc-sets num">
          ${s.sets.length
            ? s.sets.map((x) => html`<span class="${!x.finished ? 'cur' : x.us > x.them ? 'won' : 'lost'}">${x.us}:${x.them}</span>`)
            : html`<span class="cur">–</span>`}
        </div>
      </a>
      <div class="mc-foot">
        <span class="mc-place">${m.place ? html`${icon('pin', 16)}<span>${m.place}</span>` : ''}</span>
        ${m.done
          ? html`<a class="btn btn-sm btn-soft" href="#/match/${m.id}">${icon('chart', 18)}${t('home.stats')}</a>`
          : html`<a class="btn btn-sm btn-primary" href="#/match/${m.id}/live">${icon('play', 16)}${t(started ? 'home.resume' : 'home.start')}</a>`}
      </div>
    </article>`;
}

function openNewMatch(ctx) {
  const teams = store.teams;
  let bestOf = 5;
  const last = store.getTeam(store.settings.lastTeamId) || teams[0];
  const sheet = openSheet({
    title: t('new.title'),
    content: html`
      <form class="form-grid" autocomplete="off">
        ${teams.length > 1
          ? html`<label class="field"><span>${t('new.team')}</span>
              <select class="select" name="team">${teams.map((tm) => html`<option value="${tm.id}" ${tm.id === last.id ? 'selected' : ''}>${tm.name || '—'}</option>`)}</select></label>`
          : ''}
        <label class="field"><span>${t('new.opponent')}</span><input class="input" name="opponent" placeholder="${t('new.opponent.ph')}" autocapitalize="words" enterkeyhint="next"></label>
        <div class="form-2">
          <label class="field"><span>${t('new.date')}</span><input class="input" type="date" name="date" value="${todayISO()}"><small class="field-note" data-season></small></label>
          <label class="field"><span>${t('new.place')}</span><input class="input" name="place" placeholder="${t('new.place.ph')}" autocapitalize="words"></label>
        </div>
        <div class="field"><span>${t('new.format')}</span>
          <div class="seg" data-seg="bestOf"><button type="button" class="active" data-v="5">${t('new.bo5')}</button><button type="button" data-v="3">${t('new.bo3')}</button></div>
        </div>
        <button class="btn btn-primary btn-lg btn-block" type="submit">${t('new.create')}${icon('forward', 20)}</button>
      </form>`,
  });
  const form = sheet.body.querySelector('form');
  const showSeason = () => {
    const y = seasonOfDate(form.elements.date.value || todayISO());
    form.querySelector('[data-season]').textContent = y == null ? '' : t('new.season', { s: seasonLabel(y) });
  };
  form.elements.date.addEventListener('input', showSeason);
  showSeason();
  form.addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) return;
    bestOf = Number(b.dataset.v);
    form.querySelectorAll('[data-v]').forEach((x) => x.classList.toggle('active', x === b));
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const team = store.getTeam(f.get('team')) || last;
    const match = newMatch(team, {
      opponent: String(f.get('opponent') || '').trim(),
      date: String(f.get('date') || todayISO()),
      place: String(f.get('place') || '').trim(),
      bestOf,
    });
    await store.saveMatch(match);
    await store.saveSettings({ lastTeamId: team.id });
    sheet.close();
    ctx.navigate(`/match/${match.id}/lineup`);
  });
  setTimeout(() => form.querySelector('[name=opponent]')?.focus(), 250);
}

/* Seasons folded or unfolded by hand; kept while the app is open. */
const folded = new Map();

/** The latest season is unfolded, and any other one with a match still being tracked. */
const isOpen = (group, newest) => folded.get(group.season) ?? (group.season === newest || group.matches.some((m) => !m.done));

function matchList(matches) {
  const groups = groupBySeason(matches);
  if (groups.length < 2) return html`<div class="grid mc-grid">${matches.map(matchCard)}</div>`;
  return groups.map((g) => {
    const open = isOpen(g, groups[0].season);
    return html`<section class="mc-season ${open ? 'is-open' : ''}">
      <button class="mc-season-head" type="button" data-act="season" data-y="${g.season}" aria-expanded="${open ? 'true' : 'false'}">
        ${icon('forward', 20)}<b>${t('home.season', { s: seasonLabel(g.season) })}</b><span>${tn('n.matches', g.matches.length)}</span></button>
      ${open ? html`<div class="grid mc-grid">${g.matches.map(matchCard)}</div>` : ''}
    </section>`;
  });
}

export function mount(root, ctx) {
  function render() {
    const matches = store.sortedMatches();
    const hasTeam = store.teams.length > 0;
    let body;
    if (!hasTeam && !matches.length) {
      body = html`<div class="empty welcome">
        <img class="welcome-logo" src="icons/club-logo.png" alt="Volleyball Club Sierre" width="132" height="132">
        <h3>${t('home.welcome.title')}</h3>
        <p>${t('home.welcome.text')}</p>
        <div class="welcome-actions">
          <a class="btn btn-primary btn-lg" href="#/team">${icon('users', 22)}${t('home.welcome.team')}</a>
          <button class="btn btn-white btn-lg" type="button" data-act="demo">${icon('play', 18)}${t('home.welcome.demo')}</button>
        </div>
        <button class="btn btn-ghost" type="button" data-act="import">${icon('import', 20)}${t('home.welcome.import')}</button>
      </div>`;
    } else if (!matches.length) {
      body = html`<div class="empty">
        <div class="empty-art">${icon('list', 40)}</div>
        <h3>${t('home.empty.title')}</h3>
        <p>${t('home.empty.text')}</p>
        <button class="btn btn-primary btn-lg" type="button" data-act="new">${icon('plus', 22)}${t('home.new')}</button>
      </div>`;
    } else {
      body = matchList(matches);
    }
    const note = isIOS() && !isStandalone() && !store.settings.hideBrowserNote
      ? html`<div class="dt-browser-note"><p>${raw(t('home.safari'))}</p>
          <div class="row"><a class="btn btn-sm btn-white" href="#/data">${t('home.safari.move')}</a><button class="btn btn-sm btn-ghost" type="button" data-act="hide-note">${t('home.safari.ok')}</button></div></div>`
      : '';
    root.innerHTML = html`
      <header class="page-head">
        <div class="grow"><h1>${t('home.title')}</h1>${matches.length ? html`<p class="sub">${tn('home.sub', matches.length)}${seasonsOf(matches).length === 1 ? ` · ${t('home.season', { s: seasonLabel(seasonsOf(matches)[0]) })}` : ''}</p>` : ''}</div>
        <button class="btn btn-white" type="button" data-act="import">${icon('import', 20)}${t('home.import')}</button>
        <button class="btn btn-primary" type="button" data-act="new">${icon('plus', 20)}${t('home.new')}</button>
      </header>
      <div class="page-body">${note}${body}</div>`;
  }

  const off = on(root, 'click', '[data-act]', async (e, b) => {
    const a = b.dataset.act;
    if (a === 'new') {
      if (!store.teams.length) return ctx.navigate('/team');
      openNewMatch(ctx);
    } else if (a === 'import') {
      const res = await importWithPreview();
      if (res?.kind === 'match') ctx.navigate(`/match/${res.matchId}`);
      else render();
    } else if (a === 'season') {
      const y = Number(b.dataset.y);
      folded.set(y, b.getAttribute('aria-expanded') !== 'true');
      render();
      root.querySelector(`[data-y="${y}"]`)?.focus({ preventScroll: true });
    } else if (a === 'hide-note') {
      await store.saveSettings({ hideBrowserNote: true });
      render();
    } else if (a === 'demo') {
      await loadDemo();
      render();
    }
  });
  const offStore = store.onChange(() => render());
  render();
  return () => {
    off();
    offStore();
  };
}
