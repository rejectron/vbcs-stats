/* Bloc-Notes — the same team, typed twice.
 *
 * Two coaches who each created the team on their own tablet do not share any id:
 * neither the team's nor the players'. This module works out who is who
 * (suggestTeam, suggestPlayers), rewrites a match so that it belongs to this
 * tablet's team (adoptMatch), and folds one team into another (mergeTeams).
 *
 * Nothing here touches the screen or the storage: the answers are kept by the
 * store as "links", { [their team id]: { teamId, players: { [their id]: our id } } }.
 */

/** Letters that carry no accent to strip, yet are spelled with plain letters just as often. */
const PLAIN = { æ: 'ae', œ: 'oe', ø: 'o', ß: 'ss', ð: 'd', þ: 'th', ł: 'l', đ: 'd' };

/** A name without capitals, accents or punctuation: "Inès D." → "ines d", "Lætitia" → "laetitia". */
export const nameKey = (s) =>
  String(s ?? '')
    .toLowerCase()
    .replace(/[æœøßðþłđ]/g, (c) => PLAIN[c])
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const numKey = (n) => String(n ?? '').trim().replace(/^0+(?=\d)/, '');

/**
 * Could these be two spellings of one name? "Emma" / "Emma R." / "Rossi Emma" /
 * "E. Rossi" yes. "Léa" / "Léana" no: a word only stands for a longer one when it is
 * an initial. "Léa M." / "Manon" no either: initials alone prove nothing, at least
 * one whole word must be the same.
 */
export function namesAgree(a, b) {
  const x = nameKey(a).split(' ').filter(Boolean);
  const y = nameKey(b).split(' ').filter(Boolean);
  if (!x.length || !y.length) return false;
  const [short, long] = x.length <= y.length ? [x, y] : [y, x];
  const free = [...long];
  let whole = 0;
  for (const w of short) {
    let i = free.indexOf(w);
    if (i >= 0 && w.length > 1) whole++;
    if (i < 0) i = free.findIndex((v) => (w.length === 1 && v.startsWith(w)) || (v.length === 1 && w.startsWith(v)));
    if (i < 0) return false;
    free.splice(i, 1);
  }
  return whole > 0;
}

/**
 * How sure we are that their player and ours are one person.
 *   same    the very same id (she was shared between the tablets before)
 *   both    same number and a name that agrees
 *   number  same number, and at least one of the two has no name
 *   name    a name that agrees, with another number or none
 *   check   same number but two different names: shown, and flagged
 */
function likeness(theirs, ours) {
  if (theirs.id === ours.id) return { why: 'same', score: 5 };
  const n1 = numKey(theirs.number);
  const sameNumber = n1 !== '' && n1 === numKey(ours.number);
  const k1 = nameKey(theirs.name);
  const k2 = nameKey(ours.name);
  const agree = namesAgree(theirs.name, ours.name);
  if (sameNumber && agree) return { why: 'both', score: 4 };
  if (sameNumber && (!k1 || !k2)) return { why: 'number', score: 3 };
  if (agree) return { why: 'name', score: k1 === k2 ? 2.5 : 2 };
  if (sameNumber) return { why: 'check', score: 1 };
  return null;
}

/**
 * Pairs their players with ours, the surest pairs first, nobody used twice.
 * `known` holds answers given earlier ({ [their id]: our id, or her own id when the
 * coach said she is a new player }); they are final.
 * Returns one entry per player of theirs, in their order:
 *   { id, to: our id or null, why: 'known' | 'same' | 'both' | 'number' | 'name' | 'check' | 'new' }
 */
export function suggestPlayers(theirs, ours, known = {}) {
  const out = new Map(theirs.map((p) => [p.id, { id: p.id, to: null, why: 'new' }]));
  // every earlier answer reserves its player of ours, also for one of theirs who is not in this list
  const taken = new Set(Object.values(known));
  const settled = new Set();
  for (const p of theirs) {
    const to = known[p.id];
    if (!to) continue;
    settled.add(p.id);
    out.set(p.id, { id: p.id, to: to === p.id ? null : to, why: 'known' });
  }
  const pairs = [];
  theirs.forEach((p, i) => {
    if (settled.has(p.id)) return;
    ours.forEach((q, j) => {
      const l = likeness(p, q);
      if (l) pairs.push({ p, q, order: i * 1000 + j, ...l });
    });
  });
  pairs.sort((a, b) => b.score - a.score || a.order - b.order);
  for (const { p, q, why } of pairs) {
    if (out.get(p.id).to || taken.has(q.id)) continue;
    out.set(p.id, { id: p.id, to: q.id, why });
    taken.add(q.id);
  }
  return [...out.values()];
}

/** 'same' | 'both' | 'number' | 'name' | 'check', or null when nothing says they are one person. */
export const howAlike = (theirs, ours) => likeness(theirs, ours)?.why || null;

/** How many of their players we recognise without doubt in that team of ours. */
export function recognised(theirs, ours) {
  return suggestPlayers(theirs, ours).filter((x) => x.to && x.why !== 'check').length;
}

/**
 * Which of our teams is most likely theirs: the one with the same name, else one in
 * which at least 70 % of their players are recognised. Two age groups of a club can
 * share half of their players, so half is not enough. null when none stands out.
 */
