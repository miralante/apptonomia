#!/usr/bin/env node
// scripts/suite/test-ci-cd-doc.js — proves the CI-CD.md mechanisms work: the replicate tool
// (sync-ci-cd-doc.js) and the check that every app runs (scripts/checks/check-suite-docs.js), in the
// suite layout and as a sibling copy.
//
//   npm run test:ci-cd-doc            (from apptonomia)
//
// Every test builds its own fixture tree in the OS temp folder. Nothing in the real repositories is written.
// The only real file read is the canon, to check that it holds a plain document. Node's built-in test runner,
// no dependencies.

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const crypto = require('node:crypto');

const HERE = __dirname;
const REAL_CANON = path.join(HERE, '..', '..', 'CI-CD.md');
const SIBLINGS = ['calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];
const CANON_TEXT = '# CI/CD\n\nThe canon, identical everywhere.\n\n- rule one\n- rule two\n';
const ROLES = '# Roles\n\nThe whole roles document.\n';

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, 'utf8');
}

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

function run(script, args = [], cwd = undefined) {
  return spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', cwd });
}

function out(res) {
  return `${res.stdout || ''}${res.stderr || ''}`;
}

// A fixture suite: apptonomia (canon, scaffold, the replicate tool) and the seven siblings.
// Each test that calls it gets its own tree and removes it in the test's cleanup.
// `held` sets the tool's HELD list in the fixture copy (the real file ships with none held).
function makeSuite(t, held = []) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cicd-doc-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const apptonomia = path.join(root, 'apptonomia');
  write(path.join(apptonomia, 'CI-CD.md'), CANON_TEXT);
  write(path.join(apptonomia, 'doc', 'templates', 'CI-CD.md'), CANON_TEXT);
  const tool = read(path.join(HERE, 'sync-ci-cd-doc.js')).replace('const HELD = [];', `const HELD = ${JSON.stringify(held)};`);
  write(path.join(apptonomia, 'scripts', 'suite', 'sync-ci-cd-doc.js'), tool);
  for (const app of SIBLINGS) write(path.join(root, app, 'CI-CD.md'), CANON_TEXT);
  return { root, script: path.join(apptonomia, 'scripts', 'suite', 'sync-ci-cd-doc.js') };
}

test('the canon is one plain document: a title, text, and no template placeholders', () => {
  const text = read(REAL_CANON);
  assert.match(text, /^# CI\/CD\n/);
  assert.doesNotMatch(text, /\{\{|\}\}/, 'placeholders would make the copies differ per app');
  assert.doesNotMatch(text, /\bsmokeOnly\b|\bVALIDATE_COMMANDS\b/, 'no renderer slots');
});

test('check passes when every copy equals the canon', (t) => {
  const { script } = makeSuite(t);
  const res = run(script, ['--check']);
  assert.equal(res.status, 0, out(res));
  assert.match(out(res), /OK: CI-CD\.md copies equal the canon/);
});

test('check fails on a hand edit, names the copy, and writes nothing', (t) => {
  const { root, script } = makeSuite(t);
  const edited = path.join(root, 'ludia', 'CI-CD.md');
  write(edited, CANON_TEXT + '- a hand edit\n');
  const res = run(script);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /drift +ludia\/CI-CD\.md/);
  assert.equal(read(edited), CANON_TEXT + '- a hand edit\n', 'check mode must not rewrite the copy');
});

test('check fails on a missing copy and reports it as missing', (t) => {
  const { root, script } = makeSuite(t);
  fs.rmSync(path.join(root, 'memofun', 'CI-CD.md'));
  const res = run(script);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /missing +memofun\/CI-CD\.md/);
});

test('line endings alone do not count as a difference', (t) => {
  const { root, script } = makeSuite(t);
  write(path.join(root, 'routime', 'CI-CD.md'), CANON_TEXT.replace(/\n/g, '\r\n'));
  const res = run(script);
  assert.equal(res.status, 0, out(res));
});

