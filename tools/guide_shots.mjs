/* Retakes the pictures of the guide (img/guide/*.webp) and the place of their numbered
 * dots (js/guideshots.js), in French and in English, from the app itself with the demo team.
 *
 * Run it from the repository root after a screen shown in the guide has changed:
 *   PLAYWRIGHT=/path/to/node_modules/playwright/index.mjs node tools/guide_shots.mjs
 *   python3 tools/update_sw.py
 * It needs Playwright and Google Chrome; the app itself depends on neither.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'img', 'guide');
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(ROOT, p.endsWith('/') ? p + 'index.html' : p);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://localhost:${server.address().port}/`;
const browser = await chromium.launch({ channel: 'chrome' });
fs.mkdirSync(OUT, { recursive: true });

/** Demo team, three seasons' worth of matches, one match in the middle of its second set. */
const seed = async (lang) => {
  const { store } = await import('./js/store.js');
  const { demoData, demoMatch } = await import('./js/demo.js');
  const { team, matches } = demoData();
  team.name = 'U20';
  for (const m of matches) m.team.name = 'U20';
  await store.saveSettings({ lang, welcomeSeen: true, hideBrowserNote: true, lastTeamId: team.id, lastBackupAt: Date.now() });
  await store.saveTeam(team);
  const old = [
    demoMatch(team, { opponent: 'VBC Sion', date: '2025-10-11', seed: 5, strength: 0.45 }),
    demoMatch(team, { opponent: 'Volley Aigle', date: '2026-02-07', seed: 6, strength: 0.48 }),
    demoMatch(team, { opponent: 'VBC Monthey', date: '2026-04-25', seed: 7, strength: 0.6 }),
  ];
  for (const m of [...matches, ...old]) await store.saveMatch(m, { keepStamp: true });
  return matches[2].id;
};
const seedLive = async () => {
  const { store } = await import('./js/store.js');
  const { demoMatch } = await import('./js/demo.js');
  const m = demoMatch(store.teams[0], { opponent: 'VBC Chalais', date: '2026-12-19', seed: 21, strength: 0.56 });
  m.sets = m.sets.slice(0, 2);
  m.sets[0].ourSide = 'right';
  m.sets[1].ourSide = 'left';
  m.sets[1].events = m.sets[1].events.slice(0, 20);
  m.sets[1].finished = false;
  m.done = false;
  await store.saveMatch(m);
  return m.id;
};

