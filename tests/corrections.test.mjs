// Scores kept outside the statistics, optional players, new in-play types and the limits around them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TYPES, SCHEMA, MAX_TIMEOUTS, OUR_ERROR_TYPES, BEATEN_TYPES, newTeam, newPlayer, newMatch, newSet, makeEvent, replay,
  matchScore, finalScoreProblem, adjustScore, setFinalScore, trackedRallies, reopenMatch, normalizeMatch, landingPoint,
} from '../js/model.js';
import { summarize, zeroCounts, setStats, matchStats, seasonStats } from '../js/stats.js';

const IDS = ['A', 'B', 'C', 'D', 'E', 'F'];
const E = (type, f) => makeEvent(type, f);
const times = (n, type, f) => Array.from({ length: n }, () => E(type, f));
const adj = (side, d) => E('adj', { side, d });
const score = (set) => { const st = replay(set); return [st.us, st.them]; };

function mkMatch(o) {
  const team = newTeam('Us');
  team.players = IDS.map((id, i) => Object.assign(newPlayer(i + 1, 'P' + id), { id }));
  return newMatch(team, o);
}
/** Adds a set to the match and returns it. */
function addSet(match, events = [], { finished = false, scoreOnly, ...o } = {}) {
  const s = newSet(match, { lineup: IDS, firstServe: 'us', ...o });
  s.events = events;
  s.finished = finished;
  if (scoreOnly) s.scoreOnly = true;
  match.sets.push(s);
  return s;
}
const byId = (ms, id) => ms.players.find((p) => p.id === id);

test('constants: schema 2, two time-outs, reception is not one of our faults', () => {
  assert.equal(SCHEMA, 2);
  assert.equal(mkMatch().schema, 2);
  assert.equal(MAX_TIMEOUTS, 2);
  assert.deepEqual(OUR_ERROR_TYPES, ['serve_err', 'att_err', 'direct_err']);
  assert.deepEqual(BEATEN_TYPES, ['rec_err', 'opp_kill', 'opp_tip', 'opp_block']);
});

test('new in-play types: no point, no serve change, and they land on the right side', () => {
  const s = addSet(mkMatch(), ['x_tip', 'x_free', 'x_opp_tip', 'x_opp_free'].map((t) => E(t)), { firstServe: 'them' });
  const st = replay(s);
  assert.deepEqual([st.us, st.them, st.serving, st.rotCount, st.points.length], [0, 0, 'them', 0, 0]);
  for (const t of ['x_tip', 'x_free']) assert.equal(landingPoint(t, { x: 4, y: 3 }), null, t);
  for (const t of ['x_opp_tip', 'x_opp_free']) assert.equal(landingPoint(t, { x: 14, y: 3 }), null, t);
});

test('a tip in play is an attack in play, a free ball is not', () => {
  const m = mkMatch();
  addSet(m, ['x_attack', 'x_tip', 'x_free'].map((t) => E(t, { playerId: 'B' })));
  const B = byId(matchStats(m), 'B');
  assert.equal(B.att.inPlay, 2);
  assert.equal(B.att.total, 2);
  assert.equal(B.counts.x_free, 1);
});

test("'opt' events count for the team with or without a player, and only the named one gets them", () => {
  const opt = Object.keys(TYPES).filter((t) => TYPES[t].player === 'opt');
  assert.deepEqual(opt.sort(), ['opp_kill', 'opp_tip', 'x_opp_attack', 'x_opp_free', 'x_opp_serve', 'x_opp_tip']);
  const m = mkMatch();
  addSet(m, opt.flatMap((t) => [E(t), E(t, { playerId: 'C' })]), { lineup: null });
  const ms = matchStats(m);
  for (const t of opt) {
    assert.equal(ms.counts[t], 2, t);
    assert.equal(byId(ms, 'C').counts[t], 1, t);
    assert.equal(ms.teamCounts[t], 0, t); // not one of our actions missing a player
  }
  assert.equal(ms.summary.oppEarned, 4);
  assert.equal(ms.summary.pointsThem, 4);
  assert.deepEqual(ms.players.map((p) => p.id), ['C']);
  assert.equal(byId(ms, 'C').pm, -2);
});

