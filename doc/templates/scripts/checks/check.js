#!/usr/bin/env node
/*
 * scripts/checks/check.js: structural check of {{DISPLAY_EN}}.
 *
 *   node scripts/checks/check.js
 *
 * Plain Node, no dependencies, no `npm install`. CI runs it on every push/PR.
 * Shared rules (Cloudflare limits, CSP, inline scripts, the zero-mention
 * rule, es/en parity) come from scripts/checks/check-common.js, which is a copy of
 * apptonomia/scripts/suite/check-common.js. Do not edit that copy.
 *
 * Checks:
 *   1. Every .js file parses (node --check).
 *   2. The required files exist (REQUIRED below).
 *   3. strings.es.js and strings.en.js register the same keys.
 *   4. Every data-i18n* key used in an HTML page exists in strings.es.js.
 *   5. sw.js <-> disk, both ways: every FILES entry exists, and every shipped
 *      file (SHIPPED_EXT, outside the internal folders) is in FILES.
 *   6. .assetsignore keeps the internal folders out of the deploy.
 *   7. _headers: CSP source quoting, 100-rule limit, 2 000-character lines.
 *   8. _redirects: 2 000 static and 100 dynamic limits.
 *   9. No shipped file reaches 25 MiB (warns at 20 MiB).
 *   10. No executable inline <script> (the production CSP drops it).
 *   11. Zero-mention rule over the public UI.
 *   12. No bootstrap placeholder (an upper-case name in double braces) is left.
 *
 * Add the app's own checks at the end (catalogue anatomy, etc.; see
 * Routime's and Apptonomia's check.js for examples).
 *
 * Output: one line per failure. Exit 1 when there is any, "OK (N checks)" otherwise.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const { readSwFiles, entryToFile } = require('./sw-files.js');
const common = require('./check-common.js');

const ROOT = path.join(__dirname, '..', '..');
const report = common.newReport();

/* Folders that are never part of the deployed app. */
const INTERNAL_DIRS = common.skipDirs('.github', 'doc', 'scripts', 'tests');

const allFiles = common.walk(ROOT, common.skipDirs());
const shippedFiles = common.walk(ROOT, INTERNAL_DIRS);
const rel = (file) => common.rel(ROOT, file);

/* 1. JS syntax */
for (const file of allFiles.filter((f) => f.endsWith('.js') && !rel(f).startsWith('.claude/'))) {
  report.checks++;
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (e) {
    report.failures.push(`${rel(file)}: node --check failed: ${String(e.stderr).trim()}`);
  }
}

/* 2. Required files */
const REQUIRED = [
  'CLAUDE.md', 'README.md', 'README.es.md', 'LICENSE',
  'CONTRIBUTING.md', 'CONTRIBUTING.es.md', 'CODE_OF_CONDUCT.md', 'CODE_OF_CONDUCT.es.md',
  'SECURITY.md', 'SECURITY.es.md', 'CI-CD.md',
  '_headers', '.assetsignore', 'wrangler.toml', '404.html', 'index.html',
  'strings.es.js', 'strings.en.js', 'assets/js/i18n.js', 'assets/js/suite-chrome.js',
  'scripts/checks/i18n.js',
  'about/index.html', 'legal/index.html',
  'doc/en/index.md', 'doc/es/indice.md', '.graphifyignore',
];
const IS_PWA = fs.existsSync(path.join(ROOT, 'manifest.json'));
if (IS_PWA) REQUIRED.push('sw.js', 'manifest.json', 'scripts/checks/check-version-bump.js', 'scripts/checks/smoke-sw.js');
for (const file of REQUIRED) {
  report.checks++;
  if (!fs.existsSync(path.join(ROOT, file))) report.failures.push(`missing required file: ${file}`);
}
/* The graphify skill is copied in after the repo exists: a reminder, not a failure. */
if (!fs.existsSync(path.join(ROOT, '.claude/skills/graphify/SKILL.md'))) {
  report.warnings.push('no .claude/skills/graphify/SKILL.md: run `node ../apptonomia/scripts/sync-graphify-skill.js sync --apply`');
}

/* 3. es/en key parity. registeredKeys() runs a strings file in a sandbox
   and returns the dotted keys it registers for one locale. */
function registeredKeys(file, locale) {
  const dict = common.extractDict(file);
  if (!dict) {
    report.failures.push(`${rel(file)}: registers no dictionary (App.i18n.register(table, '${locale}'))`);
    return null;
  }
  return new Set(common.flattenKeys(dict));
}

report.checks++;
const esKeys = registeredKeys(path.join(ROOT, 'strings.es.js'), 'es');
const enKeys = registeredKeys(path.join(ROOT, 'strings.en.js'), 'en');
if (esKeys && enKeys) {
  const onlyEs = [...esKeys].filter((k) => !enKeys.has(k));
  const onlyEn = [...enKeys].filter((k) => !esKeys.has(k));
  if (onlyEs.length) report.failures.push(`i18n parity: only in es: ${onlyEs.join(', ')}`);
  if (onlyEn.length) report.failures.push(`i18n parity: only in en: ${onlyEn.join(', ')}`);
}

