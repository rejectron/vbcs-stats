// The same team, typed twice on two tablets: who is who, and how the matches follow.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newTeam, newPlayer, newMatch, newSet, makeEvent } from '../js/model.js';
import {
  nameKey, namesAgree, howAlike, suggestPlayers, recognised, suggestTeam, remapPlayers,
  settlePlayers, adoptMatch, playersToAdd, mergeTeams, relink, findTwin,
} from '../js/teamlink.js';

const P = (id, number, name) => Object.assign(newPlayer(number, name), { id });
const T = (id, name, players = []) => Object.assign(newTeam(name), { id, players });
const copy = (x) => structuredClone(x);
const tos = (list) => list.map((x) => [x.id, x.to, x.why]);
const pids = (players) => players.map((p) => p.id);

// ours: Emma #1, Léa #2, Chloé #3
const ourTeam = () => T('OURS', 'Ours', [P('o1', 1, 'Emma'), P('o2', 2, 'Léa'), P('o3', 3, 'Chloé')]);
// theirs: a1 is surely o1, a2 surely o2, a9 is nobody
const theirTeam = () => T('THEIRS', 'Theirs', [P('a1', 1, 'emma'), P('a2', 2, 'Lea'), P('a9', 9, 'Louise')]);

/** A match of `team` in which a1, a2 and a9 appear in every place a player can be named. */
function mkMatch(team, id = 'M') {
  const m = Object.assign(newMatch(team, { opponent: 'Opp', date: '2026-01-10' }), { id });
  m.roster = ['a1', 'a2', 'a9'];
  const s = newSet(m, { lineup: ['a1', 'a2', 'a9', 'x4', 'x5', 'x6'], liberos: ['a2'] });
  s.events.push(makeEvent('kill', { playerId: 'a1' }), makeEvent('sub', { out: 'a2', in: 'a9' }), makeEvent('opp_serve_err'));
  m.sets.push(s);
  return m;
}
/** Every id the match names, place by place. */
const named = (m) => ({
  players: pids(m.team.players),
  roster: m.roster,
  lineup: m.sets[0].lineup,
  liberos: m.sets[0].liberos,
  events: m.sets[0].events.map((e) => [e.playerId, e.out, e.in]),
});
const namedAs = (a1, a2, a9) => ({
  players: [a1, a2, a9],
  roster: [a1, a2, a9],
  lineup: [a1, a2, a9, 'x4', 'x5', 'x6'],
  liberos: [a2],
  events: [[a1, undefined, undefined], [undefined, a2, a9], [undefined, undefined, undefined]],
});

/* ───── names ───── */

test('nameKey drops accents, capitals, punctuation and extra spaces', () => {
  assert.equal(nameKey('Inès D.'), 'ines d');
  assert.equal(nameKey('  CHLOÉ   '), 'chloe');
  assert.equal(nameKey("Léa-Louise  d'Ex!"), 'lea louise d ex');
  assert.equal(nameKey(null), '');
  assert.equal(nameKey(undefined), '');
});

test('equal names agree, whatever the accents and capitals', () => {
  assert.equal(namesAgree('Emma', 'Emma'), true);
  assert.equal(namesAgree('LEA', 'Léa'), true);
});

test('a name with more words agrees with the shorter one, in any order', () => {
  assert.equal(namesAgree('Emma', 'Emma R.'), true);
  assert.equal(namesAgree('Emma R.', 'Emma'), true);
  assert.equal(namesAgree('Exemple Emma', 'Emma'), true);
  assert.equal(namesAgree('Exemple Emma', 'Emma Exemple'), true);
});

test('an initial stands for a word, a longer beginning does not', () => {
  assert.equal(namesAgree('E. Exemple', 'Emma Exemple'), true);
  assert.equal(namesAgree('Emma Exemple', 'Emma E.'), true);
  assert.equal(namesAgree('Léa', 'Léana'), false);
  assert.equal(namesAgree('Emma R.', 'Emma S.'), false);
});

test('empty names never agree', () => {
  assert.equal(namesAgree('', ''), false);
  assert.equal(namesAgree('', 'Emma'), false);
  assert.equal(namesAgree('Emma', null), false);
  assert.equal(namesAgree(undefined, undefined), false);
  assert.equal(namesAgree('...', '...'), false);
});

test('a first name with the ligature æ does not agree with another first name', () => {
  assert.equal(namesAgree('Lætitia', 'Louise'), false);
});

test('a surname initial does not make two different first names agree', () => {
  assert.equal(namesAgree('Léa M.', 'Manon'), false);
});

/* ───── who is who ───── */

