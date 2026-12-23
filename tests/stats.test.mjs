import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TYPES, OUR_POINT_TYPES, OPP_ERROR_TYPES, newTeam, newPlayer, newMatch, newSet, makeEvent, setWinnerByRules, replay,
} from '../js/model.js';
import { summarize, zeroCounts, matchStats, highlights, seasonStats } from '../js/stats.js';
import { demoData } from '../js/demo.js';

const IDS = ['A', 'B', 'C', 'D', 'E', 'F'];
const E = (type, f) => makeEvent(type, f);

function mkTeam() {
  const team = newTeam('Us');
  const spec = [['A', 1, 'Anna', 'S'], ['B', 2, 'Bea', 'OH'], ['C', 3, 'Cleo', 'MB'], ['D', 4, 'Dora', 'OPP'],
    ['E', 5, 'Eli', 'OH'], ['F', 6, 'Fay', 'MB'], ['G', 7, 'Gia', 'OH'], ['L', 9, 'Lola', 'L']];
  team.players = spec.map(([id, n, nm, pos]) => Object.assign(newPlayer(n, nm, pos), { id }));
  return team;
}

/**
 * Hand-built match. Set 1 (lineup A..F, libero L, we serve first, not finished) ends 7-7:
 *  #  event                       score  serving-before  p1 before   rally result for p1
 *  1  ace A (to)                  1-0    us              A           serve won
 *  2  x_serve A (to)              extra
 *  3  serve_err A                 1-1    us              A           serve lost
 *  4  opp_kill                    1-2    them            A           recv lost
 *  5  att_err B (to)              1-3    them            A           recv lost
 *  6  kill C                      2-3    them            A           recv won -> rot B C D E F A
 *  7  kill D                      3-3    us              B           serve won
 *  8  opp_block (E blocked)       3-4    us              B           serve lost
 *  9  opp_serve_err               4-4    them            B           recv won -> rot C D E F A B
 * 10  block F                     5-4    us              C           serve won
 * 11  opp_direct_err              6-4    us              C           serve won
 * 12  opp_tip                     6-5    us              C           serve lost
 * 13  rec_err E                   6-6    them            C           recv lost
 * 14  tip D                       7-6    them            C           recv won -> rot D E F A B C
 * 15  direct_err (no player)      7-7    us              D           serve lost
 * Set 2 (no lineup, finished): opp_kill, opp_kill, kill C  -> 1-2
 */
function build() {
  const m = newMatch(mkTeam(), { opponent: 'Opp', date: '2026-01-10' });
  const s1 = newSet(m, { lineup: IDS, liberos: ['L'], firstServe: 'us' });
  s1.events = [
    E('ace', { playerId: 'A', to: { x: 12, y: 3 } }),
    E('x_serve', { playerId: 'A', to: { x: 13, y: 4 } }),
    E('serve_err', { playerId: 'A' }),
    E('opp_kill'),
    E('att_err', { playerId: 'B', to: { x: 19, y: 2 } }),
    E('kill', { playerId: 'C' }),
    E('kill', { playerId: 'D' }),
    E('opp_block', { playerId: 'E' }),
    E('opp_serve_err'),
    E('block', { playerId: 'F' }),
    E('opp_direct_err'),
    E('opp_tip'),
    E('rec_err', { playerId: 'E' }),
    E('tip', { playerId: 'D' }),
    E('direct_err'),
  ];
  m.sets.push(s1);
  const s2 = newSet(m, { lineup: null, firstServe: 'them' });
  s2.events = [E('opp_kill'), E('opp_kill'), E('kill', { playerId: 'C' })];
  s2.finished = true;
  m.sets.push(s2);
  return m;
}
const byId = (ms, id) => ms.players.find((p) => p.id === id);

