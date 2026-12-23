#!/usr/bin/env node
// scripts/suite/security-md.js — SECURITY.md and SECURITY.es.md of every app are the suite template
// (apptonomia/doc/templates/SECURITY*.md), rendered with that app's values: its name, GitHub org and repository,
// default branch, support email (app.config.json > supportEmail) and its extra threat-model paragraph.
//
//   node scripts/suite/security-md.js                     check every app (and apptonomia) against the rendering; changes nothing
//   node scripts/suite/security-md.js --apply             write the rendered copies
//   node scripts/suite/security-md.js --apply --only calculia
//   node scripts/suite/security-md.js --check --app <dir> --app-id <id>
//                                                          one app; prints DRIFT lines (check-suite-docs.js runs this in each app)
//
// The rendering is the canon: a copy that is not the rendering is drift. The copies are also locked by hash
// (suite-lock.js). Line endings do not count.
//
// Adding an app: add its entry to REPOS, and the app's name to SIBLINGS. A new suite value is a new placeholder in the
// templates, so renderedFor() fails until it is given here.
//
// Node only, no dependencies. Exit code 1 when a copy differs or a value is missing.

'use strict';

const fs = require('fs');
const path = require('path');

const CANON_ROOT = path.resolve(__dirname, '..', '..'); // apptonomia
const SUITE_ROOT = path.resolve(CANON_ROOT, '..');
const TEMPLATE_DIR = path.join(CANON_ROOT, 'doc', 'templates');
const FILES = ['SECURITY.md', 'SECURITY.es.md'];
const SIBLINGS = ['calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];
const APPS = ['apptonomia', ...SIBLINGS];
const DEFAULT_SUPPORT_EMAIL = 'hello@apptonomia.uk';

// Per-app values. The name is capitalised for the display name (Latin only, no diacritics).
const repo = (name, extra = {}) => ({
  display: name.charAt(0).toUpperCase() + name.slice(1),
  gitOrg: 'miralante',
  repo: name,
  branch: 'main',
  supportEmail: DEFAULT_SUPPORT_EMAIL, // fallback only; app.config.json is the source
  extraThreat: '',
  extraThreatEs: '',
  ...extra,
});
const REPOS = {
  apptonomia: repo('apptonomia'),
  calculia: repo('calculia'),
  ludia: repo('ludia'),
  memofun: repo('memofun', {
    extraThreat: "Memofun's static site ships **no third-party library at all** " +
      "(not even from a CDN), and the codebase contains **no integration with any external API** " +
      "\u2014 not even an AI one. The `scripts/` utilities (Node.js, zero npm packages) " +
      "run locally, outside the site, make no network calls, and expose no service.",
    extraThreatEs: "El sitio estático de Memofun **no incluye ninguna librería de terceros** " +
      "(tampoco por CDN), y el código **no contiene ninguna integración con ninguna API externa** " +
      "\u2014 tampoco de IA. Las utilidades de `scripts/` (Node.js, sin paquetes npm) " +
      "corren en local, fuera del sitio, no hacen ninguna llamada de red y no exponen ningún servicio.",
  }),
  okeymoney: repo('okeymoney'),
  routime: repo('routime'),
  sinonimia: repo('sinonimia'),
  teclatlon: repo('teclatlon'),
};

const eolFree = (text) => text.replace(/\r\n/g, '\n');

// The app's support email: app.config.json when it has one, else the fallback (printed once so a human notices).
function supportEmailOf(id, appRoot) {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(appRoot, 'app.config.json'), 'utf8'));
    if (typeof cfg.supportEmail === 'string' && cfg.supportEmail.length > 0) return cfg.supportEmail;
  } catch (err) {
    // fall through to the fallback
  }
  process.stderr.write(`note: using fallback supportEmail for ${id} (app.config.json missing or unreadable)\n`);
  return REPOS[id].supportEmail;
}

// Replaces every {{KEY}}. An unknown key throws: a template value without a value here is an error.
function render(text, ctx) {
  return text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in ctx)) throw new Error(`security-md: template key without a value: ${key}`);
    return ctx[key];
  });
}