test('howAlike: same id, both, number, name, check, or nothing', () => {
  const emma = P('o1', 7, 'Emma');
  assert.equal(howAlike(P('o1', 99, 'Louise'), emma), 'same');
  assert.equal(howAlike(P('a1', 7, 'Emma R.'), emma), 'both');
  assert.equal(howAlike(P('a1', 7, ''), emma), 'number');
  assert.equal(howAlike(P('a1', 7, 'Emma'), P('o1', 7, '')), 'number');
  assert.equal(howAlike(P('a1', 8, 'Emma'), emma), 'name');
  assert.equal(howAlike(P('a1', '', 'Emma'), emma), 'name');
  assert.equal(howAlike(P('a1', 7, 'Louise'), emma), 'check');
  assert.equal(howAlike(P('a1', 8, 'Louise'), emma), null);
});

test('a number is the same as text, as digits or with a leading zero; empty matches nothing', () => {
  const ours = { id: 'o1', number: 7, name: 'Emma' };
  for (const number of ['7', 7, '07', ' 7 ']) assert.equal(howAlike({ id: 'a1', number, name: 'Emma' }, ours), 'both');
  assert.equal(howAlike({ id: 'a1', number: '', name: '' }, { id: 'o1', number: '', name: '' }), null);
  assert.equal(howAlike(P('a1', '', 'Emma'), P('o1', '', 'Louise')), null);
  assert.equal(howAlike({ id: 'a1', name: 'Emma' }, { id: 'o1', number: null, name: 'Louise' }), null);
});

test('suggestPlayers answers for each of theirs, in their order', () => {
  const theirs = [P('a9', 9, 'Louise'), P('a3', 3, 'Inès'), P('a2', '', 'Lea'), P('a1', 1, 'Emma')];
  assert.deepEqual(tos(suggestPlayers(theirs, ourTeam().players)), [
    ['a9', null, 'new'],
    ['a3', 'o3', 'check'],
    ['a2', 'o2', 'name'],
    ['a1', 'o1', 'both'],
  ]);
});

test('one of ours is used once, and the surest pair wins', () => {
  const ours = [P('o1', 1, 'Emma')];
  const theirs = [P('a1', 5, 'Emma'), P('a2', 1, 'Emma')];
  assert.deepEqual(tos(suggestPlayers(theirs, ours)), [['a1', null, 'new'], ['a2', 'o1', 'both']]);
});

test('between equally sure pairs the first of theirs wins', () => {
  const theirs = [P('a1', 1, 'Emma'), P('a2', 1, 'Emma')];
  assert.deepEqual(tos(suggestPlayers(theirs, [P('o1', 1, 'Emma')])), [['a1', 'o1', 'both'], ['a2', null, 'new']]);
});

test('a known answer is final and takes that player of ours', () => {
  const theirs = [P('a1', 1, 'Emma'), P('a2', 2, 'Léa')];
  assert.deepEqual(tos(suggestPlayers(theirs, ourTeam().players, { a2: 'o1' })), [
    ['a1', null, 'new'],
    ['a2', 'o1', 'known'],
  ]);
});

test('known as her own id means a new player, never paired again', () => {
  const theirs = [P('a1', 1, 'Emma')];
  assert.deepEqual(suggestPlayers(theirs, ourTeam().players, { a1: 'a1' }), [{ id: 'a1', to: null, why: 'known' }]);
});

test('recognised counts the pairs that need no checking', () => {
  const theirs = [P('a1', 1, 'Emma'), P('a2', '', 'Léa'), P('a3', 3, 'Inès'), P('a9', 9, 'Louise')];
  assert.equal(recognised(theirs, ourTeam().players), 2);
});

/* ───── which team ───── */

test('suggestTeam takes the team with the same name, ignoring case and accents', () => {
  const byPlayers = { ...ourTeam(), id: 'P' };
  const byName = T('N', 'Équipe A');
  assert.equal(suggestTeam(T('THEIRS', 'equipe a', ourTeam().players), [byPlayers, byName]), 'N');
});

test('otherwise the team where at least 70 % of their players, and at least two, are recognised', () => {
  const other = T('X', 'Other', [P('z1', 20, 'Inès')]);
  const ours = [other, ourTeam()];
  const their = (...players) => T('THEIRS', 'Theirs', players);
  const emma = P('a1', 1, 'Emma');
  const lea = P('a2', 2, 'Léa');
  const chloe = P('a3', 3, 'Chloé');
  const n = (i) => P('n' + i, 30 + i, 'Louise');
  assert.equal(suggestTeam(their(emma, lea), ours), 'OURS'); // 2 of 2
  assert.equal(suggestTeam(their(emma, lea, chloe, n(1)), ours), 'OURS'); // 3 of 4
  // two age groups can share half of their players: that is not the same team
  assert.equal(suggestTeam(their(emma, lea, n(1), n(2)), ours), null); // 2 of 4
  assert.equal(suggestTeam(their(emma, lea, n(1)), ours), null); // 2 of 3
  assert.equal(suggestTeam(their(emma), ours), null); // only one, though all of theirs
});

