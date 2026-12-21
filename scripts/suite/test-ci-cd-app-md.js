#!/usr/bin/env node
// scripts/suite/test-ci-cd-app-md.js — proves the CI-CD.app.md rendering works: the template is rendered with each app's
// values, a copy that is not its rendering is drift (the check fails), and --apply writes the rendering.
//
//   npm run test:ci-cd-app-md      (from apptonomia)
//
// Every test works in a temporary folder. Nothing in the real repositories is written.
// Node's built-in test runner, no dependencies.

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { renderedFor, writeRenderedFor, driftOf, FILE, SIBLINGS, APPS } = require('./ci-cd-app-md.js');

const HERE = __dirname;
const SCRIPT = path.join(HERE, 'ci-cd-app-md.js');

function appFolder(t, id, domain = `${id}.example.test`) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), `ci-cd-app-md-${id}-`));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.writeFileSync(path.join(root, 'app.config.json'), JSON.stringify({ domain }), 'utf8');
  return root;
}

function out(res) {
  return `${res.stdout || ''}${res.stderr || ''}`;
}

test('every app renders with no placeholder left', (t) => {
  for (const id of APPS) {
    const text = renderedFor(id, appFolder(t, id));
    assert.equal(/\{\{\w+\}\}/.test(text), false, `${id}/${FILE} has a placeholder left`);
  }
});

test('the rendering carries the Worker, the canonical URL from app.config.json, and the fallback', (t) => {
  const text = renderedFor('memofun', appFolder(t, 'memofun', 'memofun.example.test'));
  assert.match(text, /\| Worker name \| `memofun` \(`wrangler\.toml`\) \|/);
  assert.match(text, /\| Canonical URL \| `https:\/\/memofun\.example\.test` \|/);
  assert.match(text, /\| Fallback URL \| `https:\/\/memofun\.miralante\.workers\.dev`, the same Worker on `workers\.dev` \|/);
  assert.match(text, /\n## Notes\n\nNone\.\n$/);
});

test('apps with their own values keep them: apptonomia notes, calculia notes, ludia domain, sinonimia override', (t) => {
  assert.match(renderedFor('apptonomia', appFolder(t, 'apptonomia', 'apptonomia.uk')), /Fallback URL \| None\. \|/);
  assert.match(renderedFor('apptonomia', appFolder(t, 'apptonomia', 'apptonomia.uk')), /308 configured in Cloudflare/);
  assert.match(renderedFor('calculia', appFolder(t, 'calculia')), /also written in `app\.config\.json`/);
  assert.match(renderedFor('ludia', appFolder(t, 'ludia')), /Custom domain set in \| `wrangler\.toml` \(`routes` with `custom_domain = true`\)/);
  const sinonimia = renderedFor('sinonimia', appFolder(t, 'sinonimia', 'sinonimia.example.test'));
  assert.match(sinonimia, /\| Canonical URL \| `https:\/\/sinonimia\.miralante\.workers\.dev` \|/, 'the override wins over app.config.json');
  assert.match(sinonimia, /none is set/);
  assert.match(sinonimia, /PRODUCTION_URL/);
});

test('a copy that is not the rendering is drift; --apply writes it and the drift is gone', (t) => {
  const root = appFolder(t, 'routime');
  assert.match(driftOf('routime', root)[0], /^routime\/CI-CD\.app\.md: missing/);
  writeRenderedFor('routime', root);
  assert.deepEqual(driftOf('routime', root), []);
  fs.appendFileSync(path.join(root, FILE), '- a hand edit\n', 'utf8');
  assert.match(driftOf('routime', root)[0], /^routime\/CI-CD\.app\.md: differs from/);
});

test('the --check mode prints DRIFT lines and exits 1; exits 0 once the copy is rendered', (t) => {
  const root = appFolder(t, 'teclatlon');
  const args = [SCRIPT, '--check', '--app', root, '--app-id', 'teclatlon'];
  let res = spawnSync(process.execPath, args, { encoding: 'utf8' });
  assert.equal(res.status, 1);
  assert.match(out(res), /DRIFT teclatlon\/CI-CD\.app\.md: missing/);
  writeRenderedFor('teclatlon', root);
  res = spawnSync(process.execPath, args, { encoding: 'utf8' });
  assert.equal(res.status, 0, out(res));
});

test('an unknown app in --only fails', () => {
  const res = spawnSync(process.execPath, [SCRIPT, '--apply', '--only', 'nosuchapp'], { encoding: 'utf8' });
  assert.equal(res.status, 1);
  assert.match(out(res), /unknown app\(s\) in --only: nosuchapp/);
});

test('the sibling list is the seven siblings', () => {
  assert.equal(SIBLINGS.length, 7);
  assert.equal(APPS.length, 8);
});
