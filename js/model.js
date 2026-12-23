/* VBCS Stats — domain model. Pure functions only: no DOM, no storage.
 *
 * Everything shown in the app (score, who serves, rotation, statistics) is
 * derived by replaying a set's event list, so undoing or editing an event can
 * never leave the match in an inconsistent state.
 *
 * Court coordinates are stored in metres in a canonical frame where OUR team
 * is always on the left: x 0..18 (net at x = 9), y 0..9. Points outside the
 * court (balls landing out) simply fall outside those ranges. The view flips
 * the picture when we change ends; stored data never changes.
 */

/** 2 = scores can hold points outside the statistics ('adj', 'final'): an app that does not
 *  know them would show a wrong score, so it asks to be updated instead of importing. */
export const SCHEMA = 2;
export const APP_ID = 'vbcs-stats';

export const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);

/* ───────────── Event catalogue ─────────────
 * actor  : whose action it is ('us' | 'them')
 * winner : who gets the point (null = ball stayed in play, an optional extra)
 * group  : 'pts' (point earned), 'err' (fault), 'extra' (no point)
 * player : 'server' (our server, known from the rotation), 'pick' (ask),
 *          'opt' (one of ours can be named, never asked: who was beaten, who received), null
 * loc    : can be placed on the court
 * land   : side of the net the ball can come down on ('us' | 'them'); absent = anywhere
 *          (a fault can end in the net, out on either side…)
 * mark   : symbol drawn on the court ('S' serve, 'B' block, 'F' tip, 'X' fault, 'arrow' attack)
 * ink    : which team's colour the mark is drawn in
 */
export const TYPES = {
  // our actions
  ace:        { actor: 'us', winner: 'us',   group: 'pts', player: 'server', loc: true,  land: 'them', mark: 'S', ink: 'us' },
  kill:       { actor: 'us', winner: 'us',   group: 'pts', player: 'pick',   loc: true,  land: 'them', mark: 'arrow', ink: 'us' },
  tip:        { actor: 'us', winner: 'us',   group: 'pts', player: 'pick',   loc: true,  land: 'them', mark: 'F', ink: 'us' },
  block:      { actor: 'us', winner: 'us',   group: 'pts', player: 'pick',   loc: true,  land: 'them', mark: 'B', ink: 'us' },
  serve_err:  { actor: 'us', winner: 'them', group: 'err', player: 'server', loc: true,  mark: 'X', ink: 'us' },
  rec_err:    { actor: 'us', winner: 'them', group: 'err', player: 'pick',   loc: true,  land: 'us',   mark: 'S', ink: 'them' }, // = opponent ace
  att_err:    { actor: 'us', winner: 'them', group: 'err', player: 'pick',   loc: true,  mark: 'X', ink: 'us' },
  direct_err: { actor: 'us', winner: 'them', group: 'err', player: 'pick',   loc: false, ink: 'us' },
  // opponent actions
  opp_kill:       { actor: 'them', winner: 'them', group: 'pts', player: 'opt',  loc: true,  land: 'us', mark: 'arrow', ink: 'them' },
  opp_tip:        { actor: 'them', winner: 'them', group: 'pts', player: 'opt',  loc: true,  land: 'us', mark: 'F', ink: 'them' },
  opp_block:      { actor: 'them', winner: 'them', group: 'pts', player: 'pick', loc: true,  land: 'us', mark: 'B', ink: 'them' }, // player = our blocked attacker
  opp_serve_err:  { actor: 'them', winner: 'us',   group: 'err', player: null,   loc: true,  mark: 'X', ink: 'them' },
  opp_att_err:    { actor: 'them', winner: 'us',   group: 'err', player: null,   loc: true,  mark: 'X', ink: 'them' },
  opp_direct_err: { actor: 'them', winner: 'us',   group: 'err', player: null,   loc: false, ink: 'them' },
  // ball stayed in play (optional extras, no point)
  x_serve:      { actor: 'us',   winner: null, group: 'extra', player: 'server', loc: true, land: 'them', mark: 'S', ink: 'us' },
  x_attack:     { actor: 'us',   winner: null, group: 'extra', player: 'pick',   loc: true, land: 'them', mark: 'arrow', ink: 'us' },
  x_tip:        { actor: 'us',   winner: null, group: 'extra', player: 'pick',   loc: true, land: 'them', mark: 'F', ink: 'us' },
  x_free:       { actor: 'us',   winner: null, group: 'extra', player: 'pick',   loc: true, land: 'them', mark: 'FB', ink: 'us' }, // free ball
  x_opp_serve:  { actor: 'them', winner: null, group: 'extra', player: 'opt',    loc: true, land: 'us',   mark: 'S', ink: 'them' }, // player = who received
  x_opp_attack: { actor: 'them', winner: null, group: 'extra', player: 'opt',    loc: true, land: 'us',   mark: 'arrow', ink: 'them' }, // player = who defended
  x_opp_tip:    { actor: 'them', winner: null, group: 'extra', player: 'opt',    loc: true, land: 'us',   mark: 'F', ink: 'them' },
  x_opp_free:   { actor: 'them', winner: null, group: 'extra', player: 'opt',    loc: true, land: 'us',   mark: 'FB', ink: 'them' },
};

