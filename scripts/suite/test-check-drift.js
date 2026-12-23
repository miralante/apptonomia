// test-check-drift.js — the 404 page is compared with the app given by --app, wherever it is.
//   npm run test:drift
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { render404 } = require('./check-drift.js');

// In each app's CI, apptonomia is checked out inside the app, so the app is not beside it.
test('the 404 rendering reads index.html from the app folder it is given', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-drift-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'index.html'), '<script src="assets/js/prepaint.js" data-storage-key="fixture:locale"></script>\n', 'utf8');
  assert.match(render404('memofun', root), /<script src="\/assets\/js\/prepaint\.js" data-storage-key="fixture:locale"><\/script>/);
});

test('an app without the pre-paint tag is reported by name', (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'check-drift-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  assert.throws(() => render404('memofun', root), /memofun: index\.html has no prepaint\.js tag/);
});
