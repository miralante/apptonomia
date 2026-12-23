#!/usr/bin/env node
// scripts/suite/sync-ci-cd-doc.js
//
// Replicates the canonical CI-CD.md (apptonomia/CI-CD.md) to every repository of the suite and to the
// scaffold for new apps (apptonomia/doc/templates/CI-CD.md). Every copy must equal the canon, line endings aside.
//
//   node scripts/suite/sync-ci-cd-doc.js                    # --check (default): report drift, change nothing
//   node scripts/suite/sync-ci-cd-doc.js --apply            # copy the canon where a copy differs
//   node scripts/suite/sync-ci-cd-doc.js --only calculia    # limit the run to some apps
//
// HELD: the apps whose copy --apply must never write, for example a repository with unpushed work. None is
// held now. Check mode still reports a held copy that differs. Each app's own lint checks its copy too
// (scripts/checks/check-suite-docs.js).
//
// Node only, no dependencies. Exit code 1 when a copy differs or is missing (check mode), when a held copy
// would have to change, when --only names an unknown app, or when the canon is unusable.

'use strict';

const fs = require('fs');
const path = require('path');

const CANON_ROOT = path.resolve(__dirname, '..', '..'); // apptonomia
const SUITE_ROOT = path.resolve(CANON_ROOT, '..');
const CANON = path.join(CANON_ROOT, 'CI-CD.md');
const SIBLINGS = ['calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];
const HELD = [];
const SCAFFOLD = path.join(CANON_ROOT, 'doc', 'templates', 'CI-CD.md');

function eolFree(text) {
  return text.replace(/\r\n/g, '\n');
}

function rel(file) {
  return path.relative(SUITE_ROOT, file).split(path.sep).join('/');
}

// Every copy: its label, the folder it lives in (its app root), its file, and whether --apply must skip it.
function targets() {
  const list = SIBLINGS.map((app) => {
    const root = path.join(SUITE_ROOT, app);
    return { app, root, file: path.join(root, 'CI-CD.md'), held: HELD.includes(app) };
  });
  list.push({ app: 'apptonomia/doc/templates', root: CANON_ROOT, file: SCAFFOLD, held: false });
  return list;
}

function onlyList() {
  const at = process.argv.indexOf('--only');
  if (at === -1) return null;
  return String(process.argv[at + 1] || '').split(',').filter(Boolean);
}

function main() {
  const apply = process.argv.includes('--apply');
  const only = onlyList();

  if (!fs.existsSync(CANON)) {
    console.error(`ci-cd doc sync: canon missing: ${rel(CANON)}`);
    process.exitCode = 1;
    return;
  }
  const canon = eolFree(fs.readFileSync(CANON, 'utf8'));
  if (canon.trim() === '') {
    console.error(`ci-cd doc sync: canon is empty: ${rel(CANON)}`);
    process.exitCode = 1;
    return;
  }

  const all = targets();
  if (only) {
    const known = all.map((t) => t.app);
    const unknown = only.filter((name) => !known.includes(name));
    if (unknown.length) {
      console.error(`ci-cd doc sync: unknown app(s) in --only: ${unknown.join(', ')}`);
      process.exitCode = 1;
      return;
    }
  }

  const problems = [];
  let written = 0;
  for (const t of all) {
    if (only && !only.includes(t.app)) continue;
    const label = t.app === 'apptonomia/doc/templates' ? 'apptonomia/doc/templates/CI-CD.md' : `${t.app}/CI-CD.md`;

    if (!fs.existsSync(t.root)) {
      console.log(`absent   ${label}  (no folder for this app)`);
      problems.push(`${label}: app folder missing`);
      continue;
    }

    const current = fs.existsSync(t.file) ? eolFree(fs.readFileSync(t.file, 'utf8')) : null;
    if (current === canon) {
      console.log(`ok       ${label}`);
      continue;
    }

    const why = current === null ? 'missing' : 'differs from the canon';
    if (!apply) {
      problems.push(`${label}: ${why}`);
      console.log(`${current === null ? 'missing ' : 'drift   '} ${label}`);
      continue;
    }
    if (t.held) {
      problems.push(`${label}: ${why} (held: not written)`);
      console.log(`held     ${label}  (held: not written)`);
      continue;
    }

    fs.mkdirSync(path.dirname(t.file), { recursive: true });
    fs.writeFileSync(t.file, canon, 'utf8');
    written += 1;
    console.log(`${current === null ? 'created' : 'updated'}  ${label}`);
  }

  if (apply && require('./suite-lock.js').refreshCopies() > 0) process.exitCode = 1;
  if (problems.length) {
    console.error(`\nci-cd doc sync: ${problems.length} copy(ies) not in step with the canon:`);
    for (const p of problems) console.error(`  - ${p}`);
    if (!apply) console.error('Run with --apply to copy the canon (held copies are never written).');
    process.exitCode = 1;
    return;
  }
  console.log(apply
    ? `OK: CI-CD.md copies equal the canon (${written} written).`
    : 'OK: CI-CD.md copies equal the canon.');
}

main();
