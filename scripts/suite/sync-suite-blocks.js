#!/usr/bin/env node
// scripts/suite/sync-suite-blocks.js
//
// Keeps the shared suite blocks identical in every app. Each block is defined once
// in scripts/suite/ and copied, byte for byte and between its own markers, into
// each app:
//
//   buttons.js        -> assets/js/feedback.js           (App.buttons.create: the one way scripts make a button)
//   feedback-messages.js -> assets/js/feedback.js        (the praise «¡Muy bien!» 👍 and the encouragement «Casi…» 👀)
//   answer-round.js   -> assets/js/feedback.js           (right / wrong answer, hint, acknowledgement button)
//   reward-screen.js  -> assets/js/feedback.js           (closing screen: stars and summary)
//   celebrate.js      -> assets/js/feedback.js           (achievement screen)
//   answer-round.css  -> the app's shared stylesheet     (styles of the answer round)
//   reward-screen.css -> the app's shared stylesheet     (styles of the closing screen)
//   celebrate.css     -> the app's shared stylesheet     (styles of the achievement screen)
//   suite-chrome.css  -> the template's suite-base.css and the portal's stylesheet  (header, footer, body,
//                        instruction and progress rows; the script suite-chrome.js is synced by
//                        sync-suite-chrome.js)
//   screen-body.css   -> the template's suite-base.css   (body of a screen)
//   screen-menu.css   -> the app's shared stylesheet     (menu of a screen: cards, levels)
//   carousel.css      -> the app's shared stylesheet     (explanation carousel: card, arrows)
//   suite-skin.css    -> the template's suite-base.css and the portal's stylesheet  (the look of the
//                        shared modules, as variables; see sync-suite-skin.js)
//   recall-card.css   -> the template's shared stylesheet  (recall card: question, reveal, controls)
//
// The whole-file scripts (carousel.js, recall-card.js) are synced by sync-whole-files.js.
//
// Markers: "suite:<name>:begin" ... "suite:<name>:end". Nothing outside the
// markers is touched. A missing block is inserted (JS: before the IIFE's last
// "})();"; CSS: at the end of the file).
//
//   node scripts/suite/sync-suite-blocks.js            # --check (default): report drift, change nothing
//   node scripts/suite/sync-suite-blocks.js --apply    # copy the canonical blocks where they differ
//
// Node only, no dependencies. Exit code 1 when any copy differs (check mode).

'use strict';

const fs = require('fs');
const path = require('path');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const SUITE_DIR = path.join(__dirname);

// Apps whose suite-base.css (the template) already carries the stylesheet blocks below.
// For these apps the block's CSS is NOT copied into the app's own stylesheet: the template
// is the single definition. Keep in step with TARGETS in sync-suite-base.js: an app that
// adopts the template goes in both lists.
const TEMPLATE_OWNS = ['calculia', 'memofun', 'routime', 'teclatlon', 'okeymoney', 'ludia', 'sinonimia'];
const TEMPLATE_BLOCKS = ['suite-skin', 'celebrate', 'answer-round', 'carousel', 'recall-card', 'suite-chrome', 'screen-body'];

