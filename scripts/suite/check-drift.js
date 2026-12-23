#!/usr/bin/env node
// check-drift.js — verifies every canonical suite component used by one app.
// Run in CI after checking out apptonomia next to the app:
//   node <template>/scripts/suite/check-drift.js --app <appRoot> --project <id>
//
// Whole files, marked component blocks, the rendered 404 scaffold and the
// shared markup checker, shared i18n checker, and locale-picker runtime are
// compared with their canonical sources. App-owned locale-picker-config.js,
// page content and styles outside shared markers remain app-owned.
'use strict';

const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const TEMPLATE_ROOT = path.resolve(HERE, '..', '..');
const BEGIN = (name) => `/* suite:${name}:begin`;
const END = (name) => `/* suite:${name}:end */`;
const { APPS: TEST_KIT_APPS, render404: renderCanonical404 } = require('./sync-suite-test-kit.js');

// Paths for suite-chrome (the shared header AND footer component).
const CHROME = {
  apptonomia: ['assets/js/suite-chrome.js', 'css/styles.css'],
  calculia: ['assets/js/suite-chrome.js', 'assets/css/components.css'],
  ludia: ['assets/js/suite-chrome.js', 'assets/css/styles.css'],
  memofun: ['assets/js/suite-chrome.js', 'assets/css/components.css'],
  okeymoney: ['assets/js/suite-chrome.js', 'assets/css/components.css'],
  routime: ['assets/js/suite-chrome.js', 'assets/css/components.css'],
  sinonimia: ['assets/js/suite-chrome.js', 'assets/css/styles.css'],
  teclatlon: ['assets/js/suite-chrome.js', 'assets/css/components.css'],
  template: ['assets/js/suite-chrome.js', 'assets/css/styles.css'],
};

// The rest of the canonical, synchronized suite kit, by app.
const PROJECTS = {
  apptonomia: { testKit: true, markup: true, i18n: true },
  calculia: { testKit: true, markup: true, common: true, i18n: true, stars: true, achievements: true, feedback: ['answer-round', 'reward-screen', 'celebrate'], suiteBase: true },
  ludia: { testKit: true, markup: true, common: true, i18n: true, suiteBase: true },
  memofun: { testKit: true, markup: true, common: true, i18n: true, stars: true, achievements: true, feedback: ['answer-round', 'reward-screen', 'celebrate'], suiteBase: true },
  okeymoney: { testKit: true, markup: true, common: true, i18n: true, achievements: true, feedback: ['answer-round', 'reward-screen', 'celebrate'], suiteBase: true },
  routime: { testKit: true, markup: true, common: true, i18n: true, stars: true, achievements: true, feedback: ['answer-round', 'reward-screen', 'celebrate'], suiteBase: true },
  sinonimia: { testKit: true, markup: true, common: true, i18n: true, stars: true, feedback: ['celebrate'], suiteBase: true },
  teclatlon: { testKit: true, markup: true, common: true, i18n: true, stars: true, achievements: true, feedback: ['answer-round', 'reward-screen', 'celebrate'], suiteBase: true },
  template: { testKit: true, markup: true, common: true, i18n: true, stars: true, achievements: true, feedback: ['answer-round', 'celebrate'] },
};

const FEEDBACK = {
  calculia: ['assets/js/feedback.js', 'assets/css/components.css'],
  memofun: ['assets/js/feedback.js', 'assets/css/components.css'],
  okeymoney: ['assets/js/feedback.js', 'assets/css/components.css'],
  routime: ['assets/js/feedback.js', 'assets/css/components.css'],
  sinonimia: ['assets/js/feedback.js', 'assets/css/styles.css'],
  teclatlon: ['assets/js/feedback.js', 'assets/css/components.css'],
  template: ['assets/js/feedback.js', 'assets/css/suite-base.css'],
};
const STARS = {
  calculia: 'assets/js/stars-engine.js', memofun: 'assets/js/stars-engine.js',
  routime: 'assets/js/stars-engine.js', sinonimia: 'assets/js/stars-engine.js',
  teclatlon: 'assets/js/stars-engine.js', template: 'assets/js/stars-engine.js',
};
const ACHIEVEMENTS = {
  calculia: 'assets/js/achievements-engine.js', okeymoney: 'assets/js/achievements-engine.js',
  memofun: 'assets/js/achievements-engine.js', routime: 'assets/js/achievements-engine.js',
  teclatlon: 'assets/js/achievements-engine.js', template: 'assets/js/achievements-engine.js',
};

