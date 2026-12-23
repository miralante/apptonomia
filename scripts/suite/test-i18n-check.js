'use strict';
// Proves that check-i18n.js, the checker each app runs, catches what it should.
//   node --test scripts/suite/test-i18n-check.js

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ENGINE = 'var STORAGE_KEY = "demo:locale";\nvar DEFAULT_LOCALE = "en";\nvar SUPPORTED_LOCALES = ["es", "en"];\n';
const strings = (locale, ...tables) => tables.map((table) => `App.i18n.register(${JSON.stringify(table)}, '${locale}');`).join('\n');
const page = (locales, body) => '<html><head><script src="assets/js/prepaint.js" data-storage-key="demo:locale" ' +
  `data-locales="${locales}" data-default="en"></script></head><body>${body || ''}` +
  '<script src="strings.es.js"></script></body></html>';

/* Runs the checker inside a small app with these files. */
function run(t, files, ...args) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'i18n-check-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const all = Object.assign({ 'assets/js/i18n.js': ENGINE }, files);
  for (const [name, text] of Object.entries(all)) {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), text);
  }
  const script = path.join(root, 'scripts', 'checks', 'i18n.js');
  fs.mkdirSync(path.dirname(script), { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'check-i18n.js'), script);
  const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
  return { status: result.status, out: result.stdout + result.stderr };
}

test('a key missing in the first of two register() calls is reported', (t) => {
  const { status, out } = run(t, {
    'strings.es.js': strings('es', { study: { a: 'A', b: 'B' } }, { last: 'Z' }),
    'strings.en.js': strings('en', { study: { a: 'A' } }, { last: 'Z' }),
  });
  assert.equal(status, 1);
  assert.match(out, /missing in en: study\.b/);
});

test('--html accepts a key of any register() call, and reports an unknown one', (t) => {
  const files = (key) => ({
    'strings.es.js': strings('es', { study: { a: 'A' } }, { last: 'Z' }),
    'strings.en.js': strings('en', { study: { a: 'A' } }, { last: 'Z' }),
    'index.html': page('es,en', `<input data-i18n-placeholder="${key}">`),
  });
  assert.equal(run(t, files('study.a'), '--html').status, 0);
  assert.match(run(t, files('study.x'), '--html').out, /unregistered data-i18n key "study\.x"/);
});

test('texts registered under the other language are reported', (t) => {
  const { status, out } = run(t, { 'strings.es.js': strings('es', { a: 'A' }), 'strings.en.js': strings('es', { a: 'A' }) });
  assert.equal(status, 1);
  assert.match(out, /registers 'es' texts in the 'en' file/);
});

test('a page whose prepaint.js languages are not those of the engine is reported', (t) => {
  const files = (locales) => ({
    'strings.es.js': strings('es', { a: 'A' }), 'strings.en.js': strings('en', { a: 'A' }), 'index.html': page(locales),
  });
  assert.equal(run(t, files('es,en')).status, 0);
  assert.match(run(t, files('es')).out, /index\.html: data-locales="es" on prepaint\.js, and assets\/js\/i18n\.js says "es,en"/);
});
