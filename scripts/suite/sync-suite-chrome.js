#!/usr/bin/env node
// scripts/suite/sync-suite-chrome.js
//
// Keeps the script of the shared header and footer, and the checks that go with it, identical in
// every suite app. Canonical sources live in scripts/suite/:
//
//   suite-chrome.js      -> assets/js/suite-chrome.js           (whole file)
//   suite-markup.js      -> scripts/checks/suite-markup.js      (whole file)
//   suite-branding.js    -> scripts/checks/suite-branding.js    (whole file)
//   suite-header-test.js -> scripts/browser/header-test.js      (whole file)
//
// The styles (suite-chrome.css) are a block of suite-base.css: sync-suite-blocks.js writes them.
//
//   node scripts/suite/sync-suite-chrome.js            # --check (default): report drift, change nothing
//   node scripts/suite/sync-suite-chrome.js --apply    # copy the canonical sources where they differ
//
// Node only, no dependencies. Exit code 1 when any copy differs (check mode).
//
// Scope: every suite app takes the shared footer. Each page keeps its own extra
// elements (teclatlon's clear-progress button, sinonimia's ARASAAC credits) inside
// the footer, next to the shared mount. The mount is the element that carries
// data-suite-footer; it is filled only while empty.

'use strict';

const fs = require('fs');
const path = require('path');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const SUITE_DIR = path.join(__dirname);
const NAME = 'suite-chrome';

const TARGETS = [
  { app: 'apptonomia/doc/templates', js: 'assets/js/suite-chrome.js' },
  { app: 'calculia', js: 'assets/js/suite-chrome.js' },
  { app: 'routime', js: 'assets/js/suite-chrome.js' },
  { app: 'memofun', js: 'assets/js/suite-chrome.js' },
  { app: 'okeymoney', js: 'assets/js/suite-chrome.js' },
  { app: 'teclatlon', js: 'assets/js/suite-chrome.js' },
  { app: 'ludia', js: 'assets/js/suite-chrome.js' },
  { app: 'apptonomia', js: 'assets/js/suite-chrome.js' },
  { app: 'sinonimia', js: 'assets/js/suite-chrome.js' }
];

function canonicalJs() {
  return fs.readFileSync(path.join(SUITE_DIR, 'suite-chrome.js'), 'utf8');
}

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
  const expectedJs = canonicalJs();
  let drift = 0;

  for (const t of TARGETS) {
    if (!wanted(t.app)) continue;
    const jsRel = path.join(t.app, t.js);
    const jsDest = path.join(SUITE_ROOT, t.app, t.js);
    const jsCurrent = readOr(jsDest);
    if (jsCurrent === expectedJs) {
      console.log(`ok       ${jsRel}  [${NAME} (js)]`);
    } else {
      drift += 1;
      if (doApply) {
        fs.mkdirSync(path.dirname(jsDest), { recursive: true });
        fs.writeFileSync(jsDest, expectedJs, 'utf8');
        console.log(`${jsCurrent === null ? 'created ' : 'updated '} ${jsRel}  [${NAME} (js)]`);
      } else {
        console.log(`${jsCurrent === null ? 'missing ' : 'drift   '} ${jsRel}  [${NAME} (js)]`);
      }
    }
  }

  drift += syncMarkupCheck(doApply);
  drift += syncBrandingCheck(doApply);
  drift += syncHeaderTest(doApply);
  // The locks follow the copies: record them after an apply, so no sync leaves one behind.
  if (doApply && require('./suite-lock.js').refreshCopies() > 0) process.exitCode = 1;
  if (!doApply && drift > 0) {
    console.log(`\n${drift} copy(ies) differ from scripts/suite/. Run with --apply.`);
    process.exitCode = 1;
  }

  const markupProblems = auditMarkup();
  if (markupProblems > 0) process.exitCode = 1;
}

/* Every HTML page of every app must mount the shared header and footer as the component
   expects. The rules live in scripts/suite/suite-markup.js. Each app carries a copy of
   that file at scripts/checks/suite-markup.js, kept identical by this script, so the app's
   own CI runs the same check on every push and PR. */