function eolFree(text) { return text.replace(/\r\n/g, '\n'); }
function read(file) { return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null; }
function markedBlock(text, name) {
  const at = text.indexOf(BEGIN(name));
  if (at < 0) return null;
  const endAt = text.indexOf(END(name), at);
  if (endAt < 0) return null;
  const start = text.lastIndexOf('\n', at) + 1;
  const endLine = text.indexOf('\n', endAt);
  return text.slice(start, endLine < 0 ? text.length : endLine);
}
function canonicalBlock(file, name) {
  const text = read(path.join(HERE, file));
  const block = text === null ? null : markedBlock(eolFree(text), name);
  return block === null ? null : block.replace(/\s+$/, '') + '\n';
}

function compareFile(root, rel, canonicalRel, label, problems) {
  const current = read(path.join(root, rel));
  const expected = read(path.join(TEMPLATE_ROOT, canonicalRel));
  if (expected === null) problems.push(`canonical missing: ${canonicalRel}`);
  else if (current === null) problems.push(`${rel}: missing (${label})`);
  else if (eolFree(current) !== eolFree(expected)) problems.push(`${rel}: differs from ${canonicalRel} (${label})`);
}

function compareBlock(root, rel, name, canonicalRel, problems) {
  const currentText = read(path.join(root, rel));
  const expected = canonicalBlock(canonicalRel, name);
  if (expected === null) problems.push(`canonical block missing: ${canonicalRel} [${name}]`);
  else if (currentText === null) problems.push(`${rel}: missing (${name} block)`);
  else {
    const current = markedBlock(eolFree(currentText), name);
    if (current === null) problems.push(`${rel}: no ${name} block markers`);
    else if (current.replace(/\s+$/, '') + '\n' !== expected) problems.push(`${rel}: ${name} block differs from ${canonicalRel}`);
  }
}

function render404(project, root) {
  const appId = project === 'template' ? 'apptonomia/doc/templates' : project;
  const spec = TEST_KIT_APPS.find((app) => app.app === appId);
  return spec ? renderCanonical404(spec, root) : null;
}

// Brand tokens are app-owned, but the shared chrome needs both in a root scope
// and in the same file so the accent button stays legible on every page.
function auditBrand(root, problems) {
  let foundBrand = false;
  let foundInk = false;
  const skipDirs = new Set([
    'node_modules', '.git', '.claude', '.wrangler', '.mavis', '.playwright-cli',
    'dist', 'build', 'coverage', 'test-results', 'playwright-report',
    'graphify-out', 'graphify-out-meta',
  ]);
  const visit = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory() && skipDirs.has(entry.name)) continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) visit(file);
      else if (entry.name.toLowerCase().endsWith('.css')) {
        const clean = fs.readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
        const blocks = /([^{}]+)\{([^{}]*)\}/g;
        let match;
        let fileBrand = false;
        let fileInk = false;
        while ((match = blocks.exec(clean)) !== null) {
          if (!/(^|[\s,>+~])(:root|html)\b/.test(match[1].trim())) continue;
          if (/(^|[;{\s])--accent\s*:/.test(match[2])) fileBrand = true;
          if (/(^|[;{\s])--color-on-accent\s*:/.test(match[2])) fileInk = true;
        }
        foundBrand ||= fileBrand;
        foundInk ||= fileInk;
        if (fileBrand && !fileInk) problems.push(`${path.relative(root, file)}: declares --accent without --color-on-accent in the same stylesheet`);
      }
    }
  };
  visit(root);
  if (!foundBrand) problems.push('no :root/html declaration for --accent');
  if (!foundInk) problems.push('no :root/html declaration for --color-on-accent');
}

