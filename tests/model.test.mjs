import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  TYPES, META_TYPES, newTeam, newPlayer, newMatch, newSet, makeEvent, replay, setTarget, setWinnerByRules,
  matchScore, nextSetDefaults, benchPlayers, setterPosition, sortPlayers, shortName, currentSet,
} from '../js/model.js';
import { flipPoint, zoneOf, arrowPath, markSVG } from '../js/court.js';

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
    serve_err: 'them', rec_err: 'them', att_err: 'them', direct_err: 'them', block_err: 'them',
    opp_kill: 'them', opp_tip: 'them', opp_block: 'them',
    opp_serve_err: 'us', opp_att_err: 'us', opp_direct_err: 'us',
    x_serve: null, x_attack: null, x_opp_serve: null, x_opp_attack: null,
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