/** Event types that no longer exist, and what they became. Old matches are converted when read. */
export const RETIRED_TYPES = { block_err: 'direct_err' }; // "Bloc touché faux" is counted as a direct fault

export const OUR_POINT_TYPES = ['ace', 'kill', 'tip', 'block'];
/** Points we give away. A reception fault is not one of them: it is the opponent's ace, counted apart. */
export const OUR_ERROR_TYPES = ['serve_err', 'att_err', 'direct_err'];
/** Points the opponent earned on one of our players, when she is named. */
export const BEATEN_TYPES = ['rec_err', 'opp_kill', 'opp_tip', 'opp_block'];
export const OPP_POINT_TYPES = ['rec_err', 'opp_kill', 'opp_tip', 'opp_block']; // rec_err doubles as "their ace"
export const OPP_ERROR_TYPES = ['opp_serve_err', 'opp_att_err', 'opp_direct_err'];
export const EXTRA_TYPES = ['x_serve', 'x_attack', 'x_tip', 'x_free', 'x_opp_serve', 'x_opp_attack', 'x_opp_tip', 'x_opp_free'];

/**
 * Bookkeeping events. Two of them change the score without entering the statistics:
 *   adj    { side, d: 1 | -1 }  a point that was not tracked (+), or one too many (−)
 *   final  { us, them }         the score the set ended with, typed in by hand
 */
export const META_TYPES = ['sub', 'timeout', 'rotfix', 'servefix', 'sideswitch', 'adj', 'final'];

/** Time-outs a team may take in one set. */
export const MAX_TIMEOUTS = 2;

export const POSITIONS = ['S', 'OH', 'MB', 'OPP', 'L', ''];

/* ───────────── Teams & players ───────────── */

export function newTeam(name = '') {
  return { id: uid(), name, players: [], updatedAt: Date.now() };
}

export function newPlayer(number = '', name = '', pos = '') {
  return { id: uid(), number: String(number), name, pos, active: true };
}

export function sortPlayers(players) {
  const n = (p) => (p.number === '' || isNaN(parseInt(p.number, 10)) ? 999 : parseInt(p.number, 10));
  return [...players].sort((a, b) => n(a) - n(b) || a.name.localeCompare(b.name));
}

/** Short display name: first name only (or the number when there is no name). */
export function shortName(p) {
  if (!p) return '';
  const first = (p.name || '').trim().split(/\s+/)[0];
  return first || (p.number !== '' ? '#' + p.number : '?');
}

export function playerById(match, id) {
  return (id && match.team.players.find((p) => p.id === id)) || null;
}

/* ───────────── Matches & sets ───────────── */

export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function snapshotTeam(team) {
  return { id: team.id, name: team.name, players: team.players.map((p) => ({ ...p })) };
}

