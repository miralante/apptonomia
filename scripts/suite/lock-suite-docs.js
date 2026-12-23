#!/usr/bin/env node
// scripts/suite/lock-suite-docs.js — modification lock for the whole-file protected documents.
//
// The canon is apptonomia's copy of each document. Every app records in scripts/checks/suite-docs.lock.json
// the sha256 of each protected document as reviewed. The check fails when an app's copy no longer matches its
// lock, so a hand edit is caught even when no canon is reachable (a clone on a laptop, a CI job without the
// canon). The lock is written only from copies that equal the canon, so a copy cannot be locked in an edited state.
//
//   node scripts/suite/lock-suite-docs.js                 --check (default): verify every app against its lock and the canon
//   node scripts/suite/lock-suite-docs.js --lock          record the current copies as reviewed (refuses any copy that differs from the canon)
//   node scripts/suite/lock-suite-docs.js --only calculia  limit the run to some apps
//
// THE LOCKS OF THE SUITE, and where each one is controlled
//
//   1. suite-docs lock (this file). Each app's scripts/checks/suite-docs.lock.json lists:
//      - canon documents, equal to apptonomia's copy and locked by hash too (DOCS below): CI-CD.md,
//        doc/en/roles.md, doc/es/roles.md, CODE_OF_CONDUCT.md, CODE_OF_CONDUCT.es.md (replicated by sync-whole-files.js);
//      - rendered documents, equal to the suite template rendered with the app's values (RENDERED below, controlled
//        by scripts/suite/security-md.js): SECURITY.md, SECURITY.es.md; and CI-CD.app.md (by scripts/suite/ci-cd-app-md.js);
//      - project documents, locked by hash only, the app owns their content (PROJECT_DOCS below): CLAUDE.md,
//        README.md, README.es.md, CONTRIBUTING.md, CONTRIBUTING.es.md (the contributing section);
//      - engine files, locked by hash only (ENGINE below, per app): sinonimia's assets/js/i18n.js;
//      - test kit copies, locked by hash and equal to their canon (KIT below): tests/smoke.spec.js and
//        tests/shape-smoke.spec.js, written by scripts/suite/sync-suite-test-kit.js.
//      Controlled by: `npm run lint:suite` here (every app, with the canon), and in each app by its own
//      scripts/checks/check-suite-docs.js (`npm run lint`, also in CI), which needs no canon for the hash check.
//   2. i18n-doc lock. Each app's scripts/checks/i18n-doc.lock.json locks doc/en/i18n.md and doc/es/i18n.md.
//      Written by scripts/suite/check-suite-i18n-doc.js --lock; checked by `npm run lint:i18n-doc` here.
//   Not locked by any lock: the rest of the code (for example assets/js/app.js, the strings, the dictionary, sw.js).
//
// HOW TO CHANGE A LOCKED FILE
//   1. Make the change where the file's rule says: a canon document in apptonomia, then replicate it
//      (CI-CD.md with sync-ci-cd-doc.js --apply, roles.md with sync-whole-files.js); a project document or an
//      engine file in the app itself.
//   2. Record it as reviewed: node scripts/suite/lock-suite-docs.js --lock (or --only <app>).
//      For the i18n guides: node scripts/suite/check-suite-i18n-doc.js --lock in apptonomia.
//   3. Commit the change and its lock file together in that app's repository. Run lint:suite first.
//   Never edit a lock file by hand. A lock is written only from copies that pass their checks.
//
// HOW TO ADD A FILE TO A LOCK
//   - canon document: add it to DOCS here, to WHOLE_FILES and LOCKED_FILES in check-suite-docs.js, and copy the
//     check to the apps (sync-whole-files.js lists it in its own table too);
//   - project document: add it to PROJECT_DOCS here and to LOCKED_FILES in check-suite-docs.js;
//   - engine file: add it to ENGINE[app] here (the app's check reads the lock, so it needs no edit);
//   then run --lock and the tests (npm run test:suite-docs-lock).
//
// Line endings do not count. The lock is replaced only by --lock. Never edit it by hand.
//
// Node only, no dependencies. Exit code 1 on any problem: a copy modified since its lock, a missing or unlocked
// copy, a lock that does not match the canon, a copy that differs from the canon, or an unknown app in --only.

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { renderedFor } = require('./security-md.js');
const { renderedFor: renderedCiAppMd } = require('./ci-cd-app-md.js');
// The rendered documents of one app: the SECURITY files (security-md.js) and CI-CD.app.md (ci-cd-app-md.js).
const renderedDocs = (app, root) => ({ ...renderedFor(app, root), 'CI-CD.app.md': renderedCiAppMd(app, root) });
const rendererOf = (rel) => (rel === 'CI-CD.app.md' ? 'ci-cd-app-md.js' : 'security-md.js');
const { APPS: TEST_KIT_APPS, render404 } = require('./sync-suite-test-kit.js');

