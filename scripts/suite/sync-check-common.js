#!/usr/bin/env node
// scripts/suite/sync-check-common.js
//
// Keeps scripts/checks/check-common.js identical in every suite app and in the
// new-app template. Canonical source: scripts/suite/check-common.js.
//
//   node scripts/suite/sync-check-common.js            # --check (default): report drift, change nothing
//   node scripts/suite/sync-check-common.js --apply    # copy the canonical file where it differs
//   node scripts/suite/sync-check-common.js --only calculia,memofun   # limit to some targets
//
// Node only, no dependencies. Exit code 1 when any copy differs (check mode).

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const CANONICAL = path.join(__dirname, 'check-common.js');

const TARGETS = [
  { app: 'calculia', dest: 'scripts/checks/check-common.js' },
  { app: 'okeymoney', dest: 'scripts/checks/check-common.js' },
  { app: 'memofun', dest: 'scripts/checks/check-common.js' },
  { app: 'routime', dest: 'scripts/checks/check-common.js' },
  { app: 'teclatlon', dest: 'scripts/checks/check-common.js' },
  { app: 'ludia', dest: 'scripts/checks/check-common.js' },
  { app: 'sinonimia', dest: 'scripts/checks/check-common.js' },
  { app: 'apptonomia/doc/templates', dest: 'scripts/checks/check-common.js' },
];

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function onlyFilter() {
  const at = process.argv.indexOf('--only');
  if (at === -1) return () => true;
  const names = String(process.argv[at + 1] || '').split(',').filter(Boolean);
  return (app) => names.includes(app);
}

function main() {
  const apply = process.argv.includes('--apply');
  const wanted = onlyFilter();
  const canonicalHash = sha256(CANONICAL);
  let drift = 0;

  for (const t of TARGETS) {
    if (!wanted(t.app)) continue;
    const dest = path.join(SUITE_ROOT, t.app, t.dest);
    const rel = path.join(t.app, t.dest);
    const exists = fs.existsSync(dest);
    if (exists && sha256(dest) === canonicalHash) {
      console.log(`ok       ${rel}`);
      continue;
    }
    drift++;
    if (apply) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(CANONICAL, dest);
      console.log(`${exists ? 'updated' : 'created'}  ${rel}`);
    } else {
      console.log(`${exists ? 'differs' : 'missing'}  ${rel}`);
    }
  }

  // The locks follow the copies: record them after an apply, so no sync leaves one behind.
  if (apply && require('./suite-lock.js').refreshCopies() > 0) process.exitCode = 1;
  if (!apply && drift) {
    console.log(`\n${drift} copy(ies) out of date. Run: node scripts/suite/sync-check-common.js --apply`);
    process.exitCode = 1;
  }
}

// The exports come first: suite-lock-files.js reads them while main() runs.
module.exports = { TARGETS };

if (require.main === module) main();
