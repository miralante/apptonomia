#!/usr/bin/env node
// scripts/suite/test-i18n-doc.js — proves that the i18n guide mechanisms work: the replicate tool
// (sync-i18n-doc.js) and the check (check-suite-i18n-doc.js), in the suite layout and as a sibling copy.
//
//   npm run test:i18n-doc            (from apptonomia)
//
// Every test builds its own fixture tree in the OS temp folder: a fake suite with apptonomia (carrying the
// template and the two tools, as in the real layout) and a few siblings. Nothing in the real repos is read
// for writing or changed. Node's built-in test runner, no dependencies.

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const HERE = __dirname;
const BEGIN = '<!-- suite:i18n-doc:begin -->';
const END = '<!-- suite:i18n-doc:end -->';

const SHARED = {
  en: ['This guide is shared.', '', '## 0. Language policy', '', '- Shared rule one.', '', '## Shared validation', '', 'Run the shared checks.'],
  es: ['Esta guía es compartida.', '', '## 0. Política de idiomas', '', '- Regla compartida uno.', '', '## Validación compartida', '', 'Ejecuta las comprobaciones compartidas.'],
};

function guideText(lang, title, project) {
  return `# Internationalisation — ${title}\n\n> language link\n\n${BEGIN}\n${SHARED[lang].join('\n')}\n${END}\n\n## Project specifics\n\n${project}\n`;
}

function templateText(lang) {
  return `# Internationalisation — {{APP_NAME}}\n\n${BEGIN}\n${SHARED[lang].join('\n')}\n${END}\n\n## Project specifics\n\n- {{APP_NAME}}\n`;
}

function write(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text, 'utf8');
}

// A fake suite: apptonomia (the template and the tools) plus calculia, ludia and sinonimia.
function makeSuite() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'i18n-doc-'));
  const apt = path.join(root, 'apptonomia');
  const suiteDir = path.join(apt, 'scripts', 'suite');
  fs.mkdirSync(suiteDir, { recursive: true });
  for (const f of ['sync-i18n-doc.js', 'check-suite-i18n-doc.js', 'lint-suite-sync.js']) {
    fs.copyFileSync(path.join(HERE, f), path.join(suiteDir, f));
  }
  for (const lang of ['en', 'es']) {
    write(path.join(apt, 'doc', 'templates', 'doc', lang, 'i18n.md'), templateText(lang));
    write(path.join(apt, 'doc', lang, 'i18n.md'), guideText(lang, 'Apptonomia', `apptonomia ${lang} project text`));
    for (const app of ['calculia', 'ludia', 'sinonimia']) {
      write(path.join(root, app, 'doc', lang, 'i18n.md'), guideText(lang, app, `${app} ${lang} project text`));
    }
  }
  return {
    root,
    apt,
    suiteDir,
    file: (app, lang) => (app === 'apptonomia'
      ? path.join(apt, 'doc', lang, 'i18n.md')
      : path.join(root, app, 'doc', lang, 'i18n.md')),
  };
}

function run(suite, script, args = []) {
  const res = spawnSync(process.execPath, [path.join(suite.suiteDir, script), ...args], { encoding: 'utf8' });
  return { status: res.status, out: `${res.stdout || ''}${res.stderr || ''}` };
}

function read(file) {
  return fs.readFileSync(file, 'utf8');
}

test('the check passes when every guide carries the template block and is locked', () => {
  const s = makeSuite();
  assert.equal(run(s, 'check-suite-i18n-doc.js', ['--lock']).status, 0);
  const check = run(s, 'check-suite-i18n-doc.js');
  assert.equal(check.status, 0, check.out);
  assert.match(check.out, /OK: i18n guides/);
  assert.equal(run(s, 'sync-i18n-doc.js').status, 0);
});