/* 4. Keys used in the pages exist (every i18n attribute the runtime reads) */
if (esKeys) {
  const attrRe = new RegExp(`\\b(?:${common.I18N_ATTRIBUTES.join('|')})="([^"]+)"`, 'g');
  for (const page of shippedFiles.filter((f) => f.endsWith('.html'))) {
    const html = fs.readFileSync(page, 'utf8');
    for (const m of html.matchAll(attrRe)) {
      report.checks++;
      if (!esKeys.has(m[1])) report.failures.push(`${rel(page)}: i18n key "${m[1]}" is not in strings.es.js`);
    }
  }
}

/* 5. sw.js <-> disk, both ways */
const SHIPPED_EXT = /\.(html|css|js|json|svg|png|webp|jpg|woff2|mp3|ogg)$/i;
const NOT_PRECACHED = new Set(['sw.js', 'package.json', 'package-lock.json', 'playwright.config.js']);
if (IS_PWA) {
  report.checks++;
  const sw = readSwFiles(ROOT);
  if (!sw) {
    report.failures.push('sw.js: could not read VERSION and FILES');
  } else {
    const listed = new Set();
    for (const entry of sw.files) {
      report.checks++;
      const file = entryToFile(ROOT, entry);
      listed.add(rel(file));
      if (!fs.existsSync(file)) report.failures.push(`sw.js: FILES lists ${entry}, which is not on disk`);
    }
    /* What .assetsignore keeps off the deploy is not shipped, so it needs no cache entry.
       Literal entries only (a path or a folder); the glob entries are not matched here. */
    const published = fs.existsSync(path.join(ROOT, '.assetsignore'))
      ? fs.readFileSync(path.join(ROOT, '.assetsignore'), 'utf8').split(/\r?\n/)
        .map((l) => l.trim()).filter((l) => l && !l.startsWith('#') && !l.includes('*'))
        .map((l) => l.replace(/^\//, '').replace(/\/$/, ''))
      : [];
    const ignoredByDeploy = (name) => published.some((entry) => name === entry || name.startsWith(entry + '/'));
    for (const file of shippedFiles) {
      const name = rel(file);
      if (!SHIPPED_EXT.test(name) || NOT_PRECACHED.has(name) || ignoredByDeploy(name)) continue;
      report.checks++;
      if (!listed.has(name)) report.failures.push(`sw.js: ${name} is shipped but not in FILES (offline it would be missing)`);
    }
  }
}

/* 6. .assetsignore keeps the internal folders out of the deploy */
const ASSETSIGNORE = path.join(ROOT, '.assetsignore');
if (fs.existsSync(ASSETSIGNORE)) {
  const ignored = fs.readFileSync(ASSETSIGNORE, 'utf8').split(/\r?\n/).map((l) => l.trim());
  for (const needed of ['.git/', 'doc/', 'scripts/', 'tests/', '/*.md']) {
    report.checks++;
    if (!ignored.includes(needed)) report.failures.push(`.assetsignore must list ${needed} (otherwise Cloudflare publishes it)`);
  }
  report.checks++;
  if (ignored.includes('_headers')) report.failures.push('.assetsignore must NOT list _headers (wrangler would skip it)');
}

/* 7 and 8. Cloudflare limits */
if (common.checkHeaders(report, ROOT)) common.checkCspQuoting(report, ROOT);
common.checkRedirects(report, ROOT);

/* 9. Per-file size: fails at 25 MiB, warns at 20 MiB */
common.checkFileSizes(report, ROOT, shippedFiles);

/* 10. No executable inline <script> */
common.checkInlineScripts(report, ROOT, { skip: common.skipDirs('doc', 'tests', 'test-results'), fatal: true });

/* 11. Zero-mention rule over the public UI. Add the app's own pages here. */
const publicFiles = ['index.html', 'legal/index.html', 'about/index.html', '404.html']
  .map((f) => path.join(ROOT, f))
  .filter((f) => fs.existsSync(f))
  .concat(common.listDir(ROOT, /^strings\.[a-zA-Z0-9-]+\.js$/));
common.checkForbiddenTerms(report, ROOT, publicFiles);

/* 12. Leftover placeholders */
const TEXT_EXT = /\.(md|html|css|js|json|toml|yml|yaml|txt|svg)$|^(_headers|\.assetsignore|\.graphifyignore|LICENSE)$/;
for (const file of allFiles) {
  const name = rel(file);
  if (name.startsWith('.claude/') || !TEXT_EXT.test(path.basename(name))) continue;
  report.checks++;
  const left = fs.readFileSync(file, 'utf8').match(/\{\{[#/]?[A-Z][A-Z0-9_]*\}\}/);
  if (left) report.failures.push(`${name}: bootstrap placeholder ${left[0]} left unresolved`);
}

common.finish(report);
