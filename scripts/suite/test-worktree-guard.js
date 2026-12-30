#!/usr/bin/env node
// scripts/suite/test-worktree-guard.js — proves the worktree rule: no commit and no tool edit in a main
// checkout, both allowed in a worktree, and every edit recorded. Each test builds a small suite in the OS
// temp folder. Nothing in the real repositories is written. Node's built-in test runner, no dependencies.
//
//   node --test scripts/suite/test-worktree-guard.js      (from apptonomia)

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SCRIPT = path.join(__dirname, 'worktree-guard.js');

function run(command, args, cwd, extra = {}) {
  const env = { ...process.env, ...extra.env };
  if (!extra.env) delete env.MIRALANTE_MAIN_CHECKOUT;
  const res = spawnSync(command, args, { cwd, env, input: extra.input, encoding: 'utf8' });
  return { code: res.status, out: `${res.stdout}${res.stderr}` };
}

function git(cwd, ...args) {
  const res = run('git', args, cwd);
  assert.equal(res.code, 0, res.out);
  return res.out;
}

// A suite with apptonomia, one app (main checkout and worktree) and a repository that is not of the suite.
function suite(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'worktree-guard-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const out = {};
  for (const name of ['apptonomia', 'calculia', 'other']) {
    const main = path.join(root, 'suite', name);
    fs.mkdirSync(main, { recursive: true });
    git(main, 'init', '-q', '-b', 'main');
    git(main, 'config', 'user.email', 'test@example.com');
    git(main, 'config', 'user.name', 'Test');
    fs.writeFileSync(path.join(main, '.gitignore'), 'node_modules/\n');
    git(main, 'add', '.');
    git(main, 'commit', '-q', '-m', 'first');
    const hook = `#!/bin/sh\nexec "${process.execPath.replace(/\\/g, '/')}" "${SCRIPT.replace(/\\/g, '/')}" commit\n`;
    fs.writeFileSync(path.join(main, '.git', 'hooks', 'pre-commit'), hook, { mode: 0o755 });
    out[name] = main;
  }
  out.tree = path.join(root, 'trees', 'calculia');
  git(out.calculia, 'worktree', 'add', '-q', '-b', 'work', out.tree);
  return out;
}

const commit = (cwd, extra) => run('git', ['commit', '-q', '--allow-empty', '-m', 'next'], cwd, extra);
const hook = (cwd, input, agent = 'claude') => run(process.execPath, [SCRIPT, 'hook', '--agent', agent], cwd,
  { input: JSON.stringify({ session_id: 's1', cwd, ...input }) });
const edit = (file) => ({ tool_name: 'Edit', tool_input: { file_path: file } });
const log = (main) => fs.readFileSync(path.join(main, '.git', 'edit-log.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));

test('the main checkout takes no commit, a worktree does', (t) => {
  const s = suite(t);
  const res = commit(s.calculia);
  assert.notEqual(res.code, 0);
  assert.match(res.out, /Commit refused/);
  assert.equal(commit(s.tree).code, 0);
});

test('the user can commit in the main checkout with the override', (t) => {
  const s = suite(t);
  assert.equal(commit(s.calculia, { env: { MIRALANTE_MAIN_CHECKOUT: '1' } }).code, 0);
});

test('an edit in the main checkout is refused and recorded', (t) => {
  const s = suite(t);
  const res = hook(s.calculia, edit(path.join(s.calculia, 'assets', 'new.js')));
  assert.equal(res.code, 2);
  assert.match(res.out, /Edit refused, main checkout: calculia\/assets\/new\.js/);
  assert.deepEqual(log(s.calculia).map((e) => [e.agent, e.session, e.file, e.denied]), [['claude', 's1', 'assets/new.js', true]]);
});

test('an edit in a worktree passes and is recorded in the shared log', (t) => {
  const s = suite(t);
  assert.equal(hook(s.tree, edit('a.js')).code, 0);
  assert.equal(log(s.calculia)[0].denied, false);
});

test('a Codex patch is read for the files it writes', (t) => {
  const s = suite(t);
  const patch = '*** Begin Patch\n*** Update File: sw.js\n@@\n-a\n+b\n*** End Patch';
  const res = hook(s.calculia, { tool_name: 'apply_patch', tool_input: { command: patch } }, 'codex');
  assert.equal(res.code, 2);
  assert.match(res.out, /calculia\/sw\.js/);
});

test('ignored files, other repositories and loose files are not touched', (t) => {
  const s = suite(t);
  assert.equal(hook(s.calculia, edit('node_modules/x.js')).code, 0);
  assert.equal(hook(s.other, edit('a.js')).code, 0);
  assert.equal(hook(path.dirname(s.other), edit('notes.md')).code, 0);
  assert.equal(fs.existsSync(path.join(s.other, '.git', 'edit-log.jsonl')), false);
});

test('a hook input that cannot be read lets the edit through', (t) => {
  const s = suite(t);
  assert.equal(run(process.execPath, [SCRIPT, 'hook'], s.calculia, { input: 'not json' }).code, 0);
});
