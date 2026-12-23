import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TYPES, META_TYPES, newTeam, newPlayer, newMatch, newSet, makeEvent, replay, setTarget, setWinnerByRules,
  matchScore, nextSetDefaults, benchPlayers, setterPosition, sortPlayers, shortName, currentSet,
  landingPoint, normalizeMatch, RETIRED_TYPES, OUR_ERROR_TYPES,
} from '../js/model.js';
import { flipPoint, zoneOf, arrowPath, markSVG, courtSVG } from '../js/court.js';

const IDS = ['A', 'B', 'C', 'D', 'E', 'F'];
const E = (type, f) => makeEvent(type, f);

function mkTeam() {
  const team = newTeam('Us');
  const spec = [['A', 1, 'Anna', 'S'], ['B', 2, 'Bea', 'OH'], ['C', 3, 'Cleo', 'MB'], ['D', 4, 'Dora', 'OPP'],
    ['E', 5, 'Eli', 'OH'], ['F', 6, 'Fay', 'MB'], ['G', 7, 'Gia', 'OH'], ['L', 9, 'Lola', 'L']];
  team.players = spec.map(([id, n, nm, pos]) => Object.assign(newPlayer(n, nm, pos), { id }));
  return team;
}
const mkMatch = (o) => newMatch(mkTeam(), o);
const mkSet = (match, o = {}, events = []) => {
  const s = newSet(match, { lineup: IDS, firstServe: 'us', ...o });
  s.events = events;
  return s;
};

test('every event type of TYPES changes the score as declared', () => {
  const winners = {
    ace: 'us', kill: 'us', tip: 'us', block: 'us',
    serve_err: 'them', rec_err: 'them', att_err: 'them', direct_err: 'them',
    opp_kill: 'them', opp_tip: 'them', opp_block: 'them',
    opp_serve_err: 'us', opp_att_err: 'us', opp_direct_err: 'us',
    x_serve: null, x_attack: null, x_tip: null, x_free: null,
    x_opp_serve: null, x_opp_attack: null, x_opp_tip: null, x_opp_free: null,
  };
  assert.deepEqual(Object.keys(winners).sort(), Object.keys(TYPES).sort());
  const m = mkMatch();
  for (const [type, w] of Object.entries(winners)) {
    const st = replay(mkSet(m, { lineup: null }, [E(type)]));
    assert.equal(st.us, w === 'us' ? 1 : 0, type);
    assert.equal(st.them, w === 'them' ? 1 : 0, type);
    assert.equal(st.points.length, w ? 1 : 0, type);
  }
});

test('extras never change score, serve or rotation', () => {
  const m = mkMatch();
  for (const firstServe of ['us', 'them']) {
    const st = replay(mkSet(m, { firstServe }, ['x_serve', 'x_attack', 'x_opp_serve', 'x_opp_attack'].map((t) => E(t))));
    assert.equal(st.us + st.them, 0);
    assert.equal(st.serving, firstServe);
    assert.deepEqual(st.lineup, IDS);
    assert.equal(st.rotCount, 0);
    assert.equal(st.points.length, 0);
  }
});

test('serve changes hands only when the receiving side wins; rotation only when we win on their serve', () => {
  const m = mkMatch();
  // we serve and win: keep serve, no rotation
  let st = replay(mkSet(m, {}, [E('ace'), E('kill')]));
  assert.equal(st.serving, 'us');
  assert.deepEqual(st.lineup, IDS);
  assert.equal(st.rotCount, 0);
  // we serve and lose: they serve, we do not rotate
  st = replay(mkSet(m, {}, [E('serve_err')]));
  assert.equal(st.serving, 'them');
  assert.deepEqual(st.lineup, IDS);
  assert.equal(st.rotCount, 0);
  // they serve and win: they keep serve, no rotation
  st = replay(mkSet(m, { firstServe: 'them' }, [E('opp_kill'), E('att_err')]));
  assert.equal(st.serving, 'them');
  assert.deepEqual(st.lineup, IDS);
  assert.equal(st.rotCount, 0);
  // they serve, we win: side-out + rotation
  st = replay(mkSet(m, { firstServe: 'them' }, [E('kill')]));
  assert.equal(st.serving, 'us');
  assert.deepEqual(st.lineup, ['B', 'C', 'D', 'E', 'F', 'A']);
  assert.equal(st.rotCount, 1);
});

