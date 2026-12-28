#!/usr/bin/env node
// scripts/suite/sync-suite-base.js
//
// Keeps the suite base stylesheet identical in every app that adopts it.
// The canonical source is the app template:
//
//   doc/templates/assets/css/suite-base.css
//     -> <app>/assets/css/suite-base.css   (whole file, copied byte for byte)
//
// Each app's brand (assets/css/brand.css) is NOT touched: it is owned by the app.
//
//   node scripts/suite/sync-suite-base.js            # --check (default): report drift, change nothing
//   node scripts/suite/sync-suite-base.js --apply    # copy the canonical file where it differs
//
// Node only, no dependencies. Exit code 1 when any copy differs (check mode).
// Apps are added to TARGETS when they adopt the template.

'use strict';

const fs = require('fs');
const path = require('path');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const CANONICAL = path.join(SUITE_ROOT, 'apptonomia', 'doc', 'templates', 'assets', 'css', 'suite-base.css');
const DEST = 'assets/css/suite-base.css';

// Apps that have adopted the template. Add an app here when it adopts it.
const TARGETS = ['apptonomia', 'calculia', 'memofun', 'routime', 'teclatlon', 'okeymoney', 'ludia', 'sinonimia'];

function readOr(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

// --only <app>[,<app>...] limits the run to those targets (e.g. --only apptonomia/doc/templates),
// so the canonical source can reach the template without touching the sibling repos.
function onlyFilter() {
  const at = process.argv.indexOf('--only');
  if (at === -1) return () => true;
  const names = String(process.argv[at + 1] || '').split(',').filter(Boolean);
  return (app) => names.includes(app);
}

function main() {
  const doApply = process.argv.includes('--apply');
  const wanted = onlyFilter();
  const expected = fs.readFileSync(CANONICAL, 'utf8');
  let drift = 0;

  for (const app of TARGETS) {
    if (!wanted(app)) continue;
    const rel = path.join(app, DEST);
    const dest = path.join(SUITE_ROOT, app, DEST);
    const current = readOr(dest);
    if (current === expected) {
      console.log(`ok       ${rel}  [suite-base]`);
      continue;
    }
    drift += 1;
    if (doApply) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, expected, 'utf8');
      console.log(`${current === null ? 'created ' : 'updated '} ${rel}  [suite-base]`);
    } else {
      console.log(`${current === null ? 'missing ' : 'drift   '} ${rel}  [suite-base]`);
    }
  }

  // The locks follow the copies: record them after an apply, so no sync leaves one behind.
  if (doApply && require('./suite-lock.js').refreshCopies() > 0) process.exitCode = 1;
  if (!doApply && drift > 0) {
    console.log(`\n${drift} copy(ies) differ from the template. Run with --apply.`);
    process.exitCode = 1;
  }
}

// The exports come first: suite-lock-files.js reads them while main() runs.
module.exports = { TARGETS: TARGETS.map((app) => ({ app, dest: DEST })) };

if (require.main === module) main();