const SHOTS = {};
for (const lang of ['fr', 'en']) {
  SHOTS[lang] = {};
  const ctx = await browser.newContext({ viewport: { width: 1194, height: 834 }, deviceScaleFactor: 2, hasTouch: true });
  await ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', (e) => console.error(lang, String(e)));
  await page.goto(base + '#/settings');
  await page.waitForTimeout(500);
  const matchId = await page.evaluate(seed, lang);
  await page.reload();
  await page.waitForTimeout(500);
  await page.addStyleTag({ content: '*{animation:none!important;transition:none!important} .toast{display:none!important}' });
  const go = async (h, size = [1194, 834]) => {
    await page.setViewportSize({ width: size[0], height: size[1] });
    await page.evaluate((x) => (location.hash = x), h);
    await page.waitForTimeout(500);
  };

  /** `pins`: [selector, where on that element, nudge] with where = [x, y] between 0 and 1 and nudge in px.
   *  `clip`: selector or box. */
  const shot = async (name, pins = [], { clip = null, pad = 0, width = 1500 } = {}) => {
    const box = await page.evaluate(({ clip, pad }) => {
      if (!clip) return { x: 0, y: 0, width: innerWidth, height: innerHeight };
      if (typeof clip === 'object') return clip;
      const r = document.querySelector(clip).getBoundingClientRect();
      return { x: Math.max(0, r.x - pad), y: Math.max(0, r.y - pad), width: r.width + 2 * pad, height: r.height + 2 * pad };
    }, { clip, pad });
    const at = await page.evaluate(({ pins, box }) => pins.map(([sel, [ax, ay], [dx, dy] = [0, 0]]) => {
      const el = document.querySelector(sel);
      if (!el) throw new Error('no element for ' + sel);
      const r = el.getBoundingClientRect();
      return [((r.x + r.width * ax + dx - box.x) / box.width) * 100, ((r.y + r.height * ay + dy - box.y) / box.height) * 100].map((v) => Math.round(v * 10) / 10);
    }), { pins, box });
    const png = (await page.screenshot({ clip: box })).toString('base64');
    const conv = await ctx.newPage();
    const out = await conv.evaluate(async ({ png, width }) => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + png;
      await img.decode();
      const w = Math.min(width, img.width);
      const c = Object.assign(document.createElement('canvas'), { width: w, height: Math.round((img.height * w) / img.width) });
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, 0, 0, c.width, c.height);
      return { w: c.width, h: c.height, data: c.toDataURL('image/webp', 0.8).split(',')[1] };
    }, { png, width });
    await conv.close();
    fs.writeFileSync(path.join(OUT, `${lang}-${name}.webp`), Buffer.from(out.data, 'base64'));
    SHOTS[lang][name] = { w: out.w, h: out.h, pins: at };
  };

  // the team, with one former player
  await page.evaluate(async () => {
    const { store } = await import('./js/store.js');
    const t = store.teams[0];
    t.players[t.players.length - 1].active = false;
    await store.saveTeam(t);
  });
  await go('#/team', [1194, 1215]);
  await shot('team', [
    ['.tm-row:nth-child(1) .tm-num', [0, 0.5], [-14, 0]],
    ['[data-act="add"]', [0, 0.5], [22, 0]],
    ['.tm-row:nth-child(1) .tm-del', [1, 0.5], [16, 0]],
    ['.tm-former-row', [0, 0.5], [-14, 0]],
    ['[data-act="share"]', [0.5, 1], [0, 12]],
  ]);
  await page.evaluate(async () => {
    const { store } = await import('./js/store.js');
    const t = store.teams[0];
    t.players[t.players.length - 1].active = true;
    await store.saveTeam(t);
  });

  // a new match: who is here, then the starting six
  await go('#/');
  await page.click('[data-act="new"]');
  await page.fill('[name=opponent]', 'VBC Chalais');
  await page.click('.sheet [type=submit]');
  await page.waitForTimeout(700);
  for (const n of [10, 12]) await page.click(`.ro-chip:nth-child(${n})`);
  await shot('roster', [
    ['.ro-chip:nth-child(10)', [0, 0]],
    ['.ro-count', [1.12, 0.5]],
    ['.sheet [data-ok]', [0, 0.5]],
  ], { clip: '.sheet', width: 1300 });
  await page.click('.sheet [data-ok]');
  await page.waitForTimeout(400);
  for (let i = 0; i < 6; i++) await page.click('.lu-chip:not(.placed)');
  await page.setViewportSize({ width: 1194, height: 740 });
  await page.waitForTimeout(200);
  await shot('lineup', [
    ['[data-slot="0"]', [1, 0]],
    ['[data-slot="6"]', [0, 0.5]],
    ['.lu-chips', [0, 1], [-6, 8]],
    ['[data-act="roster"]', [0.5, 0], [0, -8]],
    ['.lu-options', [0, 0.5]],
    ['[data-act="start"]', [0.5, 1], [0, 12]],
  ]);

  // tracking
  await page.evaluate(async () => {
    const { store } = await import('./js/store.js');
    for (const m of store.matches.filter((x) => !x.sets.some((q) => q.events.length))) await store.deleteMatch(m.id);
  });
  const liveId = await page.evaluate(seedLive);
  await go(`#/match/${liveId}/live`);
  const side = async (us) => page.evaluate((us) => { const a = document.querySelector('[data-key="ace"]').closest('section, aside, .lv-panel'); const b = document.querySelector('[data-key="opp_kill"]').closest('section, aside, .lv-panel'); (us ? a : b).id = us ? 'g-us' : 'g-them'; }, us);
  await side(true);
  await side(false);
  await shot('live', [
    ['.lv-oncourt', [0, 0.62], [-14, 0]],
    ['#g-us', [1, 0], [-4, 6]],
    ['#g-them', [1, 0], [-4, 6]],
    ['.lv-status', [0, 0.5], [-4, 0]],
    ['.sb-score', [0.5, 1], [0, 4]],
    ['.lv-subbtn', [0, 0.5], [-14, 0]],
    ['.lv-log', [0.5, 0], [0, -4]],
    ['.lv-undo', [0, 0.5], [-10, 0]],
  ]);
  // two taps, then the ball: three close-ups of the same size
  const near = (sel, w = 420, h = 300) => page.evaluate(({ sel, w, h }) => {
    const r = document.querySelector(sel).getBoundingClientRect();
    return { x: Math.max(0, Math.min(innerWidth - w, r.x + r.width / 2 - w / 2)), y: Math.max(0, Math.min(innerHeight - h, r.y + r.height / 2 - h / 2)), width: w, height: h };
  }, { sel, w, h });
  await page.click('.lv-oncourt [data-player] >> nth=1');
  await page.waitForTimeout(200);
  await shot('tap1', [['.lv-oncourt [data-player]:nth-child(2)', [0.5, 0.42]]], { clip: await near('.lv-oncourt', 360, 240), width: 720 });
  await shot('tap2', [['[data-key="kill"]', [0.5, 0.42]]], { clip: await near('#g-us .act-grid', 360, 240), width: 720 });
  await page.click('[data-key="kill"]');
  await page.waitForTimeout(300);
  const court = await page.evaluate(() => {
    const r = [...document.querySelectorAll('svg')].map((x) => x.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height)[0];
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  const ball = { x: court.x + court.w * 0.76, y: court.y + court.h * 0.66 };
  await page.touchscreen.tap(ball.x, ball.y);
  await page.waitForTimeout(400);
  await page.evaluate(({ x, y }) => {
    const d = Object.assign(document.createElement('i'), { id: 'g-ball' });
    d.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:1px;height:1px`;
    document.body.append(d);
  }, ball);
  await shot('tap3', [['#g-ball', [0.5, 0.5]]], { clip: { x: ball.x - 200, y: ball.y - 150, width: 360, height: 240 }, width: 720 });
  await page.evaluate(() => document.querySelector('#g-ball').remove());

  // reading a match
  await go(`#/match/${matchId}`);
  await shot('stats', [
    ['.ms-bar-top .seg', [0, 0], [6, -2]],
    ['.ms-tabs button:nth-child(1)', [0.5, 0], [0, -4]],
    ['[data-act="report"]', [0.5, 1], [0, 10]],
    ['[data-act="export"]', [0.5, 1], [0, 10]],
    ['[data-act="more"]', [0.5, 1], [0, 10]],
  ]);
  await page.click('.ms-tabs button:nth-child(3)');
  await page.waitForTimeout(300);
  for (const n of [5, 5]) await page.evaluate((i) => { const on = [...document.querySelectorAll('[data-kind]')].filter((b) => b.classList.contains('on') || b.classList.contains('active') || b.getAttribute('aria-pressed') === 'true'); on[i - 1]?.click(); }, n);
  await page.setViewportSize({ width: 1194, height: 880 });
  await page.waitForTimeout(300);
  await shot('court');

  // seasons
  await go('#/season');
  await page.selectOption('.ss-year', 'all');
  await page.waitForTimeout(300);
  await shot('season', [
    ['.ss-year', [0, 0.5], [-16, 0]],
    ['.ss-kpis .card:nth-child(3)', [1, 0]],
    ['.ss-yrow', [0, 0.5], [-14, 0]],
  ], { clip: await page.evaluate(() => ({ x: 0, y: 0, width: innerWidth, height: document.querySelector('.ss-trend-host').getBoundingClientRect().top - 8 })) });
  // the graphs: current season, latest match chosen
  await page.selectOption('.ss-year', { index: 0 });
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const b = document.querySelector('.page-body');
    b.scrollTop += document.querySelector('.ss-trend-host').getBoundingClientRect().top - b.getBoundingClientRect().top - 10;
  });
  await page.waitForTimeout(200);
  await shot('graphs', [
    ['.ev-sel', [0, 0.5], [-4, 0]],
    ['.ev-4 .ev-p:nth-child(3) .ev-sum', [0, 0.5], [-16, 5]],
    ['.ev-4 .ev-p:nth-child(3) .ev-col.on', [0.5, 0.2], [0, 0]],
    ['.ev-4 .ev-p:nth-child(3) .ev-avg', [0, 0], [-4, 0]],
    ['.ss-trend-host .seg', [0, 0.5], [-14, 0]],
  ], { clip: '.ss-trend-host', pad: 6, width: 1500 });

  // two coaches: which team is this?
  await page.evaluate(async () => {
    const { store } = await import('./js/store.js');
    const { askTeamMatch } = await import('./js/teammatch.js');
    const their = JSON.parse(JSON.stringify(store.teams[0]));
    their.id = 'T-guide';
    their.name = 'U20 filles';
    their.players.forEach((p, i) => (p.id = 'g-' + i));
    their.players[2].name = 'Sarah';
    their.players[4].name = their.players[4].name.toUpperCase();
    askTeamMatch(their, { matches: 1 });
  });
  await page.waitForTimeout(500);
  await shot('share', [
    ['.tmx-team', [0, 0]],
    ['.tmx-row:nth-child(1)', [0, 0.5]],
    ['.tmx-row.tmx-check', [0, 0.5]],
    ['.tmx-foot [data-ok]', [0, 0.5]],
  ], { clip: '.sheet', width: 1300 });
  await page.click('.sheet [data-close]');

  // data
  await go('#/data', [1194, 1800]);
  await page.evaluate(() => { const c = [...document.querySelectorAll('.dt-body > .card')]; c[2].id = 'g-m'; c[4].id = 'g-e'; });
  const span = await page.evaluate(() => { const a = document.querySelector('#g-m').getBoundingClientRect(); const b = document.querySelector('#g-e').getBoundingClientRect(); return { x: a.x - 14, y: a.y - 14, width: a.width + 28, height: b.bottom - a.y + 28 }; });
  await shot('data', [
    ['.dt-filter', [0, 0], [0, -2]],
    ['[data-one="export"]', [0.5, 0], [0, -8]],
    ['.dt-team-row [data-team]', [1, 0], [-2, -4]],
    ['[data-act="export-all"]', [1, 0.5], [18, 0]],
  ], { clip: span });
  await ctx.close();
}
await browser.close();
server.close();
fs.writeFileSync(path.join(ROOT, 'js', 'guideshots.js'), `/* Written by tools/guide_shots.mjs: size of each picture of the guide and place of its dots, in %. */\nexport const SHOTS = ${JSON.stringify(SHOTS, null, 1).replace(/\[\s+([\d.-]+),\s+([\d.-]+)\s+\]/g, '[$1, $2]')};\n`);
const files = fs.readdirSync(OUT);
console.log(files.length, 'pictures,', Math.round(files.reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0) / 1024), 'KB');
