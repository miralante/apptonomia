// claude-refs.js — finds what a CLAUDE.md cites and does not exist. Used by claude-sections.js --check.
//
// The template comparison only proves that the shared text is the same everywhere. This proves that what the
// text points to is real:
//   - links to files and folders;
//   - npm scripts ("npm run x") and node scripts ("node scripts/...");
//   - paths in backticks (outside the fixed blocks, which describe the standard folders in general);
//   - sections of a document: `file.md` §4.2, or `file.md`, "Heading text".
//
// Not checked: paths with a wildcard or a placeholder (*, <...>), URL routes (/team/), generated graphify
// folders, files of another app whose folder is not on disk (CI has only the app and apptonomia), and paths
// that the repository ignores: they are local on purpose, so a clean checkout does not have them.
//
// Node only, no dependencies.

'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const CANON_ROOT = path.resolve(__dirname, '..', '..'); // apptonomia
const APPS = ['apptonomia', 'calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];

// Absolute path of a cited file, or null when it belongs to an app that is not on disk.
function locate(appDir, cited) {
  const rel = cited.replace(/^\.\.\//, '');
  const top = rel.split('/')[0];
  if (!APPS.includes(top) || (cited === rel && fs.existsSync(path.join(appDir, top)))) return path.join(appDir, cited);
  const root = top === 'apptonomia' ? CANON_ROOT : path.resolve(appDir, '..', top);
  return fs.existsSync(root) ? path.join(root, rel.slice(top.length + 1)) : null;
}

// Does the .gitignore of the app cover this path? Without git the answer is no.
const isIgnored = (appDir, cited) => spawnSync('git', ['check-ignore', '-q', '--', cited], { cwd: appDir }).status === 0;

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function headingsOf(file) {
  let fence = false;
  return fs.readFileSync(file, 'utf8').split(/\r?\n/).filter((line) => {
    if (/^\s*```/.test(line)) fence = !fence;
    return !fence && /^#{1,6} /.test(line);
  });
}

// Returns [{ line, message }], one per broken reference.
function brokenRefs(text, appDir) {
  const broken = [];
  const pkgFile = path.join(appDir, 'package.json');
  const scripts = fs.existsSync(pkgFile) ? JSON.parse(fs.readFileSync(pkgFile, 'utf8')).scripts || {} : {};
  let fixed = false;

  text.split(/\r?\n/).forEach((line, i) => {
    if (/^<!--\s*fixed:/.test(line)) fixed = true;
    if (/^<!--\s*\/fixed/.test(line)) fixed = false;
    const add = (message) => broken.push({ line: i + 1, message });
    const exists = (cited) => {
      const file = locate(appDir, cited);
      return file === null || fs.existsSync(file) || isIgnored(appDir, cited);
    };

    for (const [, target] of line.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      if (!/^[a-z]+:/i.test(target) && !exists(target)) add(`link to a missing file: ${target}`);
    }
    for (const [, name] of line.matchAll(/npm run ([\w-]+(?::[\w-]+)*)(?![\w:*-])/g)) {
      if (!scripts[name]) add(`npm script not in package.json: ${name}`);
    }
    for (const [, script] of line.matchAll(/node ((?:apptonomia\/)?scripts\/[\w./-]+\.m?js)/g)) {
      // A shared rule may name a script that runs from apptonomia.
      if (!exists(script) && !fs.existsSync(path.join(CANON_ROOT, script))) add(`missing script: ${script}`);
    }
    if (!fixed) {
      for (const [, cited] of line.matchAll(/`([\w.@-]+(?:\/[\w.@-]+)*\/?)`/g)) {
        if (!cited.includes('/') || cited.startsWith('graphify-out')) continue;
        if (!exists(cited)) add(`missing path: ${cited}`);
      }
    }

    // `file.md` or [`file.md`](file.md), followed by §n (one or several) or by a quoted heading.
    const doc = /(?:\]\(([\w./-]+\.md)\)|`([\w./-]+\.md)`),? (?:((?:§[\d.]*\d(?:[–-][\d.]*\d)?(?:, | and )?)+)|"([^"]+)")/g;
    for (const [, linked, ticked, sections, title] of line.matchAll(doc)) {
      const cited = linked || ticked;
      const file = locate(appDir, cited);
      if (file === null || !fs.existsSync(file)) continue;
      const headings = headingsOf(file);
      for (const [, number] of (sections || '').matchAll(/§([\d.]*\d)/g)) {
        if (!headings.some((h) => new RegExp(`^#+ §?${escapeRe(number)}(?![\\d]|\\.\\d)`).test(h))) add(`${cited} has no section ${number}`);
      }
      if (title && !headings.some((h) => h.toLowerCase().includes(title.toLowerCase()))) add(`${cited} has no heading "${title}"`);
    }
  });
  return broken;
}

module.exports = { brokenRefs };
