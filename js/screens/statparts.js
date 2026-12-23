/* VBCS Stats — render helpers shared by the match statistics screen and the
 * printable report. Everything here is pure: data in, html`` out (no DOM, no
 * storage), so it can be exercised in Node. Classes are prefixed `ms-` and
 * styled by css/stats.css (which is loaded on every page, report included).
 */
import { html, raw, icon, pct, signed } from '../ui.js';
import { t, tn, addStrings } from '../i18n.js';
import { TYPES, OUR_POINT_TYPES, OUR_ERROR_TYPES, OPP_ERROR_TYPES, playerById, replay } from '../model.js';
import { matchStats, highlights, summarize, zeroCounts } from '../stats.js';
import { courtSVG, zoneOf, markSVG } from '../court.js';
import { playerTag, eventText, usName, oppName } from '../fmt.js';

addStrings({
  fr: {
    'ms.tab.summary': 'Résumé',
    'ms.tab.players': 'Joueuses',
    'ms.tab.court': 'Terrain',
    'ms.tab.flow': 'Déroulement',
    'ms.tab.rotations': 'Rotations',
    'ms.match': 'Match',
    'ms.bilan': 'Bilan',
    'ms.bilan.ours': 'Nos fautes',
    'ms.bilan.ours.total': 'Total nos fautes',
    'ms.bilan.theirs': 'Fautes adverses',
    'ms.bilan.theirs.total': 'Total points offerts',
    'ms.bilan.score': 'Score',
    'ms.sources': 'D’où viennent les points',
    'ms.bilan.rec': 'Réception',
    'ms.bilan.rec.row': 'Aces adverses reçus',
    'ms.bilan.untracked': 'Points hors statistiques',
    'ms.bilan.totalMatch': 'Total match',
    'ms.untracked': 'Hors statistiques',
    'ms.scoreonly': 'Set non suivi : seul le score est connu.',
    'ms.points': '{n} points',
    'ms.earned': 'Gagnés',
    'ms.offered': 'Offerts',
    'ms.src.us.gift': 'Fautes adverses',
    'ms.src.them.gift': 'Nos fautes',
    'ms.src.them.ace': 'Aces adverses',
    'ms.src.ace': 'Aces',
    'ms.src.kill': 'Attaques',
    'ms.src.tip': 'Feintes',
    'ms.src.block': 'Blocs',
    'ms.src.hint.us': 'Gagnés = points que nous avons faits. Offerts = points donnés par l’adversaire.',
    'ms.src.hint.them': 'Gagnés = points faits par l’adversaire. Offerts = points que nous leur avons donnés.',
    'ms.hl.scorer': 'Meilleure marqueuse',
    'ms.hl.plusMinus': 'Meilleur +/−',
    'ms.hl.server': 'Meilleur service',
    'ms.hl.attacker': 'Meilleure attaquante',
    'ms.hl.blocker': 'Meilleur bloc',
    'ms.hl.unit.pts': '{n} pt|{n} pts',
    'ms.hl.unit.aces': '{n} ace|{n} aces',
    'ms.hl.unit.kills': '{n} pt|{n} pts',
    'ms.hl.note.attacker': 'attaques + feintes',
    'ms.hl.unit.blocks': '{n} bloc|{n} blocs',
    'ms.runs': 'Séries et temps morts',
    'ms.run.us': 'Plus longue série pour nous',
    'ms.run.them': 'Plus longue série adverse',
    'ms.to.us': 'Temps morts pris par nous',
    'ms.to.them': 'Temps morts adverses',
    'ms.remarks': 'Remarques',
    'ms.notes.match': 'Notes du match',
    'ms.notes.placeholder': 'Ce qui a bien marché, ce qu’il faut travailler…',
    'ms.notes.saved': 'Enregistré',
    'ms.notes.none': 'Aucune remarque.',
    'ms.notes.set': 'Notes du set {n}',
    'ms.notes.sets': 'Notes par set',
    'ms.col.name': 'Joueuse',
    'ms.col.sets': 'Sets',
    'ms.col.points': 'Points',
    'ms.col.faults': 'Fautes',
    'ms.col.attack': 'Attaque',
    'ms.col.serve': 'Service',
    'ms.col.total': 'Total',
    'ms.col.ace': 'Ace',
    'ms.col.att': 'Att.',
    'ms.col.tip': 'Feint.',
    'ms.col.block': 'Bloc',
    'ms.col.srv': 'Serv.',
    'ms.col.rec': 'Réc.',
    'ms.col.dir': 'Dir.',
    'ms.col.blocked': 'Contr.',
    'ms.col.def': 'Déf.',
    'ms.col.lost': 'Points subis',
    'ms.col.reception': 'Réception',
    'ms.col.defence': 'Défense',
    'ms.col.stuffed': 'Contrée',
    'ms.inplay': 'Sans point',
    'ms.inplay.x_serve': 'Services',
    'ms.inplay.x_attack': 'Attaques',
    'ms.inplay.x_tip': 'Feintes',
    'ms.inplay.x_free': 'Free balls',
    'ms.inplay.rec': 'Réceptions',
    'ms.inplay.def': 'Défenses',
    'ms.col.pm': '+/−',
    'ms.col.won': 'Gagn.',
    'ms.col.ok': 'Réuss.',
    'ms.col.eff': 'Eff.',
    'ms.srv.sub': '{a} ace · {e} f.',
    'ms.team.row': 'Équipe / ?',
    'ms.total.row': 'Total',
    'ms.players.hint': 'Touchez un titre pour trier, une joueuse pour le détail.',
    'ms.players.pm': '+/− = points − fautes − points subis (ace reçu, attaque ou feinte non défendue, attaque contrée).',
    'ms.players.eff': 'Eff. = (réussies − fautes − contrées) / attaques. Il faut noter les attaques en jeu pour qu’elle soit exacte.',
    'ms.player.detail': 'Détail par set',
    'ms.player.map': 'Où ses balles ont atterri',
    'ms.player.none': 'Aucune balle placée sur le terrain.',
    'ms.court.side.all': 'Tous',
    'ms.court.us': 'Nous',
    'ms.court.them': 'Eux',
    'ms.kind.aces': 'Aces',
    'ms.kind.attacks': 'Attaques',
    'ms.kind.tips': 'Feintes',
    'ms.kind.blocks': 'Blocs',
    'ms.kind.errors': 'Fautes',
    'ms.kind.inplay': 'En jeu',
    'ms.court.allplayers': 'Toute l’équipe',
    'ms.court.shown': 'Balles affichées',
    'ms.court.nomarks': 'Aucune balle à afficher avec ces filtres.',
    'ms.court.zones': 'Où les balles sont tombées',
    'ms.court.ourhalf': 'Notre côté',
    'ms.court.theirhalf': 'Leur côté',
    'ms.court.out': '{n} dehors',
    'ms.court.net': 'filet',
    'ms.key': 'Légende',
    'ms.key.x_serve': 'Service en jeu',
    'ms.key.ace': 'Ace',
    'ms.key.x_attack': 'Attaque en jeu',
    'ms.key.kill': 'Attaque gagnante',
    'ms.key.tip': 'Feinte gagnante',
    'ms.key.x_tip': 'Feinte en jeu',
    'ms.key.x_free': 'Free ball',
    'ms.key.block': 'Bloc',
    'ms.key.serve_err': 'Faute',
    'ms.flow.set': 'Set {n}',
    'ms.flow.rallies': 'Échanges',
    'ms.flow.timeout': 'Temps mort',
    'ms.flow.serving': 'Service : {who}',
    'ms.flow.scored': 'Point pour {who}',
    'ms.flow.none': 'Aucun point dans ce set.',
    'ms.flow.live': 'en cours',
    'ms.rot.title': 'Rotations',
    'ms.rot.p1': 'En position I',
    'ms.rot.setter': 'Passe en P{n}',
    'ms.rot.setterhdr': 'Passeuse',
    'ms.rot.serve': 'À notre service',
    'ms.rot.recv': 'À la réception',
    'ms.rot.break': 'Break',
    'ms.rot.sideout': 'Side-out',
    'ms.rot.diff': 'Bilan',
    'ms.rot.won': 'gagnés',
    'ms.rot.lost': 'perdus',
    'ms.rot.hint': 'Break = points gagnés quand nous servons. Side-out = points gagnés quand nous recevons.',
    'ms.rot.empty.title': 'Pas de rotations',
    'ms.rot.empty.text': 'Saisissez la composition au début du set pour obtenir ces statistiques.',
    'ms.empty.title': 'Pas encore de statistiques',
    'ms.empty.text': 'Les chiffres apparaîtront dès que des points auront été notés.',
    'ms.empty.noset': 'Aucun set n’a encore été joué dans ce match.',
    'ms.fig.match': 'Match entier',
    'ms.fig.set': 'Set {n}',
  },
  en: {
    'ms.tab.summary': 'Summary',
    'ms.tab.players': 'Players',
    'ms.tab.court': 'Court',
    'ms.tab.flow': 'Flow',
    'ms.tab.rotations': 'Rotations',
    'ms.match': 'Match',
    'ms.bilan': 'Tally',
    'ms.bilan.ours': 'Our faults',
    'ms.bilan.ours.total': 'Total our faults',
    'ms.bilan.theirs': 'Opponent faults',
    'ms.bilan.theirs.total': 'Total points offered',
    'ms.bilan.score': 'Score',
    'ms.sources': 'Where the points come from',
    'ms.bilan.rec': 'Reception',
    'ms.bilan.rec.row': 'Their aces taken',
    'ms.bilan.untracked': 'Points not in the statistics',
    'ms.bilan.totalMatch': 'Match total',
    'ms.untracked': 'Not in the statistics',
    'ms.scoreonly': 'Set not tracked: only the score is known.',
    'ms.points': '{n} points',
    'ms.earned': 'Earned',
    'ms.offered': 'Offered',
    'ms.src.us.gift': 'Opponent faults',
    'ms.src.them.gift': 'Our faults',
    'ms.src.them.ace': 'Opponent aces',
    'ms.src.ace': 'Aces',
    'ms.src.kill': 'Attacks',
    'ms.src.tip': 'Tips',
    'ms.src.block': 'Blocks',
    'ms.src.hint.us': 'Earned = points we won. Offered = points the opponent gave us.',
    'ms.src.hint.them': 'Earned = points the opponent won. Offered = points we gave them.',
    'ms.hl.scorer': 'Top scorer',
    'ms.hl.plusMinus': 'Best +/−',
    'ms.hl.server': 'Best server',
    'ms.hl.attacker': 'Best attacker',
    'ms.hl.blocker': 'Best blocker',
    'ms.hl.unit.pts': '{n} pt|{n} pts',
    'ms.hl.unit.aces': '{n} ace|{n} aces',
    'ms.hl.unit.kills': '{n} pt|{n} pts',
    'ms.hl.note.attacker': 'attacks + tips',
    'ms.hl.unit.blocks': '{n} block|{n} blocks',
    'ms.runs': 'Runs and time-outs',
    'ms.run.us': 'Our longest run',
    'ms.run.them': 'Their longest run',
    'ms.to.us': 'Our time-outs',
    'ms.to.them': 'Opponent time-outs',
    'ms.remarks': 'Remarks',
    'ms.notes.match': 'Match notes',
    'ms.notes.placeholder': 'What worked, what to practise…',
    'ms.notes.saved': 'Saved',
    'ms.notes.none': 'No remarks.',
    'ms.notes.set': 'Set {n} notes',
    'ms.notes.sets': 'Notes by set',
    'ms.col.name': 'Player',
    'ms.col.sets': 'Sets',
    'ms.col.points': 'Points',
    'ms.col.faults': 'Faults',
    'ms.col.attack': 'Attack',
    'ms.col.serve': 'Serve',
    'ms.col.total': 'Total',
    'ms.col.ace': 'Ace',
    'ms.col.att': 'Att.',
    'ms.col.tip': 'Tip',
    'ms.col.block': 'Block',
    'ms.col.srv': 'Serve',
    'ms.col.rec': 'Recep.',
    'ms.col.dir': 'Direct',
    'ms.col.blocked': 'Stuffed',
    'ms.col.def': 'Def.',
    'ms.col.lost': 'Points lost on her',
    'ms.col.reception': 'Reception',
    'ms.col.defence': 'Defence',
    'ms.col.stuffed': 'Blocked',
    'ms.inplay': 'No point',
    'ms.inplay.x_serve': 'Serves',
    'ms.inplay.x_attack': 'Attacks',
    'ms.inplay.x_tip': 'Tips',
    'ms.inplay.x_free': 'Free balls',
    'ms.inplay.rec': 'Receptions',
    'ms.inplay.def': 'Digs',
    'ms.col.pm': '+/−',
    'ms.col.won': 'Kills',
    'ms.col.ok': 'Kills',
    'ms.col.eff': 'Eff.',
    'ms.srv.sub': '{a} ace · {e} err.',
    'ms.team.row': 'Team / ?',
    'ms.total.row': 'Total',
    'ms.players.hint': 'Tap a heading to sort, a player for details.',
    'ms.players.pm': '+/− = points − faults − points lost on her (ace taken, attack or tip not dug, attack blocked).',
    'ms.players.eff': 'Eff. = (kills − errors − stuffed) / attacks. Log attacks kept in play for an exact figure.',
    'ms.player.detail': 'Detail by set',
    'ms.player.map': 'Where her balls landed',
    'ms.player.none': 'No ball placed on the court.',
    'ms.court.side.all': 'All',
    'ms.court.us': 'Us',
    'ms.court.them': 'Them',
    'ms.kind.aces': 'Aces',
    'ms.kind.attacks': 'Attacks',
    'ms.kind.tips': 'Tips',
    'ms.kind.blocks': 'Blocks',
    'ms.kind.errors': 'Faults',
    'ms.kind.inplay': 'In play',
    'ms.court.allplayers': 'Whole team',
    'ms.court.shown': 'Balls shown',
    'ms.court.nomarks': 'No ball to show with these filters.',
    'ms.court.zones': 'Where balls landed',
    'ms.court.ourhalf': 'Our side',
    'ms.court.theirhalf': 'Their side',
    'ms.court.out': '{n} out',
    'ms.court.net': 'net',
    'ms.key': 'Key',
    'ms.key.x_serve': 'Serve in play',
    'ms.key.ace': 'Ace',
    'ms.key.x_attack': 'Attack in play',
    'ms.key.kill': 'Kill',
    'ms.key.tip': 'Tip kill',
    'ms.key.x_tip': 'Tip in play',
    'ms.key.x_free': 'Free ball',
    'ms.key.block': 'Block',
    'ms.key.serve_err': 'Fault',
    'ms.flow.set': 'Set {n}',
    'ms.flow.rallies': 'Rallies',
    'ms.flow.timeout': 'Time-out',
    'ms.flow.serving': 'Serving: {who}',
    'ms.flow.scored': 'Point for {who}',
    'ms.flow.none': 'No point in this set.',
    'ms.flow.live': 'in progress',
    'ms.rot.title': 'Rotations',
    'ms.rot.p1': 'In position I',
    'ms.rot.setter': 'Setter in P{n}',
    'ms.rot.setterhdr': 'Setter',
    'ms.rot.serve': 'On our serve',
    'ms.rot.recv': 'On reception',
    'ms.rot.break': 'Break',
    'ms.rot.sideout': 'Side-out',
    'ms.rot.diff': 'Balance',
    'ms.rot.won': 'won',
    'ms.rot.lost': 'lost',
    'ms.rot.hint': 'Break = points won while we serve. Side-out = points won while we receive.',
    'ms.rot.empty.title': 'No rotations',
    'ms.rot.empty.text': 'Enter the lineup at the start of the set to get these statistics.',
    'ms.empty.title': 'No statistics yet',
    'ms.empty.text': 'Figures will appear as soon as points have been logged.',
    'ms.empty.noset': 'No set has been played in this match yet.',
    'ms.fig.match': 'Whole match',
    'ms.fig.set': 'Set {n}',
  },
});

