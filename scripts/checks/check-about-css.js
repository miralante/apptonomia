#!/usr/bin/env node
/* ============================================================
   check-about-css.js — the information pages (about/ and legal/) of the suite share one
   stylesheet, about/styles.css, so they must use its class names. A page with another name
   loses its style without any error.

   For every app and the template it checks that:
     - about/ and legal/ load about/styles.css, and their wrapper has the class "about";
     - they use no old class name (LEGACY) and no data-hue;
     - there is no legal/styles.css.
   The stylesheet itself is copied and compared by scripts/suite/sync-whole-files.js.

   Usage: node scripts/checks/check-about-css.js        (npm run lint:suite runs it)
   Exit code 1 when a page fails. Node only, no dependencies.
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const SUITE = path.resolve(__dirname, '..', '..', '..');
const APPS = ['apptonomia', 'apptonomia/doc/templates', 'calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];

// Old name -> the name in about/styles.css (null: no longer used).
const LEGACY = {
  'cabecera-about': null, 'cabecera-about-app': null, 'about-app': null, entradilla: null, lema: null, pila: 'stack',
  'aviso-ruta': 'route-notice',
  'notice-route': 'route-notice',
  'indice': 'index',
  'pasos': 'steps',
  'lista': 'list',
  'principios-grid': 'principles-grid',
  'principio': 'principle',
  'area-cifra': 'area-figure',
  'area-count': 'area-figure',
  'nota-cifras': 'figures-note',
  'note-figures': 'figures-note',
  'note-counts': 'figures-note',
  'pie-about': 'footer-about',
  'page-footer': 'footer-about',
  'volver-portada': 'back-to-cover',
  'back-home': 'back-to-cover',
  'back-to-home': 'back-to-cover',
};

function problemsOf(html, folder) {
  const out = [];
  const sheet = folder === 'about' ? 'styles.css' : '../about/styles.css';
  if (!html.includes(`<link rel="stylesheet" href="${sheet}">`)) out.push(`does not load ${sheet}`);
  const lists = [...html.matchAll(/class="([^"]*)"/g)].map((m) => m[1].split(/\s+/));
  if (!lists.some((list) => list.includes('about'))) out.push('no element has the class "about", the scope of the stylesheet');
  for (const name of new Set(lists.flat())) {
    if (Object.hasOwn(LEGACY, name)) out.push(`class "${name}"${LEGACY[name] ? `: use "${LEGACY[name]}"` : ' is no longer used'}`);
  }
  if (/data-hue=/.test(html)) out.push('uses data-hue (use style="--accent: …")');
  return out;
}

function main() {
  let problems = 0;
  for (const app of APPS) {
    for (const folder of ['about', 'legal']) {
      const file = path.join(SUITE, app, folder, 'index.html');
      const found = fs.existsSync(file) ? problemsOf(fs.readFileSync(file, 'utf8'), folder) : ['is missing'];
      for (const why of found) console.log(`✗ ${app}/${folder}/index.html: ${why}`);
      problems += found.length;
    }
    if (fs.existsSync(path.join(SUITE, app, 'legal', 'styles.css'))) {
      problems += 1;
      console.log(`✗ ${app}/legal/styles.css: remove it, legal/ loads about/styles.css`);
    }
  }
  if (problems === 0) console.log('✓ about/ and legal/ use the shared stylesheet and its class names');
  process.exitCode = problems === 0 ? 0 : 1;
}

main();
