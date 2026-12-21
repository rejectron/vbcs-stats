import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TYPES, META_TYPES } from '../js/model.js';
import { t, setLang, getLang, missingStrings, addStrings } from '../js/i18n.js';

test('no key is missing in either language', () => {
  assert.deepEqual(missingStrings(), { missingInEn: [], missingInFr: [] });
});

test('every event type has a type.* and short.* label in both languages', () => {
  for (const lang of ['fr', 'en']) {
    setLang(lang);
    for (const key of Object.keys(TYPES)) {
      for (const prefix of ['type.', 'short.']) {
        const k = prefix + key;
        const v = t(k);
        assert.notEqual(v, k, `${lang}: ${k} is missing`);
        assert.ok(v.trim().length > 0, `${lang}: ${k} is empty`);
      }
    }
  }
  setLang('fr');
});

test('every meta event has a meta.* label in both languages', () => {
  for (const lang of ['fr', 'en']) {
    setLang(lang);
    for (const key of META_TYPES) assert.notEqual(t('meta.' + key), 'meta.' + key, `${lang}: meta.${key}`);
  }
  setLang('fr');
});

test('setLang / getLang and fallback to French for unknown languages', () => {
  setLang('en');
  assert.equal(getLang(), 'en');
  assert.equal(t('type.ace'), 'Ace');
  setLang('de');
  assert.equal(getLang(), 'fr');
  setLang('fr');
});

test('t(): unknown key returns the key, {placeholders} are replaced', () => {
  assert.equal(t('no.such.key'), 'no.such.key');
  addStrings({ fr: { 'test.hello': 'Salut {n} et {n} {who}' }, en: { 'test.hello': 'Hi {n} and {n} {who}' } });
  assert.equal(t('test.hello', { n: 3, who: 'X' }), 'Salut 3 et 3 X');
  setLang('en');
  assert.equal(t('test.hello', { n: 0, who: 'Y' }), 'Hi 0 and 0 Y');
  setLang('fr');
});