/* ───────────── small helpers ───────────── */

const sum = (c, keys) => keys.reduce((n, k) => n + (c?.[k] || 0), 0);
const sumArr = (a) => (a || []).reduce((n, v) => n + (v || 0), 0);
const dash = '–';
export const scoreText = (a, b) => `${a}${dash}${b}`;
const cell = (n, cls = 'c') => html`<td class="${cls} ${n ? '' : 'zero'}">${n}</td>`;
const jerseyOf = (p) => html`<span class="jersey jersey-us ${p?.pos === 'L' ? 'jersey-libero' : ''}">${p && p.number !== '' ? p.number : '?'}</span>`;

export function emptyState(title, text, ico = 'chart') {
  return html`<div class="empty ms-empty"><div class="empty-art">${icon(ico, 38)}</div><h3>${title}</h3><p>${text}</p></div>`;
}

/** True when the match has at least one event or set (something to show). */
export const hasEvents = (match) => match.sets.some((s) => s.events.length > 0);

/** Per-set score chips: [25–21] coloured by result. */
export function setChips(match) {
  return html`<span class="ms-chips">${match.sets.map((s) => {
    const { us, them } = replay(s);
    const cls = !s.finished ? 'live' : us > them ? 'win' : us < them ? 'loss' : '';
    return html`<span class="ms-chip-set ${cls}" title="${t('ms.flow.set', { n: s.n })}"><small>${s.n}</small>${s.finished ? '' : html`<i>${t('ms.flow.live')}</i>`}<b class="num">${scoreText(us, them)}</b></span>`;
  })}</span>`;
}

