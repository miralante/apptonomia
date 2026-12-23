#!/usr/bin/env node
// scripts/suite/test-suite-lock.js — proves the file lock works: it detects every kind of change, puts the
// original content back, never loses the replaced content, and never records an edited copy.
//
//   npm run test:lock      (from apptonomia)
//
// Each test builds a small suite in the OS temp folder: apptonomia (with the real suite-lock.js and a short
// list of files instead of suite-lock-files.js) and one app, both git repositories. Nothing in the real
// repositories is written. Node's built-in test runner, no dependencies.

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const LOCK = 'scripts/checks/suite.lock.json';
const SHARED = '// shared v1\n';
const block = (n) => `/* suite:core:begin */\nvar core = ${n};\n/* suite:core:end */\n`;
const page = (n, own = 1) => `var own = ${own};\n${block(n)}var after = 1;\n`;

// The list the fixture locks: a whole copy, a marked block, a rendering and a reviewed document.
const FILES_STUB = `
const fs = require('fs'), path = require('path');
const { partOf } = require('./suite-lock.js');
const ROOT = path.resolve(__dirname, '..', '..');
const copy = (from, block = null) => ({ type: 'copy', from, original: () => {
  const file = path.join(ROOT, from);
  return fs.existsSync(file) ? partOf(fs.readFileSync(file), block) : null;
} });
module.exports = {
  APPS: ['apptonomia', 'calculia'],
  definitionsFor: (app) => (app === 'apptonomia'
    ? { 'scripts/suite/shared.js': { type: 'reviewed' }, 'scripts/suite/core.js': { type: 'reviewed' } }
    : {
      'assets/shared.js': copy('scripts/suite/shared.js'),
      'assets/page.js#core': copy('scripts/suite/core.js', 'core'),
      'SECURITY.md': { type: 'rendered', original: () => Buffer.from('# Security of calculia\\n') },
      'README.md': { type: 'reviewed' },
    }),
};
`;

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}
const read = (file) => fs.readFileSync(file, 'utf8');

function git(root, ...args) {
  const res = spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', '-c', 'core.autocrlf=false',
    '-c', 'core.hooksPath=none', '-c', 'commit.gpgsign=false', ...args], { cwd: root, encoding: 'utf8' });
  assert.equal(res.status, 0, res.stderr);
}

function makeSuite(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'suite-lock-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const canon = path.join(root, 'apptonomia');
  const app = path.join(root, 'calculia');
  const tool = read(path.join(__dirname, 'suite-lock.js'));
  write(path.join(canon, 'scripts/suite/suite-lock.js'), tool);
  write(path.join(canon, 'scripts/suite/suite-lock-files.js'), FILES_STUB);
  write(path.join(canon, 'scripts/suite/shared.js'), SHARED);
  write(path.join(canon, 'scripts/suite/core.js'), block(1));
  write(path.join(app, 'scripts/checks/suite-lock.js'), tool);
  write(path.join(app, 'assets/shared.js'), SHARED);
  write(path.join(app, 'assets/page.js'), page(1));
  write(path.join(app, 'SECURITY.md'), '# Security of calculia\n');
  write(path.join(app, 'README.md'), '# Calculia\n\nReviewed.\n');
  for (const dir of [canon, app]) git(dir, 'init', '-q');

  const exec = (script, args, env = {}) => {
    const base = { ...process.env };
    delete base.SUITE_CANON_DIR;
    const res = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8', env: { ...base, ...env } });
    return { status: res.status, out: `${res.stdout}${res.stderr}` };
  };
  const suite = (...args) => exec(path.join(canon, 'scripts/suite/suite-lock.js'), args);
  const locked = suite('--lock', '--only', 'apptonomia,calculia');
  assert.equal(locked.status, 0, locked.out);
  return {
    root,
    canon,
    app,
    suite,
    inApp: (...args) => exec(path.join(app, 'scripts/checks/suite-lock.js'), args),
    commit: (dir) => { git(dir, 'add', '-A'); git(dir, 'commit', '-q', '-m', 'state'); },
    file: (rel) => path.join(app, rel),
    entries: () => JSON.parse(read(path.join(app, LOCK))).files,
  };
}

test('one record holds copies, blocks, renderings and reviewed files, and the check passes', (t) => {
  const s = makeSuite(t);
  assert.deepEqual(Object.entries(s.entries()).map(([key, e]) => [key, e.type]), [
    ['README.md', 'reviewed'], ['SECURITY.md', 'rendered'], ['assets/page.js#core', 'copy'], ['assets/shared.js', 'copy'],
  ]);
  for (const res of [s.suite(), s.inApp()]) assert.equal(res.status, 0, res.out);
});