test('apply copies the canon byte for byte into drifted and missing copies, and check then passes', (t) => {
  const { root, script } = makeSuite(t);
  write(path.join(root, 'calculia', 'CI-CD.md'), 'changed\n');
  fs.rmSync(path.join(root, 'teclatlon', 'CI-CD.md'));
  const apply = run(script, ['--apply']);
  assert.equal(apply.status, 0, out(apply));
  for (const app of ['calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon']) {
    assert.equal(read(path.join(root, app, 'CI-CD.md')), CANON_TEXT, `${app} copy must equal the canon`);
  }
  assert.equal(read(path.join(root, 'apptonomia', 'doc', 'templates', 'CI-CD.md')), CANON_TEXT);
  const again = run(script);
  assert.equal(again.status, 0, 'a second check after apply must pass (idempotent)');
});

test('apply never writes the held copy (sinonimia) and reports it', (t) => {
  const { root, script } = makeSuite(t, ['sinonimia']);
  const held = path.join(root, 'sinonimia', 'CI-CD.md');
  write(held, 'unpushed work\n');
  const res = run(script, ['--apply']);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /held +sinonimia\/CI-CD\.md/);
  assert.equal(read(held), 'unpushed work\n', 'the held copy must stay as it was');
});

test('--only limits the run to the named apps', (t) => {
  const { root, script } = makeSuite(t);
  write(path.join(root, 'calculia', 'CI-CD.md'), 'drift a\n');
  write(path.join(root, 'ludia', 'CI-CD.md'), 'drift b\n');
  const res = run(script, ['--apply', '--only', 'calculia']);
  assert.equal(res.status, 0, out(res)); // ludia is outside --only, so it is not part of this run
  assert.equal(read(path.join(root, 'calculia', 'CI-CD.md')), CANON_TEXT);
  assert.equal(read(path.join(root, 'ludia', 'CI-CD.md')), 'drift b\n', 'an app outside --only is not touched');
});

test('an unknown app in --only fails and writes nothing', (t) => {
  const { root, script } = makeSuite(t);
  write(path.join(root, 'calculia', 'CI-CD.md'), 'drift a\n');
  const res = run(script, ['--apply', '--only', 'nope']);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /unknown app\(s\) in --only: nope/);
  assert.equal(read(path.join(root, 'calculia', 'CI-CD.md')), 'drift a\n');
});

test('a missing canon fails and writes nothing', (t) => {
  const { root, script } = makeSuite(t);
  fs.rmSync(path.join(root, 'apptonomia', 'CI-CD.md'));
  write(path.join(root, 'calculia', 'CI-CD.md'), 'keep me\n');
  const res = run(script, ['--apply']);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /canon missing/);
  assert.equal(read(path.join(root, 'calculia', 'CI-CD.md')), 'keep me\n');
});

test('an app folder that is not on disk is reported, not created', (t) => {
  const { root, script } = makeSuite(t);
  fs.rmSync(path.join(root, 'ludia'), { recursive: true, force: true });
  const res = run(script, ['--apply']);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /absent {3}ludia\/CI-CD\.md/);
  assert.equal(fs.existsSync(path.join(root, 'ludia')), false, 'apply must not create an app folder');
});

