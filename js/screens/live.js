/* VBCS Stats — live match tracking (the heart of the app).
 *
 * One rally = two or three taps:
 *   1. the action (in our panel or the opponent's panel)
 *   2. the player (skipped when the app already knows the server, or for opponent actions)
 *   3. optionally, where the ball landed: tap the court, or drag from the hitter to the landing point
 * The score, the server and the rotation follow by themselves.
 */
import { store } from '../store.js';
import { t, addStrings } from '../i18n.js';
import { html, on, icon, toast, hideToast, openSheet, confirmDialog } from '../ui.js';
import { TYPES, replay, currentSet, makeEvent, setWinnerByRules, matchScore, playerById, shortName, benchPlayers, sortPlayers, landingPoint, OUR_POINT_TYPES, OUR_ERROR_TYPES } from '../model.js';
import { courtSVG, attachCourtInput } from '../court.js';
import { eventText, playerTag, usName, oppName } from '../fmt.js';

addStrings({
  fr: {
    'live.points': 'Points',
    'live.faults': 'Fautes',
    'live.oppPoints': 'Leurs points',
    'live.oppFaults': 'Leurs fautes',
    'live.inplay': 'En jeu · sans point',
    'live.who': '{action} — qui ?',
    'live.who.server': '{action} — qui a servi ?',
    'live.who.opp_ace': 'Ace adverse — qui était à la réception ?',
    'live.who.opp_block': 'Bloc adverse — qui attaquait ?',
    'live.who.none': 'sinon « {unknown} »',
    'live.where': 'Où le ballon est-il tombé ?',
    'live.where.sub': 'Touchez le terrain · ou glissez du frappeur au point d’impact',
    'live.where.side': 'Dans le camp de {name}',
    'live.where.wrong': 'Ce ballon tombe dans le camp de {name}.',
    'live.placed': 'Placé',
    'live.placed.sub': 'touchez à nouveau le terrain pour corriger',
    'live.sub.for': 'entrée pour {name}',
    'live.sub.by': 'remplacée par {name}',
    'live.sub.back': 'Retour',
    'live.sub.log': 'Changements de ce set',
    'live.sub.line': '{in} pour {out}',
    'live.sub.backNote': 'retour',
    'live.undo': 'Annuler',
    'live.undone': 'Annulé : {what}',
    'live.nothingToUndo': 'Rien à annuler',
    'live.sub': 'Changement',
    'live.sub.out': 'Qui sort ?',
    'live.sub.in': 'Qui entre à la place de {name} ?',
    'live.sub.none': 'Personne sur le banc.',
    'live.sub.needLineup': 'Les changements sont disponibles quand une composition est saisie.',
    'live.to.short': 'TM',
    'live.to.done': 'Temps mort · {name}',
    'live.notes': 'Remarques',
    'live.notes.set': 'Remarques — set {n}',
    'live.notes.ph': 'Vos observations sur ce set…',
    'live.stats': 'Stats',
    'live.more': 'Plus',
    'live.onCourt': 'Sur le terrain',
    'live.net': 'filet',
    'live.serve': 'Service',
    'live.libero': 'Libéro',
    'live.bench': 'Banc',
    'live.roster': 'Effectif',
    'live.setN': 'Set {n}',
    'live.setOver': 'Set {n} terminé · {us} – {them}',
    'live.setOver.confirm': 'Valider le set',
    'live.setOver.undo': 'Annuler le dernier point',
    'live.matchOver': 'Match terminé',
    'live.switch.title': 'Set décisif : changement de côté à {n} points',
    'live.switch.do': 'Changer de côté',
    'live.switch.ignore': 'Ignorer',
    'live.menu.endSet': 'Terminer le set maintenant',
    'live.menu.endSet.hint': 'Score actuel : {us} – {them}',
    'live.menu.switch': 'Changer de côté',
    'live.menu.switch.hint': 'Inverse le terrain et les deux colonnes',
    'live.menu.rot': 'Corriger la rotation',
    'live.menu.rot.back': 'Reculer d’un cran',
    'live.menu.rot.fwd': 'Avancer d’un cran',
    'live.menu.serve': 'Corriger le service',
    'live.menu.serve.hint': 'Qui sert le prochain point ?',
    'live.menu.lineup': 'Modifier la composition de départ',
    'live.menu.quit': 'Quitter le suivi',
    'live.menu.quit.hint': 'Tout est enregistré, vous pourrez reprendre.',
    'live.endSet.title': 'Terminer le set {n} ?',
    'live.endSet.text': 'Le score {us} – {them} sera enregistré.',
    'live.edit.player': 'Joueuse',
    'live.edit.action': 'Action',
    'live.edit.place': 'Placer sur le terrain',
    'live.edit.unplace': 'Retirer du terrain',
    'live.edit.delete': 'Supprimer',
    'live.log.empty': 'Les points s’affichent ici — touchez-en un pour le corriger.',
    'live.saveError': 'Enregistrement impossible : exportez le match par sécurité.',
  },
  en: {
    'live.points': 'Points',
    'live.faults': 'Faults',
    'live.oppPoints': 'Their points',
    'live.oppFaults': 'Their faults',
    'live.inplay': 'In play · no point',
    'live.who': '{action} — who?',
    'live.who.server': '{action} — who served?',
    'live.who.opp_ace': 'Their ace — who was receiving?',
    'live.who.opp_block': 'Their block — who was attacking?',
    'live.who.none': 'or “{unknown}”',
    'live.where': 'Where did the ball land?',
    'live.where.sub': 'Tap the court · or drag from the hitter to the landing spot',
    'live.where.side': 'On {name}’s side',
    'live.where.wrong': 'This ball lands on {name}’s side.',
    'live.placed': 'Placed',
    'live.placed.sub': 'tap the court again to correct',
    'live.sub.for': 'in for {name}',
    'live.sub.by': 'replaced by {name}',
    'live.sub.back': 'Back in',
    'live.sub.log': 'Substitutions this set',
    'live.sub.line': '{in} for {out}',
    'live.sub.backNote': 'back',
    'live.undo': 'Undo',
    'live.undone': 'Undone: {what}',
    'live.nothingToUndo': 'Nothing to undo',
    'live.sub': 'Substitution',
    'live.sub.out': 'Who comes off?',
    'live.sub.in': 'Who replaces {name}?',
    'live.sub.none': 'Nobody on the bench.',
    'live.sub.needLineup': 'Substitutions are available once a lineup is entered.',
    'live.to.short': 'TO',
    'live.to.done': 'Time-out · {name}',
    'live.notes': 'Notes',
    'live.notes.set': 'Notes — set {n}',
    'live.notes.ph': 'Your observations on this set…',
    'live.stats': 'Stats',
    'live.more': 'More',
    'live.onCourt': 'On court',
    'live.net': 'net',
    'live.serve': 'Serve',
    'live.libero': 'Libero',
    'live.bench': 'Bench',
    'live.roster': 'Roster',
    'live.setN': 'Set {n}',
    'live.setOver': 'Set {n} finished · {us} – {them}',
    'live.setOver.confirm': 'Confirm set',
    'live.setOver.undo': 'Undo last point',
    'live.matchOver': 'Match finished',
    'live.switch.title': 'Deciding set: change ends at {n} points',
    'live.switch.do': 'Change ends',
    'live.switch.ignore': 'Ignore',
    'live.menu.endSet': 'End the set now',
    'live.menu.endSet.hint': 'Current score: {us} – {them}',
    'live.menu.switch': 'Change ends',
    'live.menu.switch.hint': 'Flips the court and the two columns',
    'live.menu.rot': 'Fix the rotation',
    'live.menu.rot.back': 'One step back',
    'live.menu.rot.fwd': 'One step forward',
    'live.menu.serve': 'Fix the serve',
    'live.menu.serve.hint': 'Who serves the next point?',
    'live.menu.lineup': 'Edit the starting lineup',
    'live.menu.quit': 'Leave tracking',
    'live.menu.quit.hint': 'Everything is saved; you can resume later.',
    'live.endSet.title': 'End set {n}?',
    'live.endSet.text': 'The score {us} – {them} will be recorded.',
    'live.edit.player': 'Player',
    'live.edit.action': 'Action',
    'live.edit.place': 'Place on the court',
    'live.edit.unplace': 'Remove from the court',
    'live.edit.delete': 'Delete',
    'live.log.empty': 'Points appear here — tap one to correct it.',
    'live.saveError': 'Could not save: export the match to be safe.',
  },
});