// The two rendered files of one app, as text with LF line endings.
function renderedFor(id, appRoot) {
  const r = REPOS[id];
  if (!r) throw new Error(`security-md: unknown app ${id}`);
  const ctx = {
    DISPLAY_NAME: r.display,
    GIT_ORG: r.gitOrg,
    REPO: r.repo,
    DEFAULT_BRANCH: r.branch,
    SUPPORT_EMAIL: supportEmailOf(id, appRoot),
    SUITE_SPECIFIC_THREAT_MODEL: r.extraThreat,
    SUITE_SPECIFIC_THREAT_MODEL_ES: r.extraThreatEs,
  };
  const out = {};
  for (const file of FILES) {
    out[file] = render(eolFree(fs.readFileSync(path.join(TEMPLATE_DIR, file), 'utf8')), ctx);
  }
  return out;
}

// Writes the rendered copies into one app folder (the --apply step; also used by the tests on a temporary folder).
function writeRenderedFor(id, appRoot) {
  const want = renderedFor(id, appRoot);
  for (const file of FILES) fs.writeFileSync(path.join(appRoot, file), want[file], 'utf8');
}

// The drift of one app: a missing copy, or a copy that is not its rendering. Lines start with the app id.
function driftOf(id, appRoot) {
  const want = renderedFor(id, appRoot);
  const drift = [];
  for (const file of FILES) {
    const copy = path.join(appRoot, file);
    if (!fs.existsSync(copy)) {
      drift.push(`${id}/${file}: missing (rendered from apptonomia/doc/templates/${file})`);
    } else if (eolFree(fs.readFileSync(copy, 'utf8')) !== want[file]) {
      drift.push(`${id}/${file}: differs from apptonomia/doc/templates/${file} rendered for ${id} (run security-md.js --apply)`);
    }
  }
  return drift;
}

function listArg(name) {
  const at = process.argv.indexOf(name);
  if (at === -1) return null;
  return String(process.argv[at + 1] || '').split(',').filter(Boolean);
}

function appRootOf(id) {
  return id === 'apptonomia' ? CANON_ROOT : path.join(SUITE_ROOT, id);
}

function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--check') && argv.includes('--app')) {
    const appRoot = path.resolve(listArg('--app')[0]);
    const id = listArg('--app-id') ? listArg('--app-id')[0] : path.basename(appRoot);
    const drift = driftOf(id, appRoot);
    for (const line of drift) console.log(`DRIFT ${line}`);
    process.exitCode = drift.length ? 1 : 0;
    return;
  }

  const apply = argv.includes('--apply');
  const only = listArg('--only');
  if (only) {
    const unknown = only.filter((name) => !APPS.includes(name));
    if (unknown.length) {
      console.error(`security-md: unknown app(s) in --only: ${unknown.join(', ')}`);
      process.exitCode = 1;
      return;
    }
  }
  let drift = 0;
  for (const id of APPS) {
    if (only && !only.includes(id)) continue;
    const appRoot = appRootOf(id);
    if (!fs.existsSync(appRoot)) continue;
    if (apply) {
      writeRenderedFor(id, appRoot);
      console.log(`wrote    ${id}/SECURITY.md, ${id}/SECURITY.es.md`);
      continue;
    }
    const lines = driftOf(id, appRoot);
    if (lines.length === 0) console.log(`ok       ${id}`);
    for (const line of lines) console.log(`drift    ${line}`);
    drift += lines.length;
  }
  if (apply && require('./suite-lock.js').refreshCopies() > 0) process.exitCode = 1;
  if (!apply && drift > 0) {
    console.log(`\n${drift} rendered copy(ies) differ from the template. Run with --apply.`);
    process.exitCode = 1;
  }
}

// The exports come first: suite-lock-files.js reads them while main() runs.
module.exports = { renderedFor, writeRenderedFor, driftOf, REPOS, FILES, SIBLINGS };

if (require.main === module) main();