/* ───────────── Bilan (the paper sheet) ───────────── */

export function bilanTable(ms, { highlightSet = 0 } = {}) {
  const sets = ms.sets;
  const hl = (i) => (highlightSet && sets[i]?.n === highlightSet ? ' ms-hl' : '');
  // a set known only by its score has no figures: a dash says so, a 0 would be a claim
  const at = (i, n) => (sets[i].finished && !sets[i].tracked ? html`<td class="c zero${hl(i)}">${dash}</td>` : cell(n, 'c' + hl(i)));
  const typeRow = (type, label = '') => {
    const arr = ms.bySet[type] || [];
    // under "Fautes adverses" the paper simply says "Faute de service", "Faute directe"
    return html`<tr><td>${label || t('type.' + type.replace(/^opp_/, ''))}</td>${sets.map((_, i) => at(i, arr[i] || 0))}${cell(sumArr(arr), 'c ms-tot')}</tr>`;
  };
  const totalRow = (label, types, tone) => {
    const per = sets.map((_, i) => types.reduce((n, k) => n + (ms.bySet[k]?.[i] || 0), 0));
    return html`<tr class="sum ${tone}"><td>${label}</td>${sets.map((_, i) => at(i, per[i]))}${cell(sumArr(per), 'c ms-tot')}</tr>`;
  };
  const hasUntracked = sets.some((s) => s.untracked.us || s.untracked.them);
  const all = sets.reduce((a, s) => ({ us: a.us + s.untracked.us, them: a.them + s.untracked.them }), { us: 0, them: 0 });
  const cols = sets.length + 2;
  return html`<div class="table-wrap"><table class="table ms-table ms-bilan">
    <thead><tr><th></th>${sets.map((s, i) => html`<th class="c${hl(i)}">${t('common.set')} ${s.n}</th>`)}<th class="c ms-tot">${t(highlightSet && sets.length > 1 ? 'ms.bilan.totalMatch' : 'common.total')}</th></tr></thead>
    <tbody>
      <tr class="group"><td colspan="${cols}">${t('ms.bilan.ours')}</td></tr>
      ${OUR_ERROR_TYPES.map((k) => typeRow(k))}
      ${totalRow(t('ms.bilan.ours.total'), OUR_ERROR_TYPES, 'ms-sum-bad')}
      <tr class="group"><td colspan="${cols}">${t('ms.bilan.rec')}</td></tr>
      ${typeRow('rec_err', t('ms.bilan.rec.row'))}
      <tr class="group"><td colspan="${cols}">${t('ms.bilan.theirs')}</td></tr>
      ${OPP_ERROR_TYPES.map((k) => typeRow(k))}
      ${totalRow(t('ms.bilan.theirs.total'), OPP_ERROR_TYPES, 'ms-sum-good')}
      ${hasUntracked
        ? html`<tr class="ms-untracked-row"><td>${t('ms.bilan.untracked')}</td>${sets.map((s, i) => html`<td class="c num${hl(i)} ${s.untracked.us || s.untracked.them ? '' : 'zero'}">${untrackedText(s.untracked)}</td>`)}<td class="c num ms-tot">${untrackedText(all)}</td></tr>`
        : ''}
    </tbody>
    <tfoot><tr class="ms-score-row"><td>${t('ms.bilan.score')}</td>${sets.map(
      (s, i) => html`<td class="c num${hl(i)}">${scoreText(s.score.us, s.score.them)}</td>`
    )}<td class="c num ms-tot">${scoreText(ms.setsWon.us, ms.setsWon.them)}</td></tr></tfoot>
  </table></div>`;
}

