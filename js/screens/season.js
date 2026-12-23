/* VBCS Stats — season statistics screen (#/season).
 * Pure render functions (html``) + a small mount() that wires the events. */
import { html, raw, on, icon, openSheet, fmtDate, pct, signed } from '../ui.js';
import { t, tn, addStrings, getLang } from '../i18n.js';
import { OUR_ERROR_TYPES } from '../model.js';
import { seasonStats, highlights } from '../stats.js';
import { playerTag } from '../fmt.js';
import { inSeason, seasonsOf, seasonLabel, groupBySeason } from '../seasons.js';
import { series, pickMatch, evolutionGroup, evolutionHead, evolutionKey, scrollToLatest, redrawEvolution } from '../evolution.js';
import { store } from '../store.js';

addStrings({
  fr: {
    'ss.title': 'Saison',
    'ss.titleOf': 'Saison {s}',
    'ss.all': 'Toutes les saisons',
    'ss.pick': 'Choisir la saison',
    'ss.bySeason': 'Saison par saison',
    'ss.col.season': 'Saison',
    'ss.col.wl': 'Matchs G–P',
    'ss.col.setsWl': 'Sets G–P',
    'ss.col.earnedSet': 'Gagnés / set',
    'ss.col.faultsSet': 'Fautes / set',
    'ss.col.recSet': 'Aces reçus / set',
    'ss.col.offeredSet': 'Offerts / set',
    'ss.col.balanceSet': 'Bilan / set',
    'ss.row.total': 'Total',
    'ss.sub': '{team} · {n} matchs',
    'ss.sub1': '{team} · 1 match',
    'ss.emptyTitle': 'Pas encore de statistiques',
    'ss.emptyText': 'Joue et termine un premier set pour voir apparaître les chiffres de la saison.',
    'ss.toMatches': 'Matchs',
    'ss.team': 'Équipe',
    'ss.k.matches': 'Matchs gagnés–perdus',
    'ss.k.sets': 'Sets gagnés–perdus',
    'ss.k.earned': 'Points gagnés / set',
    'ss.k.faults': 'Nos fautes / set',
    'ss.k.reception': 'Aces adverses reçus / set',
    'ss.k.offered': 'Offerts par l’adversaire / set',
    'ss.k.balance': 'Bilan gagnés − fautes / set',
    'ss.trend': 'Évolution, match par match',
    'ss.perSet': 'Par set',
    'ss.total': 'Total',
    'ss.highlights': 'Points forts',
    'ss.h.scorer': 'Meilleure marqueuse',
    'ss.h.plusMinus': 'Meilleur +/−',
    'ss.h.server': 'Meilleure serveuse',
    'ss.h.attacker': 'Meilleure attaquante',
    'ss.h.blocker': 'Meilleure bloqueuse',
    'ss.v.pts': '{n} pt|{n} pts',
    'ss.v.aces': '{n} ace|{n} aces',
    'ss.v.kills': '{n} pt en attaque|{n} pts en attaque',
    'ss.v.blocks': '{n} bloc|{n} blocs',
    'ss.players': 'Joueuses',
    'ss.totals': 'Totaux',
    'ss.perSetMode': 'Par set',
    'ss.col.matches': 'M',
    'ss.col.sets': 'Sets',
    'ss.col.points': 'Points',
    'ss.col.faults': 'Fautes',
    'ss.col.blocked': 'Contr.',
    'ss.col.def': 'Déf.',
    'ss.col.def.title': 'Attaques et feintes adverses non défendues',
    'ss.col.blocked.title': 'Attaques contrées',
    'ss.col.pm': '+/−',
    'ss.col.eff': 'Eff. att.',
    'ss.col.srv': 'Serv.',
    'ss.col.aces': 'Aces',
    'ss.col.srvErr': 'F. serv.',
    'ss.col.trend': 'Tendance',
    'ss.col.player': 'Joueuse',
    'ss.col.nb': 'N°',
    'ss.perSetUnit': '{n}/set',
    'ss.matches': 'Matchs',
    'ss.col.date': 'Date',
    'ss.col.opp': 'Adversaire',
    'ss.col.result': 'Résultat',
    'ss.col.sets2': 'Sets',
    'ss.col.earned': 'Gagnés',
    'ss.col.offered': 'Offerts',
    'ss.live': 'En cours',
    'ss.m.points': 'Points',
    'ss.m.faults': 'Fautes',
    'ss.m.blocked': 'Contrées',
    'ss.m.reception': 'Réception',
    'ss.m.defence': 'Défense',
    'ss.m.pm': '+/−',
    'ss.m.eff': 'Efficacité att.',
    'ss.m.matches': 'Matchs',
    'ss.m.sets': 'Sets',
    'ss.playerChart': 'Match par match',
    'ss.legendPoints': 'Points',
    'ss.legendFaults': 'Fautes',
    'ss.noOpp': 'Adversaire ?',
    'ss.noDate': 'Sans date',
  },
  en: {
    'ss.title': 'Season',
    'ss.titleOf': 'Season {s}',
    'ss.all': 'All seasons',
    'ss.pick': 'Choose the season',
    'ss.bySeason': 'Season by season',
    'ss.col.season': 'Season',
    'ss.col.wl': 'Matches W–L',
    'ss.col.setsWl': 'Sets W–L',
    'ss.col.earnedSet': 'Earned / set',
    'ss.col.faultsSet': 'Faults / set',
    'ss.col.recSet': 'Aces taken / set',
    'ss.col.offeredSet': 'Offered / set',
    'ss.col.balanceSet': 'Balance / set',
    'ss.row.total': 'Total',
    'ss.sub': '{team} · {n} matches',
    'ss.sub1': '{team} · 1 match',
    'ss.emptyTitle': 'No statistics yet',
    'ss.emptyText': 'Play and finish a first set to see the season figures appear here.',
    'ss.toMatches': 'Matches',
    'ss.team': 'Team',
    'ss.k.matches': 'Matches won–lost',
    'ss.k.sets': 'Sets won–lost',
    'ss.k.earned': 'Points earned / set',
    'ss.k.faults': 'Our faults / set',
    'ss.k.reception': 'Their aces taken / set',
    'ss.k.offered': 'Offered by opponents / set',
    'ss.k.balance': 'Balance earned − faults / set',
    'ss.trend': 'Match by match',
    'ss.perSet': 'Per set',
    'ss.total': 'Total',
    'ss.highlights': 'Highlights',
    'ss.h.scorer': 'Top scorer',
    'ss.h.plusMinus': 'Best +/−',
    'ss.h.server': 'Best server',
    'ss.h.attacker': 'Best attacker',
    'ss.h.blocker': 'Best blocker',
    'ss.v.pts': '{n} pt|{n} pts',
    'ss.v.aces': '{n} ace|{n} aces',
    'ss.v.kills': '{n} attack pt|{n} attack pts',
    'ss.v.blocks': '{n} block|{n} blocks',
    'ss.players': 'Players',
    'ss.totals': 'Totals',
    'ss.perSetMode': 'Per set',
    'ss.col.matches': 'M',
    'ss.col.sets': 'Sets',
    'ss.col.points': 'Points',
    'ss.col.faults': 'Faults',
    'ss.col.blocked': 'Blocked',
    'ss.col.def': 'Def.',
    'ss.col.def.title': 'Opponent attacks and tips not dug',
    'ss.col.blocked.title': 'Attacks blocked',
    'ss.col.pm': '+/−',
    'ss.col.eff': 'Att. eff.',
    'ss.col.srv': 'Serves',
    'ss.col.aces': 'Aces',
    'ss.col.srvErr': 'Serve err.',
    'ss.col.trend': 'Trend',
    'ss.col.player': 'Player',
    'ss.col.nb': 'No.',
    'ss.perSetUnit': '{n}/set',
    'ss.matches': 'Matches',
    'ss.col.date': 'Date',
    'ss.col.opp': 'Opponent',
    'ss.col.result': 'Result',
    'ss.col.sets2': 'Sets',
    'ss.col.earned': 'Earned',
    'ss.col.offered': 'Offered',
    'ss.live': 'In progress',
    'ss.m.points': 'Points',
    'ss.m.faults': 'Faults',
    'ss.m.blocked': 'Blocked',
    'ss.m.reception': 'Reception',
    'ss.m.defence': 'Defence',
    'ss.m.pm': '+/−',
    'ss.m.eff': 'Attack eff.',
    'ss.m.matches': 'Matches',
    'ss.m.sets': 'Sets',
    'ss.playerChart': 'Match by match',
    'ss.legendPoints': 'Points',
    'ss.legendFaults': 'Faults',
    'ss.noOpp': 'Opponent ?',
    'ss.noDate': 'No date',
  },
});

