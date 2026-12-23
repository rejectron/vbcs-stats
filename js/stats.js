/* VBCS Stats — statistics. Pure functions over matches (no DOM, no storage).
 *
 * Vocabulary
 *   counts      { [eventType]: number } for every key of TYPES
 *   our points  earned = ace + kill + tip + block; given to us = opponent faults
 *   our faults  serve_err + att_err + direct_err: the points we give away
 *   reception   rec_err: their ace on one of ours. Counted apart from our faults, because a
 *               good serve earns that point; every screen uses this same split
 *   defence     opp_kill + opp_tip, when the player who was beaten is named
 *   blocked     opp_block: our attack stuffed by their block (a lost point, not a "faute")
 *   untracked   points of the score that were never logged (added with +/−, or a set
 *               entered by its score): in the score, in no other figure
 */
import {
  TYPES,
  OUR_POINT_TYPES,
  OUR_ERROR_TYPES,
  OPP_ERROR_TYPES,
  BEATEN_TYPES,
  trackedRallies,
  replay,
  sortPlayers,
  setterPosition,
} from './model.js';
import { seasonOf } from './seasons.js';

export const zeroCounts = () => Object.fromEntries(Object.keys(TYPES).map((k) => [k, 0]));
const sum = (counts, keys) => keys.reduce((n, k) => n + (counts[k] || 0), 0);
const addCounts = (into, from) => {
  for (const k of Object.keys(from)) into[k] = (into[k] || 0) + from[k];
  return into;
};

/** Headline numbers derived from a counts object. */
export function summarize(counts) {
  const earned = sum(counts, OUR_POINT_TYPES);
  const gifted = sum(counts, OPP_ERROR_TYPES); // points the opponent gave us
  const faults = sum(counts, OUR_ERROR_TYPES); // points we gave them
  const oppEarned = counts.opp_kill + counts.opp_tip + counts.opp_block;
  return {
    pointsUs: earned + gifted,
    pointsThem: faults + counts.rec_err + oppEarned,
    earned, // our winners
    gifted, // opponent faults
    faults, // our faults (= points offered to them), reception excluded
    oppEarned, // their winners, excluding aces (see oppAces)
    oppAces: counts.rec_err, // = our reception faults
  };
}

function emptyPlayerStat(p) {
  return {
    id: p.id,
    number: p.number,
    name: p.name,
    pos: p.pos,
    counts: zeroCounts(),
    points: 0, // ace + kill + tip + block
    faults: 0, // serve + attack + direct
    reception: 0, // aces taken on her
    defence: 0, // their attacks and tips that beat her
    blocked: 0, // attacks stuffed
    pm: 0, // points − every point lost on her (faults, reception, defence, blocked)
    att: { kills: 0, errors: 0, blocked: 0, inPlay: 0, total: 0, eff: null }, // eff = (kills − errors − blocked) / total
    srv: { total: 0, aces: 0, errors: 0, won: 0, lost: 0, known: false }, // rallies served (needs a lineup)
    setsPlayed: 0,
  };
}

function finishPlayerStat(s) {
  const c = s.counts;
  s.points = sum(c, OUR_POINT_TYPES);
  s.faults = sum(c, OUR_ERROR_TYPES);
  s.reception = c.rec_err;
  s.defence = c.opp_kill + c.opp_tip;
  s.blocked = c.opp_block;
  s.pm = s.points - s.faults - sum(c, BEATEN_TYPES);
  s.att.kills = c.kill + c.tip;
  s.att.errors = c.att_err;
  s.att.blocked = c.opp_block;
  s.att.inPlay = c.x_attack + c.x_tip; // a free ball is not an attack
  s.att.total = s.att.kills + s.att.errors + s.att.blocked + s.att.inPlay;
  s.att.eff = s.att.total ? (s.att.kills - s.att.errors - s.att.blocked) / s.att.total : null;
  s.srv.aces = c.ace;
  s.srv.errors = c.serve_err;
  if (!s.srv.known) s.srv.total = c.ace + c.serve_err + c.x_serve;
  return s;
}

/** Longest scoring run of each side within one set's rally list. */
function longestRuns(points) {
  const best = { us: 0, them: 0 };
  let side = null;
  let len = 0;
  for (const p of points) {
    if (p.untracked) {
      side = null; // what happened there is unknown: a run never goes across it
      continue;
    }
    if (p.winner === side) len++;
    else {
      side = p.winner;
      len = 1;
    }
    if (len > best[side]) best[side] = len;
  }
  return best;
}

