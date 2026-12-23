import test from 'node:test';
import assert from 'node:assert/strict';
import { series, verdict, pickMatch, evolutionGroup } from '../js/evolution.js';
import { renderTrendCard, renderPlayerEvolution } from '../js/screens/season.js';
import { seasonStats } from '../js/stats.js';
import { demoData } from '../js/demo.js';

const labels = (markup) => [...String(markup).matchAll(/<b class="[^"]*" style="[^"]*">([^<]*)<\/b>/g)].map((m) => m[1]);
const panel = (markup, title) => String(markup).split('<section class="ev-p').find((x) => x.includes(`<h4>${title}`));

test('series: per set, totals, average, and matches without figures', () => {
  const def = { key: 'x', title: 'x', tone: 'bad' };
  const set = series(def, [4, 9, null, 5], [4, 3, 0, 0], 'set');
  assert.deepEqual(set.values, [1, 3, null, null]); // the last match has no tracked set
  assert.equal(set.total, 13);
  assert.equal(set.avg, 13 / 7); // weighted by the sets, not the mean of the two averages
  const total = series(def, [4, 9, null, 5], [4, 3, 0, 0], 'total');
  assert.deepEqual([total.values, total.avg], [[4, 9, null, null], 6.5]);
  assert.equal(series(def, [], [], 'set').avg, null);
});

test('verdict: more points is better, more faults is worse, small gaps are neither', () => {
  assert.equal(verdict(5, 3, 1), 'better');
  assert.equal(verdict(5, 3, -1), 'worse');
  assert.equal(verdict(1, 3, -1), 'better');
  assert.equal(verdict(3.2, 3, -1), 'same');
  assert.equal(verdict(null, 3, -1), null);
});

test('pickMatch: the chosen match, else the latest', () => {
  const ms = [{ id: 'a' }, { id: 'b' }];
  assert.equal(pickMatch(ms, 'a').id, 'a');
  assert.equal(pickMatch(ms, 'gone').id, 'b');
  assert.equal(pickMatch([], null), null);
});

test('season graphs: every match shows its number, equal to the statistics', () => {
  const { team, matches } = demoData();
  const season = seasonStats(matches, team.id);
  const card = renderTrendCard(season, 'total');
  for (const [title, get] of [['Points gagnés', (m) => m.summary.earned], ['Nos fautes', (m) => m.summary.faults], ['Service', (m) => m.counts.serve_err], ['Attaque', (m) => m.counts.att_err], ['Fautes directes', (m) => m.counts.direct_err], ['Réception', (m) => m.counts.rec_err]]) {
    assert.deepEqual(labels(panel(card, title)), season.matches.map((m) => String(get(m))), title);
  }
  // the three types add up to our faults; reception stays apart
  season.matches.forEach((m) => assert.equal(m.counts.serve_err + m.counts.att_err + m.counts.direct_err, m.summary.faults));
});

test('player graphs: her matches only, and her faults by type add up', () => {
  const { team, matches } = demoData();
  const season = seasonStats(matches, team.id);
  for (const p of season.players) {
    const played = p.perMatch.filter(Boolean);
    const out = renderPlayerEvolution(season, p);
    assert.deepEqual(labels(panel(out, 'Fautes directes')), played.map((e) => String(e.errors.direct_err)));
    played.forEach((e) => assert.equal(Object.values(e.errors).reduce((a, b) => a + b, 0), e.faults));
    assert.doesNotMatch(String(out), /NaN|undefined|Infinity/);
  }
});

test('a graph of zeros or of one match does not break', () => {
  const ms = [{ id: 'a', date: '2026-11-07', season: 2026, opponent: 'X' }];
  const s = series({ key: 'x', title: 'X', tone: 'bad' }, [0], [3], 'set');
  const out = String(evolutionGroup([s], ms, 'a'));
  assert.doesNotMatch(out, /NaN|Infinity|ev-avg/);
  assert.deepEqual(labels(out), ['0,0']);
});
