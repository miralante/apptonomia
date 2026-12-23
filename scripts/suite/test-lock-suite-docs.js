#!/usr/bin/env node
// scripts/suite/test-lock-suite-docs.js — proves the modification lock works: the lock writer (--lock) and the
// check (--check) that every app runs against its lock and the canon.
//
//   npm run test:suite-docs-lock      (from apptonomia)
//
// Every test builds its own fixture tree in the OS temp folder. Nothing in the real repositories is written.
// Node's built-in test runner, no dependencies.

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');

// sha256 of a document's text with line endings aside, as the lock records it.
function sha(text) {
  return crypto.createHash('sha256').update(text.replace(/\r\n/g, '\n'), 'utf8').digest('hex');
}

const HERE = __dirname;
const SIBLINGS = ['calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];
const LOCK_REL = path.join('scripts', 'checks', 'suite-docs.lock.json');
const DOCS = {
  'CI-CD.md': '# CI/CD\n\nThe canon, identical everywhere.\n\n- rule one\n',
  'doc/en/roles.md': '# Roles\n\nThe English roles document.\n',
  'doc/es/roles.md': '# Roles\n\nEl documento de roles en español.\n',
  'CODE_OF_CONDUCT.md': '# Code of conduct\n\nBe kind.\n',
  'CODE_OF_CONDUCT.es.md': '# Código de conducta\n\nSé amable.\n',
  'AGENTS.md': '# Agents\n\nSee CLAUDE.md.\n',
  'agent.md': '# Agent\n\nSee CLAUDE.md.\n',
};
// Project documents: each app owns their content, so the app's copy is its own (no canon).
const PROJECT_DOCS = {
  'CLAUDE.md': '# CLAUDE\n\nThis app\'s own rules.\n',
  'README.md': '# App\n\nThe app in English.\n',
  'README.es.md': '# App\n\nLa app en español.\n',
  'CONTRIBUTING.md': '# Contributing\n\nThe workflow.\n',
  'CONTRIBUTING.es.md': '# Contribuir\n\nEl flujo de trabajo.\n',
};

// Rendered documents: the suite template rendered with each app's values (security-md.js), not a canon copy.
const RENDERED = ['SECURITY.md', 'SECURITY.es.md'];
const { writeRenderedFor } = require('./security-md.js');
// The test kit the lock writer reads: the 404 page is rendered per app, and the two specs are compared with their canon.
const { APPS: KIT_APPS, render404 } = require('./sync-suite-test-kit.js');
const { renderedFor: renderedCiAppMd } = require('./ci-cd-app-md.js');
const KIT_FILES = { 'tests/smoke.spec.js': 'smoke.spec.js', 'tests/shape-smoke.spec.js': 'shape-smoke.spec.js' };
const RENDERED_404 = ['404.html'];

// Each app's engine file (the lock lists it for every app).
const ENGINE_DOCS = {
  'assets/js/i18n.js': '// engine v1\nwindow.App = {};\n',
};

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, 'utf8');
}

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

function run(script, args = []) {
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
}

function out(res) {
  return `${res.stdout || ''}${res.stderr || ''}`;
}

// A minimal home page carrying the pre-paint tag, as each app's index.html does (render404 copies it).
function prepaintPage(app) {
  return `<!doctype html><html><head><script src="assets/js/prepaint.js" data-storage-key="${app}:locale" data-locales="es,en" data-default="en"></script></head><body></body></html>\n`;
}