/* ───────────── helpers ───────────── */

const FAULTS = ['serve_err', 'rec_err', 'att_err', 'direct_err']; // paper order; reception is shown but is not one of our faults (see stats.js)
const OURS = FAULTS.filter((k) => OUR_ERROR_TYPES.includes(k));
const fi = (k) => FAULTS.indexOf(k) + 1; // number of a category: its sort key
const isNum = (v) => typeof v === 'number' && isFinite(v);
const div = (a, b) => (b > 0 ? a / b : null);

/** 1-decimal number, decimal comma in French; '–' when unknown. */
export function fmt1(v) {
  if (!isNum(v)) return '–';
  const s = (Math.round(v * 10) / 10).toFixed(1);
  return getLang() === 'en' ? s : s.replace('.', ',');
}
const fmtInt = (v) => (isNum(v) ? String(Math.round(v)) : '–');
const signed1 = (v) => (!isNum(v) ? '–' : Math.abs(v) < 0.05 ? '0' : (v > 0 ? '+' : '−') + fmt1(Math.abs(v)).replace(/^-/, ''));
const cls = (v) => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');
const zeroSpan = (s, v) => (v === 0 ? html`<span class="zero">${s}</span>` : s);
/** Day and month; with the year too once the figures cover several seasons. */
const shortDate = (iso, withYear = false) => fmtDate(iso, getLang(), withYear ? { day: 'numeric', month: 'short', year: '2-digit' } : { day: 'numeric', month: 'short' }) || t('ss.noDate');
const manySeasons = (season) => new Set(season.matches.map((m) => m.season)).size > 1;
const oppLabel = (m) => m.opponent || t('ss.noOpp');

/** Teams that have at least one tracked set, default selection. */
export function pickTeamId(teams, matches, preferred) {
  if (!teams.length) return null;
  if (preferred && teams.some((x) => x.id === preferred)) return preferred;
  const count = (id) => matches.filter((m) => m.teamId === id && m.sets?.length).length;
  return [...teams].sort((a, b) => count(b.id) - count(a.id))[0].id;
}

/** Season to show: the one asked for if the team has it (null = all of them), else its latest one. */
export function pickSeason(years, wanted) {
  if (wanted === null && years.length) return null;
  return years.includes(wanted) ? wanted : years[0] ?? undefined;
}

/* ───────────── pure render functions ───────────── */

