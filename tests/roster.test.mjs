// The players of one match, as opposed to the team's whole pool.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newTeam, newPlayer, newMatch, newSet, makeEvent, replay, benchPlayers, matchPlayers, matchPool, playersUsed, matchesPlayed, setMatchRoster, normalizeMatch } from '../js/model.js';
import { matchStats } from '../js/stats.js';

const IDS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I'];
function mkMatch() {
  const team = newTeam('Us');
  team.players = IDS.map((id, i) => Object.assign(newPlayer(i + 1, 'P' + id), { id }));
  return newMatch(team);
}
const ids = (players) => players.map((p) => p.id).join('');

test('without a roster every active player of the pool is in the match', () => {
  const m = mkMatch();
  m.team.players[8].active = false;
  assert.equal(ids(matchPlayers(m)), 'ABCDEFGH');
  assert.equal(ids(matchPool(m)), 'ABCDEFGH');
});

test('a roster names who is here; the pool still offers everyone active', () => {
  const m = mkMatch();
  setMatchRoster(m, ['H', 'A', 'C', 'B', 'D', 'E', 'F']);
  assert.deepEqual(m.roster, ['A', 'B', 'C', 'D', 'E', 'F', 'H']); // kept in the pool's order
  assert.equal(ids(matchPlayers(m)), 'ABCDEFH');
  assert.equal(ids(matchPool(m)), 'ABCDEFGHI');
  // a player on the list stays offered even if the pool later marks her inactive
  m.team.players[7].active = false;
  assert.equal(ids(matchPlayers(m)), 'ABCDEFH');
  assert.equal(ids(matchPool(m)), 'ABCDEFGHI');
});

test('the bench is the roster minus the players on court and the liberos', () => {
  const m = mkMatch();
  setMatchRoster(m, ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
  const s = newSet(m, { lineup: ['A', 'B', 'C', 'D', 'E', 'F'], liberos: ['G'] });
  m.sets.push(s);
  assert.equal(ids(benchPlayers(m, s, replay(s))), 'H'); // I is in the pool, not at this match
});

test('players who took part cannot leave the roster', () => {
  const m = mkMatch();
  const s = newSet(m, { lineup: ['A', 'B', 'C', 'D', 'E', 'F'], liberos: ['G'] });
  s.events.push(makeEvent('sub', { out: 'A', in: 'H' }), makeEvent('kill', { playerId: 'H' }));
  m.sets.push(s);
  assert.deepEqual([...playersUsed(m)].sort(), ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
  setMatchRoster(m, ['I']);
  assert.deepEqual(m.roster, IDS);
  setMatchRoster(m, []);
  assert.deepEqual(m.roster, ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
});

test('normalizeMatch repairs a roster: unknown ids go, players who played come back, once', () => {
  const m = mkMatch();
  const s = newSet(m, { lineup: ['A', 'B', 'C', 'D', 'E', 'F'] });
  m.sets.push(s);
  m.roster = ['Z', 'B', 'A', 'I'];
  assert.equal(normalizeMatch(m), true);
  assert.deepEqual(m.roster, ['A', 'B', 'C', 'D', 'E', 'F', 'I']);
  assert.equal(normalizeMatch(m), false);
  // a match without a roster is left without one
  const old = mkMatch();
  assert.equal(normalizeMatch(old), false);
  assert.equal('roster' in old, false);
});

test('statistics only list players who took part, whatever the roster says', () => {
  const m = mkMatch();
  setMatchRoster(m, ['A', 'B', 'C', 'D', 'E', 'F', 'G']);
  const s = newSet(m, { lineup: ['A', 'B', 'C', 'D', 'E', 'F'] });
  s.events.push(makeEvent('ace', { playerId: 'A' }));
  m.sets.push(s);
  assert.equal(matchStats(m).players.map((p) => p.id).join(''), 'ABCDEF');
});

test('matchesPlayed counts the matches a player took part in, not the ones she only sat out', () => {
  const played = mkMatch();
  const s = newSet(played, { lineup: ['A', 'B', 'C', 'D', 'E', 'F'], liberos: ['G'] });
  s.events.push(makeEvent('sub', { out: 'A', in: 'H' }));
  played.sets.push(s);
  const benched = mkMatch();
  setMatchRoster(benched, IDS); // everyone is on the list, nobody has entered yet
  const matches = [played, benched];
  assert.equal(matchesPlayed('A', matches), 1); // starting six
  assert.equal(matchesPlayed('G', matches), 1); // libero
  assert.equal(matchesPlayed('H', matches), 1); // came on
  assert.equal(matchesPlayed('I', matches), 0); // only ever on a roster
  assert.equal(matchesPlayed('A', []), 0);
});