test('hand-computed rally sequence: score, serving, lineup, rotCount, points[]', () => {
  const m = mkMatch();
  const set = mkSet(m, { firstServe: 'them' }, [
    E('opp_kill'),      // 0-1 them keep serve
    E('kill'),          // 1-1 side out -> rot 1: B C D E F A
    E('ace'),           // 2-1 we serve
    E('serve_err'),     // 2-2 they serve
    E('opp_serve_err'), // 3-2 side out -> rot 2: C D E F A B
  ]);
  const st = replay(set);
  assert.equal(st.us, 3);
  assert.equal(st.them, 2);
  assert.equal(st.serving, 'us');
  assert.deepEqual(st.lineup, ['C', 'D', 'E', 'F', 'A', 'B']);
  assert.equal(st.rotCount, 2);
  assert.equal(st.points.length, 5);
  const p = st.points;
  assert.deepEqual(p.map((x) => [x.us, x.them, x.winner]), [[0, 1, 'them'], [1, 1, 'us'], [2, 1, 'us'], [2, 2, 'them'], [3, 2, 'us']]);
  assert.deepEqual(p.map((x) => x.servingBefore), ['them', 'them', 'us', 'us', 'them']);
  assert.deepEqual(p[1].lineupBefore, IDS);
  assert.deepEqual(p[2].lineupBefore, ['B', 'C', 'D', 'E', 'F', 'A']);
  assert.deepEqual(p[4].lineupBefore, ['B', 'C', 'D', 'E', 'F', 'A']);
  assert.deepEqual(p.map((x) => x.rotBefore), [0, 0, 1, 1, 1]);
  assert.equal(p[1].ev, set.events[1]);
  // input untouched
  assert.deepEqual(set.lineup, IDS);
});

test('points[].lineupBefore is a copy (later rotations do not mutate it)', () => {
  const m = mkMatch();
  const st = replay(mkSet(m, { firstServe: 'them' }, [E('kill'), E('opp_serve_err'), E('serve_err'), E('kill')]));
  assert.deepEqual(st.points[0].lineupBefore, IDS);
});

test('first serve us vs them is respected', () => {
  const m = mkMatch();
  assert.equal(replay(mkSet(m, { firstServe: 'us' })).serving, 'us');
  assert.equal(replay(mkSet(m, { firstServe: 'them' })).serving, 'them');
});

test('set without lineup scores correctly and keeps lineup null', () => {
  const m = mkMatch();
  const st = replay(mkSet(m, { lineup: null, firstServe: 'them' }, [E('kill'), E('ace'), E('serve_err'), E('rotfix', { dir: 1 })]));
  assert.equal(st.us, 2);
  assert.equal(st.them, 1);
  assert.equal(st.lineup, null);
  assert.equal(st.rotCount, 0);
  assert.equal(st.serving, 'them');
  assert.equal(st.points[0].lineupBefore, null);
});

test('sub replaces the right slot, counts subs, ignores unknown players', () => {
  const m = mkMatch();
  const st = replay(mkSet(m, {}, [E('sub', { out: 'C', in: 'G' }), E('sub', { out: 'Z', in: 'L' })]));
  assert.deepEqual(st.lineup, ['A', 'B', 'G', 'D', 'E', 'F']);
  assert.equal(st.subs, 2);
  assert.equal(st.us + st.them, 0);
  // sub then rotate: the substitute travels with the rotation
  const st2 = replay(mkSet(m, { firstServe: 'them' }, [E('sub', { out: 'A', in: 'G' }), E('kill')]));
  assert.deepEqual(st2.lineup, ['B', 'C', 'D', 'E', 'F', 'G']);
});