/** `years`: the seasons this team has matches in, newest first; `year`: the one shown, null = all. */
export function renderHead(team, season, teams, { years = [], year = years[0] } = {}) {
  const n = season ? season.matches.length : 0;
  const sub = team ? t(n === 1 ? 'ss.sub1' : 'ss.sub', { team: team.name || t('ss.team'), n }) : '';
  return html`
    <div class="grow ss-title"><h1>${year === null ? t('ss.all') : year === undefined ? t('ss.title') : t('ss.titleOf', { s: seasonLabel(year) })}</h1>${sub ? html`<div class="sub">${sub}</div>` : ''}</div>
    ${years.length
      ? html`<select class="select ss-year" aria-label="${t('ss.pick')}">
          ${years.map((y) => html`<option value="${y}" ${y === year ? raw('selected') : ''}>${seasonLabel(y)}</option>`)}
          <option value="all" ${year === null ? raw('selected') : ''}>${t('ss.all')}</option>
        </select>`
      : ''}
    ${teams.length > 1
      ? html`<select class="select ss-team" aria-label="${t('ss.team')}">
          ${teams.map((x) => html`<option value="${x.id}" ${x.id === team?.id ? raw('selected') : ''}>${x.name || t('ss.team')}</option>`)}
        </select>`
      : ''}`;
}

export function renderEmpty() {
  return html`<div class="empty">
    <div class="empty-art">${icon('trend', 40)}</div>
    <h3>${t('ss.emptyTitle')}</h3>
    <p>${t('ss.emptyText')}</p>
    <a class="btn btn-primary" href="#/">${t('ss.toMatches')}</a>
  </div>`;
}

export function renderKeyFigures(season) {
  const sp = season.setsPlayed;
  const s = season.summary;
  const r = season.record;
  const per = (v) => div(v, sp);
  const balance = per(s.earned - s.faults);
  const card = (label, value, tone = '') =>
    html`<div class="card ss-kpi ${tone}"><div class="ss-kpi-val num">${value}</div><div class="ss-kpi-lbl">${label}</div></div>`;
  return html`<section class="ss-kpis">
    ${card(t('ss.k.matches'), html`<span class="pos">${r.won}</span><i>–</i><span class="neg">${r.lost}</span>`)}
    ${card(t('ss.k.sets'), html`<span class="pos">${r.setsWon}</span><i>–</i><span class="neg">${r.setsLost}</span>`)}
    ${card(t('ss.k.earned'), fmt1(per(s.earned)), 'ss-us')}
    ${card(t('ss.k.faults'), fmt1(per(s.faults)), 'ss-bad')}
    ${card(t('ss.k.reception'), fmt1(per(s.oppAces)))}
    ${card(t('ss.k.offered'), fmt1(per(s.gifted)))}
    ${card(t('ss.k.balance'), html`<span class="${cls(balance)}">${signed1(balance)}</span>`)}
  </section>`;
}

/** Points and faults of the team, match by match; `pick`: the match chosen by the coach. */
export function renderTrendCard(season, mode = 'set', pick = null) {
  const ms = season.matches;
  const sel = pickMatch(ms, pick);
  const sets = ms.map((m) => m.setsPlayed);
  const make = (def, get) => series(def, ms.map(get), sets, mode);
  return html`<section class="card ss-card ev">
    <div class="ss-card-head">
      <h2 class="ss-h2">${t('ss.trend')}</h2>
      <div class="seg seg-sm" data-seg="trend">
        <button type="button" data-mode="set" class="${mode === 'set' ? 'active' : ''}">${t('ss.perSet')}</button>
        <button type="button" data-mode="total" class="${mode === 'total' ? 'active' : ''}">${t('ss.total')}</button>
      </div>
    </div>
    ${evolutionHead(sel, ms)}
    ${evolutionGroup([
      make({ key: 'earned', title: t('ss.ev.earned'), tone: 'us', good: 1 }, (m) => m.summary.earned),
      make({ key: 'faults', title: t('ss.ev.faults'), tone: 'bad' }, (m) => m.summary.faults),
    ], ms, sel?.id, { height: 112, names: true })}
    <h3 class="ss-h3">${t('ss.ev.byType')} <small>${t('ss.ev.apart')}</small></h3>
    ${evolutionGroup(faultSeries((k) => make({ key: k, title: t('ss.ev.' + k), tone: 'bad' }, (m) => m.counts[k]), (def) => make(def, (m) => m.counts.rec_err)), ms, sel?.id, { cols: 4, height: 84 })}
    ${evolutionKey(ms.length)}
  </section>`;
}

/** Our three kinds of fault, then reception, which is counted apart (see stats.js). */
const faultSeries = (ours, reception) => [...OURS.map(ours), reception({ key: 'rec_err', title: t('ss.ev.rec_err'), tone: 'warn' })];

export function renderHighlights(season) {
  const h = highlights(season.players);
  const items = [
    ['scorer', h.scorer, (v) => tn('ss.v.pts', v)],
    ['plusMinus', h.plusMinus, (v) => signed(v)],
    ['server', h.server, (v) => tn('ss.v.aces', v)],
    ['attacker', h.attacker, (v) => tn('ss.v.kills', v)],
    ['blocker', h.blocker, (v) => tn('ss.v.blocks', v)],
  ].filter(([, e]) => e);
  if (!items.length) return '';
  return html`<section class="ss-sec">
    <h2 class="ss-h2">${t('ss.highlights')}</h2>
    <div class="ss-hl">${items.map(
      ([key, e, fmt]) => html`<div class="card ss-hl-card">
        <span class="ss-star">${icon('star', 22)}</span>
        <div class="ss-hl-txt"><div class="ss-hl-lbl">${t('ss.h.' + key)}</div>
          <div class="ss-hl-name">${playerTag(e.player)}</div>
          <div class="ss-hl-val num">${fmt(e.value)}</div></div>
      </div>`
    )}</div>
  </section>`;
}