test('per-player split: one of each beaten type', () => {
  const m = mkMatch();
  addSet(m, ['kill', 'kill', 'block', 'serve_err', 'att_err', 'direct_err', 'rec_err', 'opp_kill', 'opp_tip', 'opp_block']
    .map((t) => E(t, { playerId: 'B' })));
  const B = byId(matchStats(m), 'B');
  assert.deepEqual([B.points, B.faults, B.reception, B.defence, B.blocked], [3, 3, 1, 2, 1]);
  assert.equal(B.pm, -4); // 3 points - 3 faults - 4 beaten
  const season = seasonStats([m]);
  const per = byId(season, 'B').perMatch[0];
  assert.deepEqual([per.faults, per.reception, per.defence, per.blocked, per.pm], [3, 1, 2, 1, -4]);
  const c = zeroCounts();
  c.rec_err = 3;
  assert.equal(summarize(c).faults, 0);
  assert.equal(summarize(c).pointsThem, 3);
});

test("adj '-' at 0 does nothing", () => {
  const s = addSet(mkMatch(), [adj('us', -1), adj('them', -1)], { firstServe: 'them' });
  const st = replay(s);
  assert.deepEqual([st.us, st.them, st.serving, st.points.length], [0, 0, 'them', 0]);
  assert.deepEqual(st.untracked, { us: 0, them: 0 });
  s.events = [];
  assert.equal(adjustScore(s, 'us', -1), false);
  assert.deepEqual(s.events, []);
});

test("adj '+' passes the serve and rotates like a won rally; '-' does neither", () => {
  const s = addSet(mkMatch(), [adj('us', 1)], { firstServe: 'them' });
  let st = replay(s);
  assert.deepEqual([st.us, st.serving, st.rotCount], [1, 'us', 1]);
  assert.deepEqual(st.lineup, ['B', 'C', 'D', 'E', 'F', 'A']);
  assert.equal(st.points[0].untracked, true);
  s.events.push(adj('us', 1)); // we already serve: no second rotation
  assert.equal(replay(s).rotCount, 1);
  s.events.push(adj('them', 1));
  st = replay(s);
  assert.deepEqual([st.us, st.them, st.serving, st.rotCount], [2, 1, 'them', 1]);
  s.events.push(adj('them', -1));
  st = replay(s);
  assert.deepEqual([st.them, st.serving, st.rotCount], [0, 'them', 1]);
  assert.deepEqual(st.untracked, { us: 2, them: 0 });
});

test("adjustScore: '-' right after '+' takes the '+' back, serve and rotation included", () => {
  const s = addSet(mkMatch(), [], { firstServe: 'them' });
  assert.equal(adjustScore(s, 'us', 1), true);
  assert.equal(adjustScore(s, 'us', -1), true);
  assert.deepEqual(s.events, []);
  assert.deepEqual(replay(s).lineup, IDS);
  assert.equal(replay(s).serving, 'them');
  // the other side's correction in between does not hide ours
  adjustScore(s, 'us', 1);
  adjustScore(s, 'them', 1);
  adjustScore(s, 'us', -1);
  assert.deepEqual(s.events.map((e) => [e.side, e.d]), [['them', 1]]);
});

test("adjustScore: '+' right after a mistaken '-' takes the '-' back, and the serve stays where it was", () => {
  // 1-1, we serve; '-' then '+' on the opponent is a tap on the wrong button, not a point for them
  const s = addSet(mkMatch(), [E('opp_kill'), E('kill')]);
  assert.equal(replay(s).serving, 'us');
  assert.equal(adjustScore(s, 'them', -1), true);
  assert.deepEqual(score(s), [1, 0]);
  assert.equal(adjustScore(s, 'them', 1), true);
  assert.deepEqual(s.events.map((e) => e.type), ['opp_kill', 'kill']);
  assert.deepEqual(score(s), [1, 1]);
  assert.equal(replay(s).serving, 'us');
  // on the other side nothing is cancelled: it is a correction of its own
  adjustScore(s, 'them', -1);
  adjustScore(s, 'us', 1);
  assert.deepEqual(s.events.map((e) => e.type), ['opp_kill', 'kill', 'adj', 'adj']);
  assert.deepEqual(score(s), [2, 0]);
});

test("adjustScore: after a rally, '-' is recorded and the rally stays in the statistics", () => {
  const s = addSet(mkMatch(), [adj('us', 1), E('kill')]);
  assert.equal(adjustScore(s, 'us', -1), true);
  assert.deepEqual(s.events.map((e) => e.type), ['adj', 'kill', 'adj']);
  assert.equal(s.events[2].d, -1);
  assert.deepEqual(score(s), [1, 0]);
  assert.equal(replay(s).untracked.us, 0);
  assert.equal(setStats(mkMatch(), s).counts.kill, 1);
});