/** Stats for one set. */
export function setStats(match, set) {
  const st = replay(set);
  const counts = zeroCounts();
  if (!set.scoreOnly) for (const ev of set.events) if (TYPES[ev.type]) counts[ev.type]++;
  const finished = !!set.finished;
  return {
    n: set.n,
    finished,
    won: finished && st.us !== st.them ? st.us > st.them : null,
    score: { us: st.us, them: st.them },
    counts,
    summary: summarize(counts),
    /** rallies in the statistics; 0 = only the score of this set is known */
    tracked: trackedRallies(set),
    scoreOnly: !!set.scoreOnly,
    /** points of the score that no statistic explains */
    untracked: set.scoreOnly ? { us: st.us, them: st.them } : { ...st.untracked },
    /** one entry per rally: { n, us, them, winner, type, playerId, serving, server, untracked } */
    timeline: (set.scoreOnly ? [] : st.points).map((p, i) => ({
      n: i + 1,
      us: p.us,
      them: p.them,
      winner: p.winner,
      type: p.ev.type,
      playerId: p.ev.playerId || null,
      serving: p.servingBefore,
      server: p.servingBefore === 'us' && p.lineupBefore ? p.lineupBefore[0] : null,
      ...(p.untracked ? { untracked: true, ev: p.ev } : {}),
    })),
    runs: longestRuns(set.scoreOnly ? [] : st.points),
    timeouts: st.timeouts,
    subs: st.subs,
    hasLineup: !!set.lineup,
    notes: set.notes || '',
  };
}

/**
 * Stats for a match.
 *   opts.sets  array of set numbers to include (default: all sets)
 * Returns
 *   sets        setStats() of every set of the match (not filtered)
 *   included    set numbers actually aggregated
 *   setsWon     { us, them }
 *   counts      totals over the included sets
 *   bySet       { [type]: [count in set 1, set 2, …] } over ALL sets
 *   summary     summarize(counts)
 *   players     per-player stats (see emptyPlayerStat), sorted by jersey number,
 *               only players who appear (lineup, libero, substitution or an action)
 *   teamCounts  counts of our actions recorded without a player
 *   rotations   [{ p1, setterPos, serveWon, serveLost, recvWon, recvLost, total, diff,
 *                  sideOut (recvWon / receptions), breakPt (serveWon / services) }]
 *               keyed by the player in position I; empty when no lineup was entered
 *   runs        { us, them } longest runs over the included sets
 *   marks       events with a location, each { ...event, set: n }
 *   untracked   { us, them } points of the included sets that are only in the score
 */
export function matchStats(match, { sets: only = null } = {}) {
  const sets = match.sets.map((s) => setStats(match, s));
  const include = (n) => !only || only.includes(n);
  const counts = zeroCounts();
  const teamCounts = zeroCounts();
  const bySet = Object.fromEntries(Object.keys(TYPES).map((k) => [k, sets.map((s) => s.counts[k])]));
  const pstats = new Map();
  const stat = (id) => {
    if (!pstats.has(id)) {
      const p = match.team.players.find((x) => x.id === id);
      if (!p) return null;
      pstats.set(id, emptyPlayerStat(p));
    }
    return pstats.get(id);
  };
  const rot = new Map();
  const runs = { us: 0, them: 0 };
  const marks = [];
  const setsWon = { us: 0, them: 0 };
  const untracked = { us: 0, them: 0 };

  for (const set of match.sets) {
    const ss = sets[set.n - 1] || setStats(match, set);
    if (ss.won === true) setsWon.us++;
    else if (ss.won === false) setsWon.them++;
    if (!include(set.n)) continue;
    addCounts(counts, ss.counts);
    untracked.us += ss.untracked.us;
    untracked.them += ss.untracked.them;
    if (ss.scoreOnly || (set.finished && !ss.tracked)) continue; // only its score is known: nobody "played" it here
    runs.us = Math.max(runs.us, ss.runs.us);
    runs.them = Math.max(runs.them, ss.runs.them);

    const appeared = new Set([...(set.lineup || []), ...(set.liberos || [])]);
    for (const ev of set.events) {
      const def = TYPES[ev.type];
      if (ev.type === 'sub') {
        appeared.add(ev.in);
        continue;
      }
      if (!def) continue;
      if (ev.to) marks.push({ ...ev, set: set.n });
      if (ev.playerId) {
        const s = stat(ev.playerId);
        if (s) {
          s.counts[ev.type]++;
          appeared.add(ev.playerId);
        }
      } else if (def.player && def.player !== 'opt') {
        teamCounts[ev.type]++;
      }
    }
    for (const id of appeared) {
      const s = stat(id);
      if (s) s.setsPlayed++;
    }

    // serving and rotation figures need to know who was where at each rally
    const st = replay(set);
    for (const p of st.points) {
      if (!p.lineupBefore || p.untracked) continue;
      const p1 = p.lineupBefore[0];
      if (!rot.has(p1)) {
        rot.set(p1, { p1, setterPos: setterPosition(match, p.lineupBefore), serveWon: 0, serveLost: 0, recvWon: 0, recvLost: 0 });
      }
      const r = rot.get(p1);
      const won = p.winner === 'us';
      if (p.servingBefore === 'us') {
        won ? r.serveWon++ : r.serveLost++;
        const s = stat(p1);
        if (s) {
          s.srv.known = true;
          s.srv.total++;
          won ? s.srv.won++ : s.srv.lost++;
        }
      } else {
        won ? r.recvWon++ : r.recvLost++;
      }
    }
  }

  const players = sortPlayers([...pstats.values()].map(finishPlayerStat));
  const rotations = [...rot.values()].map((r) => {
    const serves = r.serveWon + r.serveLost;
    const recvs = r.recvWon + r.recvLost;
    return {
      ...r,
      total: serves + recvs,
      diff: r.serveWon + r.recvWon - r.serveLost - r.recvLost,
      sideOut: recvs ? r.recvWon / recvs : null,
      breakPt: serves ? r.serveWon / serves : null,
    };
  });

  return {
    sets,
    included: sets.map((s) => s.n).filter(include),
    setsWon,
    counts,
    bySet,
    summary: summarize(counts),
    players,
    teamCounts,
    rotations,
    runs,
    marks,
    untracked,
  };
}