export function suggestTeam(their, ourTeams) {
  const key = nameKey(their.name);
  const sameName = key && ourTeams.find((x) => nameKey(x.name) === key);
  if (sameName) return sameName.id;
  let best = null;
  for (const x of ourTeams) {
    const n = recognised(their.players || [], x.players || []);
    if (!best || n > best.n) best = { id: x.id, n };
  }
  const total = (their.players || []).length;
  return best && total && best.n >= Math.max(2, total * 0.7) ? best.id : null;
}

/** Every place a match names a player, rewritten through `map` (a Map of old id → new id). */
export function remapPlayers(match, map) {
  const m = (id) => map.get(id) || id;
  for (const p of match.team.players) p.id = m(p.id);
  if (Array.isArray(match.roster)) match.roster = [...new Set(match.roster.map(m))];
  for (const set of match.sets) {
    if (set.lineup) set.lineup = set.lineup.map(m);
    if (set.liberos) set.liberos = set.liberos.map(m);
    for (const ev of set.events || []) {
      if (ev.playerId) ev.playerId = m(ev.playerId);
      if (ev.in) ev.in = m(ev.in);
      if (ev.out) ev.out = m(ev.out);
    }
  }
}

/**
 * Makes a match of their team a match of ours.
 * `players` is { [their id]: our id }. A player of the match that it does not name is
 * recognised only without doubt (same number and name); otherwise she keeps her id and
 * will join our pool as a new player. The decisions are written back into `players`,
 * so the same file gives the same result next time.
 */
export function adoptMatch(match, team, players = {}) {
  remapPlayers(match, settlePlayers(match.team.players, team, players));
  // two entries can only collide if a file was put together by hand: keep the first
  const seen = new Set();
  match.team.players = match.team.players.filter((p) => !seen.has(p.id) && seen.add(p.id));
  match.teamId = team.id;
  match.team.id = team.id;
  match.team.name = team.name;
  return match;
}

/**
 * Decides, for each of their players, who she is in our team, and writes it into
 * `players`. Earlier answers stand; a player nobody was asked about is paired only
 * without doubt (same id, or same number and name), otherwise she stays herself.
 * Returns the ids that change, as a Map for remapPlayers.
 */
export function settlePlayers(theirPlayers, team, players = {}) {
  const map = new Map();
  for (const g of suggestPlayers(theirPlayers, team.players, players)) {
    const sure = g.why === 'known' || g.why === 'same' || g.why === 'both';
    const to = (sure && g.to) || g.id;
    players[g.id] = to;
    if (to !== g.id) map.set(g.id, to);
  }
  return map;
}

/** Their players that our team does not have yet, ready to be added to the pool. */
export function playersToAdd(theirPlayers, team, players = {}) {
  settlePlayers(theirPlayers, team, players);
  const have = new Set(team.players.map((p) => p.id));
  const out = [];
  for (const p of theirPlayers) {
    const id = players[p.id] || p.id;
    if (have.has(id)) continue;
    have.add(id);
    out.push({ ...p, id });
  }
  return out;
}

/**
 * Folds the team `drop` into the team `keep`.
 * `players` is { [id in drop]: id in keep } for the players who are the same person.
 * Changes `keep` and the matches of `drop` in place, and returns what the caller has
 * to store: { matches: the changed matches, added: the players added to keep }.
 */
export function mergeTeams(keep, drop, players, matches) {
  // the coach was shown every player of `drop`: one without a pair is a new player
  const full = { ...players };
  for (const p of drop.players) if (!full[p.id]) full[p.id] = p.id;
  const added = playersToAdd(drop.players, keep, full);
  keep.players.push(...added);
  const changed = [];
  for (const match of matches) {
    if (match.teamId !== drop.id) continue;
    adoptMatch(match, keep, { ...full });
    changed.push(match);
  }
  return { matches: changed, added };
}

/**
 * After a merge, the answers that pointed at the dropped team must point at the kept
 * one, through the same pairing. Returns the new links object.
 */
export function relink(links, keep, drop, players) {
  const out = {};
  for (const [theirTeam, link] of Object.entries(links || {})) {
    if (link.teamId !== drop.id) {
      out[theirTeam] = link;
      continue;
    }
    const through = {};
    for (const [theirs, ours] of Object.entries(link.players || {})) through[theirs] = players[ours] || ours;
    out[theirTeam] = { teamId: keep.id, players: through };
  }
  const own = {};
  for (const p of drop.players) own[p.id] = players[p.id] || p.id;
  out[drop.id] = { teamId: keep.id, players: own };
  return out;
}

/**
 * A match already on the tablet that looks like the same game tracked separately:
 * another id, the same day, the same team and the same opponent.
 * `teamIdOf(match)` says which of our teams a match belongs to.
 */
export function findTwin(match, ourMatches, teamIdOf = (m) => m.teamId) {
  const opp = nameKey(match.opponent);
  if (!opp || !match.date) return null;
  const team = teamIdOf(match);
  return ourMatches.find((m) => m.id !== match.id && m.date === match.date && m.teamId === team && nameKey(m.opponent) === opp) || null;
}