// apptonomia/doc/templates is the scaffold of every new app: its pages must pass too.
const AUDIT_APPS = ['apptonomia', 'apptonomia/doc/templates', 'calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];
const { auditApp } = require('./suite-markup.js');
const MARKUP_CHECK = path.join('scripts', 'checks', 'suite-markup.js');

// Each app's copy of the markup check must equal the canonical file. Returns the drifted copies.
function syncMarkupCheck(doApply) {
  const expected = fs.readFileSync(path.join(SUITE_DIR, 'suite-markup.js'), 'utf8');
  let drift = 0;
  const wanted = onlyFilter();
  for (const app of AUDIT_APPS) {
    if (!wanted(app)) continue;
    const rel = path.join(app, MARKUP_CHECK);
    const dest = path.join(SUITE_ROOT, rel);
    const current = readOr(dest);
    if (current === expected) {
      console.log(`ok       ${rel}  [suite-markup (check)]`);
      continue;
    }
    drift += 1;
    if (doApply) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, expected, 'utf8');
      console.log(`${current === null ? 'created ' : 'updated '} ${rel}  [suite-markup (check)]`);
    } else {
      console.log(`${current === null ? 'missing ' : 'drift   '} ${rel}  [suite-markup (check)]`);
    }
  }
  return drift;
}

/* The branding check (scripts/suite/suite-branding.js) is copied the same way, to each app's
   scripts/checks/suite-branding.js. Returns the drifted copies. */
const BRANDING_CHECK = path.join('scripts', 'checks', 'suite-branding.js');
function syncBrandingCheck(doApply) {
  const expected = fs.readFileSync(path.join(SUITE_DIR, 'suite-branding.js'), 'utf8');
  let drift = 0;
  const wanted = onlyFilter();
  for (const app of AUDIT_APPS) {
    if (!wanted(app)) continue;
    const rel = path.join(app, BRANDING_CHECK);
    const dest = path.join(SUITE_ROOT, rel);
    const current = readOr(dest);
    if (current === expected) {
      console.log(`ok       ${rel}  [suite-branding (check)]`);
      continue;
    }
    drift += 1;
    if (doApply) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, expected, 'utf8');
      console.log(`${current === null ? 'created ' : 'updated '} ${rel}  [suite-branding (check)]`);
    } else {
      console.log(`${current === null ? 'missing ' : 'drift   '} ${rel}  [suite-branding (check)]`);
    }
  }
  return drift;
}

/* The header test of the suite (scripts/suite/suite-header-test.js) is copied to each app's
   scripts/browser/header-test.js, the same way as the markup check. Returns the drifted copies. */
const HEADER_TEST = path.join('scripts', 'browser', 'header-test.js');
function syncHeaderTest(doApply) {
  const expected = fs.readFileSync(path.join(SUITE_DIR, 'suite-header-test.js'), 'utf8');
  let drift = 0;
  const wanted = onlyFilter();
  for (const app of AUDIT_APPS) {
    if (!wanted(app)) continue;
    const rel = path.join(app, HEADER_TEST);
    const dest = path.join(SUITE_ROOT, rel);
    const current = readOr(dest);
    if (current === expected) {
      console.log(`ok       ${rel}  [suite-header (test)]`);
      continue;
    }
    drift += 1;
    if (doApply) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, expected, 'utf8');
      console.log(`${current === null ? 'created ' : 'updated '} ${rel}  [suite-header (test)]`);
    } else {
      console.log(`${current === null ? 'missing ' : 'drift   '} ${rel}  [suite-header (test)]`);
    }
  }
  return drift;
}

// Returns the number of problems across the suite. Prints one line per page that fails.
function auditMarkup() {
  let problems = 0;
  let pages = 0;
  const wanted = onlyFilter();
  for (const app of AUDIT_APPS) {
    if (!wanted(app)) continue;
    const result = auditApp(path.join(SUITE_ROOT, app), app);
    pages += result.pages;
    for (const p of result.problems) {
      problems += 1;
      console.log(`✗ ${app}/${p.rel}: ${p.why}`);
    }
  }
  console.log(problems === 0
    ? `ok       markup: ${pages} page(s) mount the shared header and footer as the component expects`
    : `\n${problems} page(s) without the shared header/footer rules. Fix the page, or add it to EXEMPT in scripts/suite/suite-markup.js with a reason.`);
  return problems;
}

// The exports come first: suite-lock-files.js reads them while main() runs.
module.exports = {
  TARGETS,
  AUDIT_APPS,
  // [copy, canonical] of the audits every app of AUDIT_APPS carries.
  AUDIT_COPIES: [[MARKUP_CHECK, 'suite-markup.js'], [BRANDING_CHECK, 'suite-branding.js'], [HEADER_TEST, 'suite-header-test.js']],
};

if (require.main === module) main();
