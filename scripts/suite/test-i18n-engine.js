#!/usr/bin/env node
/*
 * Tests for the shared i18n engine block (suite:i18n-core). Runs the block
 * inside a vm sandbox with a fake browser, so no DOM is needed.
 *
 * By default it tests the canonical block. Set I18N_ENGINE_FILE to test an
 * app's copy instead, for example:
 *   I18N_ENGINE_FILE=../sinonimia/assets/js/i18n.js node --test scripts/suite/test-i18n-engine.js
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

/* Builds a fresh App.i18n for one fake browser. `languages` is navigator.languages. */
function makeEngine(languages, storage, href) {
  const warnings = [];
  const store = storage || {};
  const reloads = { count: 0 };
  const win = { App: {}, location: { reload: () => { reloads.count += 1; } }, LocalePicker: undefined };
  const go = (to) => {
    const url = new URL(to, win.location.href);
    win.location.href = url.href;
    win.location.search = url.search;
  };
  win.location.href = 'https://app.test/';
  go(href || '/');
  win.history = { state: null, replaceState: (state, title, to) => go(to) };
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
    URL,
    URLSearchParams,
    console: consoleStub
  };
  vm.createContext(sandbox);
  const source = [
    'var STORAGE_KEY = "test:locale";',
    'var DEFAULT_LOCALE = "en";',
    'var TITLE_SUFFIX = "";',
    'var DICT = { es: {}, en: {} };',
    'var SUPPORTED_LOCALES = ["es", "en"];',
    'var LOCALE_TAGS = { es: "es-ES", en: "en-US" };',
    'var NATIVE_NAMES = { es: "Español", en: "English" };',
    engineBlock(fs.readFileSync(FILE, 'utf8'))
  ].join('\n');
  vm.runInContext(source, sandbox, { filename: FILE });
  return { i18n: win.App.i18n, warnings, reloads, store, location: win.location };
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

test('t() of a missing key returns the key itself and warns once', () => {
  const { i18n, warnings } = makeEngine(['en-US']);
  assert.equal(i18n.t('no.such.key'), 'no.such.key');
  assert.equal(i18n.t('no.such.key'), 'no.such.key');
  assert.equal(warnings.length, 1);
});

test('has() tells a present key from a missing one', () => {
  const { i18n } = makeEngine(['en-US']);
  i18n.register({ menu: 'Menu', empty: '' }, 'en');
  assert.equal(i18n.has('menu'), true);
  assert.equal(i18n.has('empty'), true);
  assert.equal(i18n.has('no.such.key'), false);
});

test('a plural entry is chosen by params.count (en: one / other)', () => {
  const { i18n } = makeEngine(['en-US']);
  i18n.register({ piece: { one: '{count} piece', other: '{count} pieces' } }, 'en');
  assert.equal(i18n.t('piece', { count: 1 }), '1 piece');
  assert.equal(i18n.t('piece', { count: 0 }), '0 pieces');
  assert.equal(i18n.t('piece', { count: 5 }), '5 pieces');
});

test('a plural entry without a count is a missing key, not "[object Object]"', () => {
  const { i18n, warnings } = makeEngine(['en-US']);
  i18n.register({ piece: { one: 'piece', other: 'pieces' } }, 'en');
  assert.equal(i18n.t('piece'), 'piece');
  assert.equal(warnings.length, 1);
});

test('setLocale() reloads only without an onChange hook, unless opts.reload says otherwise', () => {
  const { i18n, reloads } = makeEngine(['en-US']);
  i18n.setLocale('es');
  assert.equal(reloads.count, 1, 'static page: reload by default');
  i18n.setLocale('es', { reload: false });
  assert.equal(reloads.count, 1, 'reload: false never reloads');
  i18n.setLocale('es', { reload: true });
  assert.equal(reloads.count, 2, 'reload: true always reloads');
});

test('setLocale() on a ?lang= page updates the parameter, so the choice wins after the reload', () => {
  const { i18n, location, reloads } = makeEngine(['en-US'], {}, '/legal/?lang=es&x=1#top');
  assert.equal(i18n.locale(), 'es');
  i18n.setLocale('en');
  assert.equal(i18n.locale(), 'en');
  assert.equal(location.href, 'https://app.test/legal/?lang=en&x=1#top');
  assert.equal(reloads.count, 1);
});

test('setLocale() adds no ?lang= to a URL that has none', () => {
  const { i18n, location } = makeEngine(['en-US'], {}, '/legal/?x=1');
  i18n.setLocale('es');
  assert.equal(location.href, 'https://app.test/legal/?x=1');
});

test('a ?lang= link is kept for the next pages only when nothing was chosen before', () => {
  assert.equal(makeEngine(['en-US'], {}, '/?lang=es').store['test:locale'], 'es');
  assert.equal(makeEngine(['en-US'], { 'test:locale': 'en' }, '/?lang=es').store['test:locale'], 'en');
  assert.equal(makeEngine(['en-US'], {}, '/?lang=fr').store['test:locale'], undefined);
  assert.equal(makeEngine(['en-US'], {}, '/').store['test:locale'], undefined);
});

test('register() merges a second file under the same branch', () => {
  const { i18n } = makeEngine(['en-US']);
  i18n.register({ page: { title: 'A' } }, 'en');
  i18n.register({ page: { body: 'B' } }, 'en');
  assert.equal(i18n.t('page.title'), 'A');
  assert.equal(i18n.t('page.body'), 'B');
});

test('apply() translates the placeholder of data-i18n-placeholder', () => {
  const { i18n } = makeEngine(['en-US']);
  i18n.register({ page: { hint: 'Write here' } }, 'en');
  const input = { attributes: { 'data-i18n-placeholder': 'page.hint' } };
  input.getAttribute = (name) => input.attributes[name];
  input.setAttribute = (name, value) => { input.attributes[name] = value; };
  i18n.apply({ querySelectorAll: (selector) => (selector === '[data-i18n-placeholder]' ? [input] : []) });
  assert.equal(input.attributes.placeholder, 'Write here');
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