// The copy each app runs in its own lint: scripts/checks/check-suite-docs.js, in a sibling layout.
function makeSibling(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cicd-sibling-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const canon = path.join(root, 'apptonomia');
  write(path.join(canon, 'CI-CD.md'), CANON_TEXT);
  write(path.join(canon, 'doc', 'en', 'roles.md'), ROLES);
  write(path.join(canon, 'doc', 'es', 'roles.md'), ROLES);
  write(path.join(canon, 'CODE_OF_CONDUCT.md'), COC_EN);
  write(path.join(canon, 'CODE_OF_CONDUCT.es.md'), COC_ES);
  fs.mkdirSync(path.join(canon, 'scripts', 'suite'), { recursive: true });
  fs.copyFileSync(path.join(HERE, 'check-suite-docs.js'), path.join(canon, 'scripts', 'suite', 'check-suite-docs.js'));
  // Section checkers are not under test here: stubs that report clean.
  write(path.join(canon, 'scripts', 'suite', 'readme-sections.js'), 'process.exit(0);\n');
  write(path.join(canon, 'scripts', 'suite', 'claude-sections.js'), 'process.exit(0);\n');
  write(path.join(canon, 'scripts', 'suite', 'security-md.js'), 'process.exit(0);\n');
  write(path.join(canon, 'scripts', 'suite', 'ci-cd-app-md.js'), 'process.exit(0);\n');

  const app = path.join(root, 'calculia');
  writeProjectDocs(app);
  write(path.join(app, 'CI-CD.md'), CANON_TEXT);
  write(path.join(app, 'doc', 'en', 'roles.md'), ROLES);
  write(path.join(app, 'doc', 'es', 'roles.md'), ROLES);
  fs.mkdirSync(path.join(app, 'scripts', 'checks'), { recursive: true });
  fs.copyFileSync(path.join(HERE, 'check-suite-docs.js'), path.join(app, 'scripts', 'checks', 'check-suite-docs.js'));
  writeLock(app);
  return { app, check: path.join(app, 'scripts', 'checks', 'check-suite-docs.js') };
}

// The app's modification lock, as lock-suite-docs.js --lock writes it: sha256 of each protected document, line endings aside.
// The code of conduct is a canon document: the canon and every app carry the same text.
const COC_EN = '# Code of conduct\n\nBe kind.\n';
const COC_ES = '# Código de conducta\n\nSé amable.\n';
const LOCK_DOCS = ['CI-CD.md', 'doc/en/roles.md', 'doc/es/roles.md', 'CODE_OF_CONDUCT.md', 'CODE_OF_CONDUCT.es.md', 'SECURITY.md', 'SECURITY.es.md', 'CLAUDE.md', 'README.md', 'README.es.md', 'CONTRIBUTING.md', 'CONTRIBUTING.es.md'];
// The project documents each app owns (locked by hash only).
function writeProjectDocs(app) {
  write(path.join(app, 'CLAUDE.md'), '# CLAUDE\n\nThis app\'s own rules.\n');
  write(path.join(app, 'README.md'), '# App\n\nThe app in English.\n');
  write(path.join(app, 'README.es.md'), '# App\n\nLa app en español.\n');
  write(path.join(app, 'CONTRIBUTING.md'), '# Contributing\n\nThe workflow.\n');
  write(path.join(app, 'CONTRIBUTING.es.md'), '# Contribuir\n\nEl flujo de trabajo.\n');
  write(path.join(app, 'CODE_OF_CONDUCT.md'), COC_EN);
  write(path.join(app, 'CODE_OF_CONDUCT.es.md'), COC_ES);
  // SECURITY files are rendered from the template; this fixture's stub canon checker does not render them.
  write(path.join(app, 'SECURITY.md'), '# Security policy\n\nThe app\'s policy.\n');
  write(path.join(app, 'SECURITY.es.md'), '# Política de seguridad\n\nLa política de la app.\n');
}
function writeLock(app) {
  const docs = {};
  for (const rel of LOCK_DOCS) {
    docs[rel] = crypto.createHash('sha256').update(read(path.join(app, rel)).replace(/\r\n/g, '\n'), 'utf8').digest('hex');
  }
  write(path.join(app, 'scripts', 'checks', 'suite-docs.lock.json'), JSON.stringify({ note: 'test lock', docs }, null, 2));
}