const CANON_ROOT = path.resolve(__dirname, '..', '..'); // apptonomia
const SUITE_ROOT = path.resolve(CANON_ROOT, '..');
const SIBLINGS = ['calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];
const DOCS = ['CI-CD.md', 'doc/en/roles.md', 'doc/es/roles.md', 'CODE_OF_CONDUCT.md', 'CODE_OF_CONDUCT.es.md', 'AGENTS.md', 'agent.md'];
// The contributing section of the README links the contributing guides (the code of conduct is in DOCS: canon).
const PROJECT_DOCS = ['CLAUDE.md', 'README.md', 'README.es.md', 'CONTRIBUTING.md', 'CONTRIBUTING.es.md'];
const ALL_DOCS = [...DOCS, ...PROJECT_DOCS];
// Rendered documents: each app's copy must equal the suite template rendered with the app's values (security-md.js).
// Not a whole-file canon copy, so they are not in DOCS; they are locked by hash and compared with their rendering.
const RENDERED = ['SECURITY.md', 'SECURITY.es.md', 'CI-CD.app.md'];
// The 404 page: rendered with the app's values by sync-suite-test-kit.js (render404), locked by hash and
// equal to its rendering. It is not in the shared-copies manifest: that one compares copies with the canon file.
const RENDERED_404 = ['404.html'];
const rendered404 = (app) => eolFree(render404(TEST_KIT_APPS.find((spec) => spec.app === app)));
// Engine files: the app's i18n engine, locked by hash only (no canon compare; its shared block is checked by
// sync-suite-blocks). Listed per app. sinonimia first; add an app here when its engine files are known.
const ENGINE = { calculia: ['assets/js/i18n.js'], ludia: ['assets/js/i18n.js'], memofun: ['assets/js/i18n.js'], okeymoney: ['assets/js/i18n.js'], routime: ['assets/js/i18n.js'], sinonimia: ['assets/js/i18n.js'], teclatlon: ['assets/js/i18n.js'] };
// Test kit specs: copies of apptonomia/scripts/suite/ (sync-suite-test-kit.js writes them, never a hand edit).
// Each copy is locked by hash and must equal its canon file, both in check mode and at --lock time.
const KIT = { 'tests/smoke.spec.js': 'smoke.spec.js', 'tests/shape-smoke.spec.js': 'shape-smoke.spec.js' };
// apptonomia locks its own portal documents (canon, project and rendered documents, its 404 page) but not the test kit
// copies in its own tree, which are checked against scripts/suite/ by the suite-drift job, and not the templates.
const docsFor = (app) => [...ALL_DOCS, ...RENDERED, ...RENDERED_404, ...(app === 'apptonomia' ? [] : Object.keys(KIT)), ...(ENGINE[app] || [])];
// The canon hash of a kit copy (apptonomia/scripts/suite/<name>).
const kitCanonHash = (rel) => hash(path.join(CANON_ROOT, 'scripts', 'suite', KIT[rel]));
const LOCK_REL = path.join('scripts', 'checks', 'suite-docs.lock.json');
const NOTE = 'Written by apptonomia/scripts/suite/lock-suite-docs.js --lock. Records the protected documents as reviewed. Do not edit by hand.';

function eolFree(text) {
  return text.replace(/\r\n/g, '\n');
}

function hash(file) {
  return crypto.createHash('sha256').update(eolFree(fs.readFileSync(file, 'utf8')), 'utf8').digest('hex');
}

function onlyList() {
  const at = process.argv.indexOf('--only');
  if (at === -1) return null;
  return String(process.argv[at + 1] || '').split(',').filter(Boolean);
}

function readLock(file) {
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    return data && typeof data.docs === 'object' ? data : null;
  } catch (err) {
    return null;
  }
}

// Canon hashes, or null for a document whose canon is absent (reported, and it fails the run).
function canonHashes() {
  const out = {};
  for (const rel of DOCS) {
    const file = path.join(CANON_ROOT, rel);
    out[rel] = fs.existsSync(file) ? hash(file) : null;
  }
  return out;
}

function targets(only) {
  const list = [{ app: 'apptonomia', root: CANON_ROOT }, ...SIBLINGS.map((app) => ({ app, root: path.join(SUITE_ROOT, app) }))];
  if (!only) return list;
  return list.filter((t) => only.includes(t.app));
}

