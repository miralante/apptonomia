#!/usr/bin/env node
// scripts/suite/test-publish-turn.js — proves the publishing turn works, through real pushes and a real
// pre-push hook. Each test builds two repositories with a remote and worktrees in the OS temp folder.
// Nothing in the real repositories is written. Node's built-in test runner, no dependencies.
//
//   node --test scripts/suite/test-publish-turn.js      (from apptonomia)

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, 'publish-turn.js');

function run(command, args, cwd) {
  const res = spawnSync(command, args, { cwd, encoding: 'utf8' });
  return { code: res.status, out: `${res.stdout}${res.stderr}` };
}

function git(cwd, ...args) {
  const res = run('git', args, cwd);
  assert.equal(res.code, 0, res.out);
  return res.out;
}

const turn = (cwd, ...args) => run(process.execPath, [SCRIPT, ...args], cwd);

// A suite of two apps, each with a remote and two session worktrees.
function suite(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'publish-turn-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const apps = {};
  for (const app of ['apptonomia', 'calculia']) {
    const main = path.join(root, 'suite', app);
    const remote = path.join(root, `${app}.git`);
    fs.mkdirSync(main, { recursive: true });
    git(root, 'init', '-q', '--bare', remote);
    git(main, 'init', '-q', '-b', 'main');
    git(main, 'config', 'user.email', 'test@example.com');
    git(main, 'config', 'user.name', 'Test');
    git(main, 'commit', '-q', '--allow-empty', '-m', 'first');
    git(main, 'remote', 'add', 'origin', remote);
    const hook = `#!/bin/sh\nexec "${process.execPath.replace(/\\/g, '/')}" "${SCRIPT.replace(/\\/g, '/')}" check\n`;
    fs.writeFileSync(path.join(main, '.git', 'hooks', 'pre-push'), hook, { mode: 0o755 });
    apps[app] = { main };
    for (const session of ['one', 'two']) {
      apps[app][session] = path.join(root, session, app);
      git(main, 'worktree', 'add', '-q', '-b', session, apps[app][session]);
    }
  }
  return apps;
}

const push = (cwd) => run('git', ['push', 'origin', 'HEAD:refs/heads/main'], cwd);
const file = (app) => path.join(app.main, '.git', 'publish-turn.json');

test('a free turn blocks nobody', (t) => {
  const { calculia } = suite(t);
  assert.equal(push(calculia.one).code, 0);
});

test('only the holder can push, from any other worktree or the main checkout', (t) => {
  const { calculia } = suite(t);
  assert.equal(turn(calculia.one, 'take', '--who', 'One').code, 0);
  for (const other of [calculia.two, calculia.main]) {
    const res = push(other);
    assert.notEqual(res.code, 0);
    assert.match(res.out, /Push refused.*"One"/);
  }
  assert.equal(push(calculia.one).code, 0);
});

test('a second session cannot take or release it, and can after the release', (t) => {
  const { calculia } = suite(t);
  turn(calculia.one, 'take', '--who', 'One');
  assert.equal(turn(calculia.two, 'take', '--who', 'Two').code, 1);
  assert.equal(turn(calculia.two, 'release').code, 1);
  assert.equal(turn(calculia.one, 'take', '--who', 'One').code, 0, 'the holder renews');
  assert.equal(turn(calculia.one, 'release').code, 0);
  assert.equal(turn(calculia.two, 'take', '--who', 'Two').code, 0);
});

test('several repositories are taken all or none', (t) => {
  const { apptonomia, calculia } = suite(t);
  turn(calculia.one, 'take', '--who', 'One');
  const res = turn(apptonomia.two, 'take', '--who', 'Two', '--repos', 'calculia,apptonomia');
  assert.equal(res.code, 1);
  assert.equal(fs.existsSync(file(apptonomia)), false);
});

test('a suite turn covers every repository named', (t) => {
  const { apptonomia, calculia } = suite(t);
  assert.equal(turn(apptonomia.one, 'take', '--who', 'One', '--repos', 'apptonomia,calculia').code, 0);
  assert.notEqual(push(calculia.two).code, 0);
  assert.notEqual(push(apptonomia.two).code, 0);
  assert.equal(push(calculia.one).code, 0, 'the holder pushes the sibling from its own worktree');
  assert.equal(push(apptonomia.one).code, 0);
  assert.equal(turn(apptonomia.one, 'release', '--repos', 'apptonomia,calculia').code, 0);
  assert.equal(fs.existsSync(file(calculia)), false);
});

test('a suite turn needs a worktree of each repository beside the current one', (t) => {
  const { apptonomia } = suite(t);
  const alone = path.join(path.dirname(apptonomia.main), '..', 'alone', 'apptonomia');
  git(apptonomia.main, 'worktree', 'add', '-q', '-b', 'alone', alone);
  const res = turn(alone, 'take', '--who', 'One', '--repos', 'apptonomia,calculia');
  assert.equal(res.code, 1);
  assert.match(res.out, /no worktree of calculia/);
  assert.equal(fs.existsSync(file(apptonomia)), false);
});

test('an expired turn blocks nobody and can be taken over', (t) => {
  const { calculia } = suite(t);
  turn(calculia.one, 'take', '--who', 'One');
  const old = JSON.parse(fs.readFileSync(file(calculia), 'utf8'));
  fs.writeFileSync(file(calculia), JSON.stringify({ ...old, expires: '2000-01-01T00:00:00.000Z' }));
  assert.equal(push(calculia.two).code, 0);
  assert.equal(turn(calculia.two, 'take', '--who', 'Two').code, 0);
  assert.notEqual(push(calculia.one).code, 0);
});

test('a damaged turn file stops the push', (t) => {
  const { calculia } = suite(t);
  fs.writeFileSync(file(calculia), 'not json');
  assert.match(push(calculia.one).out, /damaged/);
});

test('wrong commands are refused', (t) => {
  const { calculia } = suite(t);
  assert.equal(turn(calculia.one, 'take').code, 1);
  assert.equal(turn(calculia.one, 'take', '--who', 'One', '--repos', '../x').code, 1);
  assert.equal(turn(calculia.one, 'steal').code, 1);
});