test('an edit to the shared block is reported, and --apply restores it and keeps the project text', () => {
  const s = makeSuite();
  run(s, 'check-suite-i18n-doc.js', ['--lock']);
  const file = s.file('calculia', 'en');
  write(file, read(file).replace('- Shared rule one.', '- Shared rule EDITED.'));

  const check = run(s, 'sync-i18n-doc.js');
  assert.equal(check.status, 1);
  assert.match(check.out, /drift\s+calculia\/doc\/en\/i18n\.md/);

  const applied = run(s, 'sync-i18n-doc.js', ['--apply']);
  assert.equal(applied.status, 0, applied.out);
  assert.match(applied.out, /updated\s+calculia\/doc\/en\/i18n\.md/);
  const after = read(file);
  assert.match(after, /- Shared rule one\./);
  assert.doesNotMatch(after, /EDITED/);
  assert.match(after, /calculia en project text/);

  assert.equal(run(s, 'sync-i18n-doc.js').status, 0);
  // The restore is byte-for-byte the guide that was locked, so the lock still holds.
  const restored = run(s, 'check-suite-i18n-doc.js');
  assert.equal(restored.status, 0, restored.out);
});

test('an edit to the shared block is caught by the check even when the lock is current', () => {
  const s = makeSuite();
  run(s, 'check-suite-i18n-doc.js', ['--lock']);
  const file = s.file('calculia', 'en');
  write(file, read(file).replace('- Shared rule one.', '- Shared rule EDITED.'));
  run(s, 'check-suite-i18n-doc.js', ['--lock', '--only', 'calculia']); // someone records the hand edit
  const check = run(s, 'check-suite-i18n-doc.js');
  assert.equal(check.status, 1);
  assert.match(check.out, /calculia\/doc\/en\/i18n\.md: the shared block differs from the suite template/);
});

test('a project edit outside the markers is not a shared drift, only a lock change to record', () => {
  const s = makeSuite();
  run(s, 'check-suite-i18n-doc.js', ['--lock']);
  const file = s.file('ludia', 'es');
  write(file, read(file).replace('ludia es project text', 'ludia es project text, amended'));

  assert.equal(run(s, 'sync-i18n-doc.js').status, 0);
  const check = run(s, 'check-suite-i18n-doc.js');
  assert.equal(check.status, 1);
  assert.doesNotMatch(check.out, /shared block differs/);
  assert.match(check.out, /ludia\/doc\/es\/i18n\.md: modified since the lock/);

  assert.equal(run(s, 'check-suite-i18n-doc.js', ['--lock', '--only', 'ludia']).status, 0);
  assert.equal(run(s, 'check-suite-i18n-doc.js').status, 0);
  assert.match(read(file), /amended/);
});

test('--apply is idempotent: a second run writes nothing', () => {
  const s = makeSuite();
  const file = s.file('calculia', 'en');
  write(file, read(file).replace('- Shared rule one.', '- Shared rule EDITED.'));
  assert.equal(run(s, 'sync-i18n-doc.js', ['--apply']).status, 0);
  const once = read(file);
  const second = run(s, 'sync-i18n-doc.js', ['--apply']);
  assert.equal(second.status, 0);
  assert.doesNotMatch(second.out, /updated/);
  assert.equal(read(file), once);
});

test('an unmarked guide is reported and --apply never rewrites it', () => {
  const s = makeSuite();
  const file = s.file('calculia', 'en');
  write(file, '# Old guide\n\nNo markers here.\n');
  const before = read(file);

  const check = run(s, 'sync-i18n-doc.js');
  assert.equal(check.status, 1);
  assert.match(check.out, /unmarked\s+calculia\/doc\/en\/i18n\.md/);

  const applied = run(s, 'sync-i18n-doc.js', ['--apply']);
  assert.equal(applied.status, 1);
  assert.equal(read(file), before);

  const lock = run(s, 'check-suite-i18n-doc.js');
  assert.equal(lock.status, 1);
  assert.match(lock.out, /calculia\/doc\/en\/i18n\.md: no shared block markers/);
});

test('broken markers (a begin without an end) are reported and never rewritten', () => {
  const s = makeSuite();
  const file = s.file('ludia', 'en');
  write(file, `# Guide\n\n${BEGIN}\n- half a block\n`);
  const before = read(file);

  const check = run(s, 'sync-i18n-doc.js');
  assert.equal(check.status, 1);
  assert.match(check.out, /malformed\s+ludia\/doc\/en\/i18n\.md/);
  assert.equal(run(s, 'sync-i18n-doc.js', ['--apply']).status, 1);
  assert.equal(read(file), before);
});

