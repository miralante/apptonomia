#!/usr/bin/env node
// scripts/suite/check-i18n-contract.js — the app side of the shared i18n block.
//
//   npm run lint:suite          (runs this check with the other suite checks)
//
// The block (suite:i18n-core) reads four names that each app declares above it:
// STORAGE_KEY, DEFAULT_LOCALE, TITLE_SUFFIX and DICT. It also needs window.App to
// exist before it assigns window.App.i18n. Nothing inside the block declares
// them, so a copy that forgets one fails at load time, far from the cause.
// This check reads each i18n copy and fails when one of them is missing above the
// block. It does not replace the drift check: it checks the contract, not the text.
//
// The copies are the i18n-core entries of each sibling's scripts/checks/suite-sync.json,
// plus the two in apptonomia itself (it and its template have no manifest, so they are
// listed here). The check fails if it finds fewer copies than expected: a check that
// finds nothing must not pass. Node only, no dependencies. Exit 1 on any problem.

'use strict';

const fs = require('fs');
const path = require('path');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const BEGIN = '/* suite:i18n-core:begin */';
const CONTRACT = ['STORAGE_KEY', 'DEFAULT_LOCALE', 'TITLE_SUFFIX', 'DICT', 'SUPPORTED_LOCALES', 'LOCALE_TAGS', 'NATIVE_NAMES'];
const MIN_COPIES = 9; // apptonomia, its template and the seven siblings' i18n copies
// apptonomia and its template have no suite-sync manifest; they are checked by path.
const APPTONOMIA_COPIES = ['assets/js/i18n.js', 'doc/templates/assets/js/i18n.js'];

// Returns the list of contract problems in one copy's text (empty when it is fine).
function contractProblems(text) {
  const t = text.replace(/\r\n/g, '\n');
  const at = t.indexOf(BEGIN);
  if (at < 0) return ['the shared block marker ' + BEGIN + ' is missing'];
  const head = t.slice(0, at);
  const out = [];
  for (const name of CONTRACT) {
    if (!new RegExp('\\b(var|let|const)\\s+' + name + '\\b').test(head)) {
      out.push('does not declare ' + name + ' above the shared block');
    }
  }
  if (!/window\.App\s*=/.test(head)) out.push('does not set window.App above the shared block');
  return out;
}

// The i18n copies, found through each app's suite-sync manifest.
function findCopies(root) {
  const copies = APPTONOMIA_COPIES.map((rel) => path.join(root, 'apptonomia', rel));
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const manifest = path.join(root, entry.name, 'scripts', 'checks', 'suite-sync.json');
    if (!fs.existsSync(manifest)) continue;
    const data = JSON.parse(fs.readFileSync(manifest, 'utf8'));
    for (const c of data.copies || []) {
      if (c.block === 'i18n-core') copies.push(path.join(root, entry.name, c.file));
    }
  }
  return copies;
}

function main() {
  const copies = findCopies(SUITE_ROOT);
  if (copies.length < MIN_COPIES) {
    console.log(`✗ found ${copies.length} i18n copies, expected at least ${MIN_COPIES}`);
    return 1;
  }
  let failed = 0;
  for (const file of copies) {
    const rel = path.relative(SUITE_ROOT, file).split(path.sep).join('/');
    const problems = contractProblems(fs.readFileSync(file, 'utf8'));
    if (problems.length) {
      failed++;
      console.log(`✗ ${rel}`);
      for (const p of problems) console.log(`    ${p}`);
    }
  }
  if (!failed) console.log(`✓ i18n contract holds in ${copies.length} copies`);
  return failed ? 1 : 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { contractProblems, findCopies, CONTRACT };
