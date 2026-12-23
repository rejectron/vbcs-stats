/* VBCS Stats — typing in scores by hand.
 *
 * openFinishSet    ends the set being tracked with the score on the scoreboard
 * openMatchScores  every set of the match on one sheet: complete a match that could not be
 *                  followed to the end, correct a score, leave a set out of the statistics
 *
 * What was tracked stays in the statistics; the points typed in here only count in the score.
 */
import { t, addStrings } from '../i18n.js';
import { html, icon, openSheet } from '../ui.js';
import { replay, newSet, nextSetDefaults, setFinalScore, finalScoreProblem, matchScore, setTarget } from '../model.js';
import { usName, oppName } from '../fmt.js';

addStrings({
  fr: {
    'sc.set.title': 'Terminer le set {n}',
    'sc.set.text': 'Entrez le score du tableau. Les points que vous n’avez pas suivis comptent dans le score, pas dans les statistiques.',
    'sc.set.ok': 'Terminer le set',
    'sc.set.match': 'Terminer tout le match…',
    'sc.match.title': 'Scores du match',
    'sc.match.text': 'Entrez le score de chaque set. Ce que vous avez suivi reste dans les statistiques ; les autres points ne comptent que dans le score.',
    'sc.match.finish': 'Terminer le match',
    'sc.match.save': 'Enregistrer',
    'sc.tracked': '{n} points suivis',
    'sc.current': 'en cours',
    'sc.untracked': 'non suivi',
    'sc.count': 'Dans les stats',
    'sc.p.tie': 'Il faut un vainqueur.',
    'sc.p.short': 'Set arrêté avant {n} points.',
    'sc.p.gap': 'Moins de deux points d’écart.',
    'sc.p.over': 'Score inhabituel : vérifiez.',
    'sc.p.half': 'Il manque un score.',
    'sc.minus': 'Un point de moins pour {name}',
    'sc.plus': 'Un point de plus pour {name}',
    'sc.field': 'Set {n}, points de {name}',
  },
  en: {
    'sc.set.title': 'Finish set {n}',
    'sc.set.text': 'Enter the score on the scoreboard. Points you did not track count in the score, not in the statistics.',
    'sc.set.ok': 'Finish the set',
    'sc.set.match': 'Finish the whole match…',
    'sc.match.title': 'Match scores',
    'sc.match.text': 'Enter the score of each set. What you tracked stays in the statistics; the other points only count in the score.',
    'sc.match.finish': 'Finish the match',
    'sc.match.save': 'Save',
    'sc.tracked': '{n} points tracked',
    'sc.current': 'in progress',
    'sc.untracked': 'not tracked',
    'sc.count': 'In the stats',
    'sc.p.tie': 'There must be a winner.',
    'sc.p.short': 'Set stopped before {n} points.',
    'sc.p.gap': 'Less than two points clear.',
    'sc.p.over': 'Unusual score: please check.',
    'sc.p.half': 'One score is missing.',
    'sc.minus': 'One point less for {name}',
    'sc.plus': 'One point more for {name}',
    'sc.field': 'Set {n}, points of {name}',
  },
});

const MAX = 99;
const problemText = (match, n, p) => (p ? t('sc.p.' + p, { n: setTarget(match, n) }) : '');
/** '' stays '' (nothing typed yet), anything else becomes 0…99. */
const clean = (v) => {
  const d = String(v).replace(/\D/g, '').slice(0, 2);
  return d === '' ? '' : Math.min(MAX, Number(d));
};
/** Rallies logged in the set, whether or not they count in the statistics. */
const logged = (set) => replay(set).points.filter((p) => !p.untracked).length;

/**
 * Sheet to end the set being tracked. onDone() runs once its score is stored and the set
 * is ready to be confirmed; onMatch() when the coach prefers to finish the whole match.
 */
