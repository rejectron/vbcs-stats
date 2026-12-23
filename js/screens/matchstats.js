/* VBCS Stats — match statistics screen (#/match/:id). */
import { html, raw, icon, on, openSheet, confirmDialog, chooseDialog, toast, fmtDate } from '../ui.js';
import { t, tn, addStrings, getLang } from '../i18n.js';
import { matchScore, playerById, reopenMatch, matchPlayers } from '../model.js';
import { openRoster } from './roster.js';
import { matchStats } from '../stats.js';
import { store } from '../store.js';
import { seasonOf, seasonOfDate, setSeason, seasonLabel } from '../seasons.js';
import { exportMatch } from '../io.js';
import { courtSVG } from '../court.js';
import { playerTag, usName, oppName } from '../fmt.js';
import { openMatchScores } from './scores.js';
import {
  bilanTable,
  pointsBreakdown,
  highlightCards,
  runsCard,
  setNotesList,
  playerTable,
  tableHasInPlay,
  playerDetail,
  KIND_KEYS,
  filterMarks,
  markCountList,
  zoneGrids,
  courtKey,
  scoreChart,
  chartLegend,
  rallyList,
  rotationsTable,
  setChips,
  emptyState,
  hasEvents,
  scoreText,
} from './statparts.js';

addStrings({
  fr: {
    'ms.act.resume': 'Reprendre le suivi',
    'ms.act.start': 'Commencer',
    'ms.act.report': 'Rapport PDF',
    'ms.act.export': 'Exporter',
    'ms.act.more': 'Plus d’actions',
    'ms.menu.edit': 'Modifier les infos du match',
    'ms.menu.edit.hint': 'Adversaire, date, lieu, saison',
    'ms.edit.season': 'Saison',
    'ms.edit.season.auto': '{s} (d’après la date)',
    'ms.menu.roster': 'Joueuses du match…',
    'ms.menu.roster.hint': '{n} joueuse présente|{n} joueuses présentes',
    'ms.menu.scores': 'Corriger les scores des sets…',
    'ms.menu.scores.hint': 'Et choisir les sets qui comptent dans les statistiques',
    'ms.menu.finish': 'Terminer le match…',
    'ms.menu.finish.hint': 'Entrez le score des sets restants',
    'ms.scores.saved': 'Scores enregistrés',
    'ms.menu.reopen': 'Rouvrir le match',
    'ms.menu.reopen.hint': 'Pour continuer à noter des points',
    'ms.menu.delete': 'Supprimer le match',
    'ms.menu.delete.hint': 'Efface aussi toutes ses statistiques',
    'ms.edit.title': 'Infos du match',
    'ms.edit.opponent': 'Adversaire',
    'ms.edit.date': 'Date',
    'ms.edit.place': 'Lieu',
    'ms.edit.saved': 'Match mis à jour',
    'ms.reopened': 'Match rouvert',
    'ms.del.title': 'Supprimer ce match ?',
    'ms.del.text': 'Le match « {name} » et toutes ses statistiques seront effacés de cette tablette. Cette action est définitive.',
    'ms.notfound.title': 'Match introuvable',
    'ms.notfound.text': 'Ce match n’existe plus sur cette tablette.',
    'ms.back': 'Retour aux matchs',
    'ms.filter': 'Afficher',
    'ms.live.badge': 'En cours',
    'ms.done.badge': 'Terminé',
  },
  en: {
    'ms.act.resume': 'Resume tracking',
    'ms.act.start': 'Start',
    'ms.act.report': 'PDF report',
    'ms.act.export': 'Export',
    'ms.act.more': 'More actions',
    'ms.menu.edit': 'Edit match info',
    'ms.menu.edit.hint': 'Opponent, date, place, season',
    'ms.edit.season': 'Season',
    'ms.edit.season.auto': '{s} (from the date)',
    'ms.menu.roster': 'Players for this match…',
    'ms.menu.roster.hint': '{n} player present|{n} players present',
    'ms.menu.scores': 'Correct the set scores…',
    'ms.menu.scores.hint': 'And choose which sets count in the statistics',
    'ms.menu.finish': 'Finish the match…',
    'ms.menu.finish.hint': 'Enter the score of the remaining sets',
    'ms.scores.saved': 'Scores saved',
    'ms.menu.reopen': 'Reopen the match',
    'ms.menu.reopen.hint': 'To keep logging points',
    'ms.menu.delete': 'Delete the match',
    'ms.menu.delete.hint': 'Also erases all its statistics',
    'ms.edit.title': 'Match info',
    'ms.edit.opponent': 'Opponent',
    'ms.edit.date': 'Date',
    'ms.edit.place': 'Place',
    'ms.edit.saved': 'Match updated',
    'ms.reopened': 'Match reopened',
    'ms.del.title': 'Delete this match?',
    'ms.del.text': 'The match “{name}” and all its statistics will be erased from this tablet. This cannot be undone.',
    'ms.notfound.title': 'Match not found',
    'ms.notfound.text': 'This match no longer exists on this tablet.',
    'ms.back': 'Back to matches',
    'ms.filter': 'Show',
    'ms.live.badge': 'In progress',
    'ms.done.badge': 'Finished',
  },
});