/** Sparkline of +/− per match; `values` has null where the player did not play. */
export function renderSparkline(values, w = 110, h = 30) {
  const pad = 4;
  const real = values.filter(isNum);
  if (!real.length) return html`<svg class="ss-spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true"><line x1="${pad}" x2="${w - pad}" y1="${h / 2}" y2="${h / 2}" class="ss-spark-zero"/></svg>`;
  const amp = Math.max(1, ...real.map(Math.abs));
  const n = values.length;
  const X = (i) => (n === 1 ? w / 2 : pad + ((w - 2 * pad) * i) / (n - 1));
  const Y = (v) => h / 2 - (v / amp) * (h / 2 - pad);
  let d = '';
  let pen = false;
  values.forEach((v, i) => {
    if (!isNum(v)) {
      pen = false;
      return;
    }
    d += `${pen ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)} `;
    pen = true;
  });
  let last = -1;
  values.forEach((v, i) => isNum(v) && (last = i));
  const lv = values[last];
  const dots = values.map((v, i) => (isNum(v) && i !== last ? html`<circle cx="${X(i)}" cy="${Y(v)}" r="2" class="ss-spark-dot"/>` : ''));
  return html`<svg class="ss-spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">
    <line x1="${pad}" x2="${w - pad}" y1="${h / 2}" y2="${h / 2}" class="ss-spark-zero"/>
    <path d="${d}" class="ss-spark-line"/>${dots}
    <circle cx="${X(last)}" cy="${Y(lv)}" r="4" class="ss-spark-last ${lv < 0 ? 'neg' : 'pos'}"/>
  </svg>`;
}

/** Numbers of one player row, honouring the "totals / per set" mode. */
export function playerRow(p, mode = 'total') {
  const ps = mode === 'set';
  const sets = p.setsPlayed;
  const v = (x) => (ps ? div(x, sets) : x);
  const srvKnown = p.srv.known || p.srv.total > 0;
  return {
    number: parseInt(p.number, 10),
    name: (p.name || '').toLowerCase(),
    matches: p.matches,
    sets,
    points: v(p.points),
    faults: v(p.faults),
    ...Object.fromEntries(FAULTS.map((k) => ['f' + fi(k), v(p.counts[k])])),
    def: v(p.defence),
    blocked: v(p.blocked),
    pm: v(p.pm),
    eff: p.att.eff,
    srv: srvKnown ? v(p.srv.total) : null,
    aces: v(p.srv.aces),
    srvErr: v(p.srv.errors),
  };
}

export function sortPlayersBy(players, key, dir, mode) {
  const rows = players.map((p) => ({ p, r: playerRow(p, mode) }));
  const sgn = dir === 'desc' ? -1 : 1;
  rows.sort((a, b) => {
    const x = a.r[key], y2 = b.r[key];
    const xn = x == null || (typeof x === 'number' && isNaN(x));
    const yn = y2 == null || (typeof y2 === 'number' && isNaN(y2));
    if (xn !== yn) return xn ? 1 : -1; // unknowns last, whatever the direction
    if (!xn && x !== y2) return (x < y2 ? -1 : 1) * sgn;
    return (parseInt(a.p.number, 10) || 999) - (parseInt(b.p.number, 10) || 999);
  });
  return rows;
}

const COLS = [
  { key: 'number', label: 'ss.col.nb', cls: 'c' },
  { key: 'name', label: 'ss.col.player', cls: '' },
  { key: 'matches', label: 'ss.col.matches', cls: 'n' },
  { key: 'sets', label: 'ss.col.sets', cls: 'n' },
  { key: 'points', label: 'ss.col.points', cls: 'n', two: true },
  { key: 'faults', label: 'ss.col.faults', cls: 'n', two: true },
  ...[...OURS, 'rec_err'].map((k) => ({ key: 'f' + fi(k), short: k, cls: 'n ss-fc' })),
  { key: 'def', label: 'ss.col.def', title: 'ss.col.def.title', cls: 'n' },
  { key: 'blocked', label: 'ss.col.blocked', title: 'ss.col.blocked.title', cls: 'n' },
  { key: 'pm', label: 'ss.col.pm', cls: 'n' },
  { key: 'eff', label: 'ss.col.eff', cls: 'n' },
  { key: 'srv', label: 'ss.col.srv', cls: 'n' },
  { key: 'aces', label: 'ss.col.aces', cls: 'n' },
  { key: 'srvErr', label: 'ss.col.srvErr', cls: 'n' },
  { key: null, label: 'ss.col.trend', cls: '' },
];