test('timeouts count per side', () => {
  const m = mkMatch();
  const st = replay(mkSet(m, {}, [E('timeout', { side: 'us' }), E('timeout', { side: 'them' }), E('timeout', { side: 'them' })]));
  assert.deepEqual(st.timeouts, { us: 1, them: 2 });
  assert.equal(st.us + st.them, 0);
});

test('rotfix moves the lineup and rotCount by one, either way', () => {
  const m = mkMatch();
  let st = replay(mkSet(m, {}, [E('rotfix', { dir: 1 })]));
  assert.deepEqual(st.lineup, ['B', 'C', 'D', 'E', 'F', 'A']);
  assert.equal(st.rotCount, 1);
  st = replay(mkSet(m, {}, [E('rotfix', { dir: -1 })]));
  assert.deepEqual(st.lineup, ['F', 'A', 'B', 'C', 'D', 'E']);
  assert.equal(st.rotCount, -1);
  st = replay(mkSet(m, {}, [E('rotfix', { dir: 1 }), E('rotfix', { dir: -1 })]));
  assert.deepEqual(st.lineup, IDS);
  assert.equal(st.rotCount, 0);
  assert.equal(st.us + st.them, 0);
});

test('servefix overrides who serves; sideswitch flips our side', () => {
  const m = mkMatch();
  assert.equal(replay(mkSet(m, { firstServe: 'us' }, [E('servefix', { side: 'them' })])).serving, 'them');
  assert.equal(replay(mkSet(m, { firstServe: 'them' }, [E('servefix', { side: 'us' })])).serving, 'us');
  // after a servefix to 'them', our win on their serve rotates
  const st = replay(mkSet(m, { firstServe: 'us' }, [E('servefix', { side: 'them' }), E('kill')]));
  assert.equal(st.rotCount, 1);
  assert.equal(replay(mkSet(m, { ourSide: 'left' })).side, 'left');
  assert.equal(replay(mkSet(m, { ourSide: 'left' }, [E('sideswitch')])).side, 'right');
  assert.equal(replay(mkSet(m, { ourSide: 'left' }, [E('sideswitch'), E('sideswitch')])).side, 'left');
  assert.equal(replay(mkSet(m, { ourSide: 'right' }, [E('sideswitch')])).side, 'left');
});

test('META_TYPES and TYPES do not overlap', () => {
  for (const k of META_TYPES) assert.ok(!(k in TYPES), k);
});

test('setTarget: 25, deciding set 15 (best of 5 and best of 3)', () => {
  const m5 = mkMatch({ bestOf: 5 });
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => setTarget(m5, n)), [25, 25, 25, 25, 15]);
  const m3 = mkMatch({ bestOf: 3 });
  assert.deepEqual([1, 2, 3].map((n) => setTarget(m3, n)), [25, 25, 15]);
});

function scored(match, n, us, them) {
  const set = newSet(match, { lineup: null });
  set.n = n;
  set.events = [...Array(us)].map(() => E('kill')).concat([...Array(them)].map(() => E('opp_kill')));
  return set;
}

