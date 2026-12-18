#!/usr/bin/env node
/*
 * Tests for the shared i18n engine block (suite:i18n-core). Runs the block
 * inside a vm sandbox with a fake browser, so no DOM is needed.
 *
 * By default it tests the canonical block. Set I18N_ENGINE_FILE to test an
 * app's copy instead, for example:
 *   I18N_ENGINE_FILE=../sinonimia/js/i18n.js node --test scripts/suite/test-i18n-engine.js
 */
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const CANON = path.join(__dirname, 'i18n-core.js');
const FILE = process.env.I18N_ENGINE_FILE
  ? path.resolve(process.env.I18N_ENGINE_FILE)
  : CANON;
const BEGIN = '/* suite:i18n-core:begin */';
const END = '/* suite:i18n-core:end */';

function engineBlock(text) {
  const start = text.indexOf(BEGIN);
  const end = text.indexOf(END);
  if (start === -1 || end === -1 || end < start) return null;
  return text.slice(start, end + END.length);
}

/* Builds a fresh App.i18n for one fake browser. `languages` is navigator.languages.
   `fileText` (optional) is the file to run; by default the file under test. */
function makeEngine(languages, storage, fileText) {
  const warnings = [];
  const store = storage || {};
  const win = { App: {}, location: { search: '' }, LocalePicker: undefined };
  const consoleStub = { warn: (...args) => warnings.push(args.join(' ')) };
  win.console = consoleStub;
  const documentStub = {
    readyState: 'complete',
    documentElement: { lang: '', getAttribute: () => null, setAttribute: () => {} },
    querySelectorAll: () => [],
    title: ''
  };
  const sandbox = {
    window: win,
    document: documentStub,
    navigator: { languages, language: languages && languages[0] },
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); }
    },
    URLSearchParams,
    console: consoleStub
  };
  vm.createContext(sandbox);
  const source = [
    'var STORAGE_KEY = "test:locale";',
    'var DEFAULT_LOCALE = "en";',
    'var TITLE_SUFFIX = "";',
    'var TEXT_FIELDS = {};',
    'var DICT = { es: {}, en: {} };',
    engineBlock(fileText || fs.readFileSync(FILE, 'utf8'))
  ].join('\n');
  vm.runInContext(source, sandbox, { filename: FILE });
  return { i18n: win.App.i18n, warnings };
}

test('the engine block exists in the file under test', () => {
  assert.notEqual(engineBlock(fs.readFileSync(FILE, 'utf8')), null, FILE);
});

test('detects the first supported language in the browser list (standard §2, decision 5)', () => {
  const { i18n } = makeEngine(['fr-FR', 'es-ES', 'en-US']);
  assert.equal(i18n.locale(), 'es');
});

test('a supported language later in the list wins over an unsupported first one', () => {
  const { i18n } = makeEngine(['de', 'fr', 'es']);
  assert.equal(i18n.locale(), 'es');
});

/* The bug this engine had before: only the first browser language counted. The
   version below is the canonical block with that single change, built from the
   real text so it cannot drift. The scenarios above must reject it. */
function firstLanguageOnly(text) {
  const needle = 'if (SUPPORTED.indexOf(prefix) !== -1) return prefix;';
  if (text.split(needle).length !== 2) {
    throw new Error('detect() changed: update firstLanguageOnly() so it still models the old bug');
  }
  return text.replace(needle, 'if (i === 0 && SUPPORTED.indexOf(prefix) !== -1) return prefix;');
}

test('regression: the old first-language-only detect fails the scenarios above', () => {
  const old = firstLanguageOnly(fs.readFileSync(FILE, 'utf8'));
  const { i18n: a } = makeEngine(['fr-FR', 'es-ES', 'en-US'], undefined, old);
  assert.notEqual(a.locale(), 'es', 'the old bug must give a different answer here');
  const { i18n: b } = makeEngine(['de', 'fr', 'es'], undefined, old);
  assert.notEqual(b.locale(), 'es', 'the old bug must give a different answer here');
});

test('falls back to the default locale when no browser language is supported', () => {
  const { i18n } = makeEngine(['fr-FR', 'de']);
  assert.equal(i18n.locale(), 'en');
});

test('a saved choice beats the browser language', () => {
  const { i18n } = makeEngine(['es-ES'], { 'test:locale': 'en' });
  assert.equal(i18n.locale(), 'en');
});

test('t() returns the registered text and fills {placeholders}', () => {
  const { i18n } = makeEngine(['en-US']);
  i18n.register({ hello: 'Hello {name}', count: { one: 'one item' } }, 'en');
  assert.equal(i18n.t('hello', { name: 'Ana' }), 'Hello Ana');
  assert.equal(i18n.t('count.one'), 'one item');
});

test('t() of a missing key returns "" and warns, never the raw key', () => {
  const { i18n, warnings } = makeEngine(['en-US']);
  assert.equal(i18n.t('no.such.key'), '');
  assert.equal(warnings.length, 1);
});

test('register() merges a second file under the same branch', () => {
  const { i18n } = makeEngine(['en-US']);
  i18n.register({ page: { title: 'A' } }, 'en');
  i18n.register({ page: { body: 'B' } }, 'en');
  assert.equal(i18n.t('page.title'), 'A');
  assert.equal(i18n.t('page.body'), 'B');
});

test('labelOf() returns the language name in its own language, "" for an unknown locale', () => {
  const { i18n } = makeEngine(['en-US']);
  assert.equal(i18n.labelOf('es'), 'Español');
  assert.equal(i18n.labelOf('en'), 'English');
  assert.equal(i18n.labelOf('fr'), '');
});

test('SUPPORTED is the list the engine accepts', () => {
  const { i18n } = makeEngine(['en-US']);
  /* The array comes from the vm realm: copy it so the prototypes match. */
  assert.deepEqual([...i18n.SUPPORTED], ['es', 'en']);
});
