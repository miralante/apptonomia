// Tests of the shared document blocks: how sync-doc-blocks.js splits a document, and that suite-lock.js
// finds the same block in Markdown. Run: npm run test:doc-blocks
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { DOCS, splitDoc } = require('./sync-doc-blocks.js');
const { partOf } = require('./suite-lock.js');

const ROOT = path.resolve(__dirname, '..', '..');
const doc = (body) => `# Title\n\nown text\n\n<!-- suite:spec:begin -->\n${body}\n<!-- suite:spec:end -->\n\nmore own text\n`;

// A small suite on disk: the real script, templates with "canon" as the block, and one app.
function suite(appText) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'doc-blocks-'));
  const write = (rel, text) => {
    fs.mkdirSync(path.dirname(path.join(base, rel)), { recursive: true });
    fs.writeFileSync(path.join(base, rel), text);
  };
  write('apptonomia/scripts/suite/sync-doc-blocks.js', fs.readFileSync(path.join(__dirname, 'sync-doc-blocks.js'), 'utf8'));
  for (const d of DOCS) {
    const named = (text) => text.replace(/suite:spec:/g, `suite:${d.name}:`);
    write(`apptonomia/${d.original}`, named(doc('canon')));
    write(`calculia/${d.file}`, named(appText));
  }
  const run = (...args) => spawnSync(process.execPath, [path.join(base, 'apptonomia/scripts/suite/sync-doc-blocks.js'), '--only', 'calculia', ...args], { encoding: 'utf8' });
  return { base, run, read: (rel) => fs.readFileSync(path.join(base, rel), 'utf8') };
}

test('splitDoc tells a good block from a missing or a broken one', () => {
  assert.equal(splitDoc(doc('x'), 'spec').state, 'ok');
  assert.equal(splitDoc('# Title\n', 'spec').state, 'unmarked');
  assert.equal(splitDoc('<!-- suite:spec:begin -->\n', 'spec').state, 'malformed');
});

test('the lock protects exactly the block, and an edit outside it does not count', () => {
  const at = (text) => String(partOf(Buffer.from(text), 'spec'));
  assert.equal(at(doc('x')).trim(), splitDoc(doc('x'), 'spec').block);
  assert.equal(at(doc('x')), at(doc('x').replace('own text', 'other text')));
  assert.notEqual(at(doc('x')), at(doc('y')));
  assert.equal(partOf(Buffer.from('# Title\n'), 'spec'), null);
});

test('check reports a hand edit and changes nothing; apply repairs only the block and keeps CRLF', (t) => {
  const s = suite(doc('edited').replace(/\n/g, '\r\n'));
  t.after(() => fs.rmSync(s.base, { recursive: true, force: true }));
  assert.equal(s.run().status, 1);
  assert.match(s.read('calculia/doc/es/spec.md'), /edited/);
  assert.equal(s.run('--apply').status, 0);
  assert.equal(s.read('calculia/doc/es/spec.md'), doc('canon').replace(/\n/g, '\r\n'));
  assert.equal(s.run().status, 0);
});

test('a document without markers is reported and never rewritten', (t) => {
  const s = suite('# No markers\n');
  t.after(() => fs.rmSync(s.base, { recursive: true, force: true }));
  assert.equal(s.run('--apply').status, 1);
  assert.equal(s.read('calculia/doc/es/spec.md'), '# No markers\n');
});

test('every real original has a usable block', () => {
  for (const d of DOCS) assert.equal(splitDoc(fs.readFileSync(path.join(ROOT, d.original), 'utf8'), d.name).state, 'ok', d.original);
});