// Apps that carry the blocks, with the shared files each one holds.
const APPS = [
  // The shared i18n engine lives in assets/js/i18n.js (not feedback.js): its own entries, so the
  // block lands in that file. Each app keeps only its constants and its strings above the block.
  { app: 'calculia', js: 'assets/js/i18n.js', css: null, only: ['i18n-core'] },
  { app: 'memofun', js: 'assets/js/i18n.js', css: null, only: ['i18n-core'] },
  { app: 'okeymoney', js: 'assets/js/i18n.js', css: null, only: ['i18n-core'] },
  { app: 'routime', js: 'assets/js/i18n.js', css: null, only: ['i18n-core'] },
  { app: 'teclatlon', js: 'assets/js/i18n.js', css: null, only: ['i18n-core'] },
  { app: 'sinonimia', js: 'assets/js/i18n.js', css: null, only: ['i18n-core'] },
  { app: 'ludia', js: 'assets/js/i18n.js', css: null, only: ['i18n-core'] },
  { app: 'apptonomia/doc/templates', js: 'assets/js/i18n.js', css: null, only: ['i18n-core'] },
  { app: 'apptonomia', js: 'assets/js/i18n.js', css: null, only: ['i18n-core'] },
  { app: 'calculia', js: 'assets/js/feedback.js', css: 'assets/css/components.css', only: ['buttons', 'feedback-messages', 'answer-round', 'reward-screen', 'celebrate', 'screen-menu', 'carousel'] },
  { app: 'memofun', js: 'assets/js/feedback.js', css: 'assets/css/components.css', only: ['buttons', 'feedback-messages', 'answer-round', 'reward-screen', 'celebrate', 'screen-menu'] },
  { app: 'okeymoney', js: 'assets/js/feedback.js', css: 'assets/css/components.css', only: ['buttons', 'feedback-messages', 'answer-round', 'reward-screen', 'celebrate', 'screen-menu'] },
  { app: 'routime', js: 'assets/js/feedback.js', css: 'assets/css/components.css', only: ['buttons', 'feedback-messages', 'answer-round', 'reward-screen', 'celebrate', 'screen-menu'] },
  // teclatlon keeps its own success and encouragement: its praise takes the stereo pan and its
  // encouragement a forced sound, so its signature differs from the shared block.
  { app: 'teclatlon', js: 'assets/js/feedback.js', css: 'assets/css/components.css', only: ['buttons', 'answer-round', 'reward-screen', 'celebrate', 'screen-menu'] },
  // sinonimia has no answer round or reward screen: it carries only the achievement
  // screen (celebrate), for the sentence star. Its own i18n, so no other block.
  { app: 'sinonimia', js: 'assets/js/feedback.js', css: 'assets/css/styles.css', only: ['buttons', 'celebrate'] },
  // The scaffold for new apps: its JS carries every block; its stylesheet only the
  // achievement screen (celebrate), the one component a new app starts with.
  { app: 'apptonomia/doc/templates', js: 'assets/js/feedback.js', css: null, only: ['buttons', 'feedback-messages', 'answer-round', 'reward-screen', 'celebrate'] },
  { app: 'apptonomia/doc/templates', js: null, css: 'assets/css/suite-base.css', only: ['suite-skin', 'celebrate', 'answer-round', 'carousel', 'recall-card', 'suite-chrome', 'screen-body'] },
  // The portal has no suite-base.css: it carries the skin and the shared header and footer in its own stylesheet.
  { app: 'apptonomia', js: null, css: 'css/styles.css', only: ['suite-skin', 'suite-chrome'] },
  // The scaffold's shared components, as the apps carry them in components.css: the screen
  // menu and the closing screen's styles. Not in TEMPLATE_BLOCKS: an app keeps its own copy.
  { app: 'apptonomia/doc/templates', js: null, css: 'assets/css/components.css', only: ['screen-menu', 'reward-screen'] }
];

// Canonical block files and the kind of file they are copied into.
const BLOCKS = [
  { name: 'suite-skin', canonical: 'suite-skin.css', kind: 'css' },
  { name: 'i18n-core', canonical: 'i18n-core.js', kind: 'js' },
  { name: 'buttons', canonical: 'buttons.js', kind: 'js' },
  { name: 'feedback-messages', canonical: 'feedback-messages.js', kind: 'js' },
  { name: 'answer-round', canonical: 'answer-round.js', kind: 'js' },
  { name: 'reward-screen', canonical: 'reward-screen.js', kind: 'js' },
  { name: 'celebrate', canonical: 'celebrate.js', kind: 'js' },
  { name: 'answer-round', canonical: 'answer-round.css', kind: 'css' },
  { name: 'reward-screen', canonical: 'reward-screen.css', kind: 'css' },
  { name: 'celebrate', canonical: 'celebrate.css', kind: 'css' },
  { name: 'screen-menu', canonical: 'screen-menu.css', kind: 'css' },
  { name: 'carousel', canonical: 'carousel.css', kind: 'css' },
  { name: 'recall-card', canonical: 'recall-card.css', kind: 'css' },
  { name: 'suite-chrome', canonical: 'suite-chrome.css', kind: 'css' },
  { name: 'screen-body', canonical: 'screen-body.css', kind: 'css' }
];

function beginMarker(name) { return '/* suite:' + name + ':begin'; }
function endMarker(name) { return '/* suite:' + name + ':end */'; }

