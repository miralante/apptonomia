#!/usr/bin/env node
/*
 * scripts/checks/check-template.js — the new-app template must produce an app that
 * passes its own gates.
 *
 *   node scripts/checks/check-template.js            # structural gates
 *   node scripts/checks/check-template.js --ui       # also the Playwright smoke suite
 *   node scripts/checks/check-template.js --keep     # keep the generated app and print its path
 *
 * It creates a throw-away app with scripts/dev/new-app.js in the OS temp folder and
 * runs, inside it: scripts/checks/check.js, scripts/checks/i18n.js, scripts/checks/smoke-sw.js,
 * scripts/checks/suite-markup.js and scripts/checks/check-secrets.js (and, with --ui,
 * `playwright test` from the machine-wide install). Any failure fails this script.
 * The template can no longer break without CI noticing.
 */
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createApp, valuesFor, listFiles, isText, TEMPLATE_DIR } = require('../dev/new-app.js');

const keep = process.argv.includes('--keep');
const ui = process.argv.includes('--ui');
const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'apptonomia-template-'));
const app = path.join(dest, 'demo-app');

// The template's content slots ({{KEY}}) are filled by the app's author, not by the generator.
// The gate fills every slot it does not already know with a demo text, so the generated app
// is complete and the gates test its structure, not the wording of a placeholder.
function demoValues() {
  const known = valuesFor({ slug: 'demo-app', es: 'Demo Ñandú', en: 'Demo App' });
  const demo = {};
  for (const rel of listFiles(TEMPLATE_DIR)) {
    if (!isText(rel)) continue;
    for (const m of fs.readFileSync(path.join(TEMPLATE_DIR, rel), 'utf8').matchAll(/\{\{([A-Z][A-Z0-9_]*)\}\}/g)) {
      if (!(m[1] in known) && !(m[1] in demo)) demo[m[1]] = `demo ${m[1].toLowerCase().replace(/_/g, ' ')}`;
    }
  }
  return demo;
}

function run(label, command, args) {
  const result = spawnSync(command, args, { cwd: app, encoding: 'utf8', shell: process.platform === 'win32' && command !== process.execPath });
  const output = `${result.stdout || ''}${result.stderr || ''}`.trim();
  if (result.status !== 0) {
    console.error(`✗ ${label}\n${output.replace(/^/gm, '    ')}`);
    return false;
  }
  console.log(`ok       ${label}${output ? ' — ' + output.split('\n').pop() : ''}`);
  return true;
}

let ok = true;
try {
  createApp({ slug: 'demo-app', es: 'Demo Ñandú', en: 'Demo App', dest: app, set: demoValues(), with: [] });
  // check-secrets lists the tracked files with git, and a real app is a repository. The generated
  // folder is not one yet, so index its files the way a first commit would.
  spawnSync('git', ['init', '-q'], { cwd: app });
  spawnSync('git', ['add', '-A'], { cwd: app });
  const accents = fs.readFileSync(path.join(app, 'strings.es.js'), 'utf8').includes('Demo Ñandú');
  console.log(accents ? 'ok       UTF-8 names survive the bootstrap' : '✗ UTF-8 names were mangled');
  ok = accents;
  ok = run('scripts/checks/check.js', process.execPath, ['scripts/checks/check.js']) && ok;
  ok = run('scripts/checks/i18n.js', process.execPath, ['scripts/checks/i18n.js', '--html']) && ok;
  ok = run('scripts/checks/smoke-sw.js', process.execPath, ['scripts/checks/smoke-sw.js']) && ok;
  ok = run('scripts/checks/suite-markup.js', process.execPath, ['scripts/checks/suite-markup.js']) && ok;
  ok = run('scripts/checks/check-config.js', process.execPath, ['scripts/checks/check-config.js']) && ok;
  ok = run('scripts/checks/check-secrets.js', process.execPath, ['scripts/checks/check-secrets.js']) && ok;
  if (ui) ok = run('playwright test', 'playwright', ['test']) && ok;
} catch (e) {
  console.error(`✗ new-app.js: ${e.message}`);
  ok = false;
} finally {
  if (keep) console.log(`kept     ${app}`);
  else fs.rmSync(dest, { recursive: true, force: true });
}

if (!ok) {
  console.error('\nThe template does not produce a passing app. Fix doc/templates/.');
  process.exitCode = 1;
} else {
  console.log('\nThe template produces an app that passes its own gates.');
}
