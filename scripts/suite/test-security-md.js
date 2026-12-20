#!/usr/bin/env node
// scripts/suite/test-security-md.js — proves the SECURITY rendering works: the template is rendered with each app's
// values, a copy that is not its rendering is drift (the check fails), and --apply writes the rendering.
//
//   npm run test:security-md      (from apptonomia)
//
// Every test works in a temporary folder. Nothing in the real repositories is written.
// Node's built-in test runner, no dependencies.

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { renderedFor, writeRenderedFor, driftOf, FILES, SIBLINGS } = require('./security-md.js');

const HERE = __dirname;
const SECURITY_SCRIPT = path.join(HERE, 'security-md.js');

function appFolder(t, id, supportEmail = 'support@example.test') {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `security-md-${id}-`));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'app.config.json'), JSON.stringify({ supportEmail }), 'utf8');
  return root;
}

function out(res) {
  return `${res.stdout || ''}${res.stderr || ''}`;
}

test('every sibling renders both files with no placeholder left', (t) => {
  for (const id of SIBLINGS) {
    const rendered = renderedFor(id, appFolder(t, id));
    for (const file of FILES) {
      assert.equal(/\{\{\w+\}\}/.test(rendered[file]), false, `${id}/${file} has a placeholder left`);
    }
  }
});

test('the rendering carries the app name, the repository, the branch and the support email', (t) => {
  const rendered = renderedFor('calculia', appFolder(t, 'calculia', 'support@example.test'));
  assert.match(rendered['SECURITY.md'], /^# Security policy\n\nCalculia is a fully client-side/m);
  assert.match(rendered['SECURITY.md'], /github\.com\/miralante\/calculia\/security\/advisories\/new/);
  assert.match(rendered['SECURITY.md'], /`main` branch receives security patches/);
  assert.match(rendered['SECURITY.md'], /email `support@example\.test`/);
  assert.match(rendered['SECURITY.es.md'], /^# Política de seguridad\n\nCalculia es un sitio/m);
  assert.match(rendered['SECURITY.es.md'], /escribe a `support@example\.test`/);
});

test('the support email comes from app.config.json, not from the table', (t) => {
  const rendered = renderedFor('teclatlon', appFolder(t, 'teclatlon', 'other@example.test'));
  assert.match(rendered['SECURITY.md'], /other@example\.test/);
  assert.equal(rendered['SECURITY.md'].includes('hello@apptonomia.uk'), false);
});

test('memofun gets its extra threat-model paragraph; the other apps get none', (t) => {
  const memofun = renderedFor('memofun', appFolder(t, 'memofun'));
  assert.match(memofun['SECURITY.md'], /Memofun's static site ships \*\*no third-party library at all\*\*/);
  const calculia = renderedFor('calculia', appFolder(t, 'calculia'));
  assert.equal(calculia['SECURITY.md'].includes("Memofun's static site"), false);
});

test('a copy equal to its rendering has no drift', (t) => {
  const root = appFolder(t, 'okeymoney');
  writeRenderedFor('okeymoney', root);
  assert.deepEqual(driftOf('okeymoney', root), []);
});

test('--apply writes the rendering; --check then passes (exit 0, no DRIFT line)', (t) => {
  const root = appFolder(t, 'routime');
  const res = spawnSync(process.execPath, [SECURITY_SCRIPT, '--check', '--app', root, '--app-id', 'routime'], { encoding: 'utf8' });
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /DRIFT routime\/SECURITY\.md: missing/);
  writeRenderedFor('routime', root);
  const after = spawnSync(process.execPath, [SECURITY_SCRIPT, '--check', '--app', root, '--app-id', 'routime'], { encoding: 'utf8' });
  assert.equal(after.status, 0, out(after));
  assert.equal(out(after).includes('DRIFT'), false);
});

test('an edited copy is drift: --check fails and names the file', (t) => {
  const root = appFolder(t, 'sinonimia');
  writeRenderedFor('sinonimia', root);
  fs.appendFileSync(path.join(root, 'SECURITY.es.md'), '\nUna frase añadida a mano.\n', 'utf8');
  const res = spawnSync(process.execPath, [SECURITY_SCRIPT, '--check', '--app', root, '--app-id', 'sinonimia'], { encoding: 'utf8' });
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /DRIFT sinonimia\/SECURITY\.es\.md: differs from apptonomia\/doc\/templates\/SECURITY\.es\.md rendered for sinonimia/);
  assert.equal(out(res).includes('SECURITY.md:'), false, 'the untouched English copy is not reported');
});

test('a missing copy is drift', (t) => {
  const root = appFolder(t, 'ludia');
  writeRenderedFor('ludia', root);
  fs.rmSync(path.join(root, 'SECURITY.md'));
  assert.deepEqual(driftOf('ludia', root).map((line) => line.split(':')[0]), ['ludia/SECURITY.md']);
});

test('line endings alone do not count as drift', (t) => {
  const root = appFolder(t, 'calculia');
  writeRenderedFor('calculia', root);
  const crlf = fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8').replace(/\n/g, '\r\n');
  fs.writeFileSync(path.join(root, 'SECURITY.md'), crlf, 'utf8');
  assert.deepEqual(driftOf('calculia', root), []);
});

test('an unknown app fails with a clear message', (t) => {
  const res = spawnSync(process.execPath, [SECURITY_SCRIPT, '--only', 'nope'], { encoding: 'utf8' });
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /unknown app\(s\) in --only: nope/);
});
