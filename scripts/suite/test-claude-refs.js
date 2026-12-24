// Tests of claude-refs.js: node --test scripts/suite/test-claude-refs.js
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { brokenRefs } = require('./claude-refs.js');

const app = fs.mkdtempSync(path.join(os.tmpdir(), 'claude-refs-'));
fs.mkdirSync(path.join(app, 'doc'));
fs.writeFileSync(path.join(app, 'package.json'), '{"scripts":{"lint":"x","test:ui":"x"}}');
fs.writeFileSync(path.join(app, 'doc', 'a.md'), '# A\n## 2. Two\n### 2.1 Cache and more\n```\n## 9. Not a heading\n```\n');
test.after(() => fs.rmSync(app, { recursive: true, force: true }));

const messages = (text) => brokenRefs(text, app).map((b) => b.message);

test('accepts references that exist', () => {
  assert.deepStrictEqual(messages('[a](doc/a.md) §2 and §2.1, `doc/a.md`, "Cache and more", `npm run test:ui`, `doc/`'), []);
});
test('reports a missing link, npm script, node script and path', () => {
  assert.strictEqual(messages('[b](doc/b.md)').length, 1);
  assert.strictEqual(messages('`npm run nope`').length, 1);
  assert.strictEqual(messages('`node scripts/checks/nope-nope.js`').length, 1);
  assert.deepStrictEqual(messages('modules in `js/`'), ['missing path: js/']);
});
test('reports a missing section number or heading, and ignores code fences', () => {
  assert.deepStrictEqual(messages('`doc/a.md` §2.2'), ['doc/a.md has no section 2.2']);
  assert.deepStrictEqual(messages('`doc/a.md` §2 and §9'), ['doc/a.md has no section 9']);
  assert.deepStrictEqual(messages('[`doc/a.md`](doc/a.md) "Cache contract"'), ['doc/a.md has no heading "Cache contract"']);
});
test('skips wildcards, routes, npm globs and general paths of a fixed block', () => {
  assert.deepStrictEqual(messages('`tools/<slug>/` `x/*.js` `/team/` `npm run test:*`'), []);
  assert.deepStrictEqual(messages('<!-- fixed: x -->\n`scripts/none/`\n<!-- /fixed -->'), []);
});
test('accepts a missing path that the repository ignores', () => {
  spawnSync('git', ['init', '-q'], { cwd: app });
  fs.writeFileSync(path.join(app, '.gitignore'), 'local/\n');
  assert.deepStrictEqual(messages('notes in `local/` and `other/`'), ['missing path: other/']);
});