test('suggestTeam gives null without players or without teams', () => {
  assert.equal(suggestTeam(T('THEIRS', 'Theirs'), [ourTeam()]), null);
  assert.equal(suggestTeam(T('THEIRS', ''), [T('X', '')]), null);
  assert.equal(suggestTeam(theirTeam(), []), null);
});

/* ───── rewriting a match ───── */

test('remapPlayers rewrites every place a match names a player, and nothing else', () => {
  const m = mkMatch(theirTeam());
  remapPlayers(m, new Map([['a1', 'o1'], ['a2', 'o2'], ['a9', 'o9']]));
  assert.deepEqual(named(m), namedAs('o1', 'o2', 'o9'));
});

test('remapPlayers leaves no id twice on the roster', () => {
  const m = mkMatch(theirTeam());
  m.roster = ['a1', 'o1', 'x4'];
  remapPlayers(m, new Map([['a1', 'o1']]));
  assert.deepEqual(m.roster, ['o1', 'x4']);
});

test('settlePlayers decides for everyone and returns only the ids that change', () => {
  const theirs = [
    P('a1', 1, 'Emma'), // both
    P('o2', 50, 'Inès'), // same id
    P('k1', 60, 'Louise'), // known
    P('m1', '', 'Chloé'), // name only
    P('u1', 4, ''), // number only
    P('c1', 5, 'Louise'), // check
  ];
  const team = ourTeam();
  team.players.push(P('o4', 4, 'Inès'), P('o5', 5, 'Inès'), P('o6', 6, 'Inès'));
  const players = { k1: 'o6' };
  const map = settlePlayers(theirs, team, players);
  assert.deepEqual([...map], [['a1', 'o1'], ['k1', 'o6']]);
  assert.deepEqual(players, { a1: 'o1', o2: 'o2', k1: 'o6', m1: 'm1', u1: 'u1', c1: 'c1' });
});

test('adoptMatch makes the match ours, with our ids for the players recognised', () => {
  const team = ourTeam();
  const players = {};
  const m = adoptMatch(mkMatch(theirTeam()), team, players);
  assert.equal(m.teamId, 'OURS');
  assert.equal(m.team.id, 'OURS');
  assert.equal(m.team.name, 'Ours');
  assert.deepEqual(named(m), namedAs('o1', 'o2', 'a9'));
  assert.deepEqual(players, { a1: 'o1', a2: 'o2', a9: 'a9' });
  assert.deepEqual(pids(team.players), ['o1', 'o2', 'o3']);
});

test('adoptMatch never holds an id twice in the snapshot: the first stays', () => {
  // two of theirs answered as one of ours: only a file or answers put together by hand can do that
  const m = adoptMatch(mkMatch(theirTeam()), ourTeam(), { a1: 'o1', a9: 'o1' });
  assert.deepEqual(pids(m.team.players), ['o1', 'o2']);
  assert.equal(m.team.players[0].name, 'emma');
  assert.deepEqual(m.roster, ['o1', 'o2']);
});

test('the same file adopted again with the same answers gives the same match', () => {
  const file = mkMatch(theirTeam());
  const players = { a9: 'o3' };
  const first = adoptMatch(copy(file), ourTeam(), players);
  const after = { ...players };
  const second = adoptMatch(copy(file), ourTeam(), players);
  assert.deepEqual(second, first);
  assert.deepEqual(players, after);
  assert.deepEqual(adoptMatch(copy(first), ourTeam(), players), first);
});

test('playersToAdd returns only the players our team lacks, leaving the team alone', () => {
  const team = ourTeam();
  const before = copy(team);
  const theirs = theirTeam().players;
  assert.deepEqual(playersToAdd(theirs, team), [theirs[2]]);
  assert.deepEqual(team, before);
});

test('playersToAdd uses the mapped id and never gives one twice', () => {
  const theirs = [P('a1', 11, 'Inès'), P('a2', 12, 'Louise')];
  const out = playersToAdd(theirs, ourTeam(), { a1: 'n1', a2: 'n1' });
  assert.deepEqual(out, [{ ...theirs[0], id: 'n1' }]);
  assert.equal(theirs[0].id, 'a1');
});

