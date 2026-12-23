/* Evolution graphs: one small column chart per category, one column per match, the number on every
 * column. Used by the season screen and the player sheet. Pure render functions, plus two small
 * helpers for the screens that host them. Classes are prefixed ev- (css/season.css). */
import { html, icon, fmtDate, signed } from './ui.js';
import { t, addStrings, getLang } from './i18n.js';
import { seasonLabel } from './seasons.js';

addStrings({
  fr: {
    'ev.perSet': 'par set', 'ev.perMatch': 'par match', 'ev.total': 'au total',
    'ev.this': 'Ce match :', 'ev.better': 'mieux que la moyenne', 'ev.worse': 'moins bien que la moyenne', 'ev.same': 'dans la moyenne',
    'ev.absent': 'pas de chiffres', 'ev.open': 'Voir le match', 'ev.avg': 'moyenne', 'ev.hint': 'Touchez une colonne pour choisir un autre match.',
  },
  en: {
    'ev.perSet': 'per set', 'ev.perMatch': 'per match', 'ev.total': 'in total',
    'ev.this': 'This match:', 'ev.better': 'better than average', 'ev.worse': 'worse than average', 'ev.same': 'about average',
    'ev.absent': 'no figures', 'ev.open': 'View match', 'ev.avg': 'average', 'ev.hint': 'Tap a column to choose another match.',
  },
});

const isNum = (v) => typeof v === 'number' && isFinite(v);
const dec = (v) => {
  const s = (Math.round(Math.abs(v) * 10) / 10).toFixed(1);
  return getLang() === 'en' ? s : s.replace('.', ',');
};

/** Selected match: the one asked for if it is there, else the latest. */
export const pickMatch = (matches, wanted) => matches.find((m) => m.id === wanted) || matches[matches.length - 1] || null;

/** How a value compares with the average: 'better', 'worse' or 'same' (within a tenth of it). `good`: +1 when more is better. */
export function verdict(v, avg, good) {
  if (!isNum(v) || !isNum(avg)) return null;
  const d = v - avg;
  if (Math.abs(d) < Math.max(0.15, Math.abs(avg) * 0.1)) return 'same';
  return Math.sign(d) === good ? 'better' : 'worse';
}

/**
 * One category. `raw`: its count in each match (null = no figures); `sets`: the sets behind each count.
 * mode 'set' divides by the sets, 'total' keeps the counts.
 */
export function series({ key, title, note = '', tone, good = -1, plus = false }, raw, sets, mode) {
  const has = raw.map((v, i) => isNum(v) && sets[i] > 0);
  const total = raw.reduce((a, v, i) => a + (has[i] ? v : 0), 0);
  const nSets = sets.reduce((a, v, i) => a + (has[i] ? v : 0), 0);
  const nMatches = has.filter(Boolean).length;
  const values = raw.map((v, i) => (!has[i] ? null : mode === 'set' ? v / sets[i] : v));
  const avg = !nMatches ? null : mode === 'set' ? total / nSets : total / nMatches;
  const sign = (v, s) => (plus && Math.abs(v) >= 0.05 ? (v > 0 ? '+' : '−') : '') + s;
  const fmtAvg = (v) => (isNum(v) ? sign(v, dec(v)) : '–');
  const fmt = mode === 'set' ? fmtAvg : (v) => (isNum(v) ? (plus ? signed(v) : String(v)) : '–');
  return { key, title, note, tone, good, plus, values, avg, total, matches: nMatches, mode, fmt, fmtAvg, fmtTotal: (v) => (plus ? signed(v) : String(v)) };
}

/** "7 nov." or, where room is short, "7.11"; `year` adds the year (several seasons on screen). */
const dayMonth = (iso, long, year = false) =>
  (long ? fmtDate(iso, getLang(), { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) }) : fmtDate(iso, getLang(), { day: 'numeric', month: 'numeric' }).replace(/\.$/, '').replace(/\b0/g, '')) || '–';
const severalSeasons = (matches) => new Set(matches.map((m) => m.season)).size > 1;

