#!/usr/bin/env node
// scripts/suite/write-suite-manifest.js
//
// Writes scripts/checks/suite-sync.json into every app: the sha256 that each shared copy must
// have, computed from the CANONICAL sources in scripts/suite/ (never from the app's own files).
// Each app's scripts/checks/check-suite-sync.js then hashes its copies and fails on any edit made
// by hand, so a copy that drifts is caught in that app's own CI.
//
// What is listed:
//   - whole files: suite-chrome.js (the header and footer script) and check-suite-css.js;
//   - marked blocks: every "/* suite:<name>:begin" found in the app's assets/, js/ and css/
//     folders, matched to scripts/suite/<name>.js or <name>.css by its extension.
//
// Run it after the sync scripts (sync-suite-blocks.js, sync-suite-chrome.js, sync-whole-files.js),
// from the suite root:
//
//   node scripts/suite/write-suite-manifest.js           # --check (default): report, change nothing
//   node scripts/suite/write-suite-manifest.js --apply   # write the manifests
//   node scripts/suite/write-suite-manifest.js --only <app>[,<app>]
//
// Node only, no dependencies. Exit code 1 when a manifest is missing or differs (check mode), or a
// block has no canonical file.

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const SUITE_DIR = __dirname;

const APPS = [
  'calculia',
  'memofun',
  'routime',
  'teclatlon',
  'okeymoney',
  'ludia',
  'sinonimia'
];

// Whole files: canonical name and the places an app keeps its copy. `except` lists the apps that keep
// their own version (sinonimia has its own git hooks: its pre-commit and pre-push are not the canon).
const WHOLE_FILES = [
  { canonical: 'suite-chrome.js', dests: ['assets/js/suite-chrome.js', 'js/suite-chrome.js'] },
  { canonical: 'check-suite-css.js', dests: ['scripts/checks/check-suite-css.js'] },
  { canonical: 'check-version-bump.js', dests: ['scripts/checks/check-version-bump.js'] },
  { canonical: 'suite-branding.js', dests: ['scripts/checks/suite-branding.js'] },
  { canonical: 'git-hooks/pre-commit', dests: ['.githooks/pre-commit'], except: ['sinonimia'] },
  { canonical: 'git-hooks/pre-push', dests: ['.githooks/pre-push'], except: ['sinonimia'] },
  // The i18n contract checker (the canonical is check-i18n.js; each app keeps it as scripts/checks/i18n.js).
  { canonical: 'check-i18n.js', dests: ['scripts/checks/i18n.js'] },
  // The checkers that guard the copies themselves. A hash cannot stop an edited checker from skipping its
  // own check: the canonical compare in lint:suite (apptonomia) and the review of the diff do that.
  { canonical: 'check-suite-sync.js', dests: ['scripts/checks/check-suite-sync.js'] },
  { canonical: 'check-suite-docs.js', dests: ['scripts/checks/check-suite-docs.js'] }
];

// Folders scanned for marked blocks. The copies live only there.
const BLOCK_FOLDERS = ['assets', 'js', 'css'];
const BLOCK_EXTENSIONS = ['.js', '.css'];
const MANIFEST_DEST = path.join('scripts', 'checks', 'suite-sync.json');

function normalize(text) {
  return text.replace(/\r\n/g, '\n').replace(/\s+$/, '') + '\n';
}

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

// Same rule as check-suite-sync.js: the block from the start of its first line to the end of its last.
function extractBlock(text, name) {
  const begin = text.indexOf('/* suite:' + name + ':begin');
  if (begin === -1) return null;
  const endAt = text.indexOf('suite:' + name + ':end */', begin);
  if (endAt === -1) return null;
  const start = text.lastIndexOf('\n', begin) + 1;
  const lineEnd = text.indexOf('\n', endAt);
  return text.slice(start, lineEnd === -1 ? text.length : lineEnd);
}

function walk(dir, out) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (BLOCK_EXTENSIONS.includes(path.extname(entry.name))) out.push(full);
  }
  return out;
}

function canonicalText(name) {
  return fs.readFileSync(path.join(SUITE_DIR, name), 'utf8');
}