export function openFinishSet(match, set, { onDone, onMatch }) {
  const st = replay(set);
  const score = { us: st.us, them: st.them };
  const names = { us: usName(match), them: oppName(match) };
  const order = st.side === 'right' ? ['them', 'us'] : ['us', 'them']; // same sides as the scoreboard
  const sheet = openSheet({
    title: t('sc.set.title', { n: set.n }),
    cls: 'sheet-score',
    content: html`
      <p class="confirm-text">${t('sc.set.text')}</p>
      <div class="sc-duo">${order.map(
        (side) => html`<div class="sc-side sc-${side}">
          <span class="sc-name">${names[side]}</span>
          <div class="sc-step">
            <button type="button" data-step="-1" data-side="${side}" aria-label="${t('sc.minus', { name: names[side] })}">−</button>
            <input class="num" data-side="${side}" inputmode="numeric" autocomplete="off" maxlength="2" value="${score[side]}" aria-label="${names[side]}">
            <button type="button" data-step="1" data-side="${side}" aria-label="${t('sc.plus', { name: names[side] })}">+</button>
          </div>
        </div>`
      )}</div>
      <p class="sc-note" role="status"></p>
      <div class="sheet-actions sheet-actions-spread">
        <button class="btn btn-ghost" type="button" data-match>${t('sc.set.match')}</button>
        <span class="grow"></span>
        <button class="btn btn-primary btn-lg" type="button" data-ok>${icon('check', 20)}${t('sc.set.ok')}</button>
      </div>`,
  });
  const $ = (q) => sheet.body.querySelector(q);
  const check = () => {
    const half = score.us === '' || score.them === '';
    const p = half ? 'half' : finalScoreProblem(match, set.n, score.us, score.them);
    $('.sc-note').textContent = problemText(match, set.n, p);
    $('[data-ok]').disabled = p === 'tie' || p === 'half'; // the rest is unusual, but it happens
  };
  sheet.body.addEventListener('input', (e) => {
    const i = e.target.closest('input[data-side]');
    if (!i) return;
    score[i.dataset.side] = clean(i.value);
    i.value = score[i.dataset.side];
    check();
  });
  sheet.body.addEventListener('focusin', (e) => e.target.matches('input[data-side]') && e.target.select());
  sheet.body.addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]');
    if (step) {
      const side = step.dataset.side;
      score[side] = Math.max(0, Math.min(MAX, Number(score[side] || 0) + Number(step.dataset.step)));
      $(`input[data-side="${side}"]`).value = score[side];
      check();
    } else if (e.target.closest('[data-match]')) {
      sheet.close();
      onMatch();
    } else if (e.target.closest('[data-ok]')) {
      sheet.close();
      setFinalScore(set, score.us, score.them);
      onDone();
    }
  });
  check();
}

/**
 * Writes the scores typed for a match. rows: [{ n, us, them, counted }] in order, one per
 * set, '' when nothing was typed. Sets are added when needed; an empty last set that was
 * never played is taken away. finish = true ends the match even if nobody has won it yet.
 */
export function applyScores(match, rows, { finish = false } = {}) {
  for (const r of rows) {
    let set = match.sets[r.n - 1];
    const blank = r.us === '' || r.them === '' || r.us === r.them;
    if (blank) {
      // nothing to record: an empty set that was only opened goes away, a tracked one stays
      if (set && finish && !set.finished && !logged(set) && r.n === match.sets.length && !set.notes) match.sets.pop();
      continue;
    }
    if (!set) {
      set = newSet(match, nextSetDefaults(match));
      set.lineup = null; // nobody knows who played it
      set.liberos = [];
      match.sets.push(set);
    }
    if (r.counted !== undefined) {
      if (r.counted) delete set.scoreOnly;
      else set.scoreOnly = true;
    }
    const st = replay(set);
    const same = st.us === r.us && st.them === r.them;
    if (!same) setFinalScore(set, r.us, r.them);
    // the set in progress stays open unless its score was typed in or something came after it
    if (finish || !same || rows.some((x) => x.n > r.n && x.us !== '' && x.them !== '')) set.finished = true;
  }
  const decided = matchScore(match).decided;
  if (finish || decided) match.done = true;
  return match;
}

/**
 * All the sets on one sheet.
 *   finish  ends the match with these scores, even if nobody has won it yet
 *   next    lets the score of the following sets be typed in without ending the match
 *           (a set nobody could track; the next one can be tracked again)
 * With neither, the existing scores are only corrected, and the set being tracked is left
 * alone: the scoreboard has + and − for that. onDone() runs after the match was updated.
 */