test('an edit of any kind of file is detected and restored', (t) => {
  const s = makeSuite(t);
  s.commit(s.app);
  write(s.file('assets/shared.js'), '// drift\n');
  write(s.file('assets/page.js'), page(99, 2));
  write(s.file('SECURITY.md'), 'drift\n');
  write(s.file('README.md'), 'drift\n');
  const found = s.suite();
  assert.equal(found.status, 1);
  assert.equal(found.out.match(/^edited /gm).length, 4, found.out);

  const res = s.suite('--restore');
  assert.equal(res.status, 0, res.out);
  assert.equal(read(s.file('assets/shared.js')), SHARED);
  assert.equal(read(s.file('assets/page.js')), page(1, 2), 'the text outside the block belongs to the app and is kept');
  assert.equal(read(s.file('SECURITY.md')), '# Security of calculia\n');
  assert.equal(read(s.file('README.md')), '# Calculia\n\nReviewed.\n');
  assert.equal(s.suite().status, 0);
});

test('a deleted file is restored', (t) => {
  const s = makeSuite(t);
  s.commit(s.app);
  fs.rmSync(s.file('README.md'));
  assert.match(s.suite().out, /^missing +calculia\/README\.md/m);
  assert.equal(s.suite('--restore').status, 0);
  assert.equal(read(s.file('README.md')), '# Calculia\n\nReviewed.\n');
});

test('reviewed content that was never committed can be restored', (t) => {
  const s = makeSuite(t);
  write(s.file('README.md'), 'drift\n');
  const res = s.suite('--restore');
  assert.equal(res.status, 0, res.out);
  assert.equal(read(s.file('README.md')), '# Calculia\n\nReviewed.\n');
});

test('an app alone, without apptonomia, detects and restores from its own git history, even after the drift is committed', (t) => {
  const s = makeSuite(t);
  s.commit(s.app);
  fs.renameSync(s.canon, path.join(s.root, 'elsewhere'));
  write(s.file('assets/shared.js'), '// drift\n');
  write(s.file('assets/page.js'), page(99, 2));
  s.commit(s.app);
  const found = s.inApp();
  assert.equal(found.status, 1);
  assert.match(found.out, /not reachable/);
  const res = s.inApp('--restore');
  assert.equal(res.status, 0, res.out);
  assert.equal(read(s.file('assets/shared.js')), SHARED);
  assert.equal(read(s.file('assets/page.js')), page(1, 2));
});

test('an edited original in apptonomia is detected and restored too', (t) => {
  const s = makeSuite(t);
  s.commit(s.canon);
  write(path.join(s.canon, 'scripts/suite/shared.js'), '// drift\n');
  const found = s.suite();
  assert.match(found.out, /^edited +apptonomia\/scripts\/suite\/shared\.js/m);
  assert.match(found.out, /^unsynced +calculia\/assets\/shared\.js/m);
  assert.equal(s.suite('--restore', '--only', 'apptonomia').status, 0);
  assert.equal(s.suite().status, 0);
});

test('the replaced content is saved before restoring', (t) => {
  const s = makeSuite(t);
  write(s.file('README.md'), 'work of another session\n');
  s.suite('--restore');
  const base = path.join(s.app, '.git', 'suite-lock-backup');
  const [stamp] = fs.readdirSync(base);
  assert.equal(read(path.join(base, stamp, 'README.md')), 'work of another session\n');
});

test('--file restores only that file', (t) => {
  const s = makeSuite(t);
  write(s.file('README.md'), 'drift\n');
  write(s.file('SECURITY.md'), 'drift\n');
  assert.equal(s.suite('--restore', '--only', 'calculia', '--file', 'SECURITY.md').status, 0);
  assert.equal(read(s.file('README.md')), 'drift\n');
  assert.equal(read(s.file('SECURITY.md')), '# Security of calculia\n');
});

test('an intended change of a reviewed file is recorded with --lock, and named', (t) => {
  const s = makeSuite(t);
  write(s.file('README.md'), '# Calculia v2\n');
  const res = s.suite('--lock', '--only', 'calculia');
  assert.equal(res.status, 0, res.out);
  assert.match(res.out, /^changed +calculia\/README\.md/m);
  assert.equal(s.suite().status, 0);
});

