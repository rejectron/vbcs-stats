import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GUIDE, renderGuide } from '../js/screens/guide.js';
import { SHOTS } from '../js/guideshots.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const LANGS = ['fr', 'en'];
const shape = (b) => {
  const k = Object.keys(b)[0];
  return k + ':' + (Array.isArray(b[k]) ? b[k].length : k === 'shot' ? `${b.shot}/${(b.pins || []).length}` : 1);
};

test('both languages have the same sections, blocks and number of dots', () => {
  assert.deepEqual(GUIDE.en.map((s) => [s.id, s.ico, s.blocks.map(shape)]), GUIDE.fr.map((s) => [s.id, s.ico, s.blocks.map(shape)]));
});

test('every picture exists and has one dot per explanation', () => {
  for (const lang of LANGS) {
    const used = new Set();
    for (const b of GUIDE[lang].flatMap((s) => s.blocks)) {
      for (const { shot, pins } of b.taps ? b.taps.map((x) => ({ shot: x.shot, pins: ['touch'] })) : b.shot ? [{ shot: b.shot, pins: b.pins || [] }] : []) {
        used.add(shot);
        assert.ok(existsSync(join(ROOT, 'img/guide', `${lang}-${shot}.webp`)), `${lang}-${shot}.webp`);
        assert.equal(SHOTS[lang][shot].pins.length, pins.length, `${lang} ${shot}`);
        for (const [x, y] of SHOTS[lang][shot].pins) assert.ok(x > 0 && x < 100 && y > 0 && y < 100, `${lang} ${shot}: dot outside the picture`);
      }
    }
    assert.deepEqual([...used].sort(), Object.keys(SHOTS[lang]).sort(), 'no picture is taken for nothing');
  }
});

test('every button or menu the guide quotes is written like that in the app', () => {
  const files = ['js', 'js/screens'].flatMap((d) => readdirSync(join(ROOT, d)).filter((f) => f.endsWith('.js') && f !== 'guide.js').map((f) => join(ROOT, d, f)));
  const app = files.map((f) => readFileSync(f, 'utf8')).join('\n').replaceAll('{n}', '1');
  // quoted words that belong to the iPad, not to the app
  const outside = { fr: ['Sur l’écran d’accueil', 'Fichiers'], en: ['Add to Home Screen', 'Files', 'FR'] };
  const quotes = { fr: /« ([^»]+) »/g, en: /“([^”]+)”/g };
  for (const lang of LANGS) {
    const said = [...JSON.stringify(GUIDE[lang]).matchAll(quotes[lang])].map((m) => m[1]);
    assert.ok(said.length > 30);
    const wrong = [...new Set(said)].filter((s) => !outside[lang].includes(s) && !app.includes(s.replace(/[.,]$/, '')) && !app.includes(s.replace(/ ✓$/, '')));
    assert.deepEqual(wrong, [], lang);
  }
});

test('the guide renders in both languages without leftovers', () => {
  for (const lang of LANGS) {
    const out = renderGuide(lang).join('');
    assert.equal((out.match(/<section/g) || []).length, GUIDE[lang].length);
    assert.doesNotMatch(out, /undefined|NaN|\[object|\{[a-z]+\}/);
  }
});
