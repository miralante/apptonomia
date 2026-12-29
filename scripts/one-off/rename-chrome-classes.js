#!/usr/bin/env node
// scripts/one-off/rename-chrome-classes.js
//
// Renames the shared header/footer class names across every app of the suite.
//
//   node scripts/one-off/rename-chrome-classes.js --names    # inventory of the chrome class names
//   node scripts/one-off/rename-chrome-classes.js            # dry run: what would change
//   node scripts/one-off/rename-chrome-classes.js --apply    # write the files (no git commands)
//
// data-suite-* attributes are not renamed: only class names.

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const REPOS = ['apptonomia', 'calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];
const SELF = 'scripts/one-off/rename-chrome-classes.js';

// Prefixed names are unambiguous: replaced wherever they appear as a whole token.
const MAP = {
  'suite-chrome-name': 'suite-chrome-appname',
  'suite-chrome-activity': 'suite-chrome-title',
  'suite-chrome-instruction': 'suite-chrome-instructions',
  'suite-chrome-instruction-item': 'suite-chrome-instruction-slot',
  'suite-chrome-details': 'suite-chrome-tagline',
  'suite-chrome-emptied': 'suite-chrome-empty',
  'suite-chrome-flow': 'suite-chrome-actions',
  'suite-chrome-flow-away': 'suite-chrome-actions-away',
  'suite-chrome-flow-sized': 'suite-chrome-actions-sized',
};
// `instruction` is also an English word, an i18n key and a variable name, so it is
// replaced only where the code uses it as a class.
const BARE = 'instruction';
const BARE_TO = 'suite-chrome-instruction';

// One pass over the text, so a new name is never renamed again.
const TOKENS = new RegExp(
  '(?<![\\w-])(' + Object.keys(MAP).sort((a, b) => b.length - a.length).join('|') + ')(?![\\w-])', 'g');
const WORD = /(?<![\w-])instruction(?![\w-])/g;
const CSS_SELECTOR = /\.instruction(?![\w-])/g;
// In JS and HTML strings, `x.instruction` is usually an i18n key: a class selector is one that
// starts the string or follows a combinator, a plain tag name or another selector.
const SELECTOR = /(^[.#][\w.#-]*?|(?:^|[\s+~,(]|> )(?:p|div|span|li)?)\.instruction(?![\w-])/g;

function renameBare(text, ext) {
  const swap = (s) => s.replace(WORD, BARE_TO);
  // class="..." in HTML and in markup strings
  text = text.replace(/(\bclass=\\?(["']))([^"'<>]*?)(\\?\2)/g, (m, open, q, list, close) => open + swap(list) + close);
  // classList.add('instruction') and className = '...'
  text = text.replace(/(classList\.\w+\()([^)]*)(\))/g, (m, a, args, z) => a + args.replace(/(['"])instruction\1/g, `$1${BARE_TO}$1`) + z);
  text = text.replace(/(\bclassName\s*[+=!]*=\s*)(['"`])([^'"`]*)\2/g, (m, a, q, v) => a + q + swap(v) + q);
  text = text.replace(/(\bmake\(\s*['"]\w+['"]\s*,\s*)(['"])([^'"]*)\2/g, (m, a, q, v) => a + q + swap(v) + q);
  if (ext === '.css') return text.replace(CSS_SELECTOR, '.' + BARE_TO);
  return text.replace(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g,
    (m, q, body) => q + body.replace(SELECTOR, (x, head) => `${head}.${BARE_TO}`) + q);
}

function files(repo, exts) {
  return execFileSync('git', ['-C', path.join(ROOT, repo), 'ls-files', '-co', '--exclude-standard', '-z'],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    .split('\0')
    .filter((f) => exts.includes(path.extname(f)) && !/(^|\/)(graphify-out[^/]*|vendor|node_modules)\//.test(f))
    .filter((f) => !(repo === 'apptonomia' && f === SELF) && fs.existsSync(path.join(ROOT, repo, f)));
}

const read = (repo, f) => fs.readFileSync(path.join(ROOT, repo, f), 'utf8');

function names() {
  const found = new Map();
  for (const repo of REPOS) {
    for (const f of files(repo, ['.js', '.css', '.html'])) {
      for (const m of read(repo, f).matchAll(/(?<![\w-])suite-chrome-[a-z]+(?:-[a-z]+)*(?![\w-])/g)) {
        const n = found.get(m[0]) || { count: 0, repos: new Set() };
        n.count += 1;
        n.repos.add(repo);
        found.set(m[0], n);
      }
    }
  }
  console.log('name\tuses\trepos\tnew name');
  [...found].sort().forEach(([name, n]) => console.log(`${name}\t${n.count}\t${n.repos.size}\t${MAP[name] || '-'}`));
}

function rename(apply) {
  const canonical = read('apptonomia', 'scripts/suite/suite-chrome.js');
  if (canonical.includes('suite-chrome-instructions')) throw new Error('Already applied: nothing done.');
  const targets = new Set(Object.values(MAP).concat(BARE_TO));
  const clashes = new Set();
  const leftovers = [];
  const changes = [];
  for (const repo of REPOS) {
    for (const f of files(repo, ['.js', '.css', '.html', '.md'])) {
      const before = read(repo, f);
      const ext = path.extname(f);
      for (const t of targets) {
        // `suite-chrome-instruction` is both a current name and a target: not a clash.
        if (!MAP[t] && new RegExp(`(?<![\\w-])${t}(?![\\w-])`).test(before)) clashes.add(`${t} (${repo}/${f})`);
      }
      let after = before.replace(TOKENS, (m) => MAP[m]);
      if (ext !== '.md') after = renameBare(after, ext);
      if (ext === '.js') {
        after.split('\n').forEach((line, i) => {
          if (/(['"])instruction\1|\[class[~^*]?=.?instruction/.test(line)) leftovers.push(`${repo}/${f}:${i + 1}: ${line.trim().slice(0, 100)}`);
        });
      }
      if (process.argv.includes('--show')) {
        const x = before.replace(TOKENS, (m) => MAP[m]).split('\n');
        after.split('\n').forEach((l, i) => { if (l !== x[i]) console.log(`BARE ${repo}/${f}: ${l.trim().slice(0, 130)}`); });
        if (ext === '.js') before.split('\n').forEach((l) => { if (/(['"])instruction\1|\.instruction(?![\w-])/.test(l)) console.log(`SEEN ${l.trim().slice(0, 130)}`); });
      }
      if (after === before) continue;
      const a = before.split('\n');
      const b = after.split('\n');
      changes.push({ repo, f, after, lines: a.filter((l, i) => l !== b[i]).length });
    }
  }
  console.log('repo\tfiles\tlines');
  for (const repo of REPOS) {
    const own = changes.filter((c) => c.repo === repo);
    console.log(`${repo}\t${own.length}\t${own.reduce((s, c) => s + c.lines, 0)}`);
  }
  console.log(`\nName clashes: ${clashes.size}`);
  [...clashes].slice(0, 15).forEach((c) => console.log('  ' + c));
  console.log(`\nQuoted 'instruction' left as is (check by eye): ${leftovers.length}`);
  leftovers.slice(0, 15).forEach((l) => console.log('  ' + l));
  if (!apply) return console.log('\nDry run: no file written.');
  if (clashes.size) throw new Error('Clashes found: nothing written.');
  changes.forEach((c) => fs.writeFileSync(path.join(ROOT, c.repo, c.f), c.after));
  console.log(`\nWritten: ${changes.length} files.`);
}

if (process.argv.includes('--names')) names();
else rename(process.argv.includes('--apply'));