test('final: sets the score, the difference is untracked, also when lower than tracked', () => {
  const s = addSet(mkMatch(), [...times(5, 'kill'), ...times(3, 'opp_kill'), E('final', { us: 3, them: 7 })]);
  const st = replay(s);
  assert.deepEqual([st.us, st.them], [3, 7]);
  assert.deepEqual(st.untracked, { us: -2, them: 4 });
  assert.equal(st.points.at(-1).untracked, true);
  assert.equal(st.points.at(-1).winner, null);
  assert.equal(st.serving, 'them'); // a typed score moves neither serve nor rotation
});

test('setFinalScore replaces an earlier one, adds nothing when it matches, does not finish the set', () => {
  const s = addSet(mkMatch(), times(2, 'kill'));
  setFinalScore(s, 25, 20);
  setFinalScore(s, 25, 18);
  assert.equal(s.events.filter((e) => e.type === 'final').length, 1);
  assert.deepEqual(score(s), [25, 18]);
  assert.deepEqual(replay(s).untracked, { us: 23, them: 18 });
  assert.equal(s.finished, false);
  setFinalScore(s, 2, 0);
  assert.deepEqual(s.events.map((e) => e.type), ['kill', 'kill']);
});

test('finalScoreProblem: normal and deciding set', () => {
  const m = mkMatch({ bestOf: 5 });
  const cases = [
    [1, 25, 20, null], [1, 20, 25, null], [1, 25, 23, null], [1, 27, 25, null], [1, 25, 27, null],
    [1, 26, 25, 'gap'], [1, 25, 24, 'gap'], [1, 25, 25, 'tie'], [1, 0, 0, 'tie'], [1, 20, 15, 'short'],
    [1, 30, 20, 'over'], [1, 26, 23, 'over'],
    [5, 15, 10, null], [5, 17, 15, null], [5, 15, 14, 'gap'], [5, 14, 10, 'short'], [5, 25, 20, 'over'],
  ];
  for (const [n, us, them, why] of cases) assert.equal(finalScoreProblem(m, n, us, them), why, `set ${n} ${us}-${them}`);
  assert.equal(finalScoreProblem(mkMatch({ bestOf: 3 }), 3, 15, 9), null);
});

test('trackedRallies: rallies only, none for a set known by its score', () => {
  const s = addSet(mkMatch(), [E('kill'), E('x_serve'), adj('us', 1), E('opp_kill'), E('timeout', { side: 'us' }), E('final', { us: 25, them: 3 })]);
  assert.equal(trackedRallies(s), 2);
  s.scoreOnly = true;
  assert.equal(trackedRallies(s), 0);
});

test('reopenMatch: a decided match reopens its last set only', () => {
  const m = mkMatch({ bestOf: 3 });
  const first = addSet(m, times(25, 'kill'), { finished: true });
  const last = addSet(m, times(25, 'kill'), { finished: true });
  m.done = true;
  reopenMatch(m);
  assert.deepEqual([m.done, first.finished, last.finished], [false, true, false]);
});

test("reopenMatch: a decided match whose last set holds a 'final' keeps that score", () => {
  const m = mkMatch({ bestOf: 3 });
  addSet(m, [E('final', { us: 25, them: 10 })], { finished: true });
  const last = addSet(m, [E('kill'), E('final', { us: 25, them: 19 })], { finished: true });
  m.done = true;
  reopenMatch(m);
  assert.equal(last.finished, false);
  assert.deepEqual(score(last), [25, 19]);
  assert.equal(last.events.length, 2);
  assert.equal(matchScore(m).decided, false);
});

test('reopenMatch: undecided, a completed set stays finished, a stopped one can go on', () => {
  for (const [us, them, finished] of [[25, 19, true], [12, 9, false]]) {
    const m = mkMatch();
    const s = addSet(m, [E('final', { us, them })], { finished: true });
    m.done = true;
    reopenMatch(m);
    assert.deepEqual([m.done, s.finished], [false, finished], `${us}-${them}`);
  }
  const empty = mkMatch();
  empty.done = true;
  reopenMatch(empty);
  assert.equal(empty.done, false);
});

