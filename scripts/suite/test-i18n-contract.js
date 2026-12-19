'use strict';
// Proves the contract check catches what it should, so a green result means something.
//   node --test scripts/suite/test-i18n-contract.js

const test = require('node:test');
const assert = require('node:assert');
const { contractProblems, findCopies, CONTRACT } = require('./check-i18n-contract.js');

const BLOCK = '/* suite:i18n-core:begin */\nvar SUPPORTED = ["es", "en"];\n/* suite:i18n-core:end */\n';
const GOOD_HEAD =
  'window.App = window.App || {};\n' +
  'var STORAGE_KEY = "app-locale";\n' +
  'var DEFAULT_LOCALE = "en";\n' +
  'var TITLE_SUFFIX = " - App";\n' +
  'var DICT = {};\n' +
  'var SUPPORTED_LOCALES = ["es", "en"];\n' +
  'var LOCALE_TAGS = { es: "es-ES", en: "en-US" };\n' +
  'var NATIVE_NAMES = { es: "Español", en: "English" };\n';

test('a copy that declares the whole contract passes', () => {
  assert.deepStrictEqual(contractProblems(GOOD_HEAD + BLOCK), []);
});

test('CRLF copies are read the same way', () => {
  assert.deepStrictEqual(contractProblems((GOOD_HEAD + BLOCK).replace(/\n/g, '\r\n')), []);
});

for (const name of CONTRACT) {
  test(`a copy without ${name} above the block is reported`, () => {
    const head = GOOD_HEAD.split('\n').filter((l) => !l.startsWith('var ' + name + ' ')).join('\n');
    const problems = contractProblems(head + BLOCK);
    assert.strictEqual(problems.length, 1);
    assert.match(problems[0], new RegExp(name));
  });
}

test('a declaration placed below the block does not count', () => {
  const text = GOOD_HEAD.replace('var DICT = {};\n', '') + BLOCK + 'var DICT = {};\n';
  assert.match(contractProblems(text).join('\n'), /DICT/);
});

test('a copy without window.App set above the block is reported', () => {
  const text = GOOD_HEAD.replace('window.App = window.App || {};\n', '') + BLOCK;
  assert.match(contractProblems(text).join('\n'), /window\.App/);
});

test('a file without the block marker is reported, not passed', () => {
  assert.match(contractProblems(GOOD_HEAD).join('\n'), /marker/);
});

test('the real suite has at least the expected i18n copies', () => {
  const path = require('path');
  const root = path.resolve(__dirname, '..', '..', '..');
  assert.ok(findCopies(root).length >= 9);
});