test('summarize derives headline numbers from counts', () => {
  const c = zeroCounts();
  Object.assign(c, { ace: 2, kill: 3, tip: 1, block: 1, opp_serve_err: 2, opp_att_err: 1, opp_direct_err: 1,
    serve_err: 1, rec_err: 2, att_err: 3, direct_err: 2, opp_kill: 4, opp_tip: 1, opp_block: 2 });
  const s = summarize(c);
  assert.equal(s.earned, 7);
  assert.equal(s.gifted, 4);
  assert.equal(s.pointsUs, 11);
  assert.equal(s.faults, 6); // serve 1 + attack 3 + direct 2, reception apart
  assert.equal(s.oppEarned, 7);
  assert.equal(s.pointsThem, 15);
  assert.equal(s.oppAces, 2);
  assert.equal(summarize(zeroCounts()).pointsUs, 0);
});

test('zeroCounts has a zero for every event type', () => {
  const z = zeroCounts();
  assert.deepEqual(Object.keys(z).sort(), Object.keys(TYPES).sort());
  assert.ok(Object.values(z).every((v) => v === 0));
});

test('matchStats: set totals, scores, counts, bySet, setsWon', () => {
  const m = build();
  const ms = matchStats(m);
  assert.deepEqual(ms.sets.map((s) => s.score), [{ us: 7, them: 7 }, { us: 1, them: 2 }]);
  assert.deepEqual(ms.sets.map((s) => s.won), [null, false]);
  assert.deepEqual(ms.setsWon, { us: 0, them: 1 });
  assert.deepEqual(ms.included, [1, 2]);
  const c = ms.counts;
  assert.equal(c.ace, 1);
  assert.equal(c.kill, 3);
  assert.equal(c.opp_kill, 3);
  assert.equal(c.x_serve, 1);
  assert.deepEqual(ms.bySet.kill, [2, 1]);
  assert.deepEqual(ms.bySet.opp_kill, [1, 2]);
  assert.deepEqual(ms.bySet.ace, [1, 0]);
  assert.deepEqual(ms.sets[0].summary, { pointsUs: 7, pointsThem: 7, earned: 5, gifted: 2, faults: 3, oppEarned: 3, oppAces: 1 });
  assert.equal(ms.summary.pointsUs, 8);
  assert.equal(ms.summary.pointsThem, 9);
  assert.equal(ms.summary.earned, 6);
  assert.equal(ms.sets[0].timeline.length, 14);
  assert.deepEqual(ms.sets[0].timeline[4], { n: 5, us: 2, them: 3, winner: 'us', type: 'kill', playerId: 'C', serving: 'them', server: null });
  assert.equal(ms.sets[0].timeline[5].server, 'B'); // we serve, B in position I
});

test('sets filter restricts totals and players but not setsWon / bySet', () => {
  const m = build();
  const ms = matchStats(m, { sets: [2] });
  assert.deepEqual(ms.included, [2]);
  assert.equal(ms.counts.kill, 1);
  assert.equal(ms.counts.ace, 0);
  assert.equal(ms.summary.pointsUs, 1);
  assert.equal(ms.summary.pointsThem, 2);
  assert.deepEqual(ms.setsWon, { us: 0, them: 1 });
  assert.deepEqual(ms.bySet.kill, [2, 1]);
  assert.deepEqual(ms.players.map((p) => p.id), ['C']);
  assert.equal(ms.players[0].points, 1);
  assert.equal(ms.players[0].srv.known, false);
  assert.deepEqual(ms.rotations, []);
  const first = matchStats(m, { sets: [1] });
  assert.equal(first.counts.kill, 2);
  assert.equal(first.players.length, 7); // A..F + libero L
});