export function newMatch(team, { opponent = '', date = todayISO(), place = '', bestOf = 5 } = {}) {
  const now = Date.now();
  return {
    schema: SCHEMA,
    id: uid(),
    teamId: team.id,
    team: snapshotTeam(team), // self-contained, so an exported match carries its roster
    opponent,
    date,
    place,
    bestOf,
    pointsSet: 25,
    pointsTie: 15,
    sets: [],
    notes: '',
    done: false,
    createdAt: now,
    updatedAt: now,
  };
}

/** lineup: array of 6 player ids, index 0 = position I (server) … index 5 = position VI; or null. */
export function newSet(match, { lineup = null, liberos = [], ourSide = 'left', firstServe = 'us' } = {}) {
  return {
    n: match.sets.length + 1,
    ourSide,
    firstServe,
    lineup: lineup ? [...lineup] : null,
    liberos: [...liberos],
    events: [],
    notes: '',
    finished: false,
  };
}

export function makeEvent(type, fields = {}) {
  return { id: uid(), t: Date.now(), type, ...fields };
}

export const rotateFwd = (l) => [...l.slice(1), l[0]];
export const rotateBack = (l) => [l[5], ...l.slice(0, 5)];
const other = (side) => (side === 'us' ? 'them' : 'us');
const flipSide = (s) => (s === 'left' ? 'right' : 'left');

/**
 * Replays a set and returns its current state.
 *   us, them      score
 *   serving       'us' | 'them' (who serves the next rally)
 *   lineup        current 6 ids (index 0 = position I) or null when no lineup was entered
 *   rotCount      rotations made since the start of the set
 *   side          side we are on now ('left' | 'right')
 *   timeouts      { us, them }
 *   subs          number of our substitutions
 *   subLog        one entry per substitution: { ev, out, in, us, them (score then), back }
 *                 back = true when a player returns for the one who had replaced her
 *   links         Map playerId → { with, state } for the pairs still open:
 *                 state 'in'  = on court, came in for `with`
 *                 state 'out' = on the bench, was replaced by `with`
 *   points        one entry per change of the score: { ev, us, them (score after), winner,
 *                 servingBefore, lineupBefore, rotBefore }; untracked = true when it comes
 *                 from an 'adj' or 'final' event and must stay out of the statistics
 *   untracked     { us, them } points of the score that are not in the statistics
 */