// A fixture suite: apptonomia (the canon and this tool) and the seven siblings, every copy equal to the canon.
function makeSuite(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'suite-docs-lock-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const apptonomia = path.join(root, 'apptonomia');
  write(path.join(apptonomia, 'index.html'), prepaintPage('apptonomia'));
  for (const [rel, text] of Object.entries(DOCS)) write(path.join(apptonomia, rel), text);
  write(path.join(apptonomia, 'scripts', 'suite', 'lock-suite-docs.js'), read(path.join(HERE, 'lock-suite-docs.js')));
  // The rendering of the SECURITY files reads the template from the canon (fixture copies of the real ones).
  write(path.join(apptonomia, 'scripts', 'suite', 'security-md.js'), read(path.join(HERE, 'security-md.js')));
  write(path.join(apptonomia, 'scripts', 'suite', 'ci-cd-app-md.js'), read(path.join(HERE, 'ci-cd-app-md.js')));
  for (const rel of ['sync-suite-test-kit.js', '404-page.html', 'smoke.spec.js', 'shape-smoke.spec.js']) write(path.join(apptonomia, 'scripts', 'suite', rel), read(path.join(HERE, rel)));
  // The 404 pages are rendered by the fixture's own copy of the kit, so its app roots are the fixture's.
  const fixtureKit = require(path.join(apptonomia, 'scripts', 'suite', 'sync-suite-test-kit.js'));
  // The rendering of CI-CD.app.md reads the template from the canon too.
  write(path.join(apptonomia, 'doc', 'templates', 'CI-CD.app.md'), read(path.join(HERE, '..', '..', 'doc', 'templates', 'CI-CD.app.md')));
  for (const rel of RENDERED) write(path.join(apptonomia, 'doc', 'templates', rel), read(path.join(HERE, '..', '..', 'doc', 'templates', rel)));
  // apptonomia locks its own portal documents too: its project documents, rendered SECURITY and CI-CD.app.md, and its 404 page.
  for (const [rel, text] of Object.entries(PROJECT_DOCS)) write(path.join(apptonomia, rel), text);
  write(path.join(apptonomia, 'app.config.json'), JSON.stringify({ supportEmail: 'hello@apptonomia.uk', domain: 'apptonomia.uk' }, null, 2));
  writeRenderedFor('apptonomia', apptonomia);
  write(path.join(apptonomia, '404.html'), fixtureKit.render404(fixtureKit.APPS.find((spec) => spec.app === 'apptonomia')));
  write(path.join(apptonomia, 'CI-CD.app.md'), renderedCiAppMd('apptonomia', apptonomia));
  for (const app of SIBLINGS) {
    for (const [rel, text] of Object.entries(DOCS)) write(path.join(root, app, rel), text);
    for (const [rel, text] of Object.entries(PROJECT_DOCS)) write(path.join(root, app, rel), text);
    for (const [rel, text] of Object.entries(ENGINE_DOCS)) write(path.join(root, app, rel), text);
    write(path.join(root, app, 'app.config.json'), JSON.stringify({ supportEmail: 'hello@apptonomia.uk', domain: app + '.apptonomia.uk' }, null, 2));
    write(path.join(root, app, 'index.html'), prepaintPage(app));
    writeRenderedFor(app, path.join(root, app));
    for (const [rel, canonical] of Object.entries(KIT_FILES)) write(path.join(root, app, rel), read(path.join(HERE, canonical)));
    write(path.join(root, app, '404.html'), fixtureKit.render404(fixtureKit.APPS.find((spec) => spec.app === app)));
    write(path.join(root, app, 'CI-CD.app.md'), renderedCiAppMd(app, path.join(root, app)));
  }
  return {
    root,
    script: path.join(apptonomia, 'scripts', 'suite', 'lock-suite-docs.js'),
    appFile: (app, rel) => path.join(root, app, rel),
    lockFile: (app) => path.join(root, app, LOCK_REL),
  };
}

function lockAll(s) {
  const res = run(s.script, ['--lock']);
  assert.equal(res.status, 0, out(res));
  return res;
}

test('the lock writer records every app and the check then passes', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  for (const app of SIBLINGS) {
    const lock = JSON.parse(read(s.lockFile(app)));
    const engine = Object.keys(ENGINE_DOCS);
    assert.deepEqual(Object.keys(lock.docs).sort(), [...Object.keys(DOCS), ...Object.keys(PROJECT_DOCS), ...RENDERED, 'CI-CD.app.md', ...RENDERED_404, ...Object.keys(KIT_FILES), ...engine].sort(), `${app} locks every protected document`);
  }
  const res = run(s.script);
  assert.equal(res.status, 0, out(res));
  assert.match(out(res), /OK: protected documents match their locks and the canon/);
});

test('an edit to a project document (CLAUDE.md) after the lock fails the check', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  write(s.appFile('sinonimia', 'CLAUDE.md'), PROJECT_DOCS['CLAUDE.md'] + '- a new rule\n');
  const res = run(s.script);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /sinonimia\/CLAUDE\.md: modified since it was reviewed/);
});

test('a project document may differ from the template: --lock records it as reviewed', (t) => {
  const s = makeSuite(t);
  write(s.appFile('calculia', 'README.md'), '# Calculia\n\nAn own README, not the template.\n');
  const res = run(s.script, ['--lock']);
  assert.equal(res.status, 0, out(res));
  const lock = JSON.parse(read(s.lockFile('calculia')));
  assert.equal(lock.docs['README.md'], sha(read(s.appFile('calculia', 'README.md'))));
  const check = run(s.script);
  assert.equal(check.status, 0, out(check));
});

test('a canon document that differs from the canon is still refused, even with project documents present', (t) => {
  const s = makeSuite(t);
  write(s.appFile('ludia', 'doc/es/roles.md'), 'un cambio\n');
  const res = run(s.script, ['--lock']);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /ludia\/doc\/es\/roles\.md: differs from the canon/);
  assert.equal(fs.existsSync(s.lockFile('ludia')), false);
});

test('a hand edit after the lock fails the check and names the copy', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  write(s.appFile('ludia', 'CI-CD.md'), DOCS['CI-CD.md'] + '- a hand edit\n');
  const res = run(s.script);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /ludia\/CI-CD\.md: modified since it was reviewed/);
});