test('--lock refuses an edited copy or rendering and writes nothing', (t) => {
  const s = makeSuite(t);
  const before = read(s.file(LOCK));
  for (const rel of ['assets/shared.js', 'SECURITY.md']) {
    const original = read(s.file(rel));
    write(s.file(rel), 'drift\n');
    const res = s.suite('--lock', '--only', 'calculia');
    assert.equal(res.status, 1, res.out);
    assert.match(res.out, new RegExp(`calculia/${rel.replace(/\./g, '\\.')}: differs from its original`));
    write(s.file(rel), original);
  }
  assert.equal(read(s.file(LOCK)), before);
});

test('--lock must name the apps, and does not run from an app', (t) => {
  const s = makeSuite(t);
  assert.match(s.suite('--lock').out, /--lock needs --only/);
  assert.match(s.inApp('--lock').out, /--lock runs from apptonomia/);
  assert.equal(s.suite('--only', 'nope').status, 1);
  assert.equal(s.suite('--file', 'nope.js').status, 1);
  assert.equal(s.suite('--resotre').status, 1);
});

test('after a sync only the copies are recorded: a drifted document stays reported', (t) => {
  const s = makeSuite(t);
  write(path.join(s.canon, 'scripts/suite/shared.js'), '// shared v2\n');
  write(s.file('assets/shared.js'), '// shared v2\n');
  write(s.file('README.md'), 'drift\n');
  assert.match(s.suite().out, /^stale +calculia\/assets\/shared\.js/m);
  const code = `process.exitCode = require(${JSON.stringify(path.join(s.canon, 'scripts/suite/suite-lock.js'))}).refreshCopies()`;
  assert.equal(spawnSync(process.execPath, ['-e', code]).status, 0);
  const { out } = s.suite('--only', 'calculia');
  assert.doesNotMatch(out, /shared\.js/);
  assert.match(out, /^edited +calculia\/README\.md/m);
});

test('line endings alone are not a change, and a restored block keeps those of its file', (t) => {
  const s = makeSuite(t);
  write(s.file('README.md'), '# Calculia\r\n\r\nReviewed.\r\n');
  write(s.file('assets/page.js'), page(1).replace(/\n/g, '\r\n'));
  assert.equal(s.suite().status, 0);
  write(s.file('assets/page.js'), page(99).replace(/\n/g, '\r\n'));
  assert.equal(s.suite('--restore').status, 0);
  assert.equal(read(s.file('assets/page.js')), page(1).replace(/\n/g, '\r\n'));
});

test('a missing record, a missing entry and an unknown entry all fail', (t) => {
  const s = makeSuite(t);
  const lock = JSON.parse(read(s.file(LOCK)));
  const { 'README.md': readme, ...rest } = lock.files;
  write(s.file(LOCK), JSON.stringify({ files: { ...rest, 'extra.js': readme, '../outside.js': readme } }));
  const { status, out } = s.suite('--only', 'calculia');
  assert.equal(status, 1);
  assert.match(out, /^unlocked +calculia\/README\.md/m);
  assert.match(out, /^unknown +calculia\/extra\.js/m);
  assert.match(out, /^unknown +calculia\/\.\.\/outside\.js/m);
  fs.rmSync(s.file(LOCK));
  for (const res of [s.suite('--only', 'calculia'), s.inApp()]) assert.equal(res.status, 1, res.out);
});

test('content that cannot be found is reported and the file is left as it is', (t) => {
  const s = makeSuite(t);
  const lock = JSON.parse(read(s.file(LOCK)));
  lock.files['README.md'].id = '0'.repeat(40);
  write(s.file(LOCK), JSON.stringify(lock));
  const res = s.suite('--restore', '--only', 'calculia');
  assert.equal(res.status, 1);
  assert.match(res.out, /^failed +calculia\/README\.md/m);
  assert.equal(read(s.file('README.md')), '# Calculia\n\nReviewed.\n');
});

test('the real list locks the shared code, the documents and the originals of apptonomia', () => {
  const { definitionsFor } = require('./suite-lock-files.js');
  const files = definitionsFor('apptonomia', path.resolve(__dirname, '..', '..'));
  for (const key of ['assets/js/i18n.js#i18n-core', 'assets/js/locale-picker.js', 'assets/js/prepaint.js', 'scripts/checks/suite-branding.js', 'CLAUDE.md', 'CI-CD.md',
    'doc/es/i18n.md', '404.html', 'SECURITY.md', 'scripts/suite/i18n-core.js', 'scripts/suite/suite-lock.js', 'doc/templates/CLAUDE.md']) {
    assert.ok(files[key], `${key} is locked`);
  }
});