export function replay(set) {
  const st = {
    us: 0,
    them: 0,
    serving: set.firstServe || 'us',
    lineup: set.lineup ? [...set.lineup] : null,
    rotCount: 0,
    side: set.ourSide || 'left',
    timeouts: { us: 0, them: 0 },
    subs: 0,
    subLog: [],
    links: new Map(),
    points: [],
    untracked: { us: 0, them: 0 },
  };
  // the side that wins a rally serves the next one; we rotate when we take the serve back
  const serveTo = (side) => {
    if (side === st.serving) return;
    st.serving = side;
    if (side === 'us' && st.lineup) {
      st.lineup = rotateFwd(st.lineup);
      st.rotCount++;
    }
  };
  const before = () => ({ servingBefore: st.serving, lineupBefore: st.lineup ? [...st.lineup] : null, rotBefore: st.rotCount });
  for (const ev of set.events) {
    const def = TYPES[ev.type];
    if (def) {
      if (!def.winner) continue;
      const was = before();
      st[def.winner]++;
      serveTo(def.winner);
      st.points.push({ ev, us: st.us, them: st.them, winner: def.winner, ...was });
      continue;
    }
    switch (ev.type) {
      case 'sub':
        if (st.lineup) {
          const i = st.lineup.indexOf(ev.out);
          if (i >= 0) st.lineup[i] = ev.in;
        }
        st.subs++;
        {
          // A pair is "open" while the substitute is on court: she can only be
          // swapped back for the player she replaced, and that closes the pair.
          const mine = st.links.get(ev.out);
          const back = !!mine && mine.state === 'in' && mine.with === ev.in;
          for (const pid of [ev.out, ev.in]) {
            const l = st.links.get(pid);
            if (!l) continue;
            if (st.links.get(l.with)?.with === pid) st.links.delete(l.with);
            st.links.delete(pid);
          }
          if (!back) {
            st.links.set(ev.in, { with: ev.out, state: 'in' });
            st.links.set(ev.out, { with: ev.in, state: 'out' });
          }
          st.subLog.push({ ev, out: ev.out, in: ev.in, us: st.us, them: st.them, back });
        }
        break;
      case 'timeout':
        st.timeouts[ev.side === 'them' ? 'them' : 'us']++;
        break;
      case 'rotfix':
        if (st.lineup) {
          st.lineup = ev.dir < 0 ? rotateBack(st.lineup) : rotateFwd(st.lineup);
          st.rotCount += ev.dir < 0 ? -1 : 1;
        }
        break;
      case 'servefix':
        st.serving = ev.side === 'them' ? 'them' : 'us';
        break;
      case 'sideswitch':
        st.side = flipSide(st.side);
        break;
      case 'adj': {
        const side = ev.side === 'them' ? 'them' : 'us';
        const d = ev.d < 0 ? -1 : 1;
        if (d < 0 && !st[side]) break;
        const was = before();
        st[side] += d;
        st.untracked[side] += d;
        // a point we missed was still a rally: whoever won it serves next
        if (d > 0) serveTo(side);
        st.points.push({ ev, us: st.us, them: st.them, winner: d > 0 ? side : null, untracked: true, ...was });
        break;
      }
      case 'final': {
        const was = before();
        for (const side of ['us', 'them']) {
          const n = Math.max(0, Math.floor(Number(ev[side]) || 0));
          st.untracked[side] += n - st[side];
          st[side] = n;
        }
        st.points.push({ ev, us: st.us, them: st.them, winner: null, untracked: true, ...was });
        break;
      }
    }
  }
  return st;
}

export function setTarget(match, n) {
  return n >= match.bestOf ? match.pointsTie : match.pointsSet;
}

/** 'us' | 'them' when the score has reached a set win under the rules, else null. */
export function setWinnerByRules(match, set, st = replay(set)) {
  const target = setTarget(match, set.n);
  const hi = Math.max(st.us, st.them);
  if (hi >= target && Math.abs(st.us - st.them) >= 2) return st.us > st.them ? 'us' : 'them';
  return null;
}

/**
 * Is us–them a score a set can end with? null when it is, else why not:
 *   'tie' no winner · 'short' nobody has reached the target · 'gap' less than two clear ·
 *   'over' more than two clear past the target (the set was over before)
 */
export function finalScoreProblem(match, n, us, them) {
  const target = setTarget(match, n);
  const hi = Math.max(us, them);
  const gap = Math.abs(us - them);
  if (!gap) return 'tie';
  if (hi < target) return 'short';
  if (gap < 2) return 'gap';
  return hi > target && gap > 2 ? 'over' : null;
}

/* ───────────── Points outside the statistics ───────────── */

/**
 * Corrects the score by one point that stays out of the statistics. Taking back a
 * correction just made removes it: + then −, or − then +, leaves no trace (the serve
 * and the rotation are as before too), so a tap on the wrong button costs nothing.
 * Returns false when there is nothing to take away.
 */
export function adjustScore(set, side, d) {
  const dir = d < 0 ? -1 : 1;
  for (let i = set.events.length - 1; i >= 0 && set.events[i].type === 'adj'; i--) {
    const ev = set.events[i];
    if (ev.side === side && (ev.d < 0 ? -1 : 1) === -dir) {
      set.events.splice(i, 1);
      return true;
    }
  }
  if (dir < 0 && !replay(set)[side]) return false;
  set.events.push(makeEvent('adj', { side, d: dir }));
  return true;
}

/**
 * Gives a set the score it ended with. What was tracked stays; the difference is
 * outside the statistics. Replaces a score typed in earlier. Does not finish the set.
 */
export function setFinalScore(set, us, them) {
  set.events = set.events.filter((e) => e.type !== 'final');
  const st = replay(set);
  if (st.us !== us || st.them !== them) set.events.push(makeEvent('final', { us, them }));
}