/* ───── merging two teams ───── */

test('mergeTeams appends the unpaired players and rewrites the dropped team\'s matches only', () => {
  const keep = ourTeam();
  const drop = theirTeam();
  const gone = mkMatch(drop, 'M1');
  const kept = mkMatch(keep, 'M2');
  const other = mkMatch(T('X', 'Other', theirTeam().players), 'M3');
  const keptBefore = copy(kept);
  const otherBefore = copy(other);
  const res = mergeTeams(keep, drop, { a1: 'o1', a2: 'o2' }, [gone, kept, other]);

  assert.deepEqual(pids(keep.players), ['o1', 'o2', 'o3', 'a9']);
  assert.deepEqual(pids(res.added), ['a9']);
  assert.equal(res.matches.length, 1);
  assert.equal(res.matches[0], gone);
  assert.equal(gone.teamId, 'OURS');
  assert.equal(gone.team.name, 'Ours');
  assert.deepEqual(named(gone), namedAs('o1', 'o2', 'a9'));
  assert.deepEqual(kept, keptBefore);
  assert.deepEqual(other, otherBefore);
});

test('a player the coach left unpaired stays new, even with the same number and name', () => {
  const keep = ourTeam();
  const drop = theirTeam();
  const m = mkMatch(drop);
  const answers = { a2: 'o2' };
  const res = mergeTeams(keep, drop, answers, [m]);
  assert.deepEqual(pids(res.added), ['a1', 'a9']);
  assert.deepEqual(pids(keep.players), ['o1', 'o2', 'o3', 'a1', 'a9']);
  assert.deepEqual(named(m), namedAs('a1', 'o2', 'a9'));
  assert.deepEqual(answers, { a2: 'o2' });
});

test('relink repoints the links of the dropped team and adds one for it', () => {
  const elsewhere = { teamId: 'X', players: { b1: 'a1' } };
  const links = {
    EARLIER: { teamId: 'THEIRS', players: { e1: 'a1', e9: 'a9', e0: 'e0' } },
    ELSE: elsewhere,
  };
  const before = copy(links);
  const out = relink(links, ourTeam(), theirTeam(), { a1: 'o1', a2: 'o2' });
  assert.deepEqual(out, {
    EARLIER: { teamId: 'OURS', players: { e1: 'o1', e9: 'a9', e0: 'e0' } },
    ELSE: elsewhere,
    THEIRS: { teamId: 'OURS', players: { a1: 'o1', a2: 'o2', a9: 'a9' } },
  });
  assert.deepEqual(links, before);
});

test('relink works with no links yet', () => {
  assert.deepEqual(relink(undefined, ourTeam(), theirTeam(), {}), {
    THEIRS: { teamId: 'OURS', players: { a1: 'a1', a2: 'a2', a9: 'a9' } },
  });
});

/* ───── the same game tracked twice ───── */

const game = (id, teamId, date, opponent) => ({ id, teamId, date, opponent });

test('findTwin: same day, team and opponent under another id', () => {
  const mine = game('M1', 'OURS', '2026-01-10', 'Équipe Z');
  assert.equal(findTwin(game('M2', 'OURS', '2026-01-10', 'equipe z.'), [mine]), mine);
});

test('findTwin: the match itself, another day, team or opponent is no twin', () => {
  const ours = [game('M1', 'OURS', '2026-01-10', 'Opp')];
  assert.equal(findTwin(game('M1', 'OURS', '2026-01-10', 'Opp'), ours), null);
  assert.equal(findTwin(game('M2', 'OURS', '2026-01-11', 'Opp'), ours), null);
  assert.equal(findTwin(game('M2', 'X', '2026-01-10', 'Opp'), ours), null);
  assert.equal(findTwin(game('M2', 'OURS', '2026-01-10', 'Else'), ours), null);
});

test('findTwin: without an opponent or a date there is nothing to compare', () => {
  assert.equal(findTwin(game('M2', 'OURS', '2026-01-10', ''), [game('M1', 'OURS', '2026-01-10', '')]), null);
  assert.equal(findTwin(game('M2', 'OURS', '', 'Opp'), [game('M1', 'OURS', '', 'Opp')]), null);
});

test('findTwin asks teamIdOf which of our teams the incoming match belongs to', () => {
  const mine = game('M1', 'OURS', '2026-01-10', 'Opp');
  const incoming = game('M2', 'THEIRS', '2026-01-10', 'Opp');
  assert.equal(findTwin(incoming, [mine]), null);
  assert.equal(findTwin(incoming, [mine], () => 'OURS'), mine);
});
