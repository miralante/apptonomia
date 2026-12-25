// scripts/suite/suite-lock-files.js — which files the suite locks. The only list: suite-lock.js reads it.
//
// The copies are not listed here: they come from the target tables of the sync scripts, so a file added
// to a sync is locked at the next --lock. To lock another file that a repository owns, add it to REVIEWED.
//
// Not locked: the rest of each app (its pages, strings, data, sw.js) and the text outside the marked
// blocks of a file that carries one.
//
// Node only, no dependencies.

'use strict';

const fs = require('fs');
const path = require('path');
const { partOf } = require('./suite-lock.js');

const CANON_ROOT = path.resolve(__dirname, '..', '..'); // apptonomia
const APPS = ['apptonomia', 'calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];

// Owned by each repository: the record is the last reviewed version.
const REVIEWED = [
  'CLAUDE.md', 'README.md', 'README.es.md', 'CONTRIBUTING.md', 'CONTRIBUTING.es.md',
  'doc/en/i18n.md', 'doc/es/i18n.md',
];
// The originals that apptonomia keeps outside its two canon folders.
const CANON_DOCS = [
  'CI-CD.md', 'doc/en/roles.md', 'doc/es/roles.md', 'doc/en/accessibility.md', 'doc/es/accesibilidad.md', 'CODE_OF_CONDUCT.md', 'CODE_OF_CONDUCT.es.md',
  'AGENTS.md', 'agent.md',
];
// Every file of these folders is an original (or the scaffold of a new app), so all of them are locked.
const CANON_FOLDERS = ['scripts/suite', 'doc/templates'];

const posix = (file) => file.split(path.sep).join('/');

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'test-results', 'playwright-report', '.DS_Store', 'Thumbs.db', 'desktop.ini'].includes(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

// A copy of an original of apptonomia (`from` is relative to apptonomia's root).
function copyOf(from, block = null) {
  const file = path.join(CANON_ROOT, from);
  return {
    type: 'copy',
    from,
    original: () => (fs.existsSync(file) ? partOf(fs.readFileSync(file), block) : null),
  };
}

function rendered(render) {
  return { type: 'rendered', original: () => Buffer.from(render().replace(/\r\n/g, '\n'), 'utf8') };
}

// [copy, original] of every whole file the sync scripts write into one app.
function wholeCopies(app) {
  const suite = (name) => `scripts/suite/${name}`;
  const pairs = [];
  for (const file of require('./sync-whole-files.js').FILES) {
    for (const t of file.targets) if (t.app === app) pairs.push([t.dest, file.from || suite(file.canonical)]);
  }
  const kit = require('./sync-suite-test-kit.js');
  if (kit.APPS.some((spec) => spec.app === app)) {
    for (const t of kit.targetsOf(app)) {
      pairs.push([posix(path.relative(app, t.rel)), posix(t.source ? t.canonical : suite(t.canonical))]);
    }
  }
  for (const [script, original] of [
    ['./sync-stars-engine.js', suite('stars-engine.js')],
    ['./sync-achievements-engine.js', suite('achievements-engine.js')],
    ['./sync-check-common.js', suite('check-common.js')],
    ['./sync-suite-crawler.js', suite('ui-smoke.js')],
    ['./sync-suite-base.js', 'doc/templates/assets/css/suite-base.css'],
    ['./sync-suite-chrome.js', suite('suite-chrome.js')],
  ]) {
    for (const t of require(script).TARGETS) if (t.app === app) pairs.push([posix(t.dest || t.js), original]);
  }
  const chrome = require('./sync-suite-chrome.js');
  if (chrome.AUDIT_APPS.includes(app)) {
    for (const [dest, canonical] of chrome.AUDIT_COPIES) pairs.push([posix(dest), suite(canonical)]);
  }
  if (app !== 'apptonomia') pairs.push(['CI-CD.md', 'CI-CD.md']);
  return pairs;
}

// [file, block, original] of every marked block the sync scripts write into one app.
function blocksOf(app) {
  const { APPS: targets, blocksFor, targetFor } = require('./sync-suite-blocks.js');
  const blocks = targets.filter((t) => t.app === app)
    .flatMap((t) => blocksFor(t).map((block) => [targetFor(t, block), block.name, `scripts/suite/${block.canonical}`]));
  for (const t of require('./sync-suite-chrome.js').TARGETS) {
    if (t.app === app) blocks.push([t.css, 'suite-chrome', 'scripts/suite/suite-chrome.css']);
  }
  const docs = require('./sync-doc-blocks.js');
  if (docs.APPS.includes(app)) for (const doc of docs.DOCS) blocks.push([doc.file, doc.name, doc.original]);
  return blocks;
}

// Every file one app must have locked: { key: { type, from?, original? } }. `original` gives the content the
// file must have; a reviewed file has none.
function definitionsFor(app, root) {
  const out = {};
  for (const [dest, from] of wholeCopies(app)) out[dest] = copyOf(from);
  for (const [rel, name, from] of blocksOf(app)) out[`${rel}#${name}`] = copyOf(from, name);

  const security = require('./security-md.js');
  const ciCd = require('./ci-cd-app-md.js');
  const kit = require('./sync-suite-test-kit.js');
  const spec = kit.APPS.find((entry) => entry.app === app);
  for (const rel of ['SECURITY.md', 'SECURITY.es.md']) out[rel] = rendered(() => security.renderedFor(app, root)[rel]);
  out['CI-CD.app.md'] = rendered(() => ciCd.renderedFor(app, root));
  const smoke = require('./sync-ci-cd.js');
  for (const rel of Object.keys(smoke.renderedFor(app))) out[rel] = rendered(() => smoke.renderedFor(app)[rel]);
  out['404.html'] = rendered(() => kit.render404(spec));
  out['celebration/index.html'] = rendered(() => kit.renderCelebration(spec));

  for (const rel of REVIEWED) out[rel] = { type: 'reviewed' };
  if (app === 'apptonomia') {
    for (const rel of CANON_DOCS) out[rel] = { type: 'reviewed' };
    for (const folder of CANON_FOLDERS) {
      for (const full of walk(path.join(root, folder))) out[posix(path.relative(root, full))] = { type: 'reviewed' };
    }
  }
  return out;
}

module.exports = { APPS, definitionsFor };