/** "8–3": points added to each side by hand (with a sign when some were taken away). */
const untrackedText = (u) => (u.us || u.them ? (u.us < 0 || u.them < 0 ? `${signed(u.us)} / ${signed(u.them)}` : scoreText(u.us, u.them)) : dash);

/* ───────────── Where the points come from ───────────── */

function bar(segs) {
  const total = segs.reduce((n, s) => n + s.value, 0);
  if (!total) return html`<div class="ms-bar ms-bar-empty"></div>`;
  return html`<div class="ms-bar" role="img">${segs
    .filter((s) => s.value > 0)
    .map(
      (s) => html`<span class="ms-seg ${s.cls}" style="flex:${s.value} 1 0">${s.value / total >= 0.06 ? html`<b class="num">${s.value}</b>` : ''}</span>`
    )}</div>`;
}

function barBlock(side, name, segs, untracked = 0) {
  const earned = segs.filter((s) => !s.gift && !s.off);
  const gifts = segs.filter((s) => s.gift);
  const eSum = earned.reduce((n, s) => n + s.value, 0);
  const gSum = gifts.reduce((n, s) => n + s.value, 0);
  const total = eSum + gSum + untracked; // = the score
  const legend = (list) =>
    list.map((s) => html`<li><i class="ms-sw ${s.cls}"></i><span>${s.label}</span><b class="num ${s.value ? '' : 'zero'}">${s.value}</b></li>`);
  return html`<div class="ms-src ms-src-${side}">
    <div class="ms-src-head"><strong>${name}</strong><span class="num">${t('ms.points', { n: total })}</span></div>
    ${bar(segs)}
    <div class="ms-src-legend">
      <div><h4>${t('ms.earned')} <b class="num">${eSum}</b></h4><ul>${legend(earned)}</ul></div>
      <div><h4>${t('ms.offered')} <b class="num">${gSum}</b></h4><ul>${legend(gifts)}</ul></div>
    </div>
    ${untracked ? html`<p class="ms-src-off"><i class="ms-sw ms-untracked"></i>${t('ms.untracked')} <b class="num">${untracked > 0 ? untracked : signed(untracked)}</b></p>` : ''}
  </div>`;
}

/** untracked: { us, them } points of the score that no figure explains (see stats.js) */
export function pointsBreakdown(counts, match, untracked = { us: 0, them: 0 }) {
  const s = summarize(counts);
  const c = counts;
  // points of the score that no statistic explains: a grey end to the bar, so it adds up to the score
  const off = (n) => (n > 0 ? [{ value: n, cls: 'ms-untracked', off: true }] : []);
  const us = [
    { label: t('ms.src.ace'), value: c.ace, cls: 'ms-us-1' },
    { label: t('ms.src.kill'), value: c.kill, cls: 'ms-us-2' },
    { label: t('ms.src.tip'), value: c.tip, cls: 'ms-us-3' },
    { label: t('ms.src.block'), value: c.block, cls: 'ms-us-4' },
    { label: t('ms.src.us.gift'), value: s.gifted, cls: 'ms-us-gift', gift: true },
    ...off(untracked.us),
  ];
  const them = [
    { label: t('ms.src.them.ace'), value: c.rec_err, cls: 'ms-them-1' },
    { label: t('ms.src.kill'), value: c.opp_kill, cls: 'ms-them-2' },
    { label: t('ms.src.tip'), value: c.opp_tip, cls: 'ms-them-3' },
    { label: t('ms.src.block'), value: c.opp_block, cls: 'ms-them-4' },
    { label: t('ms.src.them.gift'), value: s.faults, cls: 'ms-them-gift', gift: true },
    ...off(untracked.them),
  ];
  return html`<div class="ms-sources">
    ${barBlock('us', usName(match), us, untracked.us)}
    ${barBlock('them', oppName(match), them, untracked.them)}
    <p class="ms-hint">${t('ms.src.hint.us')}<br>${t('ms.src.hint.them')}</p>
  </div>`;
}

/* ───────────── Highlights, runs ───────────── */

export function highlightCards(players) {
  const h = highlights(players);
  const items = [
    ['scorer', h.scorer, 'ms.hl.unit.pts'],
    ['plusMinus', h.plusMinus, null],
    ['server', h.server, 'ms.hl.unit.aces'],
    ['attacker', h.attacker, 'ms.hl.unit.kills'],
    ['blocker', h.blocker, 'ms.hl.unit.blocks'],
  ].filter(([, v]) => v);
  if (!items.length) return html``;
  return html`<div class="ms-hl-row">${items.map(
    ([key, v, unit]) => html`<div class="ms-hl-card">
      <span class="ms-star">${icon('star', 18)}</span>
      <div class="ms-hl-label">${t('ms.hl.' + key)}</div>
      <div class="ms-hl-who">${jerseyOf(v.player)}<strong>${v.player.name ? v.player.name.trim().split(/\s+/)[0] : playerTag(v.player)}</strong></div>
      <div class="ms-hl-val num">${unit ? tn(unit, v.value) : signed(v.value)}${key === 'attacker' ? html`<small>${t('ms.hl.note.attacker')}</small>` : ''}</div>
    </div>`
  )}</div>`;
}

export function runsCard(ms) {
  const inc = ms.sets.filter((s) => ms.included.includes(s.n));
  const to = inc.reduce((a, s) => ({ us: a.us + s.timeouts.us, them: a.them + s.timeouts.them }), { us: 0, them: 0 });
  const tile = (label, value, tone = '') => html`<div class="ms-tile ${tone}"><b class="num">${value}</b><span>${label}</span></div>`;
  return html`<div class="ms-tiles">
    ${tile(t('ms.run.us'), ms.runs.us, 'us')}${tile(t('ms.run.them'), ms.runs.them, 'them')}
    ${tile(t('ms.to.us'), to.us, 'us')}${tile(t('ms.to.them'), to.them, 'them')}
  </div>`;
}

export function setNotesList(ms, match) {
  const withNotes = match.sets.filter((s) => (s.notes || '').trim() && ms.included.includes(s.n));
  if (!withNotes.length) return html``;
  return html`<div class="ms-setnotes">${withNotes.map(
    (s) => html`<div class="ms-setnote"><h4>${t('ms.notes.set', { n: s.n })}</h4><p>${s.notes}</p></div>`
  )}</div>`;
}

/* ───────────── Player table ───────────── */