test('setWinnerByRules: two clear points, target 25 and 15', () => {
  const m = mkMatch({ bestOf: 5 });
  const w = (n, u, t) => setWinnerByRules(m, scored(m, n, u, t));
  assert.equal(w(1, 25, 23), 'us');
  assert.equal(w(1, 23, 25), 'them');
  assert.equal(w(1, 25, 24), null);
  assert.equal(w(1, 24, 24), null);
  assert.equal(w(1, 26, 24), 'us');
  assert.equal(w(1, 24, 26), 'them');
  assert.equal(w(1, 26, 25), null);
  assert.equal(w(1, 24, 20), null);
  assert.equal(w(1, 0, 0), null);
  assert.equal(w(4, 25, 0), 'us');
  // deciding set
  assert.equal(w(5, 15, 13), 'us');
  assert.equal(w(5, 15, 14), null);
  assert.equal(w(5, 14, 16), 'them');
  assert.equal(w(5, 16, 14), 'us');
  const m3 = mkMatch({ bestOf: 3 });
  assert.equal(setWinnerByRules(m3, scored(m3, 3, 15, 5)), 'us');
  assert.equal(setWinnerByRules(m3, scored(m3, 2, 15, 5)), null);
  assert.equal(setWinnerByRules(m3, scored(m3, 2, 25, 5)), 'us');
});

function finishedSet(match, us, them) {
  const s = scored(match, match.sets.length + 1, us, them);
  s.finished = true;
  match.sets.push(s);
  return s;
}

test('matchScore: only finished sets count; winner/decided best of 5', () => {
  const m = mkMatch({ bestOf: 5 });
  finishedSet(m, 25, 20);
  finishedSet(m, 20, 25);
  let s = matchScore(m);
  assert.equal(s.us, 1);
  assert.equal(s.them, 1);
  assert.equal(s.need, 3);
  assert.equal(s.winner, null);
  assert.equal(s.decided, false);
  // unfinished set is listed but not counted
  const open = scored(m, 3, 25, 0);
  m.sets.push(open);
  s = matchScore(m);
  assert.equal(s.us, 1);
  assert.deepEqual(s.sets[2], { n: 3, us: 25, them: 0, finished: false });
  open.finished = true;
  finishedSet(m, 3, 25);
  assert.equal(matchScore(m).decided, false); // 2-2
  finishedSet(m, 15, 10);
  s = matchScore(m);
  assert.deepEqual([s.us, s.them], [3, 2]);
  assert.equal(s.winner, 'us');
  assert.equal(s.decided, true);
});

test('matchScore best of 3 and opponent win', () => {
  const m = mkMatch({ bestOf: 3 });
  assert.equal(matchScore(m).need, 2);
  finishedSet(m, 10, 25);
  assert.equal(matchScore(m).decided, false);
  finishedSet(m, 24, 26);
  const s = matchScore(m);
  assert.equal(s.winner, 'them');
  assert.equal(s.decided, true);
});

test('currentSet returns the last set only while unfinished', () => {
  const m = mkMatch();
  assert.equal(currentSet(m), null);
  const s = scored(m, 1, 1, 0);
  m.sets.push(s);
  assert.equal(currentSet(m), s);
  s.finished = true;
  assert.equal(currentSet(m), null);
});

test('nextSetDefaults: first set, then ends/serve/lineup/liberos carried over', () => {
  const m = mkMatch();
  assert.deepEqual(nextSetDefaults(m), { ourSide: 'left', firstServe: 'us', lineup: null, liberos: [] });
  const s1 = mkSet(m, { ourSide: 'left', firstServe: 'us', liberos: ['L'] }, [E('kill')]);
  s1.finished = true;
  m.sets.push(s1);
  let d = nextSetDefaults(m);
  assert.equal(d.ourSide, 'right');
  assert.equal(d.firstServe, 'them');
  assert.deepEqual(d.lineup, IDS);
  assert.notEqual(d.lineup, s1.lineup);
  assert.deepEqual(d.liberos, ['L']);
  // first serve alternates back
  const s2 = mkSet(m, { ourSide: 'right', firstServe: 'them' });
  s2.n = 2;
  m.sets.push(s2);
  d = nextSetDefaults(m);
  assert.equal(d.firstServe, 'us');
  assert.equal(d.ourSide, 'left');
});

