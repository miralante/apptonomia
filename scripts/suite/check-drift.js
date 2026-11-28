#!/usr/bin/env node
// scripts/suite/check-drift.js — fails when an app's copy of the shared header differs from
// the canonical template in this folder. Run by every suite app's CI (job suite-drift):
// the app checks out apptonomia next to itself and runs this script from there.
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
    process.exit(1);
  }
  console.log('ok: suite-chrome copies match the template (' + js + ', ' + css + ')');
}

main();