/** Same derived figures as stats.js does for a player, from a bare counts object. */
export function derive(counts) {
  const points = sum(counts, OUR_POINT_TYPES);
  const faults = sum(counts, OUR_ERROR_TYPES);
  const reception = counts.rec_err || 0;
  const defence = (counts.opp_kill || 0) + (counts.opp_tip || 0);
  const blocked = counts.opp_block || 0;
  const kills = (counts.kill || 0) + (counts.tip || 0);
  const errors = counts.att_err || 0;
  const inPlay = (counts.x_attack || 0) + (counts.x_tip || 0);
  const total = kills + errors + blocked + inPlay;
  return {
    counts,
    points,
    faults,
    reception,
    defence,
    blocked,
    pm: points - faults - reception - defence - blocked,
    att: { kills, errors, blocked, inPlay, total, eff: total ? (kills - errors - blocked) / total : null },
    srv: { total: (counts.ace || 0) + (counts.serve_err || 0) + (counts.x_serve || 0), aces: counts.ace || 0, errors: counts.serve_err || 0, known: false },
    setsPlayed: 0,
  };
}

function playerColumns(hasInPlay) {
  const n = (key, label, get, extra = {}) => ({ key, label, val: get, cell: (p) => cell(get(p)), ...extra });
  const c = (k) => (p) => p.counts[k] || 0;
  const cols = [
    { key: 'num', label: '#', val: (p) => (p.number === '' || isNaN(parseInt(p.number, 10)) ? 999 : parseInt(p.number, 10)), cell: (p) => html`<td class="ms-c-num">${jerseyOf(p)}</td>`, cls: 'stk-1', first: true },
    { key: 'name', label: t('ms.col.name'), str: true, val: (p) => p.name || '', cell: (p) => html`<td class="ms-c-name"><strong>${p.name || playerTag(p)}</strong>${p.pos ? html`<small>${t('pos.' + p.pos)}</small>` : ''}</td>`, cls: 'stk-2' },
    n('sets', t('ms.col.sets'), (p) => p.setsPlayed),
    { ...n('pts', t('ms.col.total'), (p) => p.points, { group: 'pts' }), cell: (p) => html`<td class="c ms-strong ${p.points ? '' : 'zero'}">${p.points}</td>`, cls: 'ms-gstart' },
    n('ace', t('ms.col.ace'), c('ace'), { group: 'pts' }),
    n('kill', t('ms.col.att'), c('kill'), { group: 'pts' }),
    n('tip', t('ms.col.tip'), c('tip'), { group: 'pts' }),
    n('block', t('ms.col.block'), c('block'), { group: 'pts' }),
    { ...n('flt', t('ms.col.total'), (p) => p.faults, { group: 'err' }), cell: (p) => html`<td class="c ms-strong ${p.faults ? 'neg' : 'zero'}">${p.faults}</td>`, cls: 'ms-gstart' },
    n('serve_err', t('ms.col.srv'), c('serve_err'), { group: 'err' }),
    n('att_err', t('ms.col.att'), c('att_err'), { group: 'err' }),
    n('direct_err', t('ms.col.dir'), c('direct_err'), { group: 'err' }),
    { ...n('rec_err', t('ms.col.rec'), (p) => p.reception, { group: 'lost' }), cls: 'ms-gstart' },
    n('def', t('ms.col.def'), (p) => p.defence, { group: 'lost' }),
    n('blocked', t('ms.col.blocked'), (p) => p.blocked, { group: 'lost' }),
    {
      key: 'pm',
      label: t('ms.col.pm'),
      val: (p) => p.pm,
      cell: (p) => html`<td class="c ${p.pm > 0 ? 'pos' : p.pm < 0 ? 'neg' : 'zero'}">${signed(p.pm)}</td>`,
    },
  ];
  if (hasInPlay) {
    cols.push(
      { key: 'attok', label: t('ms.col.ok'), group: 'att', val: (p) => p.att.kills, cell: (p) => html`<td class="c ${p.att.total ? '' : 'zero'}">${p.att.total ? `${p.att.kills}/${p.att.total}` : dash}</td>`, cls: 'ms-gstart' },
      { key: 'eff', label: t('ms.col.eff'), group: 'att', val: (p) => (p.att.eff == null ? -9 : p.att.eff), cell: (p) => html`<td class="c ${p.att.eff == null ? 'zero' : p.att.eff < 0 ? 'neg' : p.att.eff > 0 ? 'pos' : ''}">${p.att.eff == null ? dash : pct(p.att.eff)}</td>` }
    );
  } else {
    cols.push(
      { ...n('attwon', t('ms.col.won'), (p) => p.att.kills, { group: 'att' }), cls: 'ms-gstart' },
      n('atterr', t('ms.col.faults'), (p) => p.att.errors, { group: 'att' })
    );
  }
  cols.push({
    key: 'srvtot',
    label: t('ms.col.total'),
    group: 'srv',
    val: (p) => p.srv.total,
    cls: 'ms-gstart ms-c-srv',
    cell: (p) =>
      p.srv.total || p.srv.known
        ? html`<td class="c ms-c-srv">${p.srv.total}<small>${t('ms.srv.sub', { a: p.srv.aces, e: p.srv.errors })}</small></td>`
        : html`<td class="c zero ms-c-srv">${dash}</td>`,
  });
  return cols;
}

const GROUPS = { pts: 'ms.col.points', err: 'ms.col.faults', lost: 'ms.col.lost', att: 'ms.col.attack', srv: 'ms.col.serve' };

/** Sorts a copy of the player stats. dir: 1 ascending, -1 descending. */
export function sortPlayerStats(players, key = 'num', dir = 1, hasInPlay = false) {
  const col = playerColumns(hasInPlay).find((x) => x.key === key) || playerColumns(hasInPlay)[0];
  const sign = dir < 0 ? -1 : 1;
  return [...players].sort((a, b) => {
    const va = col.val(a);
    const vb = col.val(b);
    const r = col.str ? String(va).localeCompare(String(vb)) : va - vb;
    return sign * r || col.val(a) - col.val(b) || 0;
  });
}

/**
 * Full player table.
 *   opts.sort      { key, dir } current sort (interactive only)
 *   opts.interactive  headers get data-sort, rows get data-player
 *   opts.compact   report mode: tighter, no sticky columns
 */