function check(root, project) {
  const problems = [];
  const config = PROJECTS[project];
  if (!config) throw new Error(`unknown project "${project}"`);

  const [chromeJs, chromeCss] = CHROME[project];
  compareFile(root, chromeJs, 'scripts/suite/suite-chrome.js', 'shared header/footer JavaScript', problems);
  compareBlock(root, chromeCss, 'suite-chrome', 'suite-chrome.css', problems);
  auditBrand(root, problems);

  if (config.testKit) {
    compareFile(root, 'scripts/dev/serve.js', 'scripts/suite/serve.js', 'shared development server', problems);
    compareFile(root, 'tests/playwright.js', 'scripts/suite/tests-playwright.js', 'shared Playwright helper', problems);
    compareFile(root, 'tests/smoke.spec.js', 'scripts/suite/smoke.spec.js', 'shared Playwright smoke', problems);
    compareFile(root, 'tests/shape-smoke.spec.js', 'scripts/suite/shape-smoke.spec.js', 'shared shape smoke', problems);
    const appId = project === 'template' ? 'apptonomia/doc/templates' : project;
    const spec = TEST_KIT_APPS.find((entry) => entry.app === appId);
    if (spec) {
      const pickerScript = spec.scripts.find((src) => /locale-picker\.js$/.test(src));
      const pickerCss = spec.css.find((href) => /locale-picker\.css$/.test(href));
      if (pickerScript) compareFile(root, pickerScript.replace(/^\//, ''), 'doc/templates/assets/js/locale-picker.js', 'shared language picker', problems);
      if (pickerCss) compareFile(root, pickerCss.replace(/^\//, ''), 'doc/templates/assets/css/locale-picker.css', 'shared language picker styles', problems);
    }
    const expected404 = render404(project, root);
    const current404 = read(path.join(root, '404.html'));
    if (expected404 === null) problems.push('canonical 404-page.html is missing');
    else if (current404 === null) problems.push('404.html: missing (rendered shared 404 scaffold)');
    else if (eolFree(current404) !== eolFree(expected404)) problems.push('404.html: differs from the rendered shared 404 scaffold');
  }
  if (config.markup) compareFile(root, 'scripts/checks/suite-markup.js', 'scripts/suite/suite-markup.js', 'shared markup audit', problems);
  if (config.common) compareFile(root, 'scripts/checks/check-common.js', 'scripts/suite/check-common.js', 'shared common checks', problems);
  if (config.i18n) compareFile(root, 'scripts/checks/i18n.js', 'doc/templates/scripts/checks/i18n.js', 'shared i18n contract checker', problems);
  if (config.stars) compareFile(root, STARS[project], 'scripts/suite/stars-engine.js', 'shared stars engine', problems);
  if (config.achievements) compareFile(root, ACHIEVEMENTS[project], 'scripts/suite/achievements-engine.js', 'shared achievements engine', problems);
  if (config.suiteBase) compareFile(root, 'assets/css/suite-base.css', 'doc/templates/assets/css/suite-base.css', 'shared base stylesheet', problems);

  if (config.feedback) {
    const [js, css] = FEEDBACK[project];
    for (const name of config.feedback) {
      const file = name === 'answer-round' ? 'answer-round' : name === 'reward-screen' ? 'reward-screen' : 'celebrate';
      compareBlock(root, js, name, `${file}.js`, problems);
      // The template's answer-round CSS is held in its suite-base scaffold;
      // Sinonimia keeps only the celebrate CSS block in its own stylesheet.
      if (project === 'template' && name === 'reward-screen') continue;
      // Adopters take answer-round and celebrate CSS from their suite-base.css copy (checked above).
      if (config.suiteBase && (name === 'answer-round' || name === 'celebrate')) continue;
      compareBlock(root, css, name, `${file}.css`, problems);
    }
  }

  return problems;
}

function arg(name) {
  const at = process.argv.indexOf(name);
  return at < 0 ? null : process.argv[at + 1];
}
function main() {
  const app = arg('--app');
  const project = arg('--project');
  if (!app || !project) {
    console.error('usage: check-drift.js --app <appRoot> --project <apptonomia|calculia|ludia|memofun|okeymoney|routime|sinonimia|teclatlon|template>');
    process.exit(2);
  }
  const root = path.resolve(app);
  const problems = check(root, project);
  if (problems.length) {
    console.error(`suite drift (${project}): ${problems.length} problem(s):`);
    for (const problem of problems) console.error(`  - ${problem}`);
    console.error('Fix shared blocks from apptonomia/scripts/suite/ and sync them with the relevant scripts/suite/sync-*.js --apply command.');
    process.exit(1);
  }
  console.log(`ok: all canonical suite components and scaffold files match (${project})`);
}

if (require.main === module) main();
module.exports = { check, render404 };
