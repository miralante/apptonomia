#!/usr/bin/env node
// scripts/suite/sync-suite-skin.js
//
// Keeps the skin of the independent apps complete. The skin of the suite is
// scripts/suite/suite-skin.css: every app takes it, and changes for itself the variables
// it wants in its assets/css/brand.css. The apps of INDEPENDENT do not follow the skin of the
// suite: their brand.css carries the mark below and sets EVERY variable, so a change of the
// suite's skin does not alter them. They hold the same shared files as the other apps, so
// they pass the same checks.
//
//   node scripts/suite/sync-suite-skin.js            # --check (default): report, change nothing
//   node scripts/suite/sync-suite-skin.js --apply    # add the variables an independent app lacks
//   node scripts/suite/sync-suite-skin.js --only <app>[,<app>]
//
// --apply never changes a value the app already has. A variable it adds takes the value the
// suite has at that moment: run it when the variable is created, before giving it a new value.
//
// Node only, no dependencies. Exit code 1 when an independent app lacks a variable (check mode).

'use strict';

const fs = require('fs');
const path = require('path');
const { skinVariables, isIndependent, declaredVariables, INDEPENDENT_MARK } = require('./check-suite-css.js');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const SKIN = path.join(__dirname, 'suite-skin.css');
const BRAND = 'assets/css/brand.css';

// The apps with a skin of their own, and the apps that follow the suite.
const INDEPENDENT = ['ludia', 'sinonimia'];
const FOLLOWERS = ['apptonomia', 'calculia', 'memofun', 'okeymoney', 'routime', 'teclatlon'];

function addMissing(css, missing, values) {
  const eol = css.includes('\r\n') ? '\r\n' : '\n';
  const lines = missing.map((name) => `  ${name}: ${values.get(name)};`);
  const mark = css.indexOf(INDEPENDENT_MARK);
  if (mark === -1) {
    return css.replace(/\s*$/, '') + eol + eol + [
      `/* ${INDEPENDENT_MARK}`,
      '   This app does not follow the skin of the suite: it sets every --suite-* variable here, so a',
      '   change in apptonomia/scripts/suite/suite-skin.css does not alter its header, its footer or its',
      '   other shared modules. To change the look of this app, change the value here. The check',
      '   fails when a variable is missing; sync-suite-skin.js --apply adds it. */',
      ':root {', ...lines, '}', '',
    ].join(eol);
  }
  const close = css.indexOf('}', css.indexOf('{', mark));
  return css.slice(0, close) + lines.join(eol) + eol + css.slice(close);
}

function main() {
  const doApply = process.argv.includes('--apply');
  const at = process.argv.indexOf('--only');
  const only = at === -1 ? null : String(process.argv[at + 1] || '').split(',');
  const values = skinVariables(fs.readFileSync(SKIN, 'utf8'));
  let problems = 0;

  for (const app of [...INDEPENDENT, ...FOLLOWERS]) {
    if (only && !only.includes(app)) continue;
    const file = path.join(SUITE_ROOT, app, BRAND);
    if (!fs.existsSync(file)) {
      console.log(`missing  ${app}/${BRAND}`);
      problems += 1;
      continue;
    }
    const css = fs.readFileSync(file, 'utf8');
    if (FOLLOWERS.includes(app)) {
      if (isIndependent(css)) {
        console.log(`differs  ${app}/${BRAND}  has the mark of an independent skin and is not in INDEPENDENT`);
        problems += 1;
      } else {
        const own = [...values.keys()].filter((name) => declaredVariables(css).has(name));
        console.log(`ok       ${app}/${BRAND}  follows the suite${own.length ? `, with its own ${own.join(', ')}` : ''}`);
      }
      continue;
    }
    const declared = isIndependent(css) ? declaredVariables(css) : new Set();
    const missing = [...values.keys()].filter((name) => !declared.has(name));
    if (missing.length === 0) {
      console.log(`ok       ${app}/${BRAND}  independent skin, complete`);
    } else if (doApply) {
      fs.writeFileSync(file, addMissing(css, missing, values), 'utf8');
      console.log(`updated  ${app}/${BRAND}  added ${missing.length} variable(s)`);
    } else {
      console.log(`missing  ${app}/${BRAND}  ${missing.join(', ')}`);
      problems += 1;
    }
  }
  if (problems > 0) {
    console.log(`\n${problems} app(s) with an incomplete skin. Run with --apply.`);
    process.exitCode = 1;
  }
}

module.exports = { INDEPENDENT, FOLLOWERS, addMissing };

if (require.main === module) main();
