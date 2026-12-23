import test from 'node:test';
import assert from 'node:assert/strict';
import { seasonOfDate, seasonOf, setSeason, seasonLabel, seasonsOf, inSeason, groupBySeason } from '../js/seasons.js';
import { seasonStats } from '../js/stats.js';
import { demoData } from '../js/demo.js';
import { pickSeason, renderHead, renderBody } from '../js/screens/season.js';

const M = (id, date, extra = {}) => ({ id, date, createdAt: Date.parse('2026-12-01T12:00:00'), sets: [], ...extra });

test('a season runs from 1 July to 30 June and is named by its first year', () => {
  assert.equal(seasonOfDate('2026-07-01'), 2026);
  assert.equal(seasonOfDate('2026-12-31'), 2026);
  assert.equal(seasonOfDate('2027-01-01'), 2026);
  assert.equal(seasonOfDate('2027-06-30'), 2026);
  assert.equal(seasonOfDate('2027-07-01'), 2027);
  assert.equal(seasonLabel(2026), '2026-2027');
  for (const bad of ['', null, undefined, 'demain', '0000-01-01']) assert.equal(seasonOfDate(bad), null);
});

test('seasonOf: the coach\'s choice, else the date, else the day the match was created', () => {
  assert.equal(seasonOf(M('a', '2027-07-05')), 2027);
  assert.equal(seasonOf(M('a', '2027-07-05', { season: 2026 })), 2026);
  assert.equal(seasonOf(M('a', '')), 2026);
  assert.equal(seasonOf(M('a', '2027-07-05', { season: 'x' })), 2027); // a damaged value is ignored
});

test('setSeason keeps an override only when it differs from the date', () => {
  const m = M('a', '2027-07-05');
  assert.equal(setSeason(m, 2026).season, 2026);
  assert.equal('season' in setSeason(m, 2027), false);
  setSeason(m, 2026);
  assert.equal('season' in setSeason(m, null), false);
});

test('seasons are listed newest first and split the matches without losing any', () => {
  const ms = [M('new', '2027-10-02'), M('late', '2027-05-20'), M('moved', '2027-08-01', { season: 2026 }), M('old', '2025-11-11')];
  assert.deepEqual(seasonsOf(ms), [2027, 2026, 2025]);
  assert.deepEqual(groupBySeason(ms).map((g) => [g.season, g.matches.map((m) => m.id)]), [[2027, ['new']], [2026, ['late', 'moved']], [2025, ['old']]]);
  assert.equal(inSeason(ms, null).length, 4);
  assert.deepEqual(inSeason(ms, 2026).map((m) => m.id), ['late', 'moved']);
});

test('pickSeason: the wanted season if the team has it, else its latest; null means all', () => {
  assert.equal(pickSeason([2027, 2026], undefined), 2027);
  assert.equal(pickSeason([2027, 2026], 2026), 2026);
  assert.equal(pickSeason([2027, 2026], 2019), 2027);
  assert.equal(pickSeason([2027, 2026], null), null);
  assert.equal(pickSeason([2026], null), null); // "all" can be chosen with a single season too
  assert.equal(pickSeason([], undefined), undefined);
  assert.equal(pickSeason([], null), undefined); // no match, no season
});

test('the seasons add up to the cross-season total, for the team and for each player', () => {
  const { team, matches } = demoData();
  matches[0].date = '2025-10-04';
  matches[1].date = '2025-12-06';
  const all = seasonStats(matches, team.id);
  const per = groupBySeason(matches).map((g) => ({ season: g.season, stats: seasonStats(g.matches, team.id) }));
  assert.deepEqual(per.map((x) => [x.season, x.stats.matches.length]), [[2026, 1], [2025, 2]]);
  const sum = (f) => per.reduce((a, x) => a + f(x.stats), 0);
  assert.equal(sum((s) => s.setsPlayed), all.setsPlayed);
  assert.equal(sum((s) => s.summary.earned), all.summary.earned);
  assert.equal(sum((s) => s.summary.faults), all.summary.faults);
  assert.equal(sum((s) => s.record.won + s.record.lost), all.record.won + all.record.lost);
  for (const p of all.players) for (const k of ['points', 'faults', 'pm', 'setsPlayed', 'matches'])
    assert.equal(sum((s) => s.players.find((q) => q.id === p.id)?.[k] || 0), p[k], `${p.name} ${k}`);
  // what is drawn: one season has no comparison table, "all" has one line per season plus the total
  const state = { trendMode: 'set', mode: 'total', sort: { key: 'number', dir: 'asc' } };
  assert.equal(String(renderBody(per[0].stats, state)).includes('ss-yrow'), false);
  const body = String(renderBody(all, state, per));
  assert.equal(body.split('class="ss-yrow"').length - 1, 2);
  assert.equal(body.split('class="ss-yr"').length - 1, 2);
  assert.match(String(renderHead(team, all, [team], { years: [2026, 2025], year: null })), /Toutes les saisons<\/h1>/);
  assert.match(String(renderHead(team, per[0].stats, [team], { years: [2026, 2025], year: 2026 })), /Saison 2026-2027<\/h1>/);
  // the menu is there from the first season on, so that it can be found; not without any match
  const one = String(renderHead(team, all, [team], { years: [2026], year: 2026 }));
  assert.match(one, /ss-year/);
  assert.equal((one.match(/<option/g) || []).length, 2);
  assert.equal(String(renderHead(team, null, [team], { years: [] })).includes('ss-year'), false);
});