/** Panels of one group share the same scale, so that their columns can be compared. */
export function evolutionGroup(list, matches, selId, { cols = 2, height = 104, names = false, now: withNow = true } = {}) {
  const n = matches.length;
  const many = severalSeasons(matches);
  const withNames = names && !many && n <= 6;
  const vals = list.flatMap((s) => s.values).filter(isNum);
  const max = Math.max(0, ...vals);
  const min = Math.max(0, ...vals.map((v) => -v));
  const unit = height / Math.max(max + min, 1e-9);
  const foot = many || withNames ? 38 : 22; // room for the date, and the opponent or the season
  const below = min > 0 ? 19 : 0;
  const base = foot + below + min * unit;
  const full = foot + below + height + 21;
  const px = (v) => Math.round(v * 10) / 10;

  const panel = (s) => {
    const i = matches.findIndex((m) => m.id === selId);
    const now = s.values[i];
    const v = s.matches > 1 ? verdict(now, s.avg, s.good) : null;
    const main = s.mode === 'set' ? [s.fmtAvg(s.avg), t('ev.perSet')] : [s.fmtTotal(s.total), t('ev.total')];
    const second = s.mode === 'set' ? [s.fmtTotal(s.total), t('ev.total')] : [s.fmtAvg(s.avg), t('ev.perMatch')];
    return html`<section class="ev-p ev-${s.tone}">
      <h4>${s.title}${s.note ? html` <small>${s.note}</small>` : ''}</h4>
      <p class="ev-sum"><b>${main[0]}</b> ${main[1]}${n > 1 ? html` <span>${second[0]} ${second[1]}</span>` : ''}</p>
      <div class="ev-scroll"><div class="ev-bars ${foot > 22 ? 'ev-two' : ''}" style="height:${px(full)}px;min-width:${n * 38}px">
        ${s.matches > 1 && isNum(s.avg) ? html`<i class="ev-avg" style="bottom:${px(base + s.avg * unit)}px"></i>` : ''}
        <i class="ev-zero" style="bottom:${px(base)}px"></i>
        ${matches.map((m, k) => {
          const val = s.values[k];
          const h = isNum(val) ? Math.abs(val) * unit : 0;
          const down = val < 0;
          const first = many && (k === 0 || matches[k - 1].season !== m.season);
          const name = `${dayMonth(m.date, true, many)} ${m.opponent || ''}`.trim();
          return html`<button type="button" class="ev-col ${m.id === selId ? 'on' : ''} ${first && k ? 'ev-new' : ''}" data-ev="${m.id}" aria-pressed="${m.id === selId}" title="${name}" aria-label="${s.title}, ${name}, ${isNum(val) ? s.fmt(val) : t('ev.absent')}">
            ${h ? html`<i class="ev-bar ${down ? 'down' : ''}" style="bottom:${px(down ? base - h : base)}px;height:${px(Math.max(h, 1.5))}px"></i>` : ''}
            <b class="${isNum(val) ? '' : 'none'}" style="bottom:${px(down ? base - h - 18 : base + h + 1)}px">${isNum(val) ? s.fmt(val) : '–'}</b>
            <span>${dayMonth(m.date, n <= 4)}</span>${first ? html`<em>${seasonLabel(m.season).replace(/^\d\d(\d\d)-\d\d/, '$1-')}</em>` : withNames ? html`<em class="ev-opp">${m.opponent || ''}</em>` : ''}
          </button>`;
        })}
      </div></div>
      ${!withNow ? '' : html`<p class="ev-now">${t('ev.this')} <b>${isNum(now) ? s.fmt(now) : t('ev.absent')}</b>${v ? html` <span class="ev-${v}">${v === 'same' ? '' : now > s.avg ? '▲ ' : '▼ '}${t('ev.' + v)}</span>` : ''}</p>`}
    </section>`;
  };
  return html`<div class="ev-grid ev-${cols === 4 && n > 6 ? 2 : cols} ${n > 12 ? 'ev-1' : n > 8 ? 'ev-mid' : ''}">${list.map(panel)}</div>`;
}

/** The match whose figures are written under every graph, with the way to its own screen. */
export function evolutionHead(m, matches) {
  if (!m) return '';
  const { us, them } = m.setsWon;
  const res = us + them ? html` <span class="ev-res ${us > them ? 'pos' : us < them ? 'neg' : ''}">${us}–${them}</span>` : '';
  return html`<div class="ev-sel"><div><b>${dayMonth(m.date, true, severalSeasons(matches))}${m.opponent ? ' · ' + m.opponent : ''}</b>${res}</div>
    <button type="button" class="btn btn-soft btn-sm" data-match="${m.id}">${t('ev.open')}${icon('forward', 18)}</button></div>`;
}

export const evolutionKey = (n) => (n > 1 ? html`<p class="ev-key"><span><i></i>${t('ev.avg')}</span>${t('ev.hint')}</p>` : '');

/** Shows the latest matches first when a graph is wider than its place. */
export const scrollToLatest = (host) => host?.querySelectorAll('.ev-scroll').forEach((s) => (s.scrollLeft = s.scrollWidth));

/** Draws the graphs again after a tap: same place in every graph, focus kept on the tapped column. */
export function redrawEvolution(host, markup, tapped) {
  const left = tapped.closest('.ev-scroll').scrollLeft;
  const at = [...host.querySelectorAll('[data-ev]')].indexOf(tapped);
  host.innerHTML = markup;
  host.querySelectorAll('.ev-scroll').forEach((s) => (s.scrollLeft = left));
  host.querySelectorAll('[data-ev]')[at]?.focus({ preventScroll: true });
}