export function renderPlayersTable(season, { sort = { key: 'number', dir: 'asc' }, mode = 'total' } = {}) {
  const ps = mode === 'set';
  const rows = sortPlayersBy(season.players, sort.key, sort.dir, mode);
  const num = (x) => (ps ? fmt1(x) : fmtInt(x));
  const head = COLS.map((c) => {
    const label = c.short ? t('ss.fc.' + c.short) : t(c.label);
    if (!c.key) return html`<th>${label}</th>`;
    const active = sort.key === c.key;
    return html`<th class="${c.cls}" title="${c.short ? t('type.' + c.short) : c.title ? t(c.title) : ''}" aria-sort="${active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}">
      <button type="button" class="ss-th ${active ? 'on' : ''}" data-sort="${c.key}">
        ${label}<span class="ss-arrow">${active ? (sort.dir === 'asc' ? '▲' : '▼') : ''}</span>
      </button></th>`;
  });
  const body = rows.map(({ p, r }) => {
    const alt = (x) => (ps ? fmtInt(x) : fmt1(div(x, p.setsPlayed)));
    const pmv = r.pm;
    return html`<tr class="ss-prow" data-player="${p.id}" tabindex="0">
      <td class="c"><span class="jersey jersey-us">${p.number === '' ? '–' : p.number}</span></td>
      <td class="ss-name">${p.name || playerTag(p)}</td>
      <td class="n">${r.matches}</td>
      <td class="n">${r.sets}</td>
      <td class="n"><b>${zeroSpan(num(r.points), r.points)}</b><small class="ss-alt">${ps ? t('ss.col.points').toLowerCase() + ' ' + alt(p.points) : t('ss.perSetUnit', { n: alt(p.points) })}</small></td>
      <td class="n"><b>${zeroSpan(num(r.faults), r.faults)}</b><small class="ss-alt">${ps ? t('ss.col.faults').toLowerCase() + ' ' + alt(p.faults) : t('ss.perSetUnit', { n: alt(p.faults) })}</small></td>
      ${[...OURS, 'rec_err'].map((k) => html`<td class="n ss-fc">${zeroSpan(num(r['f' + fi(k)]), r['f' + fi(k)])}</td>`)}
      <td class="n">${zeroSpan(num(r.def), r.def)}</td>
      <td class="n">${zeroSpan(num(r.blocked), r.blocked)}</td>
      <td class="n"><span class="${cls(pmv)}">${ps ? signed1(pmv) : signed(pmv)}</span></td>
      <td class="n">${r.eff == null ? '–' : pct(r.eff)}</td>
      <td class="n">${r.srv == null ? '–' : num(r.srv)}</td>
      <td class="n">${r.srv == null && !p.srv.aces ? '–' : zeroSpan(num(r.aces), r.aces)}</td>
      <td class="n">${r.srv == null && !p.srv.errors ? '–' : zeroSpan(num(r.srvErr), r.srvErr)}</td>
      <td class="ss-spark-cell">${renderSparkline(p.perMatch.map((m) => (m ? m.pm : null)))}</td>
    </tr>`;
  });
  return html`<table class="table ss-table">
    <thead><tr>${head}</tr></thead>
    <tbody>${body}</tbody>
  </table>`;
}

export function renderPlayersCard(season, state) {
  const mode = state.mode;
  return html`<section class="ss-sec">
    <div class="ss-card-head">
      <h2 class="ss-h2">${t('ss.players')}</h2>
      <div class="seg seg-sm" data-seg="players">
        <button type="button" data-mode="total" class="${mode === 'total' ? 'active' : ''}">${t('ss.totals')}</button>
        <button type="button" data-mode="set" class="${mode === 'set' ? 'active' : ''}">${t('ss.perSetMode')}</button>
      </div>
    </div>
    <div class="card ss-card ss-flush"><div class="table-wrap ss-players">${renderPlayersTable(season, state)}</div></div>
  </section>`;
}

export function renderMatchesTable(season) {
  const rows = [...season.matches].reverse(); // newest first
  const wy = manySeasons(season);
  const cols = 6 + OURS.length;
  return html`<section class="ss-sec">
    <h2 class="ss-h2">${t('ss.matches')}</h2>
    <div class="card ss-card ss-flush"><div class="table-wrap"><table class="table ss-table ss-mt">
      <thead><tr>
        <th>${t('ss.col.date')}</th><th>${t('ss.col.opp')}</th><th>${t('ss.col.result')}</th><th>${t('ss.col.sets2')}</th>
        <th class="n">${t('ss.col.earned')}</th>
        ${[...OURS, 'rec_err'].map((k) => html`<th class="n ss-fc" title="${t('type.' + k)}">${t('ss.fc.' + k)}</th>`)}
        <th class="n">${t('ss.col.offered')}</th>
      </tr></thead>
      <tbody>${groupBySeason(rows).map((g) => html`${wy ? html`<tr class="ss-yr"><th colspan="${cols}">${t('ss.titleOf', { s: seasonLabel(g.season) })}</th></tr>` : ''}${g.matches.map((m) => {
        const w = m.setsWon;
        const win = w.us > w.them;
        const lose = w.them > w.us;
        const scores = m.setScores.filter((s) => s.us + s.them > 0);
        return html`<tr class="ss-mrow" data-match="${m.id}" tabindex="0">
          <td class="num">${shortDate(m.date, wy)}</td>
          <td><b>${oppLabel(m)}</b></td>
          <td class="ss-res">${m.done || w.us + w.them > 0
            ? html`<span class="badge ${win ? 'badge-good' : lose ? 'badge-bad' : ''}">${w.us} – ${w.them}</span>`
            : '–'}${m.done ? '' : html` <span class="badge badge-live">${t('ss.live')}</span>`}</td>
          <td class="num ss-sc">${scores.map((s) => html`<span class="${s.us > s.them ? 'pos' : s.us < s.them ? 'neg' : ''}">${s.us}-${s.them}</span>`)}</td>
          <td class="n">${m.summary.earned}</td>
          ${[...OURS, 'rec_err'].map((k) => html`<td class="n ss-fc">${zeroSpan(m.counts[k], m.counts[k])}</td>`)}
          <td class="n">${m.summary.gifted}</td>
        </tr>`;
      })}`)}</tbody>
    </table></div></div>
  </section>`;
}

