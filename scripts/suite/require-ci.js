#!/usr/bin/env node
// scripts/suite/require-ci.js — GitHub takes a commit into main only when its CI passed, in every repository
// of the suite. The rule asks for the `gate` job of validate.yml and applies to administrators too.
//
//   node scripts/suite/require-ci.js            show the rule of each repository (changes nothing)
//   node scripts/suite/require-ci.js --apply    require it. Refused while a repository has no `gate` on main
//   node scripts/suite/require-ci.js --remove   stop requiring it (force pushes and deletion stay blocked)
//
// --apply and --remove change the settings of the repositories: they need the user's approval. With the rule
// on, a commit is pushed to a short-lived branch first, and to main once its `gate` is green.
// Needs `gh`, signed in as an owner. Node only. Exit code 1 on any failure.

'use strict';

const path = require('path');
const { spawnSync } = require('child_process');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const APPS = ['apptonomia', 'calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];
const CHECK = 'gate';

function run(command, args, options = {}) {
  const res = spawnSync(command, args, { encoding: 'utf8', ...options });
  return { ok: res.status === 0, out: (res.stdout || '').trim(), err: (res.stderr || String(res.error || '')).trim() };
}

function slugOf(app) {
  const url = run('git', ['remote', 'get-url', 'origin'], { cwd: path.join(SUITE_ROOT, app) });
  const match = /github\.com[:/](.+?)(\.git)?$/.exec(url.out);
  if (!match) throw new Error(`${app}: its origin is not on GitHub`);
  return match[1];
}

function hasGate(slug) {
  const file = run('gh', ['api', `repos/${slug}/contents/.github/workflows/validate.yml?ref=main`, '-H', 'Accept: application/vnd.github.raw']);
  return file.ok && /^ {2}gate:\s*$/m.test(file.out);
}

function put(slug, required) {
  const body = {
    required_status_checks: required ? { strict: false, contexts: [CHECK] } : null,
    enforce_admins: required,
    required_pull_request_reviews: null,
    restrictions: null,
    allow_force_pushes: false,
    allow_deletions: false,
  };
  return run('gh', ['api', '-X', 'PUT', `repos/${slug}/branches/main/protection`, '--input', '-'], { input: JSON.stringify(body) });
}

function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args[0] && !['--apply', '--remove'].includes(args[0]))) {
    throw new Error('use no option, --apply or --remove');
  }
  const repos = APPS.map((app) => ({ app, slug: slugOf(app) }));
  // All or none: a rule that asks for a check nobody produces would close main.
  if (args[0] === '--apply') {
    const missing = repos.filter(({ slug }) => !hasGate(slug)).map(({ app }) => app);
    if (missing.length) throw new Error(`no "${CHECK}" job on main yet in: ${missing.join(', ')}. Publish it first.`);
  }
  for (const { app, slug } of repos) {
    if (args[0]) {
      const res = put(slug, args[0] === '--apply');
      if (!res.ok) throw new Error(`${app}: ${res.err}`);
    }
    const rule = run('gh', ['api', `repos/${slug}/branches/main/protection`,
      '-q', '{checks: (.required_status_checks.contexts // []), admins: .enforce_admins.enabled}']);
    console.log(`${app.padEnd(11)} ${rule.ok ? rule.out : rule.err}`);
  }
}

try {
  main();
} catch (err) {
  console.error(`require-ci: ${err.message}`);
  process.exitCode = 1;
}