test('nextSetDefaults after a change of ends inside the previous set (deciding-set style)', () => {
  const m = mkMatch();
  const s1 = mkSet(m, { ourSide: 'left', firstServe: 'us' }, [E('sideswitch')]);
  s1.finished = true;
  m.sets.push(s1);
  // we ended the set on the right, so we start the next one on the left
  assert.equal(nextSetDefaults(m).ourSide, 'left');
  const m2 = mkMatch();
  const t1 = mkSet(m2, { ourSide: 'right', firstServe: 'them' }, [E('sideswitch')]);
  m2.sets.push(t1);
  assert.equal(nextSetDefaults(m2).ourSide, 'right');
});

test('benchPlayers: not on court, not libero, active only, sorted by number', () => {
  const m = mkMatch();
  m.team.players.find((p) => p.id === 'G').number = '7';
  const extra = Object.assign(newPlayer('8', 'Hana', 'OH'), { id: 'H' });
  const gone = Object.assign(newPlayer('2', 'Ines', 'OH'), { id: 'I', active: false });
  m.team.players.push(extra, gone);
  const set = mkSet(m, { liberos: ['L'] }, [E('sub', { out: 'F', in: 'G' })]);
  const bench = benchPlayers(m, set, replay(set));
  assert.deepEqual(bench.map((p) => p.id), ['F', 'H']);
});

test('setterPosition: 1-based slot of the single setter, else null', () => {
  const m = mkMatch();
  assert.equal(setterPosition(m, IDS), 1);
  assert.equal(setterPosition(m, ['B', 'C', 'D', 'E', 'F', 'A']), 6);
  assert.equal(setterPosition(m, ['B', 'C', 'D', 'A', 'E', 'F']), 4);
  assert.equal(setterPosition(m, null), null);
  assert.equal(setterPosition(m, ['B', 'C', 'D', 'E', 'F', 'G']), null); // none
  m.team.players.find((p) => p.id === 'D').pos = 'S';
  assert.equal(setterPosition(m, IDS), null); // two setters
});

test('sortPlayers: numeric order, blanks last, ties by name; no mutation', () => {
  const mk = (n, nm) => newPlayer(n, nm);
  const input = [mk('10', 'Z'), mk('', 'Nonum'), mk('2', 'Y'), mk('abc', 'Bad'), mk('2', 'A'), mk('1', 'W')];
  const out = sortPlayers(input);
  assert.deepEqual(out.map((p) => p.name), ['W', 'A', 'Y', 'Z', 'Bad', 'Nonum']);
  assert.equal(input[0].name, 'Z');
});

test('shortName: first name, else #number, else ?', () => {
  assert.equal(shortName(newPlayer(7, 'Lara Maria Rossi')), 'Lara');
  assert.equal(shortName(newPlayer(7, '  Lara  ')), 'Lara');
  assert.equal(shortName(newPlayer(7, '')), '#7');
  assert.equal(shortName(newPlayer('', '')), '?');
  assert.equal(shortName(null), '');
});

test('court helpers (DOM free)', () => {
  assert.deepEqual(flipPoint({ x: 4, y: 2 }), { x: 14, y: 7 });
  assert.deepEqual(zoneOf({ x: 7, y: 1 }), { half: 'us', depth: 0, lane: 0, out: false });
  assert.deepEqual(zoneOf({ x: 0.5, y: 8 }), { half: 'us', depth: 2, lane: 2, out: false });
  assert.deepEqual(zoneOf({ x: 10, y: 4.5 }), { half: 'them', depth: 0, lane: 1, out: false });
  assert.deepEqual(zoneOf({ x: 17, y: 4.5 }), { half: 'them', depth: 2, lane: 1, out: false });
  assert.equal(zoneOf({ x: -1, y: 4 }).out, true);
  assert.equal(zoneOf({ x: 5, y: 9.5 }).out, true);
  assert.equal(zoneOf({ x: 5, y: 9.5 }).lane, 2);
  const single = arrowPath({ x: 0, y: 0 }, { x: 9, y: 0 });
  const dbl = arrowPath({ x: 0, y: 0 }, { x: 9, y: 0 }, true);
  assert.ok(single.startsWith('M0 0L9 0'));
  assert.ok(dbl.length > single.length);
  assert.equal(markSVG(E('kill'), {}), '');
  const ace = E('ace', { to: { x: 12, y: 3 } });
  const svg = markSVG(ace);
  assert.ok(svg.includes('ink-us') && svg.includes('scored') && svg.includes(ace.id));
  assert.ok(markSVG(E('x_attack', { to: { x: 12, y: 3 } })).includes('inplay'));
  assert.ok(markSVG(E('opp_kill', { to: { x: 2, y: 3 } })).includes('ink-them'));
  assert.ok(markSVG(E('ace', { to: { x: 4, y: 2 } }), { flipped: true }).includes('x="14"'));
});