/** Number of rallies of a set that count in the statistics. */
export const trackedRallies = (set) => (set.scoreOnly ? 0 : set.events.filter((e) => TYPES[e.type]?.winner).length);

/** Opens a finished match again so that tracking can go on. */
export function reopenMatch(match) {
  match.done = false;
  const last = match.sets[match.sets.length - 1];
  if (!last || !last.finished) return;
  // a decided match has no next set to go to, and a set stopped early can go on
  const st = replay(last);
  if (matchScore(match).decided || finalScoreProblem(match, last.n, st.us, st.them)) last.finished = false;
}

/* ───────────── Where a ball can land ───────────── */

const NET_X = 9;
/** A tap this close to the net on the wrong side is taken as "at the net". */
const NET_TOLERANCE = 0.6;

/**
 * Checks a landing point (canonical coordinates) against the rules of the event type.
 * Returns the point to store (pulled back to the net when it is only just across),
 * or null when it is on the side where this ball cannot come down.
 */
export function landingPoint(type, p) {
  const land = TYPES[type]?.land;
  if (!p || !land) return p || null;
  const over = land === 'us' ? p.x - NET_X : NET_X - p.x; // > 0 = wrong side of the net
  if (over <= 0) return p;
  if (over > NET_TOLERANCE) return null;
  return { x: land === 'us' ? NET_X - 0.15 : NET_X + 0.15, y: p.y };
}

/* ───────────── Bringing older matches up to date ───────────── */

/**
 * Makes a match recorded with an earlier version follow today's rules. It is
 * safe to run on every match, as often as needed: a match that is already
 * right is left untouched. Returns true when something was changed.
 *   - retired event types are renamed (RETIRED_TYPES)
 *   - a mark on the side where that ball cannot land loses its position
 *     (the point and the player are kept)
 *   - rallies recorded after a set was already won are taken out of the set
 *     (kept aside in set.dropped, so nothing is destroyed)
 *   - a team has MAX_TIMEOUTS time-outs per set: any beyond that are taken out the same way
 *   - the match roster only names players of the match, and never misses one who played
 */
export function normalizeMatch(match) {
  if (!match || !Array.isArray(match.sets)) return false;
  let changed = false;
  if (Array.isArray(match.roster) && Array.isArray(match.team?.players)) {
    const before = match.roster.join();
    if (setMatchRoster(match, match.roster).join() !== before) changed = true;
  }
  for (const set of match.sets) {
    if (!Array.isArray(set.events)) continue;
    const target = setTarget(match, set.n);
    const score = { us: 0, them: 0 };
    let over = false;
    const kept = [];
    const dropped = [];
    const timeouts = { us: 0, them: 0 };
    for (const ev of set.events) {
      if (ev.type === 'timeout' && ++timeouts[ev.side === 'them' ? 'them' : 'us'] > MAX_TIMEOUTS) {
        dropped.push(ev);
        continue;
      }
      if (RETIRED_TYPES[ev.type]) {
        ev.type = RETIRED_TYPES[ev.type];
        changed = true;
      }
      const def = TYPES[ev.type];
      if (def && over) {
        dropped.push(ev);
        continue;
      }
      if (def && ev.to) {
        const ok = def.loc ? landingPoint(ev.type, ev.to) : null;
        if (!ok) {
          delete ev.to;
          delete ev.from;
          changed = true;
        } else if (ok !== ev.to) {
          ev.to = ok;
          changed = true;
        }
      }
      if (def?.winner) score[def.winner]++;
      else if (ev.type === 'adj') {
        const side = ev.side === 'them' ? 'them' : 'us';
        score[side] = Math.max(0, score[side] + (ev.d < 0 ? -1 : 1));
      }
      else if (ev.type === 'final') Object.assign(score, { us: ev.us, them: ev.them });
      over = Math.max(score.us, score.them) >= target && Math.abs(score.us - score.them) >= 2;
      kept.push(ev);
    }
    if (dropped.length) {
      set.events = kept;
      set.dropped = [...(set.dropped || []), ...dropped];
      changed = true;
    }
  }
  return changed;
}

