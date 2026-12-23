// Offline cache: sw.js must list every file the app needs, and its build id must
// match their content. If this fails, run:  python3 tools/update_sw.py
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOP = ['index.html', 'manifest.webmanifest'];
const DIRS = ['css', 'js', 'icons', 'img'];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(relative(ROOT, p).split(sep).join('/'));
  }
  return out;
}
// plain code-unit order, the same as Python's sorted()
const appFiles = () => [...TOP, ...DIRS.flatMap((d) => walk(join(ROOT, d)))].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

const sw = readFileSync(join(ROOT, 'sw.js'), 'utf8');
const listed = [...sw.match(/const FILES = \[([^\]]*)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
const build = sw.match(/const BUILD = '([^']*)';/)[1];

test('sw.js lists every app file, and nothing else', () => {
  assert.deepEqual(listed, appFiles(), 'run: python3 tools/update_sw.py');
});

test('sw.js build id matches the files', () => {
  const h = createHash('sha256');
  for (const f of appFiles()) {
    h.update(Buffer.from(f + '\0', 'utf8'));
    h.update(readFileSync(join(ROOT, f)));
    h.update(Buffer.from('\0'));
  }
  assert.equal(build, h.digest('hex').slice(0, 10), 'run: python3 tools/update_sw.py');
});

test('every file the page asks for is in the offline list', () => {
  const index = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const refs = [...index.matchAll(/(?:href|src)="([^"#]+)"/g)].map((m) => m[1]).filter((r) => !/^[a-z]+:/i.test(r));
  for (const r of refs) assert.ok(listed.includes(r), `${r} is used by index.html but not cached`);
  const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.webmanifest'), 'utf8'));
  for (const i of manifest.icons) assert.ok(listed.includes(i.src), `${i.src} is in the manifest but not cached`);
});

test('no file of the app is loaded from another site', () => {
  for (const f of appFiles().filter((x) => /\.(js|css|html)$/.test(x))) {
    const src = readFileSync(join(ROOT, f), 'utf8');
    assert.ok(!/(?:src|href)=["']https?:\/\//.test(src), `${f} links to an external resource`);
    assert.ok(!/@import\s+url\(["']?https?:/.test(src), `${f} imports an external stylesheet`);
    assert.ok(!/from\s+["']https?:\/\//.test(src), `${f} imports an external module`);
  }
});