test('CRLF guides compare by text, and --apply keeps their line endings', () => {
  const s = makeSuite();
  const file = s.file('calculia', 'en');
  write(file, guideText('en', 'calculia', 'calculia en project text').replace(/\n/g, '\r\n'));
  assert.equal(run(s, 'sync-i18n-doc.js').status, 0, 'an identical block with CRLF endings is not drift');

  write(file, read(file).replace('- Shared rule one.', '- Shared rule EDITED.'));
  assert.equal(run(s, 'sync-i18n-doc.js').status, 1);
  assert.equal(run(s, 'sync-i18n-doc.js', ['--apply']).status, 0);
  const after = read(file);
  assert.match(after, /- Shared rule one\./);
  assert.ok(after.split('\n').slice(0, -1).every((line) => line.endsWith('\r')), 'every line keeps its CR');
});

test('sinonimia is held: drift is reported and --apply never writes it', () => {
  const s = makeSuite();
  const file = s.file('sinonimia', 'en');
  write(file, read(file).replace('- Shared rule one.', '- Shared rule EDITED.'));

  const applied = run(s, 'sync-i18n-doc.js', ['--apply']);
  assert.equal(applied.status, 1);
  assert.match(applied.out, /held\s+sinonimia\/doc\/en\/i18n\.md/);
  assert.match(read(file), /EDITED/);
});

test('--only limits both the sync and the lock to the named apps', () => {
  const s = makeSuite();
  for (const app of ['calculia', 'ludia']) {
    const file = s.file(app, 'en');
    write(file, read(file).replace('- Shared rule one.', '- Shared rule EDITED.'));
  }
  assert.equal(run(s, 'sync-i18n-doc.js', ['--apply', '--only', 'ludia']).status, 0);
  assert.doesNotMatch(read(s.file('ludia', 'en')), /EDITED/);
  assert.match(read(s.file('calculia', 'en')), /EDITED/);
  assert.equal(run(s, 'sync-i18n-doc.js', ['--only', 'calculia']).status, 1);

  run(s, 'check-suite-i18n-doc.js', ['--lock', '--only', 'ludia']);
  assert.ok(fs.existsSync(path.join(s.root, 'ludia', 'scripts', 'checks', 'i18n-doc.lock.json')));
  assert.ok(!fs.existsSync(path.join(s.root, 'sinonimia', 'scripts', 'checks', 'i18n-doc.lock.json')),
    'a lock run limited to ludia must not write sinonimia');
});

test('the shared paragraph is read without the end marker, so an unmarked guide is reported only for its markers', () => {
  const s = makeSuite();
  // Same text as the template, but without markers: only the marker rule may fail, not the paragraph rule.
  write(s.file('ludia', 'en'), `# Guide\n\n${SHARED.en.join('\n')}\n\n## Project specifics\n\nnone\n`);
  run(s, 'check-suite-i18n-doc.js', ['--lock', '--only', 'ludia']);
  const check = run(s, 'check-suite-i18n-doc.js');
  assert.equal(check.status, 1);
  assert.match(check.out, /ludia\/doc\/en\/i18n\.md: no shared block markers/);
  assert.doesNotMatch(check.out, /shared validation paragraph differs/);
});

test('a template without a usable shared block stops both tools with an error', () => {
  const s = makeSuite();
  fs.rmSync(path.join(s.apt, 'doc', 'templates', 'doc', 'en', 'i18n.md'));
  const sync = run(s, 'sync-i18n-doc.js');
  assert.equal(sync.status, 1);
  assert.match(sync.out, /canon missing/);
  const check = run(s, 'check-suite-i18n-doc.js');
  assert.equal(check.status, 1);
  assert.match(check.out, /no usable shared block/);
});

test('a sibling copy of the check compares its guide with the template block', () => {
  const s = makeSuite();
  const sibCheck = path.join(s.root, 'calculia', 'scripts', 'checks', 'check-suite-i18n-doc.js');
  write(sibCheck, read(path.join(s.suiteDir, 'check-suite-i18n-doc.js')));
  const sib = (args) => spawnSync(process.execPath, [sibCheck, ...args], { encoding: 'utf8' });

  assert.equal(sib(['--lock']).status, 0);
  const ok = sib([]);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);

  const file = s.file('calculia', 'en');
  write(file, read(file).replace('- Shared rule one.', '- Shared rule EDITED.'));
  assert.equal(sib(['--lock']).status, 0);
  const edited = sib([]);
  assert.equal(edited.status, 1);
  assert.match(edited.stderr, /calculia\/doc\/en\/i18n\.md: the shared block differs from the suite template/);
});
