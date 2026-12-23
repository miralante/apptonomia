#!/usr/bin/env node
// scripts/suite/ci-cd-app-md.js — CI-CD.app.md of every app is the suite template (apptonomia/doc/templates/CI-CD.app.md),
// rendered with that app's values: its Worker (the repository name), its canonical URL (app.config.json > domain, unless
// overridden here), its workers.dev fallback, where its custom domain is set, and its notes.
//
//   node scripts/suite/ci-cd-app-md.js                     check every app (and apptonomia) against the rendering; changes nothing
//   node scripts/suite/ci-cd-app-md.js --apply             write the rendered copies
//   node scripts/suite/ci-cd-app-md.js --apply --only calculia
//   node scripts/suite/ci-cd-app-md.js --check --app <dir> --app-id <id>
//                                                          one app; prints DRIFT lines (check-suite-docs.js runs this in each app)
//
// The rendering is the canon: a copy that is not the rendering is drift. The copies are also locked by hash
// (suite-lock.js). Line endings do not count.
//
// Adding an app: add its entry to REPOS (empty is fine when the defaults hold), and its name to SIBLINGS. A new
// placeholder in the template fails render() until it is given a value here.
//
// Node only, no dependencies. Exit code 1 when a copy differs or a value is missing.

'use strict';

const fs = require('fs');
const path = require('path');

const CANON_ROOT = path.resolve(__dirname, '..', '..'); // apptonomia
const SUITE_ROOT = path.resolve(CANON_ROOT, '..');
const TEMPLATE = path.join(CANON_ROOT, 'doc', 'templates', 'CI-CD.app.md');
const FILE = 'CI-CD.app.md';
const SIBLINGS = ['calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];
const APPS = ['apptonomia', ...SIBLINGS];

const DASHBOARD = 'Cloudflare dashboard, Workers & Pages, the Worker, Custom domains';
const workersDev = (name) => `\`https://${name}.miralante.workers.dev\`, the same Worker on \`workers.dev\``;

// Per-app values. Anything not set here takes the default: the workers.dev fallback, the dashboard as the place of
// the custom domain, and no notes ("None.").
const OVERRIDES = {
  apptonomia: {
    domainSource: `${DASHBOARD} (the apex, in the Cloudflare account that owns the zone)`,
    fallback: 'None.',
    notes: ['`www.apptonomia.uk` does not exist: it has no DNS record. Only the apex is published.'],
  },
  calculia: {
    notes: ['The canonical URL is also written in `app.config.json`, the page canonical and Open Graph metadata, and `sitemap.xml`. If the two URLs behave differently, check that both point to this Worker.'],
  },
  ludia: {
    fallback: 'None. The Worker does not answer on `workers.dev`.',
    domainSource: '`wrangler.toml` (`routes` with `custom_domain = true`); the deployment provisions it in the Cloudflare account that owns the zone',
  },
  sinonimia: {
    // The canonical URL is the custom domain from app.config.json (the default). The site answers
    // there and its own page canonical says so; the workers.dev origin serves the same app.
    fallback: workersDev('sinonimia'),
    domainSource: `${DASHBOARD}; the custom domain \`sinonimia.apptonomia.uk\` is attached there`,
    notes: [
      'The production smoke test uses `PRODUCTION_URL` when set, otherwise `https://sinonimia.apptonomia.uk` (`.github/workflows/smoke-prod.yml`).',
    ],
  },
};

const REPOS = Object.fromEntries(APPS.map((id) => [id, {
  domainSource: DASHBOARD,
  fallback: workersDev(id),
  notes: [],
  ...(OVERRIDES[id] || {}),
}]));

const eolFree = (text) => text.replace(/\r\n/g, '\n');

function appRootOf(id) {
  return id === 'apptonomia' ? CANON_ROOT : path.join(SUITE_ROOT, id);
}

// The app's canonical host: app.config.json > domain. Without it, a fallback is used and printed once.
function hostOf(id, appRoot) {
  try {
    const cfg = JSON.parse(fs.readFileSync(path.join(appRoot, 'app.config.json'), 'utf8').replace(/^\uFEFF/, ''));
    if (typeof cfg.domain === 'string' && cfg.domain.length > 0) return cfg.domain;
  } catch (err) {
    // fall through to the fallback
  }
  process.stderr.write(`note: using fallback host for ${id} (app.config.json > domain missing or unreadable)\n`);
  return `${id}.apptonomia.uk`;
}

// Replaces every {{KEY}}. An unknown key throws: a template value without a value here is an error.
function render(text, ctx) {
  return text.replace(/\{\{(\w+)\}\}/g, (_, key) => {
    if (!(key in ctx)) throw new Error(`ci-cd-app-md: template key without a value: ${key}`);
    return ctx[key];
  });
}

// The rendered CI-CD.app.md of one app, as text with LF line endings.
function renderedFor(id, appRoot) {
  const r = REPOS[id];
  if (!r) throw new Error(`ci-cd-app-md: unknown app ${id}`);
  const ctx = {
    WORKER: id,
    CANONICAL_URL: r.canonicalUrl || `https://${hostOf(id, appRoot)}`,
    FALLBACK_URL: r.fallback,
    DOMAIN_SOURCE: r.domainSource,
    NOTES: r.notes.length ? r.notes.map((note) => `- ${note}`).join('\n') : 'None.',
  };
  return render(eolFree(fs.readFileSync(TEMPLATE, 'utf8')), ctx);
}

// Writes the rendered copy into one app folder (the --apply step; also used by the tests on a temporary folder).
function writeRenderedFor(id, appRoot) {
  fs.writeFileSync(path.join(appRoot, FILE), renderedFor(id, appRoot), 'utf8');
}

// The drift of one app: a missing copy, or a copy that is not its rendering. Lines start with the app id.
function driftOf(id, appRoot) {
  const copy = path.join(appRoot, FILE);
  if (!fs.existsSync(copy)) return [`${id}/${FILE}: missing (rendered from apptonomia/doc/templates/${FILE})`];
  if (eolFree(fs.readFileSync(copy, 'utf8')) !== renderedFor(id, appRoot)) {
    return [`${id}/${FILE}: differs from apptonomia/doc/templates/${FILE} rendered for ${id} (run ci-cd-app-md.js --apply)`];
  }
  return [];
}

function listArg(name) {
  const at = process.argv.indexOf(name);
  if (at === -1) return null;
  return String(process.argv[at + 1] || '').split(',').filter(Boolean);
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
      console.error(`ci-cd-app-md: unknown app(s) in --only: ${unknown.join(', ')}`);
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
      console.log(`wrote    ${id}/${FILE}`);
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
module.exports = { renderedFor, writeRenderedFor, driftOf, REPOS, FILE, SIBLINGS, APPS };

if (require.main === module) main();