/* ───────────── rules added after the first season of use ───────────── */

test('landingPoint: a ball can only land on the side its type allows', () => {
  const ours = { x: 4, y: 3 };
  const theirs = { x: 14, y: 3 };
  // their ace (our reception fault) comes down on our side, never on theirs
  assert.deepEqual(landingPoint('rec_err', ours), ours);
  assert.equal(landingPoint('rec_err', theirs), null);
  // our points come down on their side
  for (const type of ['ace', 'kill', 'tip', 'block', 'x_serve', 'x_attack']) {
    assert.deepEqual(landingPoint(type, theirs), theirs, type);
    assert.equal(landingPoint(type, ours), null, type);
  }
  for (const type of ['opp_kill', 'opp_tip', 'opp_block', 'x_opp_serve', 'x_opp_attack']) {
    assert.deepEqual(landingPoint(type, ours), ours, type);
    assert.equal(landingPoint(type, theirs), null, type);
  }
  // faults can end anywhere: in the net, out on either side
  for (const type of ['serve_err', 'att_err', 'opp_serve_err', 'opp_att_err']) {
    assert.deepEqual(landingPoint(type, ours), ours, type);
    assert.deepEqual(landingPoint(type, theirs), theirs, type);
  }
  // out of bounds is fine as long as it is the right side of the net
  assert.deepEqual(landingPoint('opp_kill', { x: -1.5, y: 10 }), { x: -1.5, y: 10 });
  // a finger that lands just across the net is pulled back to it, same height
  assert.deepEqual(landingPoint('rec_err', { x: 9.4, y: 6 }), { x: 8.85, y: 6 });
  assert.deepEqual(landingPoint('ace', { x: 8.6, y: 2 }), { x: 9.15, y: 2 });
  assert.equal(landingPoint('rec_err', { x: 9.7, y: 6 }), null);
});

test('every type that can be placed says where, and only real types are retired into real types', () => {
  for (const [type, def] of Object.entries(TYPES)) {
    if (def.land) assert.ok(def.loc && ['us', 'them'].includes(def.land), type);
    // a point lands on the loser's side
    if (def.land && def.winner) assert.equal(def.land, def.winner === 'us' ? 'them' : 'us', type);
  }
  for (const [old, now] of Object.entries(RETIRED_TYPES)) {
    assert.equal(TYPES[old], undefined, old);
    assert.ok(TYPES[now], now);
  }
  assert.ok(!OUR_ERROR_TYPES.includes('block_err'));
});

test('normalizeMatch: "Bloc touché faux" becomes a direct fault, the player keeps it', () => {
  const m = mkMatch();
  const s = mkSet(m, {}, [E('kill', { playerId: 'B' }), E('block_err', { playerId: 'C' }), E('ace', { playerId: 'B' })]);
  m.sets.push(s);
  assert.equal(normalizeMatch(m), true);
  assert.deepEqual(s.events.map((e) => e.type), ['kill', 'direct_err', 'ace']);
  assert.equal(s.events[1].playerId, 'C');
  const st = replay(s);
  assert.deepEqual([st.us, st.them], [2, 1]);
  // running it again changes nothing
  assert.equal(normalizeMatch(m), false);
});

