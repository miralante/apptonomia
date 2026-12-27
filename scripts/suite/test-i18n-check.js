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

/* An app with the shared engine: DICT above the block, and one page that loads the engine. */
const FULL_ENGINE = "(function () {\n  window.App = window.App || {};\n" + ENGINE +
  "var DICT = { es: { core: { next: 'Siguiente' } }, en: { core: { next: 'Next' } } };\n" +
  '/* suite:i18n-core:begin */\n' +
  "var q = '[data-i18n-aria] [data-i18n-placeholder] [data-i18n-meta]';\n/* suite:i18n-core:end */\n})();\n";
const app = (body, options = {}) => ({
  'assets/js/i18n.js': FULL_ENGINE,
  'strings.es.js': strings('es', { title: 'Hola' }),
  'strings.en.js': strings('en', { title: 'Hello' }),
  'app.js': options.script || '',
  'index.html': `<html${options.root === undefined ? ' data-i18n-title="title"' : options.root}><body>${body}` +
    ['assets/js/i18n.js', 'strings.es.js', 'strings.en.js', 'app.js'].map((src) => `<script src="${src}"></script>`).join('') + '</body></html>',
});

test('core, feedback and ui keys are held to parity when a strings file defines them', (t) => {
  const { status, out } = run(t, {
    'strings.es.js': strings('es', { ui: { a: 'A' } }), 'strings.en.js': strings('en', { ui: { a: 'A', b: 'B' } }),
  });
  assert.equal(status, 1);
  assert.match(out, /missing in es: ui\.b/);
});

test('--html finds a core or ui key of the page that no dictionary has', (t) => {
  assert.equal(run(t, app('<p data-i18n="core.next"></p>'), '--html').status, 0);
  assert.match(run(t, app('<p data-i18n="ui.gone"></p>'), '--html').out, /unregistered data-i18n key "ui\.gone"/);
});

test('--html finds the unregistered keys of the scripts the page loads', (t) => {
  const out = (script) => run(t, app('', { script }), '--html').out;
  assert.match(out("el.textContent = App.i18n.t('ui.gone');"), /app\.js uses the unregistered key "ui\.gone"/);
  assert.match(out("var html = '<p data-i18n=\"ui.menu\"></p>';"), /app\.js uses the unregistered key "ui\.menu"/);
  assert.match(out("App.i18n.t(opts.key || 'gone');"), /app\.js uses the unregistered key "gone"/, 'the default of a key counts');
  assert.match(out("App.i18n.register({ own: { a: 'A' } }, 'es'); App.i18n.t('own.a');"), /OK/);
  assert.match(out("var s = App.i18n.has('ui.gone') ? App.i18n.t('ui.gone') : '';"), /OK/, 'a key tested with has() is optional');
  assert.match(out("// App.i18n.t('ui.gone')"), /OK/, 'a comment is not a use');
});

test('--html rejects a data-i18n-* attribute that nothing reads', (t) => {
  const nav = '<nav data-i18n-aria-label="title"></nav>';
  assert.match(run(t, app(nav), '--html').out, /nothing reads the attribute data-i18n-aria-label/);
  assert.equal(run(t, app(nav, { script: "document.querySelectorAll('[data-i18n-aria-label]');" }), '--html').status, 0);
  assert.equal(run(t, app('<nav data-i18n-aria="title"></nav>'), '--html').status, 0);
});

test('--html asks for a translatable title, unless the page declares a fixed one or a script sets it', (t) => {
  assert.match(run(t, app('', { root: '' }), '--html').out, /the title is not translatable/);
  assert.equal(run(t, app('', { root: ' data-title-fixed' }), '--html').status, 0);
  assert.equal(run(t, app('', { root: '', script: "document.title = App.i18n.t('title');" }), '--html').status, 0);
});

test('--html finds a key built from a start that no text has', (t) => {
  const out = (script) => run(t, app('', { script }), '--html').out;
  assert.match(out("App.i18n.t('level' + n);"), /builds a key that starts with "level"/);
  assert.match(out("App.i18n.t('ti' + n);"), /OK/);
});

test('--html finds a placeholder that the script and the text name differently', (t) => {
  const out = (call) => run(t, app('', { script: "App.i18n.register({ own: { a: 'Hi {name}' } }, 'es');" + call }), '--html').out;
  assert.match(out("App.i18n.t('own.a', { name: x, nombre: x });"), /fills \{nombre\}, which the text of "own\.a" does not have/);
  assert.match(out("App.i18n.t('own.a', { nombre: f(x, { y: 1 }) });"), /leaves \{name\} of "own\.a" unfilled/);
  assert.match(out("App.i18n.t('own.a', { count: 1, 'name': f(x) });"), /OK/, 'count chooses the plural');
  assert.match(out("App.i18n.t('own.a', { ...rest });"), /OK/, 'a spread cannot be read');
});

test('--html finds a placeholder that a script replaces by hand', (t) => {
  const out = (call) => run(t, app('', { script: "App.i18n.register({ own: { a: 'Hi {name}' } }, 'es');" + call }), '--html').out;
  assert.match(out("App.i18n.t('own.a');"), /leaves \{name\} of "own\.a" unfilled/, 'a text read without its values');
  const byHand = /app\.js replaces a placeholder by hand, give it to t\(\) as a parameter/;
  assert.match(out("App.i18n.t('own.a').replace('{name}', x);"), byHand);
  assert.match(out("App.i18n.t('own.' + id)\n  .replace(/\\{name\\}/g, x);"), byHand, 'a built key and a regular expression');
  assert.match(out("var s = (a ? t('own.a') : t('own.a')).replace('{name}', x);"), byHand);
  assert.match(out("groupsT('own.a').replace('{name}', x);"), byHand, 'a helper of the app');
  assert.match(out("function fill(text, k, v) { return text.split('{' + k + '}').join(v); } App.i18n.t('title');"), byHand, 'an own filler');
  assert.match(out("function fill(text, v) { return text.replace(/\\{(\\w+)\\}/g, (m, k) => v[k]); } App.i18n.t('title');"), byHand, 'an own t()');
  assert.match(out("App.i18n.t('own.a', { name: x }).replace(/ /g, '-');"), /OK/, 'another replacement is fine');
});

test('a strings file changes a text of the engine, and does not repeat it', (t) => {
  const own = (es, en) => run(t, { ...app(''), 'strings.es.js': strings('es', { title: 'Hola', core: { next: es } }),
    'strings.en.js': strings('en', { title: 'Hello', core: { next: en } }) }).out;
  assert.match(own('Siguiente', 'Next'), /repeats the text of the engine, delete it here: core\.next/);
  assert.match(own('Otra', 'Another'), /OK/);
  assert.match(own('Siguiente', 'Next one'), /OK/, 'one language differs, and parity asks for both');
});
