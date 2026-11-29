#!/usr/bin/env node
// scripts/suite/check-drift.js — fails when an app's copy of the shared header differs from
// the canonical template in this folder, or when the app forgot the colour the shared header
// paints with. Run by every suite app's CI (job suite-drift): the app checks out apptonomia
// next to itself and runs this script from there.
//
//   node <template>/scripts/suite/check-drift.js --app <appRoot> --js <file> --css <file>
//
//   --js   the app's copy of suite-chrome.js (compared as a whole file, line endings ignored)
//   --css  the app's stylesheet holding the marked block suite:suite-chrome:begin ... :end
//          (only that block is compared; the rest of the stylesheet is the app's own)
//
// Canonical sources: suite-chrome.js and suite-chrome.css next to this script.
// Node only, no dependencies. Exit code 1 on any difference.
'use strict';

const fs = require('fs');
const path = require('path');

const HERE = __dirname;
const BEGIN = '/* suite:suite-chrome:begin';
const END = '/* suite:suite-chrome:end */';

// The slot the shared header paints its solid buttons with: the app's own
// colour. The suite names it --accent, and the ink on that fill
// --color-on-accent. Both are English: a token of the app's own palette is
// named in the language of the code, not in Spanish, so the whole suite
// reads the same two names.
const BRAND_NAMES = ['--accent'];
const INK_NAMES = ['--color-on-accent'];

function arg(name) {
  const at = process.argv.indexOf(name);
  return at === -1 ? null : process.argv[at + 1];
}

function eolFree(text) {
  return text.replace(/\r\n/g, '\n');
}

// The marked block of an app stylesheet, from the begin line to the end of the end line.
function markedBlock(text) {
  const m = text.indexOf(BEGIN);
  if (m === -1) return null;
  const e = text.indexOf(END, m);
  if (e === -1) return null;
  const start = text.lastIndexOf('\n', m) + 1;
  const stop = text.indexOf('\n', e);
  return text.slice(start, stop === -1 ? text.length : stop);
}

// Every .css file of the app, skipping the directories that are not the app's
// (dependencies, git, the worktrees of other branches).
function cssFiles(dir, out = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (e) {
    return out;
  }
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === '.claude') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) cssFiles(full, out);
    else if (entry.name.toLowerCase().endsWith('.css')) out.push(full);
  }
  return out;
}

// The innermost CSS blocks with their selector. Enough to tell a token that belongs
// to the app (a :root scope) from one that belongs to a single page (.page-about).
function cssBlocks(text) {
  const out = [];
  const clean = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(clean)) !== null) out.push({ selector: m[1].trim(), body: m[2] });
  return out;
}

// Does this block declare one of these custom properties? The name has to end at
// the colon: --accent is not --accent-soft.
function declares(body, names) {
  return names.some((name) => new RegExp('(^|[;{\\s])' + name + '\\s*:').test(body));
}

// The shared header paints the "← Menú" button and the back link with the app's own
// colour. An app that declares no brand slot gets a neutral outline button, and one
// that declares no ink gets a label that cannot be read: so both are required, in a
// root scope, so they reach every page and every theme.
//
// The ink has to live in the SAME stylesheet as the slot it belongs to: a page can
// load one file and not the other (the 404 page of calculia and routime loads
// brand.css but not tokens.css), and then the button falls back to the inherited
// ink - black on the app's dark accent, 2.38:1.
function auditBrand(appRoot) {
  let brand = false;
  let ink = false;
  const orphan = [];
  for (const file of cssFiles(appRoot)) {
    let fileBrand = false;
    let fileInk = false;
    for (const block of cssBlocks(fs.readFileSync(file, 'utf8'))) {
      if (!/(^|[\s,>+~])(:root|html)\b/.test(block.selector)) continue;
      const hasSlot = declares(block.body, BRAND_NAMES);
      const hasInk = declares(block.body, INK_NAMES);
      if (hasSlot) fileBrand = true;
      if (hasInk) fileInk = true;
      if (hasSlot && !hasInk) orphan.push(path.relative(appRoot, file));
    }
    if (fileBrand) brand = true;
    if (fileInk) ink = true;
  }
  const problems = [];
  if (!brand) {
    problems.push('the app declares no brand colour for the shared header: set ' +
      '--accent (the app\'s colour) in a :root scope of its own stylesheet');
  }
  if (!ink) {
    problems.push('the app declares no ink for that colour: set --color-on-accent ' +
      '(the text on --accent) in a :root scope of its own stylesheet');
  }
  for (const file of orphan) {
    problems.push(file + ' declares the brand colour but not its ink: set ' +
      '--color-on-accent in the same stylesheet, so a page that loads this file ' +
      'alone still paints the "← Menú" button with a readable label');
  }
  return problems;
}

function main() {
  const app = arg('--app');
  const js = arg('--js');
  const css = arg('--css');
  if (!app || !js || !css) {
    console.error('usage: check-drift.js --app <appRoot> --js <file> --css <file>');
    process.exit(2);
  }

  const canonJs = eolFree(fs.readFileSync(path.join(HERE, 'suite-chrome.js'), 'utf8'));
  const canonCss = eolFree(fs.readFileSync(path.join(HERE, 'suite-chrome.css'), 'utf8')).replace(/\s+$/, '');
  const problems = [];
  const brandProblems = auditBrand(app);
  for (const p of brandProblems) problems.push(p);

  const jsPath = path.join(app, js);
  if (!fs.existsSync(jsPath)) {
    problems.push(js + ': missing (the copy of suite-chrome.js is expected here)');
  } else if (eolFree(fs.readFileSync(jsPath, 'utf8')) !== canonJs) {
    problems.push(js + ': differs from the template scripts/suite/suite-chrome.js');
  }

  const cssPath = path.join(app, css);
  if (!fs.existsSync(cssPath)) {
    problems.push(css + ': missing (the stylesheet holding the suite-chrome block is expected here)');
  } else {
    const block = markedBlock(eolFree(fs.readFileSync(cssPath, 'utf8')));
    if (block === null) {
      problems.push(css + ': no suite:suite-chrome block (begin and end markers)');
    } else if (block.replace(/\s+$/, '') !== canonCss) {
      problems.push(css + ': the suite-chrome block differs from the template scripts/suite/suite-chrome.css');
    }
  }

  if (problems.length) {
    console.error('suite drift: the shared header copy is not the template:');
    for (const p of problems) console.error('  - ' + p);
    console.error('Fix: edit the template in apptonomia/scripts/suite/ and run node scripts/sync-suite-chrome.js --apply there.');
    console.error('For the colour of the header, set --accent and --color-on-accent in the app\'s own stylesheet.');
    process.exit(1);
  }
  console.log('ok: suite-chrome copies match the template (' + js + ', ' + css + ') and the app declares the colour the header paints with');
}

main();
