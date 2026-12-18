#!/usr/bin/env node
// scripts/suite/test-suite-manifest.js — proves the shared-copies check (scripts/checks/check-suite-sync.js)
// catches what it must: a hand edit, a canonical change not synced, a sync whose manifest was not
// regenerated, and a missing manifest. Each test builds a tiny app in a temp folder and runs the real
// canonical check against it. Run with: npm run test:suite-manifest
'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const HERE = __dirname;
const CHECK_SOURCE = path.join(HERE, 'check-suite-sync.js');

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

// Same normalization as the check: line endings and trailing blank lines do not count.
function normalize(text) {
  return text.replace(/\r\n/g, '\n').replace(/\s+$/, '') + '\n';
}

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function manifestFor(canonText) {
  return JSON.stringify({
    note: 'test manifest',
    copies: [{ file: 'assets/js/shared.js', block: null, canonical: 'shared.js', sha256: sha256(normalize(canonText)) }],
  }, null, 2) + '\n';
}

// A fixture: a canonical folder, and one app with the check, its manifest and its copy.
function makeFixture(t, canonText) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'suite-manifest-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const canon = path.join(root, 'canon');
  const app = path.join(root, 'app');
  write(path.join(canon, 'shared.js'), canonText);
  write(path.join(app, 'scripts', 'checks', 'check-suite-sync.js'), fs.readFileSync(CHECK_SOURCE, 'utf8'));
  write(path.join(app, 'scripts', 'checks', 'suite-sync.json'), manifestFor(canonText));
  write(path.join(app, 'assets', 'js', 'shared.js'), canonText);
  return { root, canon, app };
}

function runCheck(app, canon) {
  const env = { ...process.env };
  if (canon) env.SUITE_CANON_DIR = canon; else delete env.SUITE_CANON_DIR;
  // The check resolves SUITE_CANON_DIR against the app; an absolute path is kept as it is.
  return spawnSync(process.execPath, [path.join(app, 'scripts', 'checks', 'check-suite-sync.js')],
    { encoding: 'utf8', cwd: app, env });
}

const out = (res) => `${res.stdout || ''}${res.stderr || ''}`;

const CANON_V1 = 'export const shared = 1;\n';
const CANON_V2 = 'export const shared = 2;\n';

test('copy, manifest and canonical agree: the check passes', (t) => {
  const f = makeFixture(t, CANON_V1);
  const res = runCheck(f.app, f.canon);
  assert.equal(res.status, 0, out(res));
  assert.match(out(res), /^ok +assets\/js\/shared\.js/m);
});

test('a canonical change not synced to the copy fails as unsynced', (t) => {
  const f = makeFixture(t, CANON_V1);
  write(path.join(f.canon, 'shared.js'), CANON_V2); // the suite changed; the app did not sync
  const res = runCheck(f.app, f.canon);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /^unsynced +assets\/js\/shared\.js/m);
});

test('a synced copy with an old manifest fails as stale', (t) => {
  const f = makeFixture(t, CANON_V1);
  write(path.join(f.canon, 'shared.js'), CANON_V2);
  write(path.join(f.app, 'assets', 'js', 'shared.js'), CANON_V2); // synced, but the manifest still says V1
  const res = runCheck(f.app, f.canon);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /^stale +assets\/js\/shared\.js/m);
});

test('a hand edit of the copy fails as edited', (t) => {
  const f = makeFixture(t, CANON_V1);
  write(path.join(f.app, 'assets', 'js', 'shared.js'), CANON_V1 + '// hand edit\n');
  const res = runCheck(f.app, f.canon);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /^edited +assets\/js\/shared\.js/m);
});

test('after the sync and a regenerated manifest the check passes again', (t) => {
  const f = makeFixture(t, CANON_V1);
  write(path.join(f.canon, 'shared.js'), CANON_V2);
  write(path.join(f.app, 'assets', 'js', 'shared.js'), CANON_V2);
  write(path.join(f.app, 'scripts', 'checks', 'suite-sync.json'), manifestFor(CANON_V2));
  const res = runCheck(f.app, f.canon);
  assert.equal(res.status, 0, out(res));
});

test('without the canonical files only the copy and the manifest are compared', (t) => {
  const f = makeFixture(t, CANON_V1);
  const res = runCheck(f.app, path.join(f.root, 'missing-canon'));
  assert.equal(res.status, 0, out(res));
  assert.match(out(res), /checking the copies against the manifest only/);
});

test('a missing manifest fails', (t) => {
  const f = makeFixture(t, CANON_V1);
  fs.rmSync(path.join(f.app, 'scripts', 'checks', 'suite-sync.json'));
  const res = runCheck(f.app, f.canon);
  assert.equal(res.status, 1, out(res));
  assert.match(out(res), /suite-sync\.json is missing/);
});