test('normalizeMatch: a mark on the impossible side loses its position, not its point', () => {
  const m = mkMatch();
  const wrong = E('rec_err', { playerId: 'B', to: { x: 14, y: 4 }, from: { x: 17, y: 4 } });
  const right = E('rec_err', { playerId: 'C', to: { x: 3, y: 4 } });
  const fault = E('serve_err', { playerId: 'A', to: { x: 3, y: 4 } }); // a fault may be anywhere
  const s = mkSet(m, {}, [wrong, right, fault]);
  m.sets.push(s);
  assert.equal(normalizeMatch(m), true);
  assert.equal(wrong.to, undefined);
  assert.equal(wrong.from, undefined);
  assert.equal(wrong.playerId, 'B');
  assert.deepEqual(right.to, { x: 3, y: 4 });
  assert.deepEqual(fault.to, { x: 3, y: 4 });
  assert.equal(replay(s).them, 3);
  assert.equal(normalizeMatch(m), false);
});

test('normalizeMatch: rallies recorded after the set was won are set aside', () => {
  const m = mkMatch();
  const events = [];
  for (let i = 0; i < 20; i++) events.push(E('opp_kill'));
  for (let i = 0; i < 25; i++) events.push(E('kill', { playerId: 'B' })); // 25–20: the set is over
  const late = [E('kill', { playerId: 'C' }), E('x_serve', { playerId: 'A' }), E('opp_kill')];
  const timeout = E('timeout', { side: 'us' });
  const s = mkSet(m, {}, [...events, late[0], timeout, late[1], late[2]]);
  m.sets.push(s);
  assert.equal(normalizeMatch(m), true);
  const st = replay(s);
  assert.deepEqual([st.us, st.them], [25, 20]);
  assert.deepEqual(s.dropped.map((e) => e.id), late.map((e) => e.id));
  assert.ok(s.events.includes(timeout)); // bookkeeping stays
  assert.equal(normalizeMatch(m), false);
});

test('normalizeMatch: a deuce set runs until two points clear; the deciding set stops at 15', () => {
  const m = mkMatch({ bestOf: 3 });
  const deuce = [];
  for (let i = 0; i < 24; i++) deuce.push(E('kill', { playerId: 'B' }), E('opp_kill'));
  deuce.push(E('kill', { playerId: 'B' }), E('opp_kill'), E('opp_kill'), E('opp_kill')); // 25–27
  const s1 = mkSet(m, {}, [...deuce, E('opp_kill')]);
  m.sets.push(s1);
  const s2 = mkSet(m, {}, []);
  m.sets.push(s2);
  const tie = [];
  for (let i = 0; i < 15; i++) tie.push(E('kill', { playerId: 'B' }));
  const s3 = mkSet(m, {}, [...tie, E('kill', { playerId: 'B' })]);
  m.sets.push(s3);
  assert.equal(normalizeMatch(m), true);
  let st = replay(s1);
  assert.deepEqual([st.us, st.them], [25, 27]);
  st = replay(s3);
  assert.deepEqual([st.us, st.them], [15, 0]);
  assert.equal(s2.dropped, undefined);
});

test('normalizeMatch leaves a correct match exactly as it was', () => {
  const m = mkMatch();
  const s = mkSet(m, {}, [
    E('ace', { playerId: 'A', to: { x: 13, y: 2 } }),
    E('rec_err', { playerId: 'B', to: { x: 2, y: 7 } }),
    E('sub', { out: 'B', in: 'G' }),
    E('opp_att_err', { to: { x: -1, y: 4 } }),
  ]);
  m.sets.push(s);
  const before = JSON.stringify(m);
  assert.equal(normalizeMatch(m), false);
  assert.equal(JSON.stringify(m), before);
  assert.equal(normalizeMatch({}), false);
});

