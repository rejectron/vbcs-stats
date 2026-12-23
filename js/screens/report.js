/* VBCS Stats — printable match report (#/match/:id/report).
 * A4 "sheets" built from statparts.js; the coach prints them to PDF with the
 * system print dialog.
 */
import { html, raw, icon, on, fmtDate } from '../ui.js';
import { t, addStrings, getLang } from '../i18n.js';
import { matchScore } from '../model.js';
import { matchStats } from '../stats.js';
import { store } from '../store.js';
import { usName, oppName } from '../fmt.js';
import {
  bilanTable,
  pointsBreakdown,
  highlightCards,
  runsCard,
  setNotesList,
  playerTable,
  courtFigure,
  courtKey,
  scoreChart,
  chartLegend,
  rotationsTable,
  setChips,
  emptyState,
  hasEvents,
  scoreText,
} from './statparts.js';

addStrings({
  fr: {
    'rp.back': 'Retour',
    'rp.print': 'Imprimer / PDF',
    'rp.help': 'Dans l’aperçu d’impression, écartez deux doigts sur la page pour l’ouvrir en PDF, puis Partager.',
    'rp.title': 'Rapport de match',
    'rp.courts': 'Où sont tombées les balles',
    'rp.courts.more': 'Où sont tombées les balles (suite)',
    'rp.progress': 'Évolution du score',
    'rp.notes.none': 'Aucune remarque.',
    'rp.footer': 'VBCS Stats · {name} · page {n}',
    'rp.notfound': 'Match introuvable',
    'rp.sets': '{n} sets',
  },
  en: {
    'rp.back': 'Back',
    'rp.print': 'Print / PDF',
    'rp.help': 'In the print preview, pinch outwards on the page to open it as a PDF, then tap Share.',
    'rp.title': 'Match report',
    'rp.courts': 'Where the balls landed',
    'rp.courts.more': 'Where the balls landed (continued)',
    'rp.progress': 'Score progression',
    'rp.notes.none': 'No remarks.',
    'rp.footer': 'VBCS Stats · {name} · page {n}',
    'rp.notfound': 'Match not found',
    'rp.sets': '{n} sets',
  },
});

export function mount(root, ctx) {
  const id = ctx.params[0];
  const match = store.getMatch(id);
  if (!match) {
    root.innerHTML = html`<div class="rp-root"><div class="empty"><h3>${t('rp.notfound')}</h3><a class="btn btn-primary" href="#/">${t('rp.back')}</a></div></div>`;
    return;
  }

  const name = `${usName(match)} – ${oppName(match)}`;
  const prevTitle = document.title;
  document.title = `${name}${match.date ? ' ' + match.date : ''}`; // becomes the default PDF file name

  const ms = matchStats(match);
  const sc = matchScore(match);
  const tone = sc.us > sc.them ? 'win' : sc.us < sc.them ? 'loss' : '';
  const sub = [fmtDate(match.date, getLang(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), match.place].filter(Boolean).join(' · ');
  let page = 0;
  const footer = () => html`<footer class="rp-foot">${t('rp.footer', { name, n: ++page })}</footer>`;
  const block = (title, body, cls = '') => html`<section class="rp-block ${cls}"><h3 class="rp-h">${title}</h3>${body}</section>`;

  const header = html`<header class="rp-head">
    <img class="rp-logo" src="icons/club-logo.png" alt="" width="84" height="84">
    <div class="rp-kicker">${t('rp.title')}</div>
    <div class="rp-teams"><span class="us">${usName(match)}</span><i>–</i><span class="them">${oppName(match)}</span></div>
    <div class="rp-meta">
      <div>${sub}</div>
      <div class="rp-result ${tone}"><b class="num">${scoreText(sc.us, sc.them)}</b>${setChips(match)}</div>
    </div>
  </header>`;

  const notes = html`${(match.notes || '').trim() ? html`<p class="ms-notes-static">${match.notes}</p>` : ''}${setNotesList(ms, match)}`;
  const hasNotes = (match.notes || '').trim() || match.sets.some((s) => (s.notes || '').trim());

  let sheets;
  if (!hasEvents(match)) {
    sheets = html`<article class="rp-sheet">${header}${emptyState(t('ms.empty.title'), t('ms.empty.text'))}${footer()}</article>`;
  } else {
    const rot = rotationsTable(ms, match);
    // Courts span the full width of the page, two to a page: one per set, then the whole match.
    const tracked = match.sets.filter((st) => ms.sets[st.n - 1].tracked); // a set known by its score alone has no balls
    const courts = tracked.map((st) => courtFigure(match, ms.marks.filter((m) => m.set === st.n), { title: t('ms.fig.set', { n: st.n }) }));
    if (tracked.length > 1) courts.push(courtFigure(match, ms.marks, { title: t('ms.fig.match'), cls: 'rp-fig-match' }));
    const courtPages = [];
    for (let i = 0; i < courts.length; i += 2) courtPages.push(courts.slice(i, i + 2));
    sheets = html`
      <article class="rp-sheet">
        ${header}
        <div class="rp-grid">
          ${block(t('ms.bilan'), bilanTable(ms))}
          ${block(t('ms.sources'), pointsBreakdown(ms.counts, match, ms.untracked))}
        </div>
        ${highlightCards(ms.players)}
        ${block(t('ms.runs'), runsCard(ms), 'rp-runs')}
        ${footer()}
      </article>
      <article class="rp-sheet">
        ${block(t('common.players'), playerTable(ms, { interactive: false, compact: true, sort: { key: 'num', dir: 1 } }))}
        ${rot ? block(t('ms.rot.title'), rot) : ''}
        ${footer()}
      </article>
      ${courtPages.map(
        (pair, i) => html`<article class="rp-sheet rp-sheet-courts">
          ${block(t(i ? 'rp.courts.more' : 'rp.courts'), html`${i ? '' : courtKey()}<div class="rp-courts">${pair}</div>`)}
          ${footer()}
        </article>`
      )}
      <article class="rp-sheet">
        ${block(
          t('rp.progress'),
          html`${chartLegend(match)}<div class="rp-charts">${ms.sets.filter((ss) => ss.tracked).map(
            (ss) => html`<div class="rp-chart"><h4>${t('ms.flow.set', { n: ss.n })} · <span class="num">${scoreText(ss.score.us, ss.score.them)}</span></h4>${scoreChart(ss, match, match.sets[ss.n - 1])}</div>`
          )}</div>`
        )}
        ${block(t('ms.remarks'), hasNotes ? notes : html`<p class="muted">${t('rp.notes.none')}</p>`)}
        ${footer()}
      </article>`;
  }

  root.innerHTML = html`<div class="rp-root">
    <div class="rp-toolbar">
      <a class="btn btn-ghost" href="#/match/${match.id}">${icon('back', 20)}${t('rp.back')}</a>
      <p class="rp-help">${t('rp.help')}</p>
      <button class="btn btn-primary" type="button" data-print>${icon('print', 20)}${t('rp.print')}</button>
    </div>
    <div class="rp-scroll">${sheets}</div>
  </div>`;

  const off = on(root, 'click', '[data-print]', () => window.print());
  return () => {
    off();
    document.title = prevTitle;
  };
}