/** Best performers of a match/season from a players array (ties: first by jersey number). */
export function highlights(players) {
  const top = (fn, min = 1) => {
    let best = null;
    for (const p of players) {
      const v = fn(p);
      if (v >= min && (!best || v > best.value)) best = { player: p, value: v };
    }
    return best;
  };
  return {
    scorer: top((p) => p.points),
    plusMinus: top((p) => p.pm),
    server: top((p) => p.srv.aces),
    attacker: top((p) => p.att.kills),
    blocker: top((p) => p.counts.block),
  };
}

/**
 * Season view over many matches of one team (teamId; null = every match).
 * Returns
 *   matches   chronological [{ id, date, opponent, place, done, setsWon, setScores:[{us,them}],
 *               setsPlayed (sets with statistics), counts, summary, faultsPerSet, pointsPerSet }]
 *   record    { won, lost, setsWon, setsLost }
 *   counts, summary, setsPlayed
 *   players   like matchStats().players plus matches (played) and perMatch:
 *               [{ matchId, points, faults, reception, defence, blocked, pm, sets, errors: { type: n } }] aligned with `matches`
 *               (null where the player did not play)
 */
export function seasonStats(matches, teamId = null) {
  const list = matches
    .filter((m) => (!teamId || m.teamId === teamId) && m.sets.length)
    .sort((a, b) => (a.date || '').localeCompare(b.date || '') || a.createdAt - b.createdAt);
  const counts = zeroCounts();
  const record = { won: 0, lost: 0, setsWon: 0, setsLost: 0 };
  const agg = new Map();
  let setsPlayed = 0;
  const out = [];

  list.forEach((m, mi) => {
    const ms = matchStats(m);
    const played = ms.sets.filter((s) => s.tracked > 0).length; // averages per set: only sets that were tracked
    setsPlayed += played;
    addCounts(counts, ms.counts);
    record.setsWon += ms.setsWon.us;
    record.setsLost += ms.setsWon.them;
    if (m.done || ms.setsWon.us + ms.setsWon.them > 0) {
      if (ms.setsWon.us > ms.setsWon.them) record.won++;
      else if (ms.setsWon.them > ms.setsWon.us) record.lost++;
    }
    out.push({
      id: m.id,
      teamId: m.teamId,
      teamName: m.team?.name || '',
      date: m.date,
      season: seasonOf(m),
      opponent: m.opponent,
      place: m.place,
      done: !!m.done,
      setsWon: ms.setsWon,
      setScores: ms.sets.map((s) => s.score),
      setsPlayed: played,
      counts: ms.counts,
      summary: ms.summary,
      faultsPerSet: played ? ms.summary.faults / played : null,
      pointsPerSet: played ? ms.summary.earned / played : null,
    });
    for (const p of ms.players) {
      if (!agg.has(p.id)) {
        const base = emptyPlayerStat(p);
        base.matches = 0;
        base.perMatch = list.map(() => null);
        agg.set(p.id, base);
      }
      const a = agg.get(p.id);
      a.number = p.number; // latest roster data wins
      a.name = p.name;
      a.pos = p.pos;
      addCounts(a.counts, p.counts);
      a.setsPlayed += p.setsPlayed;
      a.matches++;
      if (p.srv.known) {
        a.srv.known = true;
        a.srv.total += p.srv.total;
        a.srv.won += p.srv.won;
        a.srv.lost += p.srv.lost;
      }
      a.perMatch[mi] = { matchId: m.id, points: p.points, faults: p.faults, reception: p.reception, defence: p.defence, blocked: p.blocked, pm: p.pm, sets: p.setsPlayed,
        errors: Object.fromEntries(OUR_ERROR_TYPES.map((k) => [k, p.counts[k]])) };
    }
  });

  return {
    matches: out,
    record,
    counts,
    summary: summarize(counts),
    setsPlayed,
    players: sortPlayers([...agg.values()].map(finishPlayerStat)),
  };
}