/** One line per season: how the team has moved from one year to the next. A line opens its season. */
export function renderSeasonsTable(rows, total) {
  const line = (s, head, attrs = '') => {
    const per = (v) => div(v, s.setsPlayed);
    const balance = per(s.summary.earned - s.summary.faults);
    return html`<tr ${raw(attrs)}><td><b>${head}</b></td>
      <td class="num"><span class="pos">${s.record.won}</span> – <span class="neg">${s.record.lost}</span></td>
      <td class="num"><span class="pos">${s.record.setsWon}</span> – <span class="neg">${s.record.setsLost}</span></td>
      <td class="n">${fmt1(per(s.summary.earned))}</td><td class="n">${fmt1(per(s.summary.faults))}</td>
      <td class="n">${fmt1(per(s.summary.oppAces))}</td><td class="n">${fmt1(per(s.summary.gifted))}</td>
      <td class="n"><span class="${cls(balance)}">${signed1(balance)}</span></td></tr>`;
  };
  return html`<section class="ss-sec">
    <h2 class="ss-h2">${t('ss.bySeason')}</h2>
    <div class="card ss-card ss-flush"><div class="table-wrap"><table class="table ss-table ss-yt">
      <thead><tr><th>${t('ss.col.season')}</th><th>${t('ss.col.wl')}</th><th>${t('ss.col.setsWl')}</th><th class="n">${t('ss.col.earnedSet')}</th><th class="n">${t('ss.col.faultsSet')}</th><th class="n">${t('ss.col.recSet')}</th><th class="n">${t('ss.col.offeredSet')}</th><th class="n">${t('ss.col.balanceSet')}</th></tr></thead>
      <tbody>${rows.map(({ season, stats }) => line(stats, seasonLabel(season), `class="ss-yrow" data-year="${Number(season)}" tabindex="0"`))}
        ${line(total, t('ss.row.total'), 'class="ss-ytotal"')}</tbody>
    </table></div></div>
  </section>`;
}

/** The same for one player. `seasons`: [{ season, p }], newest first. */
function renderPlayerSeasons(seasons) {
  return html`<h3 class="ss-h3">${t('ss.bySeason')}</h3>
    <div class="table-wrap"><table class="table ss-table ss-py">
      <thead><tr><th>${t('ss.col.season')}</th><th class="n">${t('ss.m.matches')}</th><th class="n">${t('ss.col.sets')}</th><th class="n">${t('ss.col.points')}</th><th class="n">${t('ss.col.faults')}</th><th class="n">${t('ss.col.pm')}</th><th class="n">${t('ss.col.eff')}</th></tr></thead>
      <tbody>${seasons.map(({ season, p }) => html`<tr><td><b>${seasonLabel(season)}</b></td><td class="n">${p.matches}</td><td class="n">${p.setsPlayed}</td><td class="n">${p.points}</td><td class="n">${p.faults}</td><td class="n"><span class="${cls(p.pm)}">${signed(p.pm)}</span></td><td class="n">${p.att.eff == null ? '–' : pct(p.att.eff)}</td></tr>`)}</tbody>
    </table></div>
    <h3 class="ss-h3">${t('ss.playerChart')}</h3>`;
}

/** The same graphs for one player: her counts, match by match. */
export function renderPlayerEvolution(season, p, pick = null) {
  const at = season.matches.map((m, i) => ({ m, e: p.perMatch[i] }));
  const ms = at.filter((x) => x.e).map((x) => x.m); // the matches she played
  const es = at.filter((x) => x.e).map((x) => x.e);
  const sel = pickMatch(ms, pick);
  const sets = es.map((e) => Math.max(1, e.sets));
  const make = (def, get) => series(def, es.map(get), sets, 'total');
  return html`${evolutionHead(sel, ms)}
    ${evolutionGroup([
      make({ key: 'points', title: t('ss.legendPoints'), tone: 'pm', good: 1 }, (e) => e.points),
      make({ key: 'faults', title: t('ss.legendFaults'), tone: 'bad' }, (e) => e.faults),
    ], ms, sel?.id, { height: 80, names: true })}
    <h3 class="ss-h3">${t('ss.ev.herByType')} <small>${t('ss.ev.apart')}</small></h3>
    ${evolutionGroup(faultSeries((k) => make({ key: k, title: t('ss.ev.' + k), tone: 'bad' }, (e) => e.errors[k]), (def) => make(def, (e) => e.reception)), ms, sel?.id, { cols: 4, height: 56, now: false })}
    <h3 class="ss-h3">${t('ss.ev.balance')}</h3>
    ${evolutionGroup([make({ key: 'pm', title: '+/−', note: t('ss.ev.pm'), tone: 'pm', good: 1, plus: true }, (e) => e.pm)], ms, sel?.id, { cols: 1, height: 96, names: true })}
    ${evolutionKey(ms.length)}`;
}