function checkApp(t, canon, problems) {
  const label = t.app;
  if (!fs.existsSync(t.root)) {
    problems.push(`${label}: app folder missing`);
    return;
  }
  const lockFile = path.join(t.root, LOCK_REL);
  const lock = fs.existsSync(lockFile) ? readLock(lockFile) : null;
  if (!lock) {
    problems.push(`${label}/${LOCK_REL.split(path.sep).join('/')}: unlocked (missing or unreadable; run --lock)`);
  }
  const rendered = renderedDocs(label, t.root);
  for (const rel of docsFor(label)) {
    const file = path.join(t.root, rel);
    if (!fs.existsSync(file)) {
      problems.push(`${label}/${rel}: missing`);
      continue;
    }
    const current = hash(file);
    if (DOCS.includes(rel) && canon[rel] !== null && current !== canon[rel]) {
      problems.push(`${label}/${rel}: differs from the canon`);
    }
    if (rel in KIT && current !== kitCanonHash(rel)) {
      problems.push(`${label}/${rel}: differs from apptonomia/scripts/suite/${KIT[rel]} (test kit copy; run sync-suite-test-kit.js --apply)`);
    }
    if (RENDERED.includes(rel) && eolFree(fs.readFileSync(file, 'utf8')) !== rendered[rel]) {
      problems.push(`${label}/${rel}: differs from its rendering of the template (${rendererOf(rel)})`);
    }
    if (RENDERED_404.includes(rel) && eolFree(fs.readFileSync(file, 'utf8')) !== rendered404(label)) {
      problems.push(`${label}/${rel}: differs from its rendering (sync-suite-test-kit.js render404; run it with --apply)`);
    }
    if (lock) {
      if (!(rel in lock.docs)) problems.push(`${label}/${rel}: unlocked (not in the lock)`);
      else if (lock.docs[rel] !== current) problems.push(`${label}/${rel}: modified since it was reviewed (hash differs from the lock)`);
    }
  }
  // An entry the lock should not have (a file no longer listed for this app) is a problem too.
  if (lock) {
    for (const rel of Object.keys(lock.docs)) {
      if (!docsFor(label).includes(rel)) problems.push(`${label}/${rel}: not a protected document for this app (run --lock)`);
    }
  }
}

function checkMode(only) {
  const canon = canonHashes();
  const problems = [];
  for (const rel of DOCS) {
    if (canon[rel] === null) problems.push(`canon missing: apptonomia/${rel}`);
  }
  for (const t of targets(only)) {
    const before = problems.length;
    checkApp(t, canon, problems);
    if (problems.length === before) console.log(`ok       ${t.app}`);
  }
  if (problems.length) {
    console.error(`\nsuite docs lock: ${problems.length} problem(s):`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exitCode = 1;
    return;
  }
  console.log('OK: protected documents match their locks and the canon.');
}

function lockMode(only) {
  const canon = canonHashes();
  const problems = [];
  for (const rel of DOCS) {
    if (canon[rel] === null) problems.push(`canon missing: apptonomia/${rel}`);
  }
  const plan = [];
  for (const t of targets(only)) {
    if (!fs.existsSync(t.root)) {
      problems.push(`${t.app}: app folder missing`);
      continue;
    }
    const docs = {};
    const rendered = renderedDocs(t.app, t.root);
    for (const rel of docsFor(t.app)) {
      const file = path.join(t.root, rel);
      if (!fs.existsSync(file)) {
        problems.push(`${t.app}/${rel}: missing (not locked)`);
        continue;
      }
      const current = hash(file);
      if (DOCS.includes(rel) && canon[rel] !== null && current !== canon[rel]) {
        problems.push(`${t.app}/${rel}: differs from the canon (replicate it first; not locked)`);
        continue;
      }
      if (RENDERED.includes(rel) && eolFree(fs.readFileSync(file, 'utf8')) !== rendered[rel]) {
        problems.push(`${t.app}/${rel}: differs from its rendering of the template (run ${rendererOf(rel)} --apply first; not locked)`);
        continue;
      }
      if (RENDERED_404.includes(rel) && eolFree(fs.readFileSync(file, 'utf8')) !== rendered404(t.app)) {
        problems.push(`${t.app}/${rel}: differs from its rendering (run sync-suite-test-kit.js --apply first; not locked)`);
        continue;
      }
      if (rel in KIT && current !== kitCanonHash(rel)) {
        problems.push(`${t.app}/${rel}: differs from apptonomia/scripts/suite/${KIT[rel]} (test kit copy; run sync-suite-test-kit.js --apply first; not locked)`);
        continue;
      }
      docs[rel] = current;
    }
    plan.push({ app: t.app, root: t.root, docs });
  }
  if (problems.length) {
    console.error(`suite docs lock: refused, nothing written. ${problems.length} problem(s):`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exitCode = 1;
    return;
  }
  for (const p of plan) {
    const file = path.join(p.root, LOCK_REL);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const sorted = Object.fromEntries(Object.keys(p.docs).sort().map((k) => [k, p.docs[k]]));
    fs.writeFileSync(file, `${JSON.stringify({ note: NOTE, docs: sorted }, null, 2)}\n`, 'utf8');
    console.log(`locked   ${p.app}/${LOCK_REL.split(path.sep).join('/')}`);
  }
  console.log(`OK: ${plan.length} app(s) locked against the canon.`);
}

function main() {
  const only = onlyList();
  if (only) {
    const unknown = only.filter((name) => name !== 'apptonomia' && !SIBLINGS.includes(name));
    if (unknown.length) {
      console.error(`suite docs lock: unknown app(s) in --only: ${unknown.join(', ')}`);
      process.exitCode = 1;
      return;
    }
  }
  if (process.argv.includes('--lock')) lockMode(only);
  else checkMode(only);
}

main();