/* Buttons of each panel. 'opp_ace' is the same event as our reception fault. */
const ALIAS = { opp_ace: 'rec_err' };
const PANEL = {
  us: { pts: ['ace', 'kill', 'tip', 'block'], err: ['serve_err', 'rec_err', 'att_err', 'direct_err'], extra: ['x_serve', 'x_attack'] },
  them: { pts: ['opp_ace', 'opp_kill', 'opp_tip', 'opp_block'], err: ['opp_serve_err', 'opp_att_err', 'opp_direct_err'], extra: ['x_opp_serve', 'x_opp_attack'] },
};
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

const ARROW = (double) =>
  html`<svg viewBox="0 0 30 16" width="30" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M2 8h25M21 2.500l6 5.500-6 5.500"/>${double ? html`<path d="M14 2.500l6 5.500-6 5.500"/>` : ''}</svg>`;

/** Substitutions allowed per set under the rules; shown as a counter, never enforced. */
const MAX_SUBS = 6;

/** The same symbols as on the court: a filled badge when the action scores. */
const BADGE_SHAPE = { S: 'gl-disc', B: 'gl-square', F: 'gl-diamond' };
function glyph(key) {
  const type = ALIAS[key] || key;
  const def = TYPES[type];
  if (def.group === 'err' && key !== 'opp_ace') return html`<span class="gl gl-x">✕</span>`;
  if (def.mark === 'arrow') return html`<span class="gl gl-arrow">${ARROW(def.group === 'pts')}</span>`;
  if (def.winner) return html`<span class="gl gl-badge ${BADGE_SHAPE[def.mark] || 'gl-disc'}"><b>${def.mark}</b></span>`;
  return html`<span class="gl">${def.mark}</span>`;
}