test('normalizeMatch: time-outs beyond two per side per set are set aside, once', () => {
  const m = mkMatch();
  const us = times(3, 'timeout', { side: 'us' });
  const them = times(2, 'timeout', { side: 'them' });
  const s1 = addSet(m, [...us, ...them]);
  const s2 = addSet(m, times(2, 'timeout', { side: 'us' }));
  assert.equal(normalizeMatch(m), true);
  assert.deepEqual(replay(s1).timeouts, { us: 2, them: 2 });
  assert.deepEqual(s1.dropped, [us[2]]);
  assert.equal(s2.dropped, undefined);
  const after = JSON.stringify(m);
  assert.equal(normalizeMatch(m), false);
  assert.equal(JSON.stringify(m), after);
});

test("normalizeMatch counts 'adj' and 'final' when deciding that a set was over", () => {
  const m = mkMatch();
  const byAdj = addSet(m, [...times(24, 'kill'), adj('us', 1), E('opp_kill')]);
  const byFinal = addSet(m, [E('final', { us: 24, them: 20 }), E('kill'), E('kill')]);
  const takenBack = addSet(m, [...times(24, 'kill'), adj('us', 1), adj('us', -1), E('opp_kill')]);
  assert.equal(normalizeMatch(m), true);
  assert.deepEqual(score(byAdj), [25, 0]);
  assert.deepEqual(score(byFinal), [25, 20]);
  assert.equal(byFinal.dropped.length, 1);
  assert.deepEqual(score(takenBack), [24, 1]);
  assert.equal(takenBack.dropped, undefined);
  assert.equal(normalizeMatch(m), false);
});

test('setStats: untracked points are in the score, flagged, and break runs', () => {
  const m = mkMatch();
  const s = addSet(m, [E('kill'), E('kill'), adj('us', 1), E('kill'), E('final', { us: 25, them: 20 })]);
  const ss = setStats(m, s);
  assert.deepEqual([ss.tracked, ss.scoreOnly], [3, false]);
  assert.deepEqual(ss.score, { us: 25, them: 20 });
  assert.deepEqual(ss.untracked, { us: 22, them: 20 });
  assert.equal(ss.summary.pointsUs, 3);
  assert.deepEqual(ss.timeline.map((p) => !!p.untracked), [false, false, true, false, true]);
  assert.deepEqual(ss.runs, { us: 2, them: 0 });
  const ms = matchStats(m);
  assert.deepEqual(ms.untracked, { us: 22, them: 20 });
  assert.equal(ms.rotations.reduce((n, r) => n + r.total, 0), 3);
});

test('a scoreOnly set gives no player or team figures but counts in sets won', () => {
  const m = mkMatch({ bestOf: 3 });
  addSet(m, [...times(20, 'opp_kill'), ...times(25, 'kill', { playerId: 'B' })], { finished: true, lineup: null });
  const s = addSet(m, [E('kill', { playerId: 'C', to: { x: 12, y: 3 } }), E('direct_err'), E('final', { us: 25, them: 18 })],
    { finished: true, scoreOnly: true });
  const ss = setStats(m, s);
  assert.deepEqual([ss.scoreOnly, ss.tracked, ss.timeline.length, ss.won], [true, 0, 0, true]);
  assert.deepEqual(ss.untracked, { us: 25, them: 18 });
  const ms = matchStats(m);
  assert.deepEqual(ms.setsWon, { us: 2, them: 0 });
  assert.deepEqual(ms.players.map((p) => p.id), ['B']);
  assert.equal(ms.players[0].setsPlayed, 1);
  assert.deepEqual([ms.counts.kill, ms.counts.direct_err, ms.teamCounts.direct_err], [25, 0, 0]);
  assert.deepEqual([ms.marks.length, ms.rotations.length], [0, 0]);
  assert.deepEqual(ms.untracked, { us: 25, them: 18 });
});

test('seasonStats: averages per set use tracked sets only', () => {
  const m = mkMatch({ bestOf: 3, date: '2026-01-01' });
  addSet(m, [E('kill'), E('kill'), E('att_err')], { finished: true });
  addSet(m, [E('final', { us: 25, them: 18 })], { finished: true, scoreOnly: true });
  const only = mkMatch({ bestOf: 3, date: '2026-01-02' });
  addSet(only, [E('final', { us: 10, them: 25 })], { finished: true, scoreOnly: true });
  only.done = true;
  const season = seasonStats([m, only]);
  assert.equal(season.setsPlayed, 1);
  assert.deepEqual(season.matches.map((x) => [x.setsPlayed, x.pointsPerSet, x.faultsPerSet]), [[1, 2, 1], [0, null, null]]);
  assert.deepEqual(season.record, { won: 1, lost: 1, setsWon: 2, setsLost: 1 });
});