export function playerTable(ms, { sort = { key: 'num', dir: 1 }, interactive = true, compact = false } = {}) {
  const hasInPlay = tableHasInPlay(ms);
  const cols = playerColumns(hasInPlay);
  const rows = sortPlayerStats(ms.players, sort.key, sort.dir, hasInPlay);
  const th = (col, extra = '') => {
    const active = sort.key === col.key;
    return html`<th class="${col.str ? '' : 'c'} ${extra} ${col.cls || ''} ${active ? 'sorted' : ''}" ${interactive ? raw(`data-sort="${col.key}"`) : ''}>${col.label}${active && interactive ? html`<i class="ms-arrow">${sort.dir < 0 ? '↓' : '↑'}</i>` : ''}</th>`;
  };
  // header row 1: ungrouped columns span both rows, groups get a title
  const head1 = [];
  const head2 = [];
  for (let i = 0; i < cols.length; i++) {
    const col = cols[i];
    if (!col.group) {
      head1.push(html`<th rowspan="2" class="${col.str ? '' : 'c'} ${col.cls || ''} ${sort.key === col.key ? 'sorted' : ''}" ${interactive ? raw(`data-sort="${col.key}"`) : ''}>${col.label}${sort.key === col.key && interactive ? html`<i class="ms-arrow">${sort.dir < 0 ? '↓' : '↑'}</i>` : ''}</th>`);
    } else {
      if (!cols[i - 1] || cols[i - 1].group !== col.group) {
        const span = cols.filter((x) => x.group === col.group).length;
        head1.push(html`<th colspan="${span}" class="c ms-gtitle ms-g-${col.group} ms-gstart">${t(GROUPS[col.group])}</th>`);
      }
      head2.push(th(col));
    }
  }
  const body = (p) => html`<tr ${interactive ? html`data-player="${p.id}"` : ''} class="${interactive ? 'ms-row-tap' : ''}">${cols.map((col) => col.cell(p))}</tr>`;
  // team row & total row
  const team = derive(mergeCounts(ms.teamCounts));
  const showTeam = hasAnyUs(ms.teamCounts);
  const total = derive(ms.counts);
  // their attacks count here only when a player was named, so the row is the sum of the ones above
  total.pm += total.defence;
  total.defence = ms.players.reduce((n, p) => n + p.defence, 0);
  total.pm -= total.defence;
  total.srv.known = true;
  total.srv.total = ms.players.reduce((n, p) => n + p.srv.total, 0) + (showTeam ? team.srv.total : 0);
  const trow = (label, p, cls) =>
    html`<tr class="${cls}">${cols.map((col) => {
      if (col.key === 'num') return html`<td class="ms-c-num ${col.cls || ''}"></td>`;
      if (col.key === 'name') return html`<td class="ms-c-name ${col.cls || ''}"><strong>${label}</strong></td>`;
      if (col.key === 'sets') return html`<td class="c"></td>`;
      return col.cell(p);
    })}</tr>`;
  return html`<div class="table-wrap ms-ptable-wrap"><table class="table ms-table ms-ptable ${compact ? 'ms-compact' : ''}">
    <thead><tr>${head1}</tr><tr>${head2}</tr></thead>
    <tbody>${rows.map(body)}${showTeam ? trow(t('ms.team.row'), team, 'ms-team-row') : ''}</tbody>
    <tfoot>${trow(t('ms.total.row'), total, 'sum')}</tfoot>
  </table></div>`;
}
const mergeCounts = (c) => ({ ...zeroCounts(), ...c });
const hasAnyUs = (c) => Object.keys(TYPES).some((k) => (c[k] || 0) > 0);

/** Players tab's helper: does the table show attack efficiency? */
export const tableHasInPlay = (ms) => ms.players.some((p) => p.att.inPlay > 0) || ms.counts.x_attack + ms.counts.x_tip > 0;

/* ───────────── Player detail (sheet) ───────────── */

export function playerDetail(match, ms, player) {
  const tile = (label, value, tone = '') => html`<div class="ms-tile ${tone}"><b class="num">${value}</b><span>${label}</span></div>`;
  const hasInPlay = player.att.inPlay > 0;
  const attackTxt = player.att.total
    ? hasInPlay
      ? `${player.att.kills}/${player.att.total}${player.att.eff == null ? '' : ' · ' + pct(player.att.eff)}`
      : `${player.att.kills} · ${player.att.errors} ${t('ms.col.faults').toLowerCase()}`
    : dash;
  const srvTxt = player.srv.total || player.srv.known ? `${player.srv.total} · ${t('ms.srv.sub', { a: player.srv.aces, e: player.srv.errors })}` : dash;
  const pc = player.counts;
  const inPlay = [
    ['x_serve', pc.x_serve], ['x_attack', pc.x_attack], ['x_tip', pc.x_tip], ['x_free', pc.x_free],
    ['rec', pc.x_opp_serve], ['def', pc.x_opp_attack + pc.x_opp_tip + pc.x_opp_free],
  ].filter(([, n]) => n);
  // per-set figures: one matchStats() per set, so the table matches what the filter would show
  const perSet = match.sets.map((s) => {
    const m = matchStats(match, { sets: [s.n] });
    return { n: s.n, p: m.players.find((x) => x.id === player.id) || null };
  });
  const marks = ms.marks.filter((m) => m.playerId === player.id);
  return html`<div class="ms-pdetail">
    <div class="ms-tiles ms-tiles-7">
      ${tile(t('ms.col.points'), player.points, 'good')}
      ${tile(t('ms.col.faults'), player.faults, 'bad')}
      ${tile(t('ms.col.reception'), player.reception)}
      ${tile(t('ms.col.defence'), player.defence)}
      ${tile(t('ms.col.stuffed'), player.blocked)}
      ${tile(t('ms.col.pm'), signed(player.pm), player.pm > 0 ? 'good' : player.pm < 0 ? 'bad' : '')}
      ${tile(t('ms.col.sets'), player.setsPlayed)}
    </div>
    <div class="ms-pd-lines">
      <div><span>${t('ms.col.attack')}</span><b class="num">${attackTxt}</b></div>
      <div><span>${t('ms.col.serve')}</span><b class="num">${srvTxt}</b></div>
      ${inPlay.length ? html`<div><span>${t('ms.inplay')}</span><b class="num">${inPlay.map(([k, n]) => `${t('ms.inplay.' + k)} ${n}`).join(' · ')}</b></div>` : ''}
    </div>
    <h4 class="ms-sub-title">${t('ms.player.detail')}</h4>
    <div class="table-wrap"><table class="table ms-table">
      <thead><tr><th>${t('common.set')}</th><th class="c">${t('ms.col.points')}</th><th class="c">${t('ms.col.faults')}</th><th class="c">${t('ms.col.rec')}</th><th class="c">${t('ms.col.def')}</th><th class="c">${t('ms.col.blocked')}</th><th class="c">${t('ms.col.pm')}</th><th class="c">${t('ms.col.attack')}</th></tr></thead>
      <tbody>${perSet.map(({ n, p }) =>
        p
          ? html`<tr><td>${t('common.set')} ${n}</td>${cell(p.points)}${cell(p.faults)}${cell(p.reception)}${cell(p.defence)}${cell(p.blocked)}<td class="c ${p.pm > 0 ? 'pos' : p.pm < 0 ? 'neg' : 'zero'}">${signed(p.pm)}</td>${cell(p.att.kills)}</tr>`
          : html`<tr><td>${t('common.set')} ${n}</td><td class="c zero" colspan="7">${dash}</td></tr>`
      )}</tbody>
    </table></div>
    <h4 class="ms-sub-title">${t('ms.player.map')}</h4>
    ${marks.length
      ? html`<div class="ms-court-small">${raw(courtSVG({ names: { us: usName(match), them: oppName(match) }, marks, numberOf: null }))}</div>`
      : html`<p class="ms-hint">${t('ms.player.none')}</p>`}
  </div>`;
}