/** Sets won so far (only finished sets count) and whether the match is decided. */
export function matchScore(match) {
  let us = 0;
  let them = 0;
  const sets = [];
  for (const set of match.sets) {
    const st = replay(set);
    sets.push({ n: set.n, us: st.us, them: st.them, finished: !!set.finished });
    if (!set.finished) continue;
    if (st.us > st.them) us++;
    else if (st.them > st.us) them++;
  }
  const need = Math.ceil(match.bestOf / 2);
  const winner = us >= need ? 'us' : them >= need ? 'them' : null;
  return { us, them, sets, need, winner, decided: !!winner };
}

export function currentSet(match) {
  const last = match.sets[match.sets.length - 1];
  return last && !last.finished ? last : null;
}

/** Sensible defaults for the next set: change ends, alternate first serve, keep the starting six. */
export function nextSetDefaults(match) {
  const prev = match.sets[match.sets.length - 1];
  if (!prev) return { ourSide: 'left', firstServe: 'us', lineup: null, liberos: [] };
  const st = replay(prev);
  // a set entered by its score alone has no lineup: take the last one we know
  const known = [...match.sets].reverse().find((s) => s.lineup) || prev;
  return {
    ourSide: flipSide(st.side),
    firstServe: other(prev.firstServe || 'us'),
    lineup: known.lineup ? [...known.lineup] : null,
    liberos: [...(known.liberos || [])],
  };
}

/** Players not on court and not libero, for the bench / substitutions. */
export function benchPlayers(match, set, st) {
  const used = new Set([...(st.lineup || []), ...(set.liberos || [])]);
  return sortPlayers(matchPlayers(match).filter((p) => !used.has(p.id)));
}

/* ───────────── Who is here for this match ───────────── */

/**
 * The players of this match (on court or on the bench), as opposed to the team's whole
 * pool. match.roster lists their ids. Without it (a match from before, or a coach who
 * never chose) every active player of the pool is in.
 */
export function matchPlayers(match) {
  if (!Array.isArray(match.roster)) return match.team.players.filter((p) => p.active !== false);
  const here = new Set(match.roster);
  return match.team.players.filter((p) => here.has(p.id));
}

/** The pool a match roster is chosen from: active players, plus anyone already on the list. */
export function matchPool(match) {
  const here = new Set(Array.isArray(match.roster) ? match.roster : []);
  return match.team.players.filter((p) => p.active !== false || here.has(p.id));
}

/** Ids of the players who already took part in the match: lineups, liberos, substitutions, actions. */
export function playersUsed(match) {
  const used = new Set();
  const add = (id) => id && used.add(id);
  for (const set of match.sets) {
    (set.lineup || []).forEach(add);
    (set.liberos || []).forEach(add);
    for (const ev of set.events || []) {
      add(ev.playerId);
      if (ev.type === 'sub') {
        add(ev.in);
        add(ev.out);
      }
    }
  }
  return used;
}

/** In how many of these matches the player took part (lineup, libero, substitution or an action). */
export function matchesPlayed(playerId, matches) {
  return matches.filter((m) => playersUsed(m).has(playerId)).length;
}

/** Says who is here. A player who already took part stays on the list whatever is asked. */
export function setMatchRoster(match, ids) {
  const keep = new Set([...ids, ...playersUsed(match)]);
  match.roster = match.team.players.filter((p) => keep.has(p.id)).map((p) => p.id);
  return match.roster;
}

/** Position (1..6) of the setter on court, or null when there is not exactly one setter. */
export function setterPosition(match, lineup) {
  if (!lineup) return null;
  const idx = lineup
    .map((id, i) => (playerById(match, id)?.pos === 'S' ? i : -1))
    .filter((i) => i >= 0);
  return idx.length === 1 ? idx[0] + 1 : null;
}

export function touch(obj) {
  obj.updatedAt = Date.now();
  return obj;
}
