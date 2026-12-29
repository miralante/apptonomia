'use strict';
// Proves that check-emojis.js, which each app runs, catches the emojis that Windows 10 cannot draw.
//   node --test scripts/suite/test-check-emojis.js

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { problems } = require('./check-emojis.js');

const emojis = (text) => problems(text).map((p) => p.emoji);

test('emojis that Windows 10 has pass', () => {
  for (const ok of ['😀', '🦷', '🪑', '🩹', '🧈', '☀️', '❤️', '⛑️', '1️⃣', '👍🏽', '🇪🇸', '© 2026 ™ →']) assert.deepEqual(emojis(ok), [], ok);
});

test('newer emojis are reported', () => {
  for (const bad of ['🪙', '🪥', '🪟', '🛟', '🛗', '🥲', '🫂', '🦭', '\u{1FAFF}']) assert.deepEqual(emojis(bad), [bad]);
});

test('joined emojis that Windows 10 has pass', () => {
  for (const ok of ['👩‍⚕️', '👨🏽‍🍳', '👩‍🦰', '🧑‍🤝‍🧑', '👨‍👩‍👧', '👩‍❤️‍💋‍👨', '🤷‍♀️', '🏳️‍🌈', '🏴‍☠️', '🐕‍🦺']) assert.deepEqual(emojis(ok), [], ok);
});

test('newer joined emojis are reported', () => {
  for (const bad of ['🧑‍⚕️', '🧑🏽‍🏫', '😮‍💨', '❤️‍🔥', '🐻‍❄️', '🐈‍⬛', '🧔‍♀️', '👩‍🍼', '🏃‍➡️']) assert.deepEqual(emojis(bad), [bad]);
});

test('emojis written as code are reported', () => {
  for (const bad of ["'\\u{1FA99}'", "'\\uD83E\\uDE99'", '&#x1FA99;', '&#129689;', '.a::before { content: "\\1FA99"; }']) {
    assert.deepEqual(emojis(bad), ['🪙'], bad);
  }
});

test('the line of each emoji is reported', () => {
  assert.deepEqual(problems('a\n🪙\n\n😀 🪥 🪟').map((p) => p.line), [2, 4, 4]);
});

test('an app fails with the file and the line, and tests, scripts and docs are not read', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-emojis-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (name, text) => {
    fs.mkdirSync(path.dirname(path.join(root, name)), { recursive: true });
    fs.writeFileSync(path.join(root, name), text);
  };
  const run = () => spawnSync(process.execPath, [path.join(__dirname, 'check-emojis.js'), '--app', root], { encoding: 'utf8' });
  write('index.html', '<p>😀</p>');
  for (const dir of ['tests', 'scripts', 'doc', 'node_modules']) write(`${dir}/a.js`, '// 🪙');
  assert.equal(run().status, 0);
  write('tools/a/data.js', 'x\r\nvar icon = "🪙";');
  const result = run();
  assert.equal(result.status, 1);
  assert.match(result.stderr, /tools\/a\/data\.js:2 {2}🪙/);
});