test('per-player counts, points, faults, blocked, pm', () => {
  const ms = matchStats(build());
  assert.deepEqual(ms.players.map((p) => p.id), ['A', 'B', 'C', 'D', 'E', 'F', 'L']); // by jersey number; G never played
  const A = byId(ms, 'A'), B = byId(ms, 'B'), C = byId(ms, 'C'), D = byId(ms, 'D'), Ee = byId(ms, 'E'), F = byId(ms, 'F'), L = byId(ms, 'L');
  assert.equal(A.points, 1); assert.equal(A.faults, 1); assert.equal(A.blocked, 0); assert.equal(A.pm, 0);
  assert.equal(A.counts.x_serve, 1);
  assert.equal(B.points, 0); assert.equal(B.faults, 1); assert.equal(B.pm, -1);
  assert.equal(C.points, 2); assert.equal(C.pm, 2); assert.equal(C.setsPlayed, 2);
  assert.equal(D.points, 2); assert.equal(D.counts.kill, 1); assert.equal(D.counts.tip, 1); assert.equal(D.pm, 2);
  assert.equal(Ee.points, 0); assert.equal(Ee.faults, 0); assert.equal(Ee.reception, 1); assert.equal(Ee.defence, 0); assert.equal(Ee.blocked, 1); assert.equal(Ee.pm, -2);
  assert.equal(F.points, 1); assert.equal(F.counts.block, 1);
  assert.equal(L.setsPlayed, 1);
  assert.equal(L.points + L.faults, 0);
  assert.equal(A.setsPlayed, 1);
});

test('attack efficiency = (kills - errors - blocked) / total', () => {
  const ms = matchStats(build());
  const B = byId(ms, 'B'), C = byId(ms, 'C'), D = byId(ms, 'D'), Ee = byId(ms, 'E'), A = byId(ms, 'A');
  assert.deepEqual(B.att, { kills: 0, errors: 1, blocked: 0, inPlay: 0, total: 1, eff: -1 });
  assert.deepEqual(C.att, { kills: 2, errors: 0, blocked: 0, inPlay: 0, total: 2, eff: 1 });
  assert.equal(D.att.kills, 2); // kill + tip
  assert.deepEqual(Ee.att, { kills: 0, errors: 0, blocked: 1, inPlay: 0, total: 1, eff: -1 });
  assert.equal(A.att.total, 0);
  assert.equal(A.att.eff, null);
  // mixed: 2 kills, 1 error, 1 blocked, 1 in play -> (2-1-1)/5 = 0
  const m = newMatch(mkTeam());
  const s = newSet(m, { lineup: null });
  s.events = [E('kill', { playerId: 'B' }), E('kill', { playerId: 'B' }), E('att_err', { playerId: 'B' }),
    E('opp_block', { playerId: 'B' }), E('x_attack', { playerId: 'B' })];
  m.sets.push(s);
  const b = byId(matchStats(m), 'B');
  assert.deepEqual(b.att, { kills: 2, errors: 1, blocked: 1, inPlay: 1, total: 5, eff: 0 });
});

test('serve totals come from the rotation when a lineup exists', () => {
  const ms = matchStats(build());
  const s = (id) => byId(ms, id).srv;
  assert.deepEqual(s('A'), { total: 2, aces: 1, errors: 1, won: 1, lost: 1, known: true });
  assert.deepEqual(s('B'), { total: 2, aces: 0, errors: 0, won: 1, lost: 1, known: true });
  assert.deepEqual(s('C'), { total: 3, aces: 0, errors: 0, won: 2, lost: 1, known: true });
  assert.deepEqual(s('D'), { total: 1, aces: 0, errors: 0, won: 0, lost: 1, known: true });
  assert.equal(s('E').known, false);
  assert.equal(s('E').total, 0);
});

test('without a lineup serve totals fall back to ace + serve_err + x_serve', () => {
  const m = newMatch(mkTeam());
  const s = newSet(m, { lineup: null });
  s.events = [E('ace', { playerId: 'A' }), E('serve_err', { playerId: 'A' }), E('x_serve', { playerId: 'A' }), E('x_serve', { playerId: 'A' })];
  m.sets.push(s);
  const A = byId(matchStats(m), 'A');
  assert.equal(A.srv.known, false);
  assert.equal(A.srv.total, 4);
  assert.equal(A.srv.aces, 1);
  assert.equal(A.srv.errors, 1);
});

test('teamCounts: our actions recorded without a player', () => {
  const ms = matchStats(build());
  assert.equal(ms.teamCounts.direct_err, 1);
  assert.equal(ms.teamCounts.kill, 0);
  assert.equal(ms.teamCounts.opp_kill, 0); // opponent actions never need a player
  assert.equal(ms.teamCounts.opp_tip, 0);
  // the match total still includes it
  assert.equal(ms.counts.direct_err, 1);
});

