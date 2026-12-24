// test-suite-skin.js — the skin of the suite: what a brand sheet may set, and what an independent skin must set.
//   npm run test:skin
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { skinVariables, declaredVariables, isIndependent } = require('./check-suite-css.js');
const { addMissing } = require('./sync-suite-skin.js');

const SKIN = fs.readFileSync(path.join(__dirname, 'suite-skin.css'), 'utf8');

function check(t, brand) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'suite-skin-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, 'assets/css'), { recursive: true });
  fs.writeFileSync(path.join(root, 'assets/css/suite-base.css'), SKIN);
  fs.writeFileSync(path.join(root, 'assets/css/brand.css'), brand);
  const run = spawnSync(process.execPath, [path.join(__dirname, 'check-suite-css.js'), '--app', root], { encoding: 'utf8' });
  return { ok: run.status === 0, out: run.stdout };
}

test('an app changes a skin variable in its brand sheet, in any theme', (t) => {
  assert.ok(check(t, ':root { --suite-footer-bg: #eee; }\n[data-theme="dark"] { --suite-footer-bg: #111; }').ok);
});

test('a variable that the skin does not have is refused', (t) => {
  const result = check(t, ':root { --suite-footer-backgruond: #eee; }');
  assert.equal(result.ok, false);
  assert.match(result.out, /--suite-footer-backgruond/);
});

test('an independent skin that lacks a variable is refused, and --apply completes it without changing a value', (t) => {
  const own = '/* suite-skin: independent */\n:root {\n  --suite-footer-bg: #eee;\n}\n';
  const result = check(t, own);
  assert.equal(result.ok, false);
  assert.match(result.out, /does not set .*--suite-header-bg/);

  const values = skinVariables(SKIN);
  const missing = [...values.keys()].filter((name) => !declaredVariables(own).has(name));
  const full = addMissing(own, missing, values);
  assert.match(full, /--suite-footer-bg: #eee;/);
  assert.ok(check(t, full).ok);
});

test('the first --apply writes the mark and every variable', (t) => {
  const values = skinVariables(SKIN);
  const css = addMissing(':root { --accent: #123456; }\n', [...values.keys()], values);
  assert.ok(isIndependent(css));
  assert.ok(check(t, css).ok);
});

// A rule that reads a variable the skin does not define loses its value without any error.
test('the shared rules read only variables that the skin defines, and read all of them', () => {
  const base = fs.readFileSync(path.join(__dirname, '../../doc/templates/assets/css/suite-base.css'), 'utf8')
    .replace(/\/\* suite:suite-skin:begin[\s\S]*?suite:suite-skin:end \*\//, '');
  const rules = (fs.readFileSync(path.join(__dirname, 'suite-chrome.css'), 'utf8') + base).replace(/\/\*[\s\S]*?\*\//g, '');
  const read = new Set([...rules.matchAll(/var\(\s*(--suite-[\w-]+)/g)].map((m) => m[1]));
  assert.deepEqual([...read].sort(), [...skinVariables(SKIN).keys()].sort());
});