/* ───────────── Court filters, zones, key ───────────── */

export const KIND_KEYS = ['aces', 'attacks', 'tips', 'blocks', 'errors', 'inplay'];

/** Which filter kind an event type belongs to. */
export function kindOf(type) {
  const def = TYPES[type];
  if (!def) return null;
  if (type === 'ace' || type === 'rec_err') return 'aces'; // rec_err is the opponent's ace
  if (def.group === 'extra') return 'inplay';
  if (def.group === 'err') return 'errors';
  if (type === 'kill' || type === 'opp_kill') return 'attacks';
  if (type === 'tip' || type === 'opp_tip') return 'tips';
  if (type === 'block' || type === 'opp_block') return 'blocks';
  return null;
}

/** filter: { side: 'all'|'us'|'them', kinds: Set|array, player: id|'' } */
export function filterMarks(marks, { side = 'all', kinds = KIND_KEYS, player = '' } = {}) {
  const ks = kinds instanceof Set ? kinds : new Set(kinds);
  return marks.filter((ev) => {
    const def = TYPES[ev.type];
    if (!def || !ev.to) return false;
    if (side !== 'all' && def.ink !== side) return false;
    if (!ks.has(kindOf(ev.type))) return false;
    if (player && ev.playerId !== player) return false;
    return true;
  });
}

export function markCountList(marks) {
  const counts = {};
  for (const ev of marks) counts[ev.type] = (counts[ev.type] || 0) + 1;
  const types = Object.keys(TYPES).filter((k) => counts[k]);
  if (!types.length) return html`<p class="ms-hint">${t('ms.court.nomarks')}</p>`;
  return html`<ul class="ms-countlist">${types.map(
    (k) => html`<li><i class="ms-dot ink-${TYPES[k].ink}"></i><span>${t('type.' + k)}</span><b class="num">${counts[k]}</b></li>`
  )}</ul>`;
}

/** Number of balls per zone of each half. */
export function zoneCounts(marks) {
  const mk = () => Array.from({ length: 3 }, () => [0, 0, 0]); // [lane][depth]
  const z = { us: mk(), them: mk(), out: { us: 0, them: 0 }, max: 0 };
  for (const ev of marks) {
    if (!ev.to) continue;
    const zn = zoneOf(ev.to);
    if (zn.out) z.out[zn.half]++;
    else z[zn.half][zn.lane][zn.depth]++;
  }
  for (const h of ['us', 'them']) for (const row of z[h]) for (const v of row) z.max = Math.max(z.max, v);
  return z;
}

export function zoneGrids(marks, match) {
  const z = zoneCounts(marks);
  const half = (side, name) => {
    const depths = side === 'us' ? [2, 1, 0] : [0, 1, 2]; // the net is on the inner side
    return html`<div class="ms-zhalf ms-zhalf-${side}">
      <div class="ms-zname">${name}</div>
      <div class="ms-zgrid">${[0, 1, 2].map((lane) =>
        depths.map((d) => {
          const v = z[side][lane][d];
          return html`<div class="ms-zcell ${v ? '' : 'zero'}" style="--h:${z.max ? (v / z.max).toFixed(2) : 0}"><b class="num">${v}</b></div>`;
        })
      )}</div>
      <div class="ms-zout num">${z.out[side] ? t('ms.court.out', { n: z.out[side] }) : ' '}</div>
    </div>`;
  };
  return html`<div class="ms-zones">${half('us', usName(match))}<div class="ms-znet" title="${t('ms.court.net')}"></div>${half('them', oppName(match))}</div>`;
}

export function courtKey() {
  const items = [
    ['x_serve', { to: { x: 0, y: 0 } }],
    ['ace', { to: { x: 0, y: 0 } }],
    ['x_attack', { from: { x: -1.5, y: 0 }, to: { x: 1.4, y: 0 } }],
    ['kill', { from: { x: -1.5, y: 0 }, to: { x: 1.4, y: 0 } }],
    ['x_tip', { to: { x: 0, y: 0 } }],
    ['tip', { to: { x: 0, y: 0 } }],
    ['x_free', { to: { x: 0, y: 0 } }],
    ['block', { to: { x: 0, y: 0 } }],
    ['serve_err', { to: { x: 0, y: 0 } }],
  ];
  // arrows need room for their length; badges are shown closer so they stay readable
  const box = (pos) => (pos.from ? '-2 -1.1 4 2.2' : '-1.1 -0.605 2.2 1.21');
  return html`<ul class="ms-key">${items.map(
    ([type, pos]) => html`<li><svg class="court ms-keysvg" viewBox="${box(pos)}" aria-hidden="true">${raw(markSVG({ id: 'k-' + type, type, ...pos }))}</svg><span>${t('ms.key.' + type)}</span></li>`
  )}</ul>`;
}

/** A court with a caption, for small multiples (report) or the player sheet. */
export function courtFigure(match, marks, { title = '', cls = '' } = {}) {
  const count = marks.filter((m) => m.to).length;
  // a whole match on one court: jersey numbers would only add noise
  const numberOf = count > 80 ? null : (id) => playerById(match, id)?.number ?? null;
  return html`<figure class="ms-fig ${cls}">
    <figcaption><strong>${title}</strong><span class="num">${count}</span></figcaption>
    ${raw(courtSVG({ names: { us: usName(match), them: oppName(match) }, marks, numberOf, cls: 'ms-fig-court' }))}
  </figure>`;
}

/* ───────────── Score progression & rally list ───────────── */

/** Positions (after n rallies) and side of each time-out of a set. */
export function timeoutPositions(set) {
  const out = [];
  let rallies = 0;
  for (const ev of set.events) {
    if (TYPES[ev.type]?.winner || ev.type === 'adj' || ev.type === 'final') rallies++; // as in the timeline
    else if (ev.type === 'timeout') out.push({ at: rallies, side: ev.side === 'them' ? 'them' : 'us' });
  }
  return out;
}