// The copies one app must carry, with the hash each must have. Throws on a block without a canonical file.
function copiesFor(appRel) {
  const appRoot = path.join(SUITE_ROOT, appRel);
  const copies = [];

  for (const whole of WHOLE_FILES) {
    if ((whole.except || []).includes(appRel)) continue;
    const expected = sha256(normalize(canonicalText(whole.canonical)));
    for (const dest of whole.dests) {
      if (fs.existsSync(path.join(appRoot, dest))) {
        copies.push({ file: dest.split(path.sep).join('/'), block: null, canonical: whole.canonical, sha256: expected });
      }
    }
  }

  const seen = new Set();
  for (const folder of BLOCK_FOLDERS) {
    for (const file of walk(path.join(appRoot, folder), [])) {
      const text = fs.readFileSync(file, 'utf8');
      const re = /\/\*\s*suite:([a-z0-9-]+):begin/g;
      let m;
      while ((m = re.exec(text)) !== null) {
        const name = m[1];
        const rel = path.relative(appRoot, file).split(path.sep).join('/');
        const key = rel + '#' + name;
        if (seen.has(key)) continue;
        seen.add(key);
        const canonicalFile = name + path.extname(file);
        const canonicalPath = path.join(SUITE_DIR, canonicalFile);
        if (!fs.existsSync(canonicalPath)) {
          throw new Error(appRel + ': ' + rel + ' carries block "' + name + '" with no canonical ' + canonicalFile + ' in scripts/suite/');
        }
        const block = extractBlock(canonicalText(canonicalFile), name);
        if (block === null) {
          throw new Error(canonicalFile + ' has no block "' + name + '" between its markers');
        }
        copies.push({ file: rel, block: name, canonical: canonicalFile, sha256: sha256(normalize(block)) });
      }
    }
  }

  copies.sort((a, b) => (a.file + '#' + (a.block || '')).localeCompare(b.file + '#' + (b.block || '')));
  return copies;
}

function manifestText(copies) {
  return JSON.stringify({
    note: 'Written by apptonomia/scripts/suite/write-suite-manifest.js from the canonical sources. Do not edit.',
    copies
  }, null, 2) + '\n';
}

function onlyFilter() {
  const at = process.argv.indexOf('--only');
  if (at === -1) return () => true;
  const names = String(process.argv[at + 1] || '').split(',').filter(Boolean);
  return (app) => names.includes(app);
}

// Writes (apply) or reports (check) every app's manifest. Returns the number of manifests that
// are missing, stale or in error. The sync scripts call it after they apply a copy, so a manifest is
// never left behind a sync; lint:suite calls it in check mode.
function writeAll({ apply = false, wanted = () => true } = {}) {
  let drift = 0;

  for (const appRel of APPS) {
    if (!wanted(appRel)) continue;
    const appRoot = path.join(SUITE_ROOT, appRel);
    if (!fs.existsSync(appRoot)) continue;

    let text;
    try {
      text = manifestText(copiesFor(appRel));
    } catch (err) {
      drift += 1;
      console.log('error    ' + appRel + ': ' + err.message);
      continue;
    }

    const dest = path.join(appRoot, MANIFEST_DEST);
    const rel = path.join(appRel, MANIFEST_DEST);
    const current = fs.existsSync(dest) ? fs.readFileSync(dest, 'utf8') : null;
    if (current === text) {
      console.log('ok       ' + rel);
      continue;
    }
    drift += 1;
    if (apply) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, text, 'utf8');
      console.log((current === null ? 'created ' : 'updated ') + ' ' + rel);
    } else {
      console.log((current === null ? 'missing ' : 'drift   ') + ' ' + rel);
    }
  }
  return drift;
}

function main() {
  const apply = process.argv.includes('--apply');
  const drift = writeAll({ apply, wanted: onlyFilter() });
  if (!apply && drift > 0) {
    console.log('\n' + drift + ' manifest(s) missing, stale or in error. Run with --apply.');
    process.exitCode = 1;
  }
}

if (require.main === module) main();

module.exports = { writeAll };