export function openMatchScores(match, { onDone, finish = false, next = false } = {}) {
  const more = finish || next; // sets can be added
  const names = { us: usName(match), them: oppName(match) };
  const sides = ['us', 'them'];
  const rows = Array.from({ length: match.bestOf }, (_, i) => {
    const set = match.sets[i];
    if (!set) return { n: i + 1, us: '', them: '', tracked: 0 };
    const st = replay(set);
    const empty = !st.us && !st.them;
    return { n: i + 1, us: empty ? '' : st.us, them: empty ? '' : st.them, tracked: logged(set), current: !set.finished, counted: !set.scoreOnly };
  });
  const need = Math.ceil(match.bestOf / 2);
  const filled = (r) => r.us !== '' && r.them !== '';
  /** Sets worth showing: those that exist, and the next one while nobody has won. */
  const shown = () => {
    if (!more && !match.done) return rows.filter((r) => match.sets[r.n - 1]);
    const won = { us: 0, them: 0 };
    let k = 0;
    for (const r of rows) {
      if (match.sets[r.n - 1]) k = r.n;
      if (won.us >= need || won.them >= need) continue;
      k = Math.max(k, r.n);
      if (!filled(r)) break;
      if (r.us !== r.them) won[r.us > r.them ? 'us' : 'them']++;
    }
    return rows.slice(0, k);
  };
  const sheet = openSheet({
    title: t('sc.match.title'),
    cls: 'sheet-score',
    content: html`
      <p class="confirm-text">${t('sc.match.text')}</p>
      <div class="sc-table">
        <div class="sc-row sc-head"><span></span><span class="sc-us">${names.us}</span><i></i><span class="sc-them">${names.them}</span><span></span></div>
        ${rows.map(
          (r) => html`<div class="sc-row" data-row="${r.n}">
            <b>${t('common.set')} ${r.n}</b>
            ${sides.map(
              (side, i) => html`${i ? html`<i>–</i>` : ''}<input class="num" data-n="${r.n}" data-side="${side}" inputmode="numeric" autocomplete="off" maxlength="2" value="${r[side]}" ${r.current && !more ? 'disabled' : ''} aria-label="${t('sc.field', { n: r.n, name: names[side] })}">`
            )}
            <span class="sc-info">
              ${r.tracked
                ? html`<label class="sc-count"><input type="checkbox" data-count="${r.n}" ${r.counted ? 'checked' : ''}><span>${t('sc.count')}</span></label><small>${t('sc.tracked', { n: r.tracked })}${r.current ? ' · ' + t('sc.current') : ''}</small>`
                : html`<small>${t('sc.untracked')}</small>`}
              <em class="sc-warn" role="status"></em>
            </span>
          </div>`
        )}
      </div>
      <div class="sheet-actions sheet-actions-spread">
        <button class="btn btn-ghost" type="button" data-close>${t('common.cancel')}</button>
        <span class="grow"></span>
        <button class="btn btn-primary btn-lg" type="button" data-ok>${icon('check', 20)}${t(finish ? 'sc.match.finish' : 'sc.match.save')}</button>
      </div>`,
  });
  const check = () => {
    const vis = shown();
    let bad = false;
    for (const r of rows) {
      const row = sheet.body.querySelector(`[data-row="${r.n}"]`);
      row.hidden = !vis.includes(r);
      if (row.hidden) continue;
      const half = (r.us === '') !== (r.them === '');
      const p = r.current && !more ? null : half ? 'half' : filled(r) ? finalScoreProblem(match, r.n, r.us, r.them) : null;
      row.querySelector('.sc-warn').textContent = problemText(match, r.n, p);
      if (p === 'half' || p === 'tie') bad = true;
    }
    sheet.body.querySelector('[data-ok]').disabled = bad || !vis.some(filled);
  };
  sheet.body.addEventListener('input', (e) => {
    const i = e.target.closest('input[data-n]');
    if (!i) return;
    const r = rows[Number(i.dataset.n) - 1];
    r[i.dataset.side] = clean(i.value);
    i.value = r[i.dataset.side];
    check();
  });
  sheet.body.addEventListener('focusin', (e) => e.target.matches('input[data-n]') && e.target.select());
  sheet.body.addEventListener('change', (e) => {
    const c = e.target.closest('input[data-count]');
    if (c) rows[Number(c.dataset.count) - 1].counted = c.checked;
  });
  sheet.body.addEventListener('click', (e) => {
    if (!e.target.closest('[data-ok]')) return;
    sheet.close();
    applyScores(match, shown(), { finish });
    onDone();
  });
  check();
}