export function scoreChart(ss, match, set, { cls = '' } = {}) {
  const tl = ss.timeline;
  if (!ss.tracked) return html`<p class="ms-hint">${t(ss.score.us + ss.score.them ? 'ms.scoreonly' : 'ms.flow.none')}</p>`;
  const W = 760;
  const H = 250;
  const m = { l: 36, r: 46, t: 22, b: 34 };
  const N = Math.max(tl.length, 5);
  const top = Math.max(ss.score.us, ss.score.them, 10);
  const yMax = Math.ceil(top / 5) * 5;
  const x = (i) => m.l + (i / N) * (W - m.l - m.r);
  const y = (v) => H - m.b - (v / yMax) * (H - m.t - m.b);
  const f = (v) => Math.round(v * 10) / 10;
  const stairs = (key) => {
    let d = `M${f(x(0))} ${f(y(0))}`;
    let prev = 0;
    tl.forEach((p, i) => {
      d += `H${f(x(i + 1))}V${f(y(p[key]))}`;
      prev = p[key];
    });
    void prev;
    return d;
  };
  const yTicks = [];
  for (let v = 0; v <= yMax; v += 5) yTicks.push(v);
  const xStep = N > 80 ? 20 : N > 40 ? 10 : 5;
  const xTicks = [];
  for (let i = 0; i <= N; i += xStep) xTicks.push(i);
  const tos = set ? timeoutPositions(set) : [];
  const last = tl[tl.length - 1];
  return html`<svg class="ms-chart ${cls}" viewBox="0 0 ${W} ${H}" role="img" xmlns="http://www.w3.org/2000/svg">
    ${yTicks.map((v) => raw(`<line class="ms-grid" x1="${m.l}" x2="${W - m.r}" y1="${f(y(v))}" y2="${f(y(v))}"/><text class="ms-ax" x="${m.l - 8}" y="${f(y(v)) + 4}" text-anchor="end">${v}</text>`))}
    ${xTicks.map((i) => raw(`<text class="ms-ax" x="${f(x(i))}" y="${H - m.b + 18}" text-anchor="middle">${i}</text>`))}
    <text class="ms-ax ms-ax-title" x="${W - m.r}" y="${H - 4}" text-anchor="end">${t('ms.flow.rallies')}</text>
    ${tos.map((o) =>
      raw(`<line class="ms-to ms-to-${o.side}" x1="${f(x(o.at))}" x2="${f(x(o.at))}" y1="${m.t}" y2="${H - m.b}"/><g class="ms-to-tag ms-to-${o.side}"><circle cx="${f(x(o.at))}" cy="${m.t - 8}" r="8"/><text x="${f(x(o.at))}" y="${m.t - 4}" text-anchor="middle">T</text></g>`)
    )}
    <path class="ms-line ms-line-them" d="${stairs('them')}"/>
    <path class="ms-line ms-line-us" d="${stairs('us')}"/>
    <circle class="ms-end ms-end-us" cx="${f(x(tl.length))}" cy="${f(y(last.us))}" r="4.5"/>
    <circle class="ms-end ms-end-them" cx="${f(x(tl.length))}" cy="${f(y(last.them))}" r="4.5"/>
    <text class="ms-endlbl ms-endlbl-us" x="${f(x(tl.length)) + 9}" y="${f(y(last.us)) + (last.us >= last.them ? -3 : 13)}">${last.us}</text>
    <text class="ms-endlbl ms-endlbl-them" x="${f(x(tl.length)) + 9}" y="${f(y(last.them)) + (last.them > last.us ? -3 : 13)}">${last.them}</text>
  </svg>`;
}

export function chartLegend(match) {
  return html`<div class="ms-chart-legend"><span><i class="ms-sw ms-line-us-sw"></i>${usName(match)}</span><span><i class="ms-sw ms-line-them-sw"></i>${oppName(match)}</span><span><i class="ms-to-sw">T</i>${t('ms.flow.timeout')}</span></div>`;
}

export function rallyList(ss, match) {
  if (!ss.tracked) return html``; // the chart above already says why there is nothing
  return html`<ol class="ms-rallies">${ss.timeline.map((p) => {
    if (p.untracked) {
      return html`<li class="off">
        <span class="ms-r-n num">${p.n}</span>
        <span class="ms-r-score num"><b>${p.us}</b>${dash}<b>${p.them}</b></span>
        <span class="ms-r-who"></span>
        <span class="ms-r-txt">${eventText(p.ev, match)}</span>
        <span class="ms-r-srv"></span>
      </li>`;
    }
    const server = p.serving === 'us' ? (p.server ? playerTag(playerById(match, p.server)) : usName(match)) : oppName(match);
    return html`<li class="${p.winner === 'us' ? 'win' : 'loss'}">
      <span class="ms-r-n num">${p.n}</span>
      <span class="ms-r-score num"><b class="${p.winner === 'us' ? 'us' : ''}">${p.us}</b>${dash}<b class="${p.winner === 'them' ? 'them' : ''}">${p.them}</b></span>
      <span class="ms-r-who"><i class="ms-dot ink-${p.winner}"></i></span>
      <span class="ms-r-txt">${eventText({ type: p.type, playerId: p.playerId }, match)}</span>
      <span class="ms-r-srv">${t('ms.flow.serving', { who: server })}</span>
    </li>`;
  })}</ol>`;
}

/* ───────────── Rotations ───────────── */

export function rotationsTable(ms, match) {
  if (!ms.rotations.length) return null;
  const maxDiff = Math.max(1, ...ms.rotations.map((r) => Math.abs(r.diff)));
  const meter = (v, tone) => html`<span class="ms-meter ${tone}"><i style="width:${v == null ? 0 : Math.round(v * 100)}%"></i></span>`;
  return html`<div class="table-wrap"><table class="table ms-table ms-rot">
    <thead><tr>
      <th>${t('ms.rot.p1')}</th><th>${t('ms.rot.setterhdr')}</th>
      <th class="c">${t('ms.rot.serve')}</th><th class="c">${t('ms.rot.recv')}</th><th class="ms-th-diff">${t('ms.rot.diff')}</th>
    </tr></thead>
    <tbody>${ms.rotations.map((r) => {
      const p = playerById(match, r.p1);
      return html`<tr>
        <td><span class="ms-who">${jerseyOf(p)}<strong>${p ? (p.name ? p.name.trim().split(/\s+/)[0] : playerTag(p)) : t('common.unknown')}</strong></span></td>
        <td>${r.setterPos ? t('ms.rot.setter', { n: r.setterPos }) : dash}</td>
        <td class="c"><div class="ms-wl"><span class="num"><b class="pos">${r.serveWon}</b> ${t('ms.rot.won')} · <b class="${r.serveLost ? 'neg' : 'zero'}">${r.serveLost}</b> ${t('ms.rot.lost')}</span>
          <span class="ms-pctline">${t('ms.rot.break')} <b class="num">${pct(r.breakPt)}</b></span>${meter(r.breakPt, 'good')}</div></td>
        <td class="c"><div class="ms-wl"><span class="num"><b class="pos">${r.recvWon}</b> ${t('ms.rot.won')} · <b class="${r.recvLost ? 'neg' : 'zero'}">${r.recvLost}</b> ${t('ms.rot.lost')}</span>
          <span class="ms-pctline">${t('ms.rot.sideout')} <b class="num">${pct(r.sideOut)}</b></span>${meter(r.sideOut, 'brand')}</div></td>
        <td class="ms-td-diff"><div class="ms-div" role="img"><span class="ms-div-track"><i class="ms-div-bar ${r.diff >= 0 ? 'pos' : 'neg'}" style="width:${(Math.abs(r.diff) / maxDiff) * 50}%"></i></span><b class="num ${r.diff > 0 ? 'pos' : r.diff < 0 ? 'neg' : 'zero'}">${signed(r.diff)}</b></div></td>
      </tr>`;
    })}</tbody>
  </table></div><p class="ms-hint">${t('ms.rot.hint')}</p>`;
}