test('rotations: side-out and break-point figures', () => {
  const ms = matchStats(build());
  assert.equal(ms.rotations.length, 4);
  const r = (id) => ms.rotations.find((x) => x.p1 === id);
  assert.deepEqual(r('A'), { p1: 'A', setterPos: 1, serveWon: 1, serveLost: 1, recvWon: 1, recvLost: 2, total: 5, diff: -1, sideOut: 1 / 3, breakPt: 0.5 });
  assert.deepEqual(r('B'), { p1: 'B', setterPos: 6, serveWon: 1, serveLost: 1, recvWon: 1, recvLost: 0, total: 3, diff: 1, sideOut: 1, breakPt: 0.5 });
  assert.deepEqual(r('C'), { p1: 'C', setterPos: 5, serveWon: 2, serveLost: 1, recvWon: 1, recvLost: 1, total: 5, diff: 1, sideOut: 0.5, breakPt: 2 / 3 });
  assert.deepEqual(r('D'), { p1: 'D', setterPos: 4, serveWon: 0, serveLost: 1, recvWon: 0, recvLost: 0, total: 1, diff: -1, sideOut: null, breakPt: 0 });
  assert.equal(ms.rotations.reduce((n, x) => n + x.total, 0), 14); // every rally of set 1
});

test('runs: longest scoring run of each side', () => {
  const ms = matchStats(build());
  assert.deepEqual(ms.sets[0].runs, { us: 3, them: 3 });
  assert.deepEqual(ms.sets[1].runs, { us: 1, them: 2 });
  assert.deepEqual(ms.runs, { us: 3, them: 3 });
  assert.deepEqual(matchStats(build(), { sets: [2] }).runs, { us: 1, them: 2 });
  assert.deepEqual(matchStats(newMatch(mkTeam())).runs, { us: 0, them: 0 });
});

test('marks: only events with a location, tagged with their set', () => {
  const m = build();
  m.sets[1].events[2].to = { x: 11, y: 4 };
  const ms = matchStats(m);
  assert.equal(ms.marks.length, 4);
  assert.deepEqual(ms.marks.map((x) => x.type), ['ace', 'x_serve', 'att_err', 'kill']);
  assert.deepEqual(ms.marks.map((x) => x.set), [1, 1, 1, 2]);
  assert.deepEqual(matchStats(m, { sets: [2] }).marks.map((x) => x.type), ['kill']);
});

test('highlights', () => {
  const ms = matchStats(build());
  const h = highlights(ms.players);
  assert.equal(h.scorer.player.id, 'C'); // C and D both 2, lower number first
  assert.equal(h.scorer.value, 2);
  assert.equal(h.plusMinus.player.id, 'C');
  assert.equal(h.server.player.id, 'A');
  assert.equal(h.server.value, 1);
  assert.equal(h.attacker.player.id, 'C');
  assert.equal(h.blocker.player.id, 'F');
  const none = highlights(matchStats(newMatch(mkTeam())).players);
  assert.deepEqual(none, { scorer: null, plusMinus: null, server: null, attacker: null, blocker: null });
});

