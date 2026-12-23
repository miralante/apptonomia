#!/usr/bin/env node
// scripts/suite/sync-ci-cd.js
//
// Renders each app's production smoke test from doc/templates/ and ci-cd-config.json:
// .github/workflows/smoke-prod.yml and scripts/checks/smoke-prod.js (the latter only when the app has no
// smoke script of its own). CI-CD.md is not rendered here: it is one identical document, replicated by
// sync-ci-cd-doc.js.
//
//   node scripts/suite/sync-ci-cd.js                        # --check (default): report drift, change nothing
//   node scripts/suite/sync-ci-cd.js --apply                # write the files that differ
//   node scripts/suite/sync-ci-cd.js --only calculia,ludia  # limit to some apps
//   node scripts/suite/sync-ci-cd.js --app . --app-id calculia
//       one app at the given root; each app's validate.yml runs this in CI
//
// Exit code 1 when a file differs (check mode) or a placeholder has no value.
// Node only, no dependencies.
'use strict';

const fs = require('fs');
const path = require('path');
const { valuesFor, render } = require(path.join(__dirname, '..', 'dev', 'new-app.js'));

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const TEMPLATES = path.join(__dirname, '..', '..', 'doc', 'templates');
const CONFIG = JSON.parse(fs.readFileSync(path.join(__dirname, 'ci-cd-config.json'), 'utf8'));

function parseArgs(argv) {
  const opts = { apply: false, only: null, app: null, appId: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--apply') opts.apply = true;
    else if (arg === '--check') opts.apply = false;
    else if (arg === '--only') opts.only = argv[++i].split(',').filter(Boolean);
    else if (arg === '--app') opts.app = argv[++i];
    else if (arg === '--app-id') opts.appId = argv[++i];
    else throw new Error(`unknown argument: ${arg}`);
  }
  if (opts.app && !opts.appId) throw new Error('--app needs --app-id');
  return opts;
}

// Every rendered file of one app, as the path it lives at and the text it must contain.
function targetsFor(id, entry, root) {
  const values = {
    ...valuesFor({ slug: id, es: entry.display, en: entry.display }),
    DISPLAY: entry.display,
    LIVE_URL: entry.live,
  };
  const flags = new Set([entry.serviceWorker ? 'SW' : 'NO_SW']);
  const template = (rel) => render(fs.readFileSync(path.join(TEMPLATES, rel), 'utf8'), values, flags);

  const out = [{ file: path.join(root, '.github', 'workflows', 'smoke-prod.yml'),
    text: template(path.join('.github', 'workflows', 'smoke-prod.yml')) }];
  if (!entry.ownSmokeScript) {
    out.push({ file: path.join(root, 'scripts', 'checks', 'smoke-prod.js'),
      text: template(path.join('scripts', 'checks', 'smoke-prod.js')) });
  }
  for (const target of out) {
    const left = target.text.match(/\{\{[#/]?[A-Z][A-Z0-9_]*\}\}/);
    if (left) throw new Error(`${id}: ${path.relative(root, target.file)} keeps ${left[0]} without a value`);
  }
  return out;
}

function normalise(text) {
  return text.replace(/\r\n/g, '\n');
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  let jobs;
  if (opts.app) {
    const entry = CONFIG.apps[opts.appId];
    if (!entry) throw new Error(`no entry for ${opts.appId} in ci-cd-config.json`);
    jobs = [{ id: opts.appId, entry, root: path.resolve(opts.app) }];
  } else {
    jobs = Object.entries(CONFIG.apps)
      .filter(([id]) => !opts.only || opts.only.includes(id))
      .map(([id, entry]) => ({ id, entry, root: path.join(SUITE_ROOT, id) }));
  }

  let drift = 0;
  for (const job of jobs) {
    for (const target of targetsFor(job.id, job.entry, job.root)) {
      const rel = path.relative(job.root, target.file).split(path.sep).join('/');
      const current = fs.existsSync(target.file) ? normalise(fs.readFileSync(target.file, 'utf8')) : null;
      if (current === normalise(target.text)) {
        console.log(`✓ ${job.id}/${rel}`);
        continue;
      }
      if (opts.apply) {
        fs.mkdirSync(path.dirname(target.file), { recursive: true });
        fs.writeFileSync(target.file, target.text, 'utf8');
        console.log(`• ${job.id}/${rel} written`);
      } else {
        drift++;
        const why = current === null ? 'missing' : 'differs from the template';
        console.log(`✗ ${job.id}/${rel} ${why} (run sync-ci-cd.js --apply)`);
      }
    }
  }
  // The locks follow the files: record them after an apply, so no sync leaves one behind.
  if (opts.apply && !opts.app && require('./suite-lock.js').refreshCopies() > 0) process.exitCode = 1;
  if (!opts.apply && drift) {
    console.error(`${drift} file(s) out of sync with doc/templates/ and ci-cd-config.json`);
    process.exitCode = 1;
  }
}

// The rendered files of one app beside apptonomia, by path: suite-lock-files.js reads them while main() runs.
function renderedFor(id) {
  const out = {};
  if (!CONFIG.apps[id]) return out;
  for (const t of targetsFor(id, CONFIG.apps[id], '')) out[t.file.split(path.sep).join('/')] = t.text;
  return out;
}

module.exports = { renderedFor };

if (require.main === module) {
  try {
    main();
  } catch (e) {
    console.error(`sync-ci-cd: ${e.message}`);
    process.exitCode = 1;
  }
}