const TABS = ['summary', 'players', 'court', 'flow', 'rotations'];

/* Selected tab and filters survive re-renders (and coming back to the match). */
const state = {
  id: null,
  tab: 'summary',
  set: 0, // 0 = whole match
  sort: { key: 'num', dir: 1 },
  court: { side: 'all', kinds: new Set(KIND_KEYS), player: '' },
};

export function mount(root, ctx) {
  const id = ctx.params[0];
  const match = store.getMatch(id);
  if (!match) {
    root.innerHTML = html`<div class="page-head"><a class="icon-btn" href="#/" aria-label="${t('common.back')}">${icon('back')}</a></div>
      <div class="page-body">${emptyState(t('ms.notfound.title'), t('ms.notfound.text'), 'info')}<div class="ms-center"><a class="btn btn-primary" href="#/">${t('ms.back')}</a></div></div>`;
    return;
  }
  if (state.id !== id) {
    Object.assign(state, { id, tab: 'summary', set: 0, sort: { key: 'num', dir: 1 }, court: { side: 'all', kinds: new Set(KIND_KEYS), player: '' } });
  }

  let ms = null;

  const compute = () => {
    if (state.set && !match.sets.some((s) => s.n === state.set)) state.set = 0;
    ms = matchStats(match, { sets: state.set ? [state.set] : null });
    if (state.court.player && !ms.players.some((p) => p.id === state.court.player)) state.court.player = '';
  };

  /* ───────── header ───────── */
  const header = () => {
    const sc = matchScore(match);
    const tone = match.done || sc.decided ? (sc.us > sc.them ? 'win' : sc.us < sc.them ? 'loss' : '') : '';
    const noSet = match.sets.length === 0;
    const sub = [fmtDate(match.date, getLang()), match.place].filter(Boolean).join(' · ');
    return html`<header class="page-head ms-head">
      <a class="icon-btn" href="#/" aria-label="${t('common.back')}">${icon('back')}</a>
      <div class="grow ms-title">
        <h1>${usName(match)} – ${oppName(match)}</h1>
        <div class="sub">${sub}${sub ? ' · ' : ''}<span class="ms-status ${match.done ? '' : 'live'}">${match.done ? t('ms.done.badge') : t('ms.live.badge')}</span></div>
      </div>
      <div class="ms-result ${tone}"><b class="ms-bigscore num">${scoreText(sc.us, sc.them)}</b>${setChips(match)}</div>
      <div class="ms-actions">
        ${match.done
          ? ''
          : html`<button class="btn btn-primary" type="button" data-act="${noSet ? 'start' : 'resume'}">${icon('play', 20)}${noSet ? t('ms.act.start') : t('ms.act.resume')}</button>`}
        <button class="btn btn-white" type="button" data-act="report">${icon('print', 20)}${t('ms.act.report')}</button>
        <button class="btn btn-white" type="button" data-act="export">${icon('share', 20)}${t('ms.act.export')}</button>
        <button class="icon-btn ms-more" type="button" data-act="more" aria-label="${t('ms.act.more')}">${icon('dots')}</button>
      </div>
    </header>`;
  };

  const filterBar = () => {
    const sets = match.sets;
    return html`<div class="ms-bar-top">
      ${sets.length > 1
        ? html`<div class="seg" role="group" aria-label="${t('ms.filter')}"><button type="button" data-set="0" class="${state.set === 0 ? 'active' : ''}">${t('ms.match')}</button>${sets.map(
            (s) => html`<button type="button" data-set="${s.n}" class="${state.set === s.n ? 'active' : ''}">${t('common.set')} ${s.n}</button>`
          )}</div>`
        : ''}
      <div class="tabs ms-tabs" role="tablist">${TABS.map(
        (k) => html`<button type="button" role="tab" data-tab="${k}" class="${state.tab === k ? 'active' : ''}" aria-selected="${state.tab === k}">${t('ms.tab.' + k)}</button>`
      )}</div>
    </div>`;
  };

  /* ───────── tabs ───────── */
  const empty = () => {
    const noSet = match.sets.length === 0;
    return html`${emptyState(t('ms.empty.title'), noSet ? t('ms.empty.noset') : t('ms.empty.text'), 'chart')}
      ${match.done ? '' : html`<div class="ms-center"><button class="btn btn-primary btn-lg" type="button" data-act="${noSet ? 'start' : 'resume'}">${icon('play', 22)}${noSet ? t('ms.act.start') : t('ms.act.resume')}</button></div>`}`;
  };

  const tabSummary = () => html`
    ${highlightCards(ms.players)}
    <div class="ms-cols">
      <section class="card"><h3 class="card-title">${t('ms.bilan')}</h3>${bilanTable(ms, { highlightSet: state.set })}</section>
      <div class="ms-stack">
        <section class="card"><h3 class="card-title">${t('ms.sources')}</h3>${pointsBreakdown(ms.counts, match, ms.untracked)}</section>
        <section class="card"><h3 class="card-title">${t('ms.runs')}</h3>${runsCard(ms)}</section>
      </div>
    </div>
    <section class="card ms-remarks"><h3 class="card-title">${t('ms.remarks')}</h3>
      <label class="field"><span>${t('ms.notes.match')}</span>
        <textarea class="textarea" data-notes placeholder="${t('ms.notes.placeholder')}">${match.notes || ''}</textarea></label>
      ${setNotesList(ms, match)}
    </section>`;

  const tabPlayers = () =>
    ms.players.length || Object.values(ms.teamCounts).some(Boolean)
      ? html`<section class="card ms-pcard">
          <div class="ms-card-head"><h3 class="card-title">${t('common.players')}</h3><span class="ms-hint">${t('ms.players.hint')}</span></div>
          ${playerTable(ms, { sort: state.sort })}
          <p class="ms-hint">${t('ms.players.pm')}${tableHasInPlay(ms) ? ' ' + t('ms.players.eff') : ''}</p>
        </section>`
      : empty();

  const tabCourt = () => {
    const c = state.court;
    const marks = filterMarks(ms.marks, c);
    // with a whole match on one court the jersey numbers only add noise
    const numberOf = marks.length > 80 ? null : (pid) => playerById(match, pid)?.number ?? null;
    const sides = [['all', t('ms.court.side.all')], ['us', t('ms.court.us')], ['them', t('ms.court.them')]];
    return html`<div class="ms-court-layout">
      <div class="ms-court-main">
        <div class="ms-filters">
          <div class="seg" role="group">${sides.map(([k, l]) => html`<button type="button" data-side="${k}" class="${c.side === k ? 'active' : ''}">${l}</button>`)}</div>
          <div class="ms-chipbar" role="group">${KIND_KEYS.map(
            (k) => html`<button type="button" class="ms-chip ${c.kinds.has(k) ? 'on' : ''}" data-kind="${k}" aria-pressed="${c.kinds.has(k)}">${c.kinds.has(k) ? icon('check', 16) : ''}${t('ms.kind.' + k)}</button>`
          )}</div>
          <select class="select ms-player-select" data-court-player aria-label="${t('common.player')}">
            <option value="">${t('ms.court.allplayers')}</option>
            ${ms.players.map((p) => html`<option value="${p.id}" ${c.player === p.id ? 'selected' : ''}>${playerTag(p)}</option>`)}
          </select>
        </div>
        <div class="card ms-court-card">${raw(courtSVG({ names: { us: usName(match), them: oppName(match) }, marks, numberOf }))}</div>
      </div>
      <aside class="ms-court-side">
        <section class="card"><h3 class="card-title">${t('ms.court.shown')} · <span class="num">${marks.length}</span></h3>${markCountList(marks)}</section>
        <section class="card"><h3 class="card-title">${t('ms.court.zones')}</h3>${zoneGrids(marks, match)}</section>
        <section class="card"><h3 class="card-title">${t('ms.key')}</h3>${courtKey()}</section>
      </aside>
    </div>`;
  };

  const tabFlow = () => {
    const list = ms.sets.filter((s) => ms.included.includes(s.n));
    return html`<div class="ms-flow">${list.map((ss) => {
      const set = match.sets[ss.n - 1];
      return html`<section class="card">
        <div class="ms-card-head"><h3 class="card-title">${t('ms.flow.set', { n: ss.n })} · <span class="num">${scoreText(ss.score.us, ss.score.them)}</span>${ss.finished ? '' : html` <span class="badge badge-live">${t('ms.flow.live')}</span>`}</h3>${chartLegend(match)}</div>
        <div class="ms-chart-wrap">${scoreChart(ss, match, set)}</div>
        <div class="ms-rally-wrap">${rallyList(ss, match)}</div>
      </section>`;
    })}</div>`;
  };

  const tabRotations = () => {
    const table = rotationsTable(ms, match);
    return table
      ? html`<section class="card"><h3 class="card-title">${t('ms.rot.title')}</h3>${table}</section>`
      : emptyState(t('ms.rot.empty.title'), t('ms.rot.empty.text'), 'rotate');
  };

  const BODY = { summary: tabSummary, players: tabPlayers, court: tabCourt, flow: tabFlow, rotations: tabRotations };

  /* ───────── render ───────── */
  const render = ({ keepScroll = true } = {}) => {
    const old = root.querySelector('.page-body');
    const top = old && keepScroll ? old.scrollTop : 0;
    compute();
    const body = hasEvents(match) ? BODY[state.tab]() : empty();
    root.innerHTML = html`${header()}<div class="page-body ms-body">${filterBar()}<div class="ms-content">${body}</div></div>`;
    const nb = root.querySelector('.page-body');
    if (nb) nb.scrollTop = top;
  };

  /* ───────── actions ───────── */
  const editInfo = () => {
    const sheet = openSheet({
      title: t('ms.edit.title'),
      content: html`<form class="ms-form">
        <label class="field"><span>${t('ms.edit.opponent')}</span><input class="input" name="opponent" value="${match.opponent}" autocomplete="off"></label>
        <div class="form-2">
          <label class="field"><span>${t('ms.edit.date')}</span><input class="input" type="date" name="date" value="${match.date}"></label>
          <label class="field"><span>${t('ms.edit.season')}</span><select class="select" name="season"></select></label>
        </div>
        <label class="field"><span>${t('ms.edit.place')}</span><input class="input" name="place" value="${match.place}" autocomplete="off"></label>
        <div class="sheet-actions"><button type="button" class="btn btn-ghost" data-close>${t('common.cancel')}</button><button type="submit" class="btn btn-primary">${t('common.save')}</button></div>
      </form>`,
    });
    // the season follows the date; the coach can still file a match under a neighbouring season
    const form = sheet.body.querySelector('form');
    const seasonOptions = (chosen) => {
      const auto = seasonOfDate(form.elements.date.value) ?? seasonOf(match);
      const years = [...new Set([auto + 1, auto - 1, ...(chosen == null ? [] : [chosen])])].filter((y) => y !== auto).sort((a, b) => b - a);
      form.elements.season.innerHTML = html`<option value="">${t('ms.edit.season.auto', { s: seasonLabel(auto) })}</option>
        ${years.map((y) => html`<option value="${y}" ${y === chosen ? 'selected' : ''}>${seasonLabel(y)}</option>`)}`;
    };
    seasonOptions(match.season ?? null);
    form.elements.date.addEventListener('change', () => seasonOptions(form.elements.season.value ? Number(form.elements.season.value) : null));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(e.target);
      match.opponent = String(f.get('opponent') || '').trim();
      match.date = String(f.get('date') || '') || match.date;
      setSeason(match, f.get('season') ? Number(f.get('season')) : null);
      match.place = String(f.get('place') || '').trim();
      await store.saveMatch(match);
      sheet.close();
      toast(t('ms.edit.saved'), { tone: 'good' });
      render();
    });
  };

  const more = async () => {
    const options = [{ value: 'edit', label: t('ms.menu.edit'), hint: t('ms.menu.edit.hint') }];
    options.push({ value: 'roster', label: t('ms.menu.roster'), hint: tn('ms.menu.roster.hint', matchPlayers(match).length) });
    if (match.sets.length) options.push({ value: 'scores', label: t('ms.menu.scores'), hint: t('ms.menu.scores.hint') });
    if (!match.done) options.push({ value: 'finish', label: t('ms.menu.finish'), hint: t('ms.menu.finish.hint') });
    if (match.done) options.push({ value: 'reopen', label: t('ms.menu.reopen'), hint: t('ms.menu.reopen.hint') });
    options.push({ value: 'delete', label: t('ms.menu.delete'), hint: t('ms.menu.delete.hint'), tone: 'danger' });
    const v = await chooseDialog({ title: `${usName(match)} – ${oppName(match)}`, options });
    if (v === 'edit') editInfo();
    else if (v === 'roster') {
      openRoster(match, {
        onDone: async () => {
          await store.saveMatch(match);
          render();
        },
      });
    }
    else if (v === 'scores' || v === 'finish') {
      openMatchScores(match, {
        finish: v === 'finish',
        onDone: async () => {
          await store.saveMatch(match);
          toast(t('ms.scores.saved'), { tone: 'good' });
          render();
        },
      });
    } else if (v === 'reopen') {
      reopenMatch(match);
      await store.saveMatch(match);
      toast(t('ms.reopened'), { tone: 'good' });
      render();
    } else if (v === 'delete') {
      const ok = await confirmDialog({
        title: t('ms.del.title'),
        text: t('ms.del.text', { name: `${usName(match)} – ${oppName(match)}` }),
        ok: t('common.delete'),
        danger: true,
      });
      if (!ok) return;
      await store.deleteMatch(match.id);
      ctx.navigate('/');
    }
  };

  const ACT = {
    resume: () => ctx.navigate(`/match/${match.id}/live`),
    start: () => ctx.navigate(`/match/${match.id}/lineup`),
    report: () => ctx.navigate(`/match/${match.id}/report`),
    export: () => exportMatch(match),
    more,
  };

  const offs = [
    on(root, 'click', '[data-act]', (e, el) => ACT[el.dataset.act]?.()),
    on(root, 'click', '[data-tab]', (e, el) => {
      state.tab = el.dataset.tab;
      render({ keepScroll: false });
    }),
    on(root, 'click', '[data-set]', (e, el) => {
      state.set = Number(el.dataset.set) || 0;
      render();
    }),
    on(root, 'click', 'th[data-sort]', (e, el) => {
      const key = el.dataset.sort;
      if (state.sort.key === key) state.sort.dir = -state.sort.dir;
      else state.sort = { key, dir: key === 'num' || key === 'name' ? 1 : -1 };
      render();
    }),
    on(root, 'click', 'tr[data-player]', (e, el) => {
      const p = ms.players.find((x) => x.id === el.dataset.player);
      if (!p) return;
      openSheet({ title: `${playerTag(p)}${p.pos ? ' · ' + t('pos.' + p.pos) : ''}`, wide: true, content: playerDetail(match, ms, p) });
    }),
    on(root, 'click', '[data-side]', (e, el) => {
      state.court.side = el.dataset.side;
      render();
    }),
    on(root, 'click', '[data-kind]', (e, el) => {
      const k = el.dataset.kind;
      if (state.court.kinds.has(k)) state.court.kinds.delete(k);
      else state.court.kinds.add(k);
      render();
    }),
    on(root, 'change', '[data-court-player]', (e, el) => {
      state.court.player = el.value;
      render();
    }),
    on(root, 'focusout', '[data-notes]', async (e, el) => {
      const v = el.value;
      if (v === (match.notes || '')) return;
      match.notes = v;
      await store.saveMatch(match);
      toast(t('ms.notes.saved'), { ms: 1200 });
    }),
  ];

  render({ keepScroll: false });
  return () => offs.forEach((off) => off());
}