test('seasonStats: record, ordering, perMatch alignment with nulls, aggregation', () => {
  const m1 = build();
  m1.done = true;
  const m2 = newMatch(mkTeam(), { opponent: 'Other', date: '2026-01-20' });
  m2.teamId = m1.teamId;
  m2.done = true;
  const s = newSet(m2, { lineup: null, firstServe: 'us' });
  s.events = [E('kill', { playerId: 'D' }), E('kill', { playerId: 'D' }), E('opp_kill')];
  s.finished = true;
  m2.sets.push(s);
  const empty = newMatch(mkTeam()); // no sets: ignored
  const season = seasonStats([m2, empty, m1]); // deliberately unsorted
  assert.deepEqual(season.matches.map((x) => x.id), [m1.id, m2.id]);
  assert.deepEqual(season.record, { won: 1, lost: 1, setsWon: 1, setsLost: 1 });
  assert.equal(season.setsPlayed, 3);
  assert.deepEqual(season.matches[0].setScores, [{ us: 7, them: 7 }, { us: 1, them: 2 }]);
  assert.equal(season.matches[0].setsPlayed, 2);
  assert.equal(season.matches[0].faultsPerSet, 1.5); // 3 faults / 2 sets
  assert.equal(season.matches[0].pointsPerSet, 3); // 6 earned / 2 sets
  assert.equal(season.matches[1].pointsPerSet, 2);
  assert.equal(season.matches[1].faultsPerSet, 0);
  assert.equal(season.counts.kill, 5);
  assert.equal(season.summary.pointsUs, 8 + 2);
  const C = season.players.find((p) => p.id === 'C');
  const D = season.players.find((p) => p.id === 'D');
  assert.deepEqual(C.perMatch.map((x) => x && x.matchId), [m1.id, null]);
  assert.equal(C.matches, 1);
  assert.deepEqual(C.perMatch[0], { matchId: m1.id, points: 2, faults: 0, reception: 0, defence: 0, blocked: 0, pm: 2, sets: 2, errors: { serve_err: 0, att_err: 0, direct_err: 0 } });
  assert.equal(D.matches, 2);
  assert.deepEqual(D.perMatch[0], { matchId: m1.id, points: 2, faults: 0, reception: 0, defence: 0, blocked: 0, pm: 2, sets: 1, errors: { serve_err: 0, att_err: 0, direct_err: 0 } });
  assert.deepEqual(D.perMatch[1], { matchId: m2.id, points: 2, faults: 0, reception: 0, defence: 0, blocked: 0, pm: 2, sets: 1, errors: { serve_err: 0, att_err: 0, direct_err: 0 } });
  assert.equal(D.counts.kill, 3);
  assert.equal(D.counts.tip, 1);
  assert.equal(D.points, 4);
  assert.equal(D.pm, 4);
  assert.equal(D.setsPlayed, 2);
  assert.deepEqual(D.srv, { total: 1, aces: 0, errors: 0, won: 0, lost: 1, known: true });
  assert.deepEqual(D.att, { kills: 4, errors: 0, blocked: 0, inPlay: 0, total: 4, eff: 1 });
  // everyone's perMatch is aligned with matches
  for (const p of season.players) assert.equal(p.perMatch.length, season.matches.length);
});

test('seasonStats filters by teamId', () => {
  const m1 = build();
  const other = build();
  other.teamId = 'someone-else';
  assert.equal(seasonStats([m1, other], m1.teamId).matches.length, 1);
  assert.equal(seasonStats([m1, other], null).matches.length, 2);
});

test('demo data invariants: stats agree with the replayed score', () => {
  const { matches } = demoData();
  assert.ok(matches.length >= 3);
  for (const m of matches) {
    const ms = matchStats(m);
    for (const set of m.sets) {
      const ss = ms.sets[set.n - 1];
      const st = replay(set);
      assert.equal(ss.summary.pointsUs, ss.score.us, `${m.opponent} set ${set.n} us`);
      assert.equal(ss.summary.pointsThem, ss.score.them, `${m.opponent} set ${set.n} them`);
      assert.equal(ss.score.us, st.us);
      if (set.finished) assert.ok(setWinnerByRules(m, set), `${m.opponent} set ${set.n} finished without a legal winner`);
    }
    assert.equal(ms.summary.pointsUs, ms.sets.reduce((n, s) => n + s.score.us, 0));
    // our points = player points + team-level points + opponent faults
    const playerPts = ms.players.reduce((n, p) => n + p.points, 0);
    const teamPts = OUR_POINT_TYPES.reduce((n, k) => n + ms.teamCounts[k], 0);
    const oppFaults = OPP_ERROR_TYPES.reduce((n, k) => n + ms.counts[k], 0);
    assert.equal(playerPts + teamPts + oppFaults, ms.summary.pointsUs, m.opponent);
    // every rally was spent in some rotation
    const rallies = ms.sets.reduce((n, s) => n + s.timeline.length, 0);
    assert.equal(ms.rotations.reduce((n, r) => n + r.total, 0), rallies);
    assert.ok(m.done);
  }
});