addStrings({
  fr: {
    'ss.ev.earned': 'Points gagnés', 'ss.ev.faults': 'Nos fautes', 'ss.ev.byType': 'Nos fautes, par type', 'ss.ev.herByType': 'Ses fautes, par type',
    'ss.ev.serve_err': 'Service', 'ss.ev.att_err': 'Attaque', 'ss.ev.direct_err': 'Fautes directes', 'ss.ev.rec_err': 'Réception', 'ss.ev.apart': 'la réception est comptée à part',
    'ss.ev.balance': 'Bilan', 'ss.ev.pm': 'points − fautes − points subis',
  },
  en: {
    'ss.ev.earned': 'Points earned', 'ss.ev.faults': 'Our faults', 'ss.ev.byType': 'Our faults, by type', 'ss.ev.herByType': 'Her faults, by type',
    'ss.ev.serve_err': 'Serve', 'ss.ev.att_err': 'Attack', 'ss.ev.direct_err': 'Direct faults', 'ss.ev.rec_err': 'Reception', 'ss.ev.apart': 'reception is counted apart',
    'ss.ev.balance': 'Balance', 'ss.ev.pm': 'points − faults − points lost on her',
  },
});
addStrings({
  fr: { 'ss.fc.serve_err': 'Serv.', 'ss.fc.rec_err': 'Réc.', 'ss.fc.att_err': 'Att.', 'ss.fc.direct_err': 'Dir.' },
  en: { 'ss.fc.serve_err': 'Serve', 'ss.fc.rec_err': 'Rec.', 'ss.fc.att_err': 'Att.', 'ss.fc.direct_err': 'Direct' },
});
addStrings({
  fr: { 'ss.scope.all': 'Toutes ses équipes', 'ss.scope.ever': 'Toutes ses saisons', 'ss.scope.hint': 'Cette joueuse joue aussi dans une autre équipe.', 'ss.scope.hint.ever': 'Tous ses matchs, toutes équipes et saisons confondues.' },
  en: { 'ss.scope.all': 'All her teams', 'ss.scope.ever': 'All her seasons', 'ss.scope.hint': 'This player also plays in another team.', 'ss.scope.hint.ever': 'All her matches, every team and every season.' },
});

export function renderPlayerSheet(season, p, { showTeam = false, seasons = [] } = {}) {
  const eff = p.att.eff;
  const stat = (label, value, tone = '') => html`<div class="ss-pstat"><div class="ss-pstat-v num ${tone}">${value}</div><div class="ss-pstat-l">${label}</div></div>`;
  const rows = season.matches
    .map((m, i) => ({ m, e: p.perMatch[i] }))
    .filter((x) => x.e)
    .reverse();
  const wy = manySeasons(season);
  return html`
    <div class="ss-pstats">
      ${stat(t('ss.m.matches'), p.matches)}${stat(t('ss.m.sets'), p.setsPlayed)}
      ${stat(t('ss.m.points'), p.points, 'pos')}${stat(t('ss.m.faults'), p.faults, p.faults ? 'neg' : '')}
      ${stat(t('ss.m.reception'), p.reception)}${stat(t('ss.m.defence'), p.defence)}${stat(t('ss.m.blocked'), p.blocked)}${stat(t('ss.m.pm'), signed(p.pm), cls(p.pm))}
      ${stat(t('ss.m.eff'), eff == null ? '–' : pct(eff))}
    </div>
    <div class="ss-pchart ev">${renderPlayerEvolution(season, p)}</div>
    ${seasons.length > 1 ? renderPlayerSeasons(seasons) : ''}
    <div class="table-wrap"><table class="table ss-table">
      <thead><tr><th>${t('ss.col.date')}</th><th>${t('ss.col.opp')}</th><th class="n">${t('ss.col.sets')}</th><th class="n">${t('ss.col.points')}</th><th class="n">${t('ss.col.faults')}</th><th class="n">${t('ss.fc.rec_err')}</th><th class="n">${t('ss.col.def')}</th><th class="n">${t('ss.col.blocked')}</th><th class="n">${t('ss.col.pm')}</th></tr></thead>
      <tbody>${rows.map(
        ({ m, e }) => html`<tr class="ss-mrow" data-match="${m.id}" tabindex="0"><td class="num">${shortDate(m.date, wy)}</td><td><b>${oppLabel(m)}</b>${showTeam && m.teamName ? html` <span class="ss-teamtag">${m.teamName}</span>` : ''}</td>
          <td class="n">${e.sets}</td><td class="n">${e.points}</td><td class="n">${e.faults}</td><td class="n">${e.reception}</td><td class="n">${e.defence}</td><td class="n">${e.blocked}</td>
          <td class="n"><span class="${cls(e.pm)}">${signed(e.pm)}</span></td></tr>`
      )}</tbody>
    </table></div>`;
}

/** Whole body of the screen for a given team's season; `bySeason` adds the comparison (all seasons). */
export function renderBody(season, state, bySeason = []) {
  return html`${renderKeyFigures(season)}
    ${bySeason.length > 1 ? renderSeasonsTable(bySeason, season) : ''}
    <div class="ss-trend-host">${renderTrendCard(season, state.trendMode, state.match)}</div>
    ${renderHighlights(season)}
    <div class="ss-players-host">${renderPlayersCard(season, state)}</div>
    ${renderMatchesTable(season)}`;
}

/* ───────────── mount ───────────── */