test('replay keeps track of who replaced whom', () => {
  const m = mkMatch();
  // G comes in for B; later B goes back in for G
  const s = mkSet(m, {}, [E('kill', { playerId: 'B' }), E('sub', { out: 'B', in: 'G' })]);
  let st = replay(s);
  assert.deepEqual(st.links.get('G'), { with: 'B', state: 'in' });
  assert.deepEqual(st.links.get('B'), { with: 'G', state: 'out' });
  assert.equal(st.subLog.length, 1);
  assert.deepEqual({ us: st.subLog[0].us, them: st.subLog[0].them, back: st.subLog[0].back }, { us: 1, them: 0, back: false });
  assert.ok(st.lineup.includes('G') && !st.lineup.includes('B'));

  s.events.push(E('opp_kill'), E('sub', { out: 'G', in: 'B' }));
  st = replay(s);
  assert.equal(st.links.size, 0); // the pair is closed
  assert.equal(st.subs, 2);
  assert.equal(st.subLog[1].back, true);
  assert.deepEqual([st.subLog[1].us, st.subLog[1].them], [1, 1]);
  assert.ok(st.lineup.includes('B') && !st.lineup.includes('G'));
});

test('replay: two pairs at once, and a substitute replaced by someone else', () => {
  const m = mkMatch();
  m.team.players.push(Object.assign(newPlayer(8, 'Hana', 'OH'), { id: 'H' }));
  const s = mkSet(m, {}, [E('sub', { out: 'B', in: 'G' }), E('sub', { out: 'C', in: 'H' })]);
  let st = replay(s);
  assert.equal(st.links.size, 4);
  assert.equal(st.links.get('H').with, 'C');
  assert.equal(st.links.get('B').with, 'G');
  // G leaves for C, who is not the player she replaced: the old pair B–G no longer holds
  s.events.push(E('sub', { out: 'H', in: 'C' }), E('sub', { out: 'G', in: 'C' }));
  st = replay(s);
  assert.equal(st.subLog[2].back, true);
  assert.equal(st.links.get('B'), undefined);
  assert.deepEqual(st.links.get('C'), { with: 'G', state: 'in' });
  assert.deepEqual(st.links.get('G'), { with: 'C', state: 'out' });
});

test('court marks: compact badges, and the forbidden side can be dimmed', () => {
  const ace = markSVG(E('ace', { to: { x: 12, y: 3 } }));
  assert.ok(ace.includes('<circle class="m-badge"') && ace.includes('>S</text>'));
  const block = markSVG(E('block', { to: { x: 10, y: 3 } }));
  assert.ok(block.includes('<rect class="m-badge"') && block.includes('>B</text>'));
  const tip = markSVG(E('tip', { to: { x: 10, y: 3 } }));
  assert.ok(tip.includes('<path class="m-badge"') && tip.includes('>F</text>'));
  // in play: the bare letter, no badge
  const serve = markSVG(E('x_serve', { to: { x: 12, y: 3 } }));
  assert.ok(serve.includes('m-sym') && !serve.includes('m-badge'));
  assert.ok(markSVG(E('serve_err', { to: { x: 19, y: 3 } })).includes('m-cross'));
  // the badge is clearly smaller than the 1.24 m ring it replaces
  assert.ok(Number(/r="([\d.]+)"/.exec(ace)[1]) <= 0.42);

  const plain = courtSVG({});
  assert.ok(!plain.includes('c-deny'));
  // we are on the left: "only our side" dims the right half, and the other way round
  assert.ok(/class="c-deny" x="9"/.test(courtSVG({ only: 'us' })));
  assert.ok(/class="c-deny" x="-2.4"/.test(courtSVG({ only: 'them' })));
  assert.ok(/class="c-deny" x="-2.4"/.test(courtSVG({ only: 'us', flipped: true })));
  assert.ok(/class="c-deny" x="9"/.test(courtSVG({ only: 'them', flipped: true })));
});