function canonicalBlock(block) {
  return fs.readFileSync(path.join(SUITE_DIR, block.canonical), 'utf8').replace(/\s+$/, '') + '\n';
}

// { start, end } (end exclusive) of the named block in `text`, or null.
function locate(text, name) {
  const marker = text.indexOf(beginMarker(name));
  if (marker === -1) return null;
  const endAt = text.indexOf(endMarker(name), marker);
  if (endAt === -1) return null;
  const lineStart = text.lastIndexOf('\n', marker) + 1; // the block includes its indentation
  const lineEnd = text.indexOf('\n', endAt);
  return { start: lineStart, end: lineEnd === -1 ? text.length : lineEnd + 1 };
}

// Replaces the block, or inserts it when absent. The block is written with the
// line endings of the file it goes into (the apps keep CRLF).
function place(text, block, lfContent) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const content = lfContent.replace(/\n/g, eol);
  const at = locate(text, block.name);
  if (at) return text.slice(0, at.start) + content + text.slice(at.end);
  if (block.kind === 'css') {
    return text.replace(/\s*$/, '') + '\n\n' + content;
  }
  const closing = text.lastIndexOf('})();');
  if (closing === -1) throw new Error('no closing "})();" to insert "' + block.name + '" before');
  return text.slice(0, closing) + content + '\n' + text.slice(closing);
}

function targetFor(app, block) {
  return block.kind === 'js' ? app.js : app.css;
}

// The blocks one entry of APPS receives.
function blocksFor(app) {
  return BLOCKS.filter((block) => {
    if (!targetFor(app, block)) return false; // this target has no file of that kind
    if (app.only && !app.only.includes(block.name)) return false;
    // The template's suite-base.css owns the achievement-screen styles for every app
    // that adopts it: they are not copied into the app's own stylesheet (one definition).
    return !(block.kind === 'css' && TEMPLATE_BLOCKS.includes(block.name) && TEMPLATE_OWNS.includes(app.app));
  });
}

// --only <app>[,<app>...] limits the run to those targets (e.g. --only apptonomia/doc/templates),
// so the canonical source can reach the template without touching the sibling repos.
function onlyFilter() {
  const at = process.argv.indexOf('--only');
  if (at === -1) return () => true;
  const names = String(process.argv[at + 1] || '').split(',').filter(Boolean);
  return (app) => names.includes(app);
}

function main() {
  const doApply = process.argv.includes('--apply');
  const wanted = onlyFilter();
  let drift = 0;

  for (const app of APPS) {
    if (!wanted(app.app)) continue;
    for (const block of blocksFor(app)) {
      const target = targetFor(app, block);
      const rel = path.join(app.app, target);
      const dest = path.join(SUITE_ROOT, app.app, target);
      const label = `${block.name} (${block.kind})`;
      if (!fs.existsSync(dest)) {
        console.log(`missing  ${rel}  [${label}]`);
        drift += 1;
        continue;
      }
      const expected = canonicalBlock(block);
      const text = fs.readFileSync(dest, 'utf8');
      const at = locate(text, block.name);
      const current = at ? text.slice(at.start, at.end).replace(/\r\n/g, '\n').replace(/\s+$/, '') + '\n' : null;
      if (current === expected) {
        console.log(`ok       ${rel}  [${label}]`);
        continue;
      }
      drift += 1;
      if (doApply) {
        fs.writeFileSync(dest, place(text, block, expected), 'utf8');
        console.log(`${at ? 'updated ' : 'inserted'}  ${rel}  [${label}]`);
      } else {
        console.log(`${at ? 'drift   ' : 'no block'}  ${rel}  [${label}]`);
      }
    }
  }

  // The locks follow the copies: record them after an apply, so no sync leaves one behind.
  if (doApply && require('./suite-lock.js').refreshCopies() > 0) process.exitCode = 1;
  if (!doApply && drift > 0) {
    console.log(`\n${drift} block(s) differ from scripts/suite/. Run with --apply.`);
    process.exitCode = 1;
  }
}

// The exports come first: suite-lock-files.js reads them while main() runs.
module.exports = { APPS, blocksFor, targetFor };

if (require.main === module) main();