test('a copy edited on a lone clone (no canon to compare) still fails the check', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  write(s.appFile('routime', 'doc/en/roles.md'), DOCS['doc/en/roles.md'] + 'an edit\n');
  // The canon is gone, as on a clone with no ../apptonomia: the lock alone must still catch the edit.
  fs.rmSync(path.join(s.root, 'apptonomia', 'doc', 'en', 'roles.md'));
  const res = run(s.script);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /routime\/doc\/en\/roles\.md: modified since it was reviewed/);
});

test('an app without a lock file fails the check as unlocked', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  fs.rmSync(s.lockFile('memofun'));
  const res = run(s.script);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /memofun\/scripts\/checks\/suite-docs\.lock\.json: unlocked/);
});

test('the lock writer refuses a copy that differs from the canon and writes nothing', (t) => {
  const s = makeSuite(t);
  write(s.appFile('calculia', 'CI-CD.md'), 'an unreviewed edit\n');
  const res = run(s.script, ['--lock']);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /calculia\/CI-CD\.md: differs from the canon/);
  for (const app of SIBLINGS) {
    assert.equal(fs.existsSync(s.lockFile(app)), false, `${app}: nothing is written when the lock is refused`);
  }
});

test('a tampered lock fails the check even when the copy matches the canon', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  const lock = JSON.parse(read(s.lockFile('teclatlon')));
  lock.docs['CI-CD.md'] = '0'.repeat(64);
  write(s.lockFile('teclatlon'), JSON.stringify(lock, null, 2));
  const res = run(s.script);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /teclatlon\/CI-CD\.md: modified since it was reviewed/);
});

test('line endings alone do not count as a change', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  write(s.appFile('okeymoney', 'CI-CD.md'), DOCS['CI-CD.md'].replace(/\n/g, '\r\n'));
  const res = run(s.script);
  assert.equal(res.status, 0, out(res));
});

test('--only limits the lock and the check to the named apps', (t) => {
  const s = makeSuite(t);
  const lock = run(s.script, ['--lock', '--only', 'calculia']);
  assert.equal(lock.status, 0, out(lock));
  assert.equal(fs.existsSync(s.lockFile('calculia')), true);
  assert.equal(fs.existsSync(s.lockFile('ludia')), false, 'an app outside --only is not locked');
  const check = run(s.script, ['--only', 'calculia']);
  assert.equal(check.status, 0, out(check));
});

test('an unknown app in --only fails', (t) => {
  const s = makeSuite(t);
  const res = run(s.script, ['--only', 'nope']);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /unknown app\(s\) in --only: nope/);
});

test('an edit to the i18n engine after the lock fails the check and names the file', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  write(s.appFile('sinonimia', 'assets/js/i18n.js'), ENGINE_DOCS['assets/js/i18n.js'] + 'a change to the engine\n');
  const res = run(s.script);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /sinonimia\/assets\/js\/i18n\.js: modified since it was reviewed/);
});

test('an engine file dropped from the lock fails the check as unlocked', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  const lock = JSON.parse(read(s.lockFile('sinonimia')));
  delete lock.docs['assets/js/i18n.js'];
  write(s.lockFile('sinonimia'), JSON.stringify(lock, null, 2));
  const res = run(s.script);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /sinonimia\/assets\/js\/i18n\.js: unlocked/);
});

test('a lock entry for a file that is not a protected document fails the check', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  const lock = JSON.parse(read(s.lockFile('teclatlon')));
  lock.docs['assets/js/extra.js'] = '0'.repeat(64);
  write(s.lockFile('teclatlon'), JSON.stringify(lock, null, 2));
  const res = run(s.script);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /teclatlon\/assets\/js\/extra\.js: not a protected document/);
});

test('every app locks its own engine file (assets/js/i18n.js)', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  for (const app of SIBLINGS) {
    const lock = JSON.parse(read(s.lockFile(app)));
    assert.equal('assets/js/i18n.js' in lock.docs, true, app);
  }
});

test('a missing canon document fails the check', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  fs.rmSync(path.join(s.root, 'apptonomia', 'CI-CD.md'));
  const res = run(s.script);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /canon missing: apptonomia\/CI-CD\.md/);
});

test('a SECURITY copy that is not its rendering is refused by --lock and nothing is written', (t) => {
  const s = makeSuite(t);
  write(s.appFile('teclatlon', 'SECURITY.es.md'), '# Seguridad\n\nUn texto escrito a mano.\n');
  const res = run(s.script, ['--lock']);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /teclatlon\/SECURITY\.es\.md: differs from its rendering of the template/);
  assert.equal(fs.existsSync(s.lockFile('teclatlon')), false);
});

test('an edit to a rendered SECURITY copy after the lock fails the check', (t) => {
  const s = makeSuite(t);
  lockAll(s);
  write(s.appFile('calculia', 'SECURITY.md'), read(s.appFile('calculia', 'SECURITY.md')) + '\nA hand edit.\n');
  const res = run(s.script);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /calculia\/SECURITY\.md: modified since it was reviewed/);
});