// A lone app with no canon next to it and no SUITE_CANON_DIR: only the app's own files and its check.
function makeLone(t) {
  const lone = fs.mkdtempSync(path.join(os.tmpdir(), 'cicd-lone-'));
  t.after(() => fs.rmSync(lone, { recursive: true, force: true }));
  const app = path.join(lone, 'calculia');
  writeProjectDocs(app);
  write(path.join(app, 'CI-CD.md'), CANON_TEXT);
  write(path.join(app, 'doc', 'en', 'roles.md'), ROLES);
  write(path.join(app, 'doc', 'es', 'roles.md'), ROLES);
  fs.mkdirSync(path.join(app, 'scripts', 'checks'), { recursive: true });
  fs.copyFileSync(path.join(HERE, 'check-suite-docs.js'), path.join(app, 'scripts', 'checks', 'check-suite-docs.js'));
  return { app, check: path.join(app, 'scripts', 'checks', 'check-suite-docs.js') };
}

test('sibling check passes when its CI-CD.md equals the canon', (t) => {
  const { check } = makeSibling(t);
  const res = run(check, [], path.dirname(path.dirname(path.dirname(check))));
  assert.equal(res.status, 0, out(res));
  assert.match(out(res), /OK: protected documents match/);
});

test('sibling check fails when its CI-CD.md is edited by hand', (t) => {
  const { app, check } = makeSibling(t);
  write(path.join(app, 'CI-CD.md'), CANON_TEXT + 'a hand edit\n');
  const res = run(check, [], app);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /calculia\/CI-CD\.md: differs from apptonomia\/CI-CD\.md \(whole file\)/);
});

test('sibling check fails when its CI-CD.md is missing', (t) => {
  const { app, check } = makeSibling(t);
  fs.rmSync(path.join(app, 'CI-CD.md'));
  const res = run(check, [], app);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /calculia\/CI-CD\.md: missing/);
});

test('sibling check fails when its CODE_OF_CONDUCT.md differs from the canon', (t) => {
  const { app, check } = makeSibling(t);
  write(path.join(app, 'CODE_OF_CONDUCT.md'), COC_EN + 'a local edit\n');
  const res = run(check, [], app);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /calculia\/CODE_OF_CONDUCT\.md: differs from apptonomia\/CODE_OF_CONDUCT\.md \(whole file\)/);
});

test('with no canon reachable, a locked app passes: the template comparison is skipped, the lock is checked', (t) => {
  const { app, check } = makeLone(t);
  writeLock(app);
  const res = run(check, [], app);
  assert.equal(res.status, 0, out(res));
  assert.match(out(res), /canon comparison skipped/);
  assert.match(out(res), /OK: protected documents match their modification lock/);
});

test('with no canon reachable, an edit after the lock still fails: the lock needs no canon', (t) => {
  const { app, check } = makeLone(t);
  writeLock(app);
  write(path.join(app, 'doc', 'es', 'roles.md'), ROLES + 'una edición\n');
  const res = run(check, [], app);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /calculia\/doc\/es\/roles\.md: modified since it was reviewed/);
});

test('with no canon reachable, an edit to a locked engine file (assets/js/i18n.js) fails the check', (t) => {
  const { app, check } = makeLone(t);
  write(path.join(app, 'assets', 'js', 'i18n.js'), 'engine v1\n');
  writeLock(app);
  const lockFile = path.join(app, 'scripts', 'checks', 'suite-docs.lock.json');
  const lock = JSON.parse(read(lockFile));
  lock.docs['assets/js/i18n.js'] = crypto.createHash('sha256').update('engine v1\n', 'utf8').digest('hex');
  write(lockFile, JSON.stringify(lock, null, 2));
  assert.equal(run(check, [], app).status, 0, 'the engine as locked passes');
  write(path.join(app, 'assets', 'js', 'i18n.js'), 'engine v1\nan edit\n');
  const res = run(check, [], app);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /calculia\/assets\/js\/i18n\.js: modified since it was reviewed/);
});

test('with no canon reachable and no lock, the check fails as unlocked', (t) => {
  const { app, check } = makeLone(t);
  const res = run(check, [], app);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /calculia\/scripts\/checks\/suite-docs\.lock\.json: unlocked/);
});
