#!/usr/bin/env node
// scripts/suite/check-i18n-contract.js — the app side of the shared i18n block.
//
//   npm run lint:suite          (runs this check with the other suite checks)
//
// The block (suite:i18n-core) reads seven names that each app declares above it:
// STORAGE_KEY, DEFAULT_LOCALE, TITLE_SUFFIX, DICT, SUPPORTED_LOCALES, LOCALE_TAGS and
// NATIVE_NAMES. It also needs window.App to
// exist before it assigns window.App.i18n. Nothing inside the block declares
// them, so a copy that forgets one fails at load time, far from the cause.
// This check reads each i18n copy and fails when one of them is missing above the
// block. It does not replace the drift check: it checks the contract, not the text.
//
// The copies are the i18n-core targets of sync-suite-blocks.js: apptonomia, its template and
// the siblings. The check fails if it finds fewer copies than expected: a check that
// finds nothing must not pass. Node only, no dependencies. Exit 1 on any problem.

'use strict';

const fs = require('fs');
const path = require('path');
const { APPS, blocksFor, targetFor } = require('./sync-suite-blocks.js');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const BEGIN = '/* suite:i18n-core:begin */';
const CONTRACT = ['STORAGE_KEY', 'DEFAULT_LOCALE', 'TITLE_SUFFIX', 'DICT', 'SUPPORTED_LOCALES', 'LOCALE_TAGS', 'NATIVE_NAMES'];
const MIN_COPIES = 9; // apptonomia, its template and the seven siblings' i18n copies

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

// The i18n copies, from the table of the block sync. A repository that is not beside this one is left out.
function findCopies(root) {
  return APPS.flatMap((app) => blocksFor(app)
    .filter((block) => block.name === 'i18n-core')
    .map((block) => path.join(root, app.app, targetFor(app, block))))
    .filter((file) => fs.existsSync(file));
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
