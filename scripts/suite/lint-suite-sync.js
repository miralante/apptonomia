#!/usr/bin/env node
// scripts/suite/lint-suite-sync.js — the suite-level checks that need every sibling on disk.
//
//   npm run lint:suite          (from apptonomia; prints one line per check)
//
// It runs, in check mode (nothing is changed):
//   - every sync script (base, blocks, skin, chrome, whole files, test kit, crawler, check-common,
//     stars and achievements engines), so a canonical change that was not synced is reported;
//   - suite-lock: every locked file of the eight apps matches its record and its original;
//   - check-suite-css --suite: the two sync lists name the same adopters;
//   - check-drift for each suite app: its shared blocks, base stylesheet and 404 match the canon;
//   - claude-sections: apptonomia's own CLAUDE.md, which check-suite-docs does not cover;
//   - check-suite-docs: roles.md matches the canon whole, README and CLAUDE.md shared sections match the template.
//
// Not part of `npm run lint`: CI checks out apptonomia alone and has no sibling folders.
// Node only, no dependencies. Exit code 1 when any check reports a difference.

'use strict';

const path = require('path');
const { spawnSync } = require('child_process');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const APPS = ['calculia', 'memofun', 'routime', 'teclatlon', 'okeymoney', 'ludia', 'sinonimia'];

const SYNC = [
  'sync-suite-base.js', 'sync-suite-blocks.js', 'sync-suite-skin.js', 'sync-suite-chrome.js', 'sync-whole-files.js',
  'sync-suite-test-kit.js', 'sync-suite-crawler.js', 'sync-check-common.js', 'sync-stars-engine.js', 'sync-achievements-engine.js',
  'sync-i18n-doc.js', 'sync-doc-blocks.js', 'sync-ci-cd-doc.js', 'sync-workspace.js',
  // The SECURITY files: each app's copy must be the template rendered with its values (security-md.js --apply writes).
  'security-md.js',
  // The CI-CD.app.md file: each app's copy must be the template rendered with its values (ci-cd-app-md.js --apply writes).
  'ci-cd-app-md.js',
];

function run(label, script, args) {
  const res = spawnSync(process.execPath, [path.join(__dirname, script), ...args], { encoding: 'utf8' });
  const ok = res.status === 0;
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) {
    const lines = `${res.stdout || ''}${res.stderr || ''}`.trim().split('\n');
    for (const line of lines.slice(-6)) console.log(`    ${line}`);
  }
  return ok;
}

function main() {
  let failed = 0;
  const results = [];
  for (const script of SYNC) results.push(run(`${script} (check)`, script, []));
  results.push(run('check-suite-css --suite (sync lists)', 'check-suite-css.js', ['--suite']));
  results.push(run('check-about-css (class names of the about and legal pages)', '../checks/check-about-css.js', []));
  results.push(run('check-suite-docs (roles and accessibility whole files, README and CLAUDE.md sections)', 'check-suite-docs.js', []));
  results.push(run('claude-sections apptonomia (its own CLAUDE.md)', 'claude-sections.js', ['--check', '--app', path.join(SUITE_ROOT, 'apptonomia'), '--app-id', 'apptonomia']));
  results.push(run('suite-lock (every locked file, in every app)', 'suite-lock.js', []));
  results.push(run('check-suite-i18n-doc (shared block and shared validation paragraph)', 'check-suite-i18n-doc.js', []));
  results.push(run('check-i18n-contract (app constants and window.App above the shared block)', 'check-i18n-contract.js', []));
  for (const app of APPS) {
    results.push(run(`check-drift ${app}`, 'check-drift.js', ['--app', path.join(SUITE_ROOT, app), '--project', app]));
  }
  failed = results.filter((ok) => !ok).length;
  console.log(failed === 0 ? `All ${results.length} suite checks match.` : `${failed} of ${results.length} suite checks differ.`);
  process.exitCode = failed === 0 ? 0 : 1;
}

main();