export function mount(root, ctx) {
  // year: undefined = the latest season of the team, null = all its seasons
  const state = { teamId: null, year: undefined, trendMode: 'set', match: null, mode: 'total', sort: { key: 'number', dir: 'asc' } };
  let season = null;
  let years = [];
  let bySeason = [];
  const offs = [];

  const teams = () => store.teams;
  function compute() {
    state.teamId = pickTeamId(teams(), store.matches, state.teamId || store.settings.lastTeamId);
    const ours = store.matches.filter((m) => m.teamId === state.teamId && m.sets.length);
    years = seasonsOf(ours);
    state.year = pickSeason(years, state.year);
    season = state.teamId ? seasonStats(inSeason(ours, state.year ?? null), state.teamId) : null;
    bySeason = state.year === null ? groupBySeason(ours).map((g) => ({ season: g.season, stats: seasonStats(g.matches) })) : [];
  }

  function paint() {
    compute();
    const team = teams().find((x) => x.id === state.teamId) || null;
    const has = season && season.matches.length > 0;
    root.innerHTML = html`<header class="page-head">${renderHead(team, season, teams(), { years, year: state.year })}</header>
      <div class="page-body ss-body">${has ? renderBody(season, state, bySeason) : renderEmpty()}</div>`;
    scrollToLatest(trendHost());
  }
  const body = () => root.querySelector('.ss-body');
  const trendHost = () => root.querySelector('.ss-trend-host');
  const trendCard = () => renderTrendCard(season, state.trendMode, state.match);
  const repaintTrend = () => {
    trendHost().innerHTML = trendCard();
    scrollToLatest(trendHost());
  };
  const repaintPlayers = () => (root.querySelector('.ss-players-host').innerHTML = renderPlayersCard(season, state));

  paint();

  offs.push(
    on(root, 'change', '.ss-team', (e, el) => {
      state.teamId = el.value;
      store.saveSettings({ lastTeamId: el.value });
      paint();
    }),
    on(root, 'change', '.ss-year', (e, el) => {
      state.year = el.value === 'all' ? null : Number(el.value);
      paint();
    }),
    on(root, 'click', '[data-year]', (e, el) => {
      state.year = Number(el.dataset.year);
      paint();
      root.querySelector('.page-body')?.scrollTo?.(0, 0);
    }),
    on(root, 'click', '[data-seg="trend"] [data-mode]', (e, el) => {
      state.trendMode = el.dataset.mode;
      repaintTrend();
    }),
    on(root, 'click', '[data-ev]', (e, el) => {
      state.match = el.dataset.ev;
      redrawEvolution(trendHost(), trendCard(), el);
    }),
    on(root, 'click', '[data-seg="players"] [data-mode]', (e, el) => {
      state.mode = el.dataset.mode;
      repaintPlayers();
    }),
    on(root, 'click', '[data-sort]', (e, el) => {
      const key = el.dataset.sort;
      state.sort = state.sort.key === key ? { key, dir: state.sort.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'name' || key === 'number' ? 'asc' : 'desc' };
      const wrap = root.querySelector('.ss-players');
      const left = wrap ? wrap.scrollLeft : 0;
      repaintPlayers();
      const w2 = root.querySelector('.ss-players');
      if (w2) w2.scrollLeft = left;
    }),
    on(root, 'click', '.ss-prow', (e, el) => {
      const p = season.players.find((x) => x.id === el.dataset.player);
      if (!p) return;
      // The same player (same id) can be in U18 and U20, and come back year after year:
      // what is on screen first, then all her teams, then all her seasons, when that adds matches.
      const find = (stats) => ({ stats, p: stats.players.find((x) => x.id === p.id) });
      const teamName = teams().find((x) => x.id === state.teamId)?.name || t('ss.team');
      const scopes = [{ key: 'team', label: years.length > 1 && state.year !== null ? `${teamName} ${seasonLabel(state.year)}` : teamName, stats: season, p }];
      const teamsToo = find(seasonStats(inSeason(store.matches, state.year)));
      if (teamsToo.p?.matches > p.matches) scopes.push({ key: 'all', label: t('ss.scope.all'), ...teamsToo });
      const ever = find(seasonStats(store.matches));
      if (state.year !== null && ever.p?.matches > Math.max(p.matches, teamsToo.p?.matches || 0)) scopes.push({ key: 'ever', label: t('ss.scope.ever'), ...ever });
      const view = (key) => {
        const s = scopes.find((x) => x.key === key);
        const mine = store.matches.filter((m) => key !== 'team' || m.teamId === state.teamId);
        const perYear = manySeasons(s.stats) ? groupBySeason(mine).map((g) => ({ season: g.season, p: find(seasonStats(g.matches)).p })).filter((x) => x.p) : [];
        return html`${scopes.length > 1
          ? html`<div class="ss-scope"><div class="seg" role="group">
              ${scopes.map((x) => html`<button type="button" data-scope="${x.key}" class="${x.key === key ? 'active' : ''}">${x.label}</button>`)}
            </div><span class="ss-scope-hint">${key === 'ever' ? t('ss.scope.hint.ever') : scopes.some((x) => x.key === 'all') ? t('ss.scope.hint') : ''}</span></div>`
          : ''}${renderPlayerSheet(s.stats, s.p, { showTeam: key !== 'team', seasons: perYear })}`;
      };
      const sheet = openSheet({ title: `${p.number !== '' ? p.number + ' · ' : ''}${p.name || playerTag(p)}`, wide: true, cls: 'ss-sheet', content: view('team') });
      let shown = 'team';
      scrollToLatest(sheet.el);
      on(sheet.el, 'click', '[data-scope]', (ev, b) => {
        shown = b.dataset.scope;
        sheet.body.innerHTML = view(shown);
        scrollToLatest(sheet.el);
      });
      on(sheet.el, 'click', '[data-ev]', (ev, col) => {
        const s = scopes.find((x) => x.key === shown);
        redrawEvolution(sheet.el.querySelector('.ss-pchart'), renderPlayerEvolution(s.stats, s.p, col.dataset.ev), col);
      });
      on(sheet.el, 'click', '[data-match]', (ev, row) => {
        sheet.close();
        ctx.navigate('/match/' + row.dataset.match);
      });
    }),
    on(root, 'click', '[data-match]', (e, el) => ctx.navigate('/match/' + el.dataset.match)),
    on(root, 'keydown', '[data-match], [data-year], .ss-prow', (e, el) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      }
    })
  );

  let width = window.innerWidth;
  const onResize = () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth; // the tablet was turned, maybe with a player's sheet open
    scrollToLatest(document);
  };
  window.addEventListener('resize', onResize);
  offs.push(() => window.removeEventListener('resize', onResize));

  const offStore = store.onChange?.((what) => (what === 'matches' || what === 'teams') && paint());
  return () => {
    offs.forEach((f) => f());
    offStore && offStore();
  };
}
