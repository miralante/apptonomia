#!/usr/bin/env node
// scripts/suite/test-validate-stamp.js — proves that only validated files reach main: `validate` stamps a
// clean tree, and the pre-push check refuses anything else. Each test builds a small app with its remote in
// the OS temp folder. Nothing in the real repositories is written. Node's built-in test runner.
//
//   node --test scripts/suite/test-validate-stamp.js      (from apptonomia)

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, 'validate.js');

function run(command, args, cwd, env = {}) {
  const base = { ...process.env };
  delete base.MIRALANTE_SKIP_VALIDATION;
  const res = spawnSync(command, args, { cwd, env: { ...base, ...env }, encoding: 'utf8' });
  return { code: res.status, out: `${res.stdout}${res.stderr}` };
}

function git(cwd, ...args) {
  const res = run('git', args, cwd);
  assert.equal(res.code, 0, res.out);
  return res.out;
}

// An app whose lint always passes and that has no browser tests, with its copy of validate.js.
function app(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'validate-stamp-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const main = path.join(root, 'app');
  fs.mkdirSync(path.join(main, 'scripts', 'checks'), { recursive: true });
  fs.copyFileSync(SCRIPT, path.join(main, 'scripts', 'checks', 'validate.js'));
  fs.writeFileSync(path.join(main, 'package.json'), JSON.stringify({ scripts: { lint: 'node -e 0' } }));
  git(root, 'init', '-q', '--bare', path.join(root, 'remote.git'));
  git(main, 'init', '-q', '-b', 'main');
  git(main, 'config', 'user.email', 'test@example.com');
  git(main, 'config', 'user.name', 'Test');
  git(main, 'add', '.');
  git(main, 'commit', '-q', '-m', 'first');
  git(main, 'remote', 'add', 'origin', path.join(root, 'remote.git'));
  const node = process.execPath.replace(/\\/g, '/');
  fs.writeFileSync(path.join(main, '.git', 'hooks', 'pre-push'),
    `#!/bin/sh\nexec "${node}" scripts/checks/validate.js --check-push\n`, { mode: 0o755 });
  return main;
}

const validate = (cwd) => run(process.execPath, ['scripts/checks/validate.js'], cwd);
const push = (cwd, ref = 'main', env = {}) => run('git', ['push', 'origin', `HEAD:refs/heads/${ref}`], cwd, env);
const change = (cwd, text) => {
  fs.writeFileSync(path.join(cwd, 'page.html'), text);
  git(cwd, 'add', '.');
  git(cwd, 'commit', '-q', '-m', text);
};

test('main takes only files that passed', (t) => {
  const cwd = app(t);
  assert.match(push(cwd).out, /Push refused/);
  assert.equal(validate(cwd).code, 0);
  assert.equal(push(cwd).code, 0);
  change(cwd, 'two');
  assert.notEqual(push(cwd).code, 0);
});

test('another branch is pushed without a stamp, so that CI can run on it', (t) => {
  const cwd = app(t);
  assert.equal(push(cwd, 'feat-x').code, 0);
});

test('uncommitted files are not stamped', (t) => {
  const cwd = app(t);
  fs.writeFileSync(path.join(cwd, 'loose.txt'), 'x');
  assert.match(validate(cwd).out, /Not stamped/);
  assert.notEqual(push(cwd).code, 0);
});

test('the user can skip the check', (t) => {
  const cwd = app(t);
  assert.equal(push(cwd, 'main', { MIRALANTE_SKIP_VALIDATION: '1' }).code, 0);
});