export function mount(root, ctx) {
  const [id] = ctx.params;
  const match = store.getMatch(id);
  if (!match) {
    ctx.navigate('/', { replace: true });
    return;
  }
  const set = currentSet(match);
  if (!set) {
    ctx.navigate(match.done ? `/match/${id}` : `/match/${id}/lineup`, { replace: true });
    return;
  }

  let st = replay(set);
  const ui = {
    pending: null, // { key, type } waiting for a player
    placing: null, // event id waiting for a spot on the court
    adjust: null, // event id just placed: for a few seconds, a new tap moves it
    lastId: null,
    ignoreSetEnd: false,
    ignoreSwitch: false,
  };

  root.innerHTML = html`
    <div class="lv-root">
      <header class="lv-top" id="lv-top"></header>
      <div class="lv-main">
        <section class="lv-panel lv-panel-us" id="lv-us"></section>
        <section class="lv-center">
          <div class="lv-court" id="lv-court"></div>
          <div class="lv-status" id="lv-status"></div>
          <div class="lv-players" id="lv-players"></div>
        </section>
        <section class="lv-panel lv-panel-them" id="lv-them"></section>
      </div>
      <footer class="lv-foot" id="lv-foot"></footer>
    </div>`;
  const $id = (x) => root.querySelector('#' + x);
  const el = { live: root.querySelector('.lv-root'), top: $id('lv-top'), us: $id('lv-us'), them: $id('lv-them'), court: $id('lv-court'), status: $id('lv-status'), players: $id('lv-players'), foot: $id('lv-foot') };

  const names = { us: usName(match), them: oppName(match) };
  const numberOf = (pid) => playerById(match, pid)?.number ?? '';

  function save() {
    store.saveMatch(match).catch((err) => {
      console.error(err);
      toast(t('live.saveError'), { tone: 'bad', ms: 6000 });
    });
  }

  /* ───────────── rendering ───────────── */

  function update(opts = {}) {
    st = replay(set);
    el.live.classList.toggle('side-right', st.side === 'right');
    el.live.classList.toggle('picking', !!ui.pending);
    el.live.classList.toggle('placing', !!ui.placing);
    el.live.classList.toggle('set-over', !!setWinnerByRules(match, set, st));
    renderTop(opts);
    renderPanel('us');
    renderPanel('them');
    renderCourt();
    renderStatus();
    renderPlayers();
    renderFoot();
  }

  function renderTop({ bump = null } = {}) {
    const ms = matchScore(match);
    const order = st.side === 'left' ? ['us', 'them'] : ['them', 'us'];
    const team = (side, pos) => html`
      <div class="sb-team sb-${pos} sb-${side}">
        <span class="sb-name">${names[side]}</span>
        <button class="sb-to" type="button" data-act="timeout" data-side="${side}">
          <span>${t('live.to.short')}</span>
          ${[0, 1].map((i) => html`<i class="${i < st.timeouts[side] ? 'on' : ''}"></i>`)}
          ${st.timeouts[side] > 2 ? html`<b>${st.timeouts[side]}</b>` : ''}
        </button>
      </div>`;
    const num = (side) => html`
      <span class="sb-num sb-${side} ${bump === side ? 'bump' : ''}">
        ${st.serving === side ? html`<span class="sb-ball">${icon('ball', 22)}</span>` : ''}${st[side]}
      </span>`;
    const done = ms.sets.filter((s) => s.finished);
    el.top.innerHTML = html`
      <button class="icon-btn lv-back" type="button" data-act="quit" aria-label="${t('common.back')}">${icon('back', 26)}</button>
      <div class="lv-setinfo">
        <div class="lv-setline"><strong>${t('live.setN', { n: set.n })}</strong><span class="num">${t('common.sets')} ${order.map((s) => ms[s]).join(' – ')}</span></div>
        <div class="lv-prev num">${done.map((s) => html`<span class="${s.us > s.them ? 'won' : 'lost'}">${order.map((o) => s[o]).join(':')}</span>`)}</div>
      </div>
      <div class="sb">
        ${team(order[0], 'l')}
        <div class="sb-score num">${num(order[0])}<span class="sb-colon">:</span>${num(order[1])}</div>
        ${team(order[1], 'r')}
      </div>
      <div class="lv-tools">
        <button class="btn btn-white lv-undo" type="button" data-act="undo" ${set.events.length ? '' : 'disabled'}>${icon('undo', 20)}<span>${t('live.undo')}</span></button>
        <button class="icon-btn" type="button" data-act="notes" aria-label="${t('live.notes')}">${icon('note', 24)}${set.notes ? html`<i class="dot"></i>` : ''}</button>
        <button class="icon-btn" type="button" data-act="stats" aria-label="${t('live.stats')}">${icon('chart', 24)}</button>
        <button class="icon-btn" type="button" data-act="menu" aria-label="${t('live.more')}">${icon('dots', 24)}</button>
      </div>`;
  }

  function counts() {
    const c = {};
    for (const ev of set.events) c[ev.type] = (c[ev.type] || 0) + 1;
    return c;
  }

  function actionButton(key, c, size) {
    const type = ALIAS[key] || key;
    const def = TYPES[type];
    const tone = def.winner === 'us' ? 'good' : def.winner === 'them' ? 'bad' : 'extra';
    const active = ui.pending?.key === key;
    const n = c[type] || 0;
    return html`<button class="act act-${tone} act-${size} ${active ? 'active' : ''}" type="button" data-act="action" data-key="${key}">
      ${glyph(key)}<span class="act-label">${t('short.' + key)}</span>${n ? html`<span class="act-n num">${n}</span>` : ''}
    </button>`;
  }

  function renderPanel(side) {
    const p = PANEL[side];
    const c = counts();
    const target = side === 'us' ? el.us : el.them;
    target.innerHTML = html`
      <h2 class="lv-panel-title">${names[side]}</h2>
      <div class="lv-sect"><span class="lv-sect-dot ${side === 'us' ? 'good' : 'bad'}"></span>${t(side === 'us' ? 'live.points' : 'live.oppPoints')}</div>
      <div class="act-grid">${p.pts.map((k) => actionButton(k, c, 'big'))}</div>
      <div class="lv-sect"><span class="lv-sect-dot ${side === 'us' ? 'bad' : 'good'}"></span>${t(side === 'us' ? 'live.faults' : 'live.oppFaults')}</div>
      <div class="act-list">${p.err.map((k) => actionButton(k, c, 'row'))}</div>
      <div class="lv-spacer"></div>
      <div class="lv-sect lv-sect-quiet">${t('live.inplay')}</div>
      <div class="act-extras">${p.extra.map((k) => actionButton(k, c, 'small'))}</div>`;
  }

  /** The event the next tap on the court belongs to, if any. */
  const placingEvent = () => set.events.find((e) => e.id === (ui.placing || ui.adjust)) || null;

  function renderCourt() {
    const waiting = ui.placing ? placingEvent() : null;
    el.court.innerHTML = courtSVG({
      flipped: st.side === 'right',
      names,
      marks: set.events,
      numberOf,
      highlightId: ui.placing || ui.adjust || ui.lastId,
      fadeOld: true,
      only: (waiting && TYPES[waiting.type]?.land) || null,
    });
  }

  /** One fixed line under the court: what the app is waiting for, or who serves. */
  function renderStatus() {
    const pending = ui.pending;
    if (pending) {
      const key = pending.key === 'opp_ace' ? 'opp_ace' : pending.type;
      // their ace and their block are charged to one of ours: say which one is meant
      const special = key === 'opp_ace' || key === 'opp_block';
      const ask = special ? 'live.who.' + key : TYPES[pending.type].player === 'server' ? 'live.who.server' : 'live.who';
      el.status.className = 'lv-status lv-status-ask';
      el.status.innerHTML = html`
        <span class="lv-status-gl">${glyph(pending.key)}</span>
        <strong>${t(ask, { action: t('type.' + key) })}</strong>
        ${special ? html`<span class="lv-status-sub">${t('live.who.none', { unknown: t('common.unknown') })}</span>` : ''}
        <span class="grow"></span>
        <button class="btn btn-sm btn-ghost-light" type="button" data-act="cancel-pick">${t('common.cancel')}</button>`;
      return;
    }
    if (ui.placing) {
      const land = TYPES[placingEvent()?.type]?.land;
      el.status.className = 'lv-status lv-status-ask lv-status-place';
      el.status.innerHTML = html`
        <span class="lv-status-gl">${icon('pin', 22)}</span>
        <strong>${t('live.where')}</strong><span class="lv-status-sub">${land ? t('live.where.side', { name: names[land] }) : t('live.where.sub')}</span>
        <span class="grow"></span>
        <button class="btn btn-sm btn-ghost-light" type="button" data-act="skip-place">${t('common.skip')}</button>`;
      return;
    }
    if (ui.adjust) {
      el.status.className = 'lv-status lv-status-placed';
      el.status.innerHTML = html`
        <span class="lv-status-ok">${icon('check', 18)}</span>
        <span><strong>${t('live.placed')}</strong> · ${t('live.placed.sub')}</span>
        <span class="grow"></span>
        <span class="lv-status-score num">${t('live.setN', { n: set.n })} · ${st.us} – ${st.them}</span>`;
      return;
    }
    const server = st.serving === 'us' ? (st.lineup ? playerTag(playerById(match, st.lineup[0])) : names.us) : names.them;
    el.status.className = 'lv-status';
    el.status.innerHTML = html`
      <span class="lv-status-ball lv-status-${st.serving}">${icon('ball', 20)}</span>
      <span>${t('live.serve')} : <strong>${server}</strong></span>
      <span class="grow"></span>
      <span class="lv-status-score num">${t('live.setN', { n: set.n })} · ${st.us} – ${st.them}</span>`;
  }

  function playerTally() {
    const tally = new Map();
    for (const ev of set.events) {
      if (!ev.playerId) continue;
      const x = tally.get(ev.playerId) || { plus: 0, minus: 0 };
      if (OUR_POINT_TYPES.includes(ev.type)) x.plus++;
      else if (OUR_ERROR_TYPES.includes(ev.type) || ev.type === 'opp_block') x.minus++;
      tally.set(ev.playerId, x);
    }
    return tally;
  }

  function chip(p, { slot = null, cls = '', tally }) {
    if (!p) return html`<div class="pl pl-empty"></div>`;
    const serving = slot === 0 && st.serving === 'us';
    const x = tally.get(p.id);
    const link = st.links.get(p.id); // an open substitution: who she came in for / who replaced her
    const other = link ? playerById(match, link.with) : null;
    return html`<button class="pl ${cls} ${serving ? 'pl-serving' : ''} ${link ? 'pl-linked' : ''}" type="button" data-act="player" data-player="${p.id}">
      ${other ? html`<span class="pl-link num" title="${t(link.state === 'in' ? 'live.sub.for' : 'live.sub.by', { name: playerTag(other) })}">${icon('swap', 12)}${other.number !== '' ? other.number : shortName(other)}</span>` : ''}
      ${slot != null ? html`<span class="pl-slot">${ROMAN[slot]}</span>` : ''}
      ${serving ? html`<span class="pl-ball">${icon('ball', 18)}</span>` : ''}
      <span class="pl-num num">${p.number !== '' ? p.number : '–'}</span>
      <span class="pl-name">${shortName(p)}</span>
      ${x ? html`<span class="pl-tally num">${x.plus ? html`<b class="pos">+${x.plus}</b>` : ''}${x.minus ? html`<b class="neg">−${x.minus}</b>` : ''}</span>` : ''}
    </button>`;
  }

  function renderPlayers() {
    const tally = playerTally();
    const P = (pid) => playerById(match, pid);
    const unknown = html`<button class="pl pl-small pl-unknown" type="button" data-act="player" data-player="">${t('common.unknown')}</button>`;
    if (st.lineup) {
      const L = st.lineup;
      const bench = benchPlayers(match, set, st);
      el.players.innerHTML = html`
        <div class="lv-oncourt">
          <div class="lv-players-label"><span>${t('live.onCourt')}</span><span class="lv-netline">${t('live.net')}</span></div>
          <div class="pl-rot">${[3, 2, 1, 4, 5, 0].map((i) => chip(P(L[i]), { slot: i, tally }))}</div>
        </div>
        <div class="lv-side">
          <div class="lv-players-label">
            <span>${t('live.bench')}</span>
            <button class="btn btn-sm btn-white lv-subbtn" type="button" data-act="sub">${icon('swap', 18)}<span>${t('live.sub')}</span>${st.subs ? html`<span class="badge num">${st.subs}/${MAX_SUBS}</span>` : ''}</button>
          </div>
          <div class="pl-wrap">
            ${(set.liberos || []).map((pid) => chip(P(pid), { cls: 'pl-small pl-libero', tally }))}
            ${bench.map((p) => chip(p, { cls: 'pl-small pl-bench', tally }))}
            ${unknown}
          </div>
        </div>`;
    } else {
      const all = sortPlayers(match.team.players.filter((p) => p.active !== false));
      el.players.innerHTML = html`
        <div class="lv-allplayers">
          <div class="lv-players-label"><span>${t('live.roster')}</span></div>
          <div class="pl-wrap pl-wrap-all">${all.map((p) => chip(p, { cls: 'pl-small', tally }))}${unknown}</div>
        </div>`;
    }
  }

  function renderFoot() {
    // 1. set won under the rules → ask to confirm
    const winner = setWinnerByRules(match, set, st);
    if (winner && !ui.ignoreSetEnd) {
      el.foot.className = 'lv-foot lv-foot-banner' + (winner === 'us' ? '' : ' lv-foot-lost');
      el.foot.innerHTML = html`
        <span class="lv-flag">${icon('flag', 24)}</span>
        <strong class="num">${t('live.setOver', { n: set.n, us: st.us, them: st.them })}</strong>
        <span class="grow"></span>
        <button class="btn btn-ghost-light" type="button" data-act="undo">${t('live.setOver.undo')}</button>
        <button class="btn btn-good btn-lg" type="button" data-act="confirm-set">${icon('check', 22)}${t('live.setOver.confirm')}</button>`;
      return;
    }
    // 2. deciding set: change ends when the first team reaches 8 (15-point set) / 13 (25)
    const deciding = set.n >= match.bestOf;
    const half = Math.ceil((deciding ? match.pointsTie : match.pointsSet) / 2);
    const switched = set.events.some((e) => e.type === 'sideswitch');
    if (deciding && !switched && !ui.ignoreSwitch && Math.max(st.us, st.them) === half) {
      el.foot.className = 'lv-foot lv-foot-banner lv-foot-info';
      el.foot.innerHTML = html`
        <span class="lv-flag">${icon('swap', 24)}</span>
        <strong>${t('live.switch.title', { n: half })}</strong>
        <span class="grow"></span>
        <button class="btn btn-ghost-light" type="button" data-act="ignore-switch">${t('live.switch.ignore')}</button>
        <button class="btn btn-primary btn-lg" type="button" data-act="switch">${t('live.switch.do')}</button>`;
      return;
    }
    // 3. the rally log
    const after = new Map(st.points.map((p) => [p.ev.id, p]));
    const items = [...set.events].reverse().slice(0, 40);
    el.foot.className = 'lv-foot';
    el.foot.innerHTML = items.length
      ? html`<div class="lv-log">${items.map((ev) => {
          const def = TYPES[ev.type];
          const p = after.get(ev.id);
          const tone = !def ? 'meta' : def.winner === 'us' ? 'good' : def.winner === 'them' ? 'bad' : 'extra';
          return html`<button class="lg lg-${tone} ${ev.id === ui.lastId ? 'lg-new' : ''}" type="button" data-act="edit" data-ev="${ev.id}">
            ${p ? html`<span class="lg-score num">${p.us}–${p.them}</span>` : ''}
            <span class="lg-text">${eventText(ev, match)}</span>
            ${def?.loc && !ev.to ? '' : def?.loc ? html`<span class="lg-pin">${icon('pin', 14)}</span>` : ''}
          </button>`;
        })}</div>`
      : html`<div class="lv-log-empty">${t('live.log.empty')}</div>`;
  }

  /* ───────────── actions ───────────── */

  function startAction(key) {
    const type = ALIAS[key] || key;
    const def = TYPES[type];
    ui.placing = null;
    stopAdjust();
    if (ui.pending?.key === key) {
      ui.pending = null;
      return update();
    }
    // 25 with two points clear (or 15 in the deciding set): nothing more can be scored
    if (setWinnerByRules(match, set, st)) {
      ui.pending = null;
      update();
      // the banner already says what to do: make it move instead of covering it with a message
      el.foot.classList.remove('nudge');
      void el.foot.offsetWidth; // restart the animation
      el.foot.classList.add('nudge');
      return;
    }
    if (def.player === 'server' && st.lineup && st.serving === 'us') return commit(type, { playerId: st.lineup[0] });
    if (def.player) {
      ui.pending = { key, type };
      return update();
    }
    commit(type, {});
  }

  function commit(type, fields) {
    const ev = makeEvent(type, fields);
    set.events.push(ev);
    stopAdjust();
    ui.pending = null;
    ui.lastId = ev.id;
    ui.placing = TYPES[type].loc ? ev.id : null;
    ui.ignoreSetEnd = false;
    hideToast();
    save();
    update({ bump: TYPES[type].winner });
  }

  function addMeta(type, fields, message) {
    set.events.push(makeEvent(type, fields));
    stopAdjust();
    ui.pending = null;
    ui.placing = null;
    save();
    update();
    if (message) toast(message, { action: t('live.undo'), onAction: undo });
  }

  function undo() {
    const ev = set.events.pop();
    if (!ev) return toast(t('live.nothingToUndo'));
    stopAdjust();
    ui.pending = null;
    ui.placing = null;
    ui.lastId = null;
    ui.ignoreSetEnd = false;
    save();
    update();
    toast(t('live.undone', { what: eventText(ev, match) }));
  }

  /* After a mark is placed, a second tap within a few seconds moves it: the
   * natural way to correct a finger that landed a little off. */
  let adjustTimer = null;
  function startAdjust(evId) {
    clearTimeout(adjustTimer);
    ui.adjust = evId;
    adjustTimer = setTimeout(() => {
      ui.adjust = null;
      renderStatus();
    }, 5000);
  }
  function stopAdjust() {
    clearTimeout(adjustTimer);
    ui.adjust = null;
  }

  function place({ from, to }) {
    const ev = placingEvent();
    if (!ev) {
      ui.placing = null;
      stopAdjust();
      return update();
    }
    const spot = landingPoint(ev.type, to);
    if (!spot) {
      // wrong side of the net for this ball: keep waiting for a valid spot
      return toast(t('live.where.wrong', { name: names[TYPES[ev.type].land] }), { tone: 'bad' });
    }
    ev.to = spot;
    if (from) ev.from = from;
    else delete ev.from;
    ui.placing = null;
    ui.lastId = ev.id;
    startAdjust(ev.id);
    save();
    update();
  }

  function confirmSet() {
    set.finished = true;
    const ms = matchScore(match);
    if (ms.decided) match.done = true;
    save();
    if (ms.decided) {
      toast(t('live.matchOver'), { tone: 'good' });
      ctx.navigate(`/match/${id}`, { replace: true });
    } else {
      ctx.navigate(`/match/${id}/lineup`, { replace: true });
    }
  }

  /* ───────────── sheets ───────────── */

  function openSub() {
    if (!st.lineup) return toast(t('live.sub.needLineup'));
    const bench = benchPlayers(match, set, st);
    let out = null;
    const P = (pid) => playerById(match, pid);
    const note = (p) => {
      const l = st.links.get(p.id);
      return l ? html`<span class="pl-note">${icon('swap', 13)}${t(l.state === 'in' ? 'live.sub.for' : 'live.sub.by', { name: playerTag(P(l.with)) })}</span>` : '';
    };
    const big = (p, back = false) => html`<button class="pl pl-pick ${back ? 'pl-back' : ''}" type="button" data-pick="${p.id}">
      <span class="pl-num num">${p.number !== '' ? p.number : '–'}</span>
      <span class="pl-pickname"><span class="pl-name">${shortName(p)}</span>${back ? html`<span class="pl-note pl-note-back">${icon('undo', 13)}${t('live.sub.back')}</span>` : note(p)}</span></button>`;
    // every change of the set, so the coach knows who goes back for whom
    const log = st.subLog.length
      ? html`<div class="sub-log">
          <div class="sub-log-title"><span>${t('live.sub.log')}</span><span class="num">${st.subLog.length} / ${MAX_SUBS}</span></div>
          <ul>${st.subLog.map(
            (x) => html`<li><span class="sub-log-score num">${x.us}–${x.them}</span><span>${t('live.sub.line', { in: playerTag(P(x.in)), out: playerTag(P(x.out)) })}</span>${x.back ? html`<em>${t('live.sub.backNote')}</em>` : ''}</li>`
          )}</ul>
        </div>`
      : '';
    const sheet = openSheet({ title: t('live.sub'), content: '' });
    const draw = () => {
      sheet.el.querySelector('.sheet-head h2').textContent = out ? t('live.sub.in', { name: playerTag(P(out)) }) : t('live.sub.out');
      let grid;
      if (!out) {
        grid = html`<div class="pick-grid">${sortPlayers(st.lineup.map((pid) => P(pid)).filter(Boolean)).map((p) => big(p))}</div>`;
      } else if (!bench.length) {
        grid = html`<p class="confirm-text">${t('live.sub.none')}</p>`;
      } else {
        // a substitute goes back out for the player she replaced: offer her first
        const mine = st.links.get(out);
        const backId = mine?.state === 'in' ? mine.with : null;
        const ordered = [...bench].sort((a, b) => (b.id === backId) - (a.id === backId));
        grid = html`<div class="pick-grid">${ordered.map((p) => big(p, p.id === backId))}</div>`;
      }
      sheet.body.innerHTML = html`${grid}${log}`;
    };
    draw();
    sheet.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pick]');
      if (!b) return;
      if (!out) {
        out = b.dataset.pick;
        draw();
      } else {
        const inId = b.dataset.pick;
        sheet.close();
        addMeta('sub', { out, in: inId }, eventText({ type: 'sub', out, in: inId }, match));
      }
    });
  }

  function openNotes() {
    const sheet = openSheet({
      title: t('live.notes.set', { n: set.n }),
      content: html`<textarea class="textarea lv-notes" placeholder="${t('live.notes.ph')}">${set.notes || ''}</textarea>
        <div class="sheet-actions"><button class="btn btn-primary" type="button" data-close>${t('common.ok')}</button></div>`,
      onClose: () => {
        const v = sheet.body.querySelector('textarea').value.trim();
        if (v !== (set.notes || '')) {
          set.notes = v;
          save();
          renderTop();
        }
      },
    });
    setTimeout(() => sheet.body.querySelector('textarea')?.focus(), 250);
  }

  function openMenu() {
    const sheet = openSheet({
      title: t('live.setN', { n: set.n }),
      content: html`
        <div class="choice-list">
          <button class="choice" type="button" data-m="endset"><strong>${t('live.menu.endSet')}</strong><span>${t('live.menu.endSet.hint', { us: st.us, them: st.them })}</span></button>
          <button class="choice" type="button" data-m="switch"><strong>${t('live.menu.switch')}</strong><span>${t('live.menu.switch.hint')}</span></button>
          <div class="choice choice-static"><strong>${t('live.menu.serve')}</strong><span>${t('live.menu.serve.hint')}</span>
            <div class="seg"><button type="button" class="${st.serving === 'us' ? 'active' : ''}" data-m="serve-us">${names.us}</button><button type="button" class="${st.serving === 'them' ? 'active' : ''}" data-m="serve-them">${names.them}</button></div>
          </div>
          ${st.lineup
            ? html`<div class="choice choice-static"><strong>${t('live.menu.rot')}</strong>
                <div class="row"><button class="btn btn-sm btn-ghost" type="button" data-m="rot-back">${icon('back', 18)}${t('live.menu.rot.back')}</button>
                <button class="btn btn-sm btn-ghost" type="button" data-m="rot-fwd">${t('live.menu.rot.fwd')}${icon('forward', 18)}</button></div></div>`
            : ''}
          <button class="choice" type="button" data-m="lineup"><strong>${t('live.menu.lineup')}</strong></button>
          <button class="choice" type="button" data-m="quit"><strong>${t('live.menu.quit')}</strong><span>${t('live.menu.quit.hint')}</span></button>
        </div>`,
    });
    sheet.body.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      const m = b.dataset.m;
      sheet.close();
      if (m === 'endset') {
        const ok = await confirmDialog({ title: t('live.endSet.title', { n: set.n }), text: t('live.endSet.text', { us: st.us, them: st.them }), ok: t('live.setOver.confirm'), cancel: t('common.cancel') });
        if (ok) confirmSet();
      } else if (m === 'switch') addMeta('sideswitch', {}, t('meta.sideswitch'));
      else if (m === 'serve-us' || m === 'serve-them') {
        const side = m === 'serve-us' ? 'us' : 'them';
        if (side !== st.serving) addMeta('servefix', { side }, t('meta.servefix'));
      } else if (m === 'rot-back') addMeta('rotfix', { dir: -1 }, t('meta.rotfix'));
      else if (m === 'rot-fwd') addMeta('rotfix', { dir: 1 }, t('meta.rotfix'));
      else if (m === 'lineup') ctx.navigate(`/match/${id}/lineup`);
      else if (m === 'quit') ctx.navigate(`/match/${id}`);
    });
  }

  function openEdit(evId) {
    const ev = set.events.find((e) => e.id === evId);
    if (!ev) return;
    const def = TYPES[ev.type];
    const groups = [
      [names.us + ' · ' + t('live.points'), PANEL.us.pts],
      [names.us + ' · ' + t('live.faults'), PANEL.us.err],
      [names.them + ' · ' + t('live.points'), ['opp_kill', 'opp_tip', 'opp_block']],
      [names.them + ' · ' + t('live.faults'), PANEL.them.err],
      [t('live.inplay'), [...PANEL.us.extra, ...PANEL.them.extra]],
    ];
    const players = sortPlayers(match.team.players.filter((p) => p.active !== false || p.id === ev.playerId));
    const sheet = openSheet({
      title: eventText(ev, match),
      wide: true,
      content: def
        ? html`
            <div class="edit-grid">
              <label class="field"><span>${t('live.edit.action')}</span>
                <select class="select" data-e="type">
                  ${groups.map(([label, keys]) => html`<optgroup label="${label}">${keys.map((k) => html`<option value="${k}" ${k === ev.type ? 'selected' : ''}>${t('type.' + k)}</option>`)}</optgroup>`)}
                </select>
              </label>
              ${def.player
                ? html`<div class="field"><span>${t('live.edit.player')}</span>
                    <div class="pl-wrap">
                      ${players.map((p) => html`<button class="pl pl-small ${p.id === ev.playerId ? 'pl-selected' : ''}" type="button" data-e="player" data-player="${p.id}"><span class="pl-num num">${p.number}</span><span class="pl-name">${shortName(p)}</span></button>`)}
                      <button class="pl pl-small pl-unknown ${!ev.playerId ? 'pl-selected' : ''}" type="button" data-e="player" data-player="">${t('common.unknown')}</button>
                    </div></div>`
                : ''}
            </div>
            <div class="sheet-actions sheet-actions-spread">
              <button class="btn btn-danger-soft" type="button" data-e="delete">${icon('trash', 20)}${t('live.edit.delete')}</button>
              <span class="grow"></span>
              ${def.loc && ev.to ? html`<button class="btn btn-ghost" type="button" data-e="unplace">${t('live.edit.unplace')}</button>` : ''}
              ${def.loc ? html`<button class="btn btn-soft" type="button" data-e="place">${icon('pin', 20)}${t('live.edit.place')}</button>` : ''}
              <button class="btn btn-primary" type="button" data-close>${t('common.ok')}</button>
            </div>`
        : html`<div class="sheet-actions sheet-actions-spread">
            <button class="btn btn-danger-soft" type="button" data-e="delete">${icon('trash', 20)}${t('live.edit.delete')}</button>
            <span class="grow"></span><button class="btn btn-primary" type="button" data-close>${t('common.ok')}</button></div>`,
    });
    const changed = () => {
      stopAdjust();
      save();
      update();
    };
    sheet.body.addEventListener('change', (e) => {
      if (e.target.dataset.e !== 'type') return;
      const next = e.target.value;
      ev.type = next;
      if (!TYPES[next].player) delete ev.playerId;
      if (!TYPES[next].loc) {
        delete ev.to;
        delete ev.from;
      }
      changed();
      sheet.close();
      openEdit(ev.id);
    });
    sheet.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-e]');
      if (!b || b.tagName === 'SELECT') return;
      const a = b.dataset.e;
      if (a === 'player') {
        ev.playerId = b.dataset.player || null;
        changed();
        sheet.body.querySelectorAll('[data-e="player"]').forEach((x) => x.classList.toggle('pl-selected', x === b));
        sheet.el.querySelector('.sheet-head h2').textContent = eventText(ev, match);
      } else if (a === 'delete') {
        set.events.splice(set.events.indexOf(ev), 1);
        if (ui.lastId === ev.id) ui.lastId = null;
        ui.placing = null;
        ui.ignoreSetEnd = false;
        changed();
        sheet.close();
        toast(t('live.undone', { what: eventText(ev, match) }));
      } else if (a === 'unplace') {
        delete ev.to;
        delete ev.from;
        changed();
        sheet.close();
      } else if (a === 'place') {
        stopAdjust();
        ui.pending = null;
        ui.placing = ev.id;
        sheet.close();
        update();
      }
    });
  }

  /* ───────────── wiring ───────────── */

  const offClick = on(root, 'click', '[data-act]', (e, b) => {
    switch (b.dataset.act) {
      case 'action':
        return startAction(b.dataset.key);
      case 'player':
        if (ui.pending) commit(ui.pending.type, { playerId: b.dataset.player || null });
        return;
      case 'cancel-pick':
        ui.pending = null;
        return update();
      case 'skip-place':
        ui.placing = null;
        stopAdjust();
        return update();
      case 'undo':
        return undo();
      case 'timeout':
        return addMeta('timeout', { side: b.dataset.side }, t('live.to.done', { name: names[b.dataset.side] }));
      case 'sub':
        return openSub();
      case 'notes':
        return openNotes();
      case 'stats':
        return ctx.navigate(`/match/${id}`);
      case 'menu':
        return openMenu();
      case 'quit':
        return ctx.navigate(`/match/${id}`);
      case 'edit':
        return openEdit(b.dataset.ev);
      case 'confirm-set':
        return confirmSet();
      case 'switch':
        return addMeta('sideswitch', {}, t('meta.sideswitch'));
      case 'ignore-switch':
        ui.ignoreSwitch = true;
        return update();
    }
  });

  const offCourt = attachCourtInput(el.court, {
    isActive: () => !!(ui.placing || ui.adjust),
    isFlipped: () => st.side === 'right',
    isAllowed: (p) => {
      const ev = placingEvent();
      return !ev || !!landingPoint(ev.type, p);
    },
    onPlace: place,
  });

  // keep the screen awake during a match (supported on recent iPadOS)
  let wakeLock = null;
  const keepAwake = async () => {
    try {
      if (document.visibilityState === 'visible' && navigator.wakeLock) wakeLock = await navigator.wakeLock.request('screen');
    } catch {
      /* not available: the coach can still disable auto-lock in iPad settings */
    }
  };
  document.addEventListener('visibilitychange', keepAwake);
  keepAwake();

  update();

  return () => {
    offClick();
    offCourt();
    stopAdjust();
    document.removeEventListener('visibilitychange', keepAwake);
    try {
      wakeLock?.release();
    } catch {
      /* ignore */
    }
    hideToast();
  };
}
