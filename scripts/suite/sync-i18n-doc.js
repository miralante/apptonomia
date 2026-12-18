#!/usr/bin/env node
// scripts/suite/sync-i18n-doc.js
//
// Keeps the shared part of every app's i18n guide identical to the suite template. The shared part is the
// text between two markers:
//
//   <!-- suite:i18n-doc:begin -->
//   <!-- suite:i18n-doc:end -->
//
// The canon is that block in apptonomia/doc/templates/doc/{en,es}/i18n.md. Everything outside the markers in
// an app's guide (its title, its language link, its "Project specifics") belongs to the app: this script never
// writes it, and an edit there is not a shared drift.
//
//   node scripts/suite/sync-i18n-doc.js                    # --check (default): report, change nothing
//   node scripts/suite/sync-i18n-doc.js --apply            # rewrite the shared block where it differs
//   node scripts/suite/sync-i18n-doc.js --only <app>[,...] # limit the run (e.g. --only calculia)
//
// A guide without markers, or with broken markers, is reported and never rewritten: its owner adds the markers
// and writes the project part first. sinonimia is HELD: --apply never writes its guides, because it holds
// unpushed work (see the suite memory). Check mode still reports it.
//
// After an apply, record the reviewed guides with `node scripts/suite/check-suite-i18n-doc.js --lock --only <app>`.
// Node only, no dependencies. Exit code 1 when a guide differs, is unmarked or malformed, or the canon is unusable.

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const CANON_ROOT = path.resolve(__dirname, '..', '..'); // apptonomia
const SUITE_ROOT = path.resolve(CANON_ROOT, '..');
const APPS = ['apptonomia', 'calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'teclatlon', 'sinonimia'];
const HELD = ['sinonimia'];
const LANGS = ['en', 'es'];
const BEGIN = '<!-- suite:i18n-doc:begin -->';
const END = '<!-- suite:i18n-doc:end -->';

function sha256(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function trimBlankEdges(lines) {
  let start = 0;
  let end = lines.length;
  while (start < end && lines[start].trim() === '') start++;
  while (end > start && lines[end - 1].trim() === '') end--;
  return lines.slice(start, end);
}

// Splits a guide around its shared block. The parts keep every line outside the markers, so a rewrite
// touches the block and nothing else.
function splitGuide(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const begins = [];
  const ends = [];
  lines.forEach((line, i) => {
    if (line.trim() === BEGIN) begins.push(i);
    if (line.trim() === END) ends.push(i);
  });
  if (begins.length === 0 && ends.length === 0) return { state: 'unmarked' };
  if (begins.length !== 1 || ends.length !== 1 || ends[0] <= begins[0]) return { state: 'malformed' };
  const [b, e] = [begins[0], ends[0]];
  return {
    state: 'ok',
    before: lines.slice(0, b),
    after: lines.slice(e + 1),
    block: trimBlankEdges(lines.slice(b + 1, e)).join('\n'),
  };
}

function readCanon(lang) {
  const file = path.join(CANON_ROOT, 'doc', 'templates', 'doc', lang, 'i18n.md');
  if (!fs.existsSync(file)) return { error: `canon missing: ${path.relative(SUITE_ROOT, file)}` };
  const parts = splitGuide(fs.readFileSync(file, 'utf8'));
  if (parts.state !== 'ok') return { error: `canon has no usable shared block (${parts.state}): ${path.relative(SUITE_ROOT, file)}` };
  if (parts.block.trim() === '') return { error: `canon shared block is empty: ${path.relative(SUITE_ROOT, file)}` };
  return { block: parts.block };
}

function onlyList() {
  const at = process.argv.indexOf('--only');
  if (at === -1) return null;
  return String(process.argv[at + 1] || '').split(',').filter(Boolean);
}

function targets(only) {
  const list = [];
  for (const app of APPS) {
    if (only && !only.includes(app)) continue;
    const root = app === 'apptonomia' ? CANON_ROOT : path.join(SUITE_ROOT, app);
    if (!fs.existsSync(root)) continue;
    for (const lang of LANGS) {
      list.push({ app, lang, file: path.join(root, 'doc', lang, 'i18n.md'), held: HELD.includes(app) });
    }
  }
  return list;
}

function rel(file) {
  return path.relative(SUITE_ROOT, file).split(path.sep).join('/');
}

function main() {
  const apply = process.argv.includes('--apply');
  const only = onlyList();
  const canon = {};
  for (const lang of LANGS) {
    const found = readCanon(lang);
    if (found.error) {
      console.error(`i18n doc sync: ${found.error}`);
      process.exitCode = 1;
      return;
    }
    canon[lang] = { block: found.block, hash: sha256(found.block) };
  }

  const problems = [];
  let changed = 0;
  for (const t of targets(only)) {
    const label = rel(t.file);
    if (!fs.existsSync(t.file)) {
      problems.push(`${label}: missing`);
      console.log(`missing  ${label}`);
      continue;
    }
    const raw = fs.readFileSync(t.file, 'utf8');
    const parts = splitGuide(raw);
    if (parts.state !== 'ok') {
      problems.push(`${label}: ${parts.state === 'unmarked' ? 'no shared block markers' : 'broken shared block markers'}`);
      console.log(`${parts.state === 'unmarked' ? 'unmarked' : 'malformed'} ${label}  (owner adds the markers; never rewritten here)`);
      continue;
    }
    if (sha256(parts.block) === canon[t.lang].hash) {
      console.log(`ok       ${label}`);
      continue;
    }
    if (!apply) {
      problems.push(`${label}: shared block differs from the template`);
      console.log(`drift    ${label}`);
      continue;
    }
    if (t.held) {
      problems.push(`${label}: shared block differs from the template (held: not written)`);
      console.log(`held     ${label}  (sinonimia has unpushed work: not written)`);
      continue;
    }
    const eol = /\r\n/.test(raw) ? '\r\n' : '\n';
    const out = [...parts.before, BEGIN, ...canon[t.lang].block.split('\n'), END, ...parts.after].join(eol);
    fs.writeFileSync(t.file, out, 'utf8');
    changed += 1;
    console.log(`updated  ${label}`);
  }

  if (problems.length) {
    console.error(`\ni18n doc sync: ${problems.length} guide(s) not in step with the template:`);
    for (const p of problems) console.error(`  - ${p}`);
    if (!apply) console.error('Run with --apply to rewrite the shared blocks (the project part is kept).');
    process.exitCode = 1;
    return;
  }
  console.log(apply
    ? `OK: i18n guides shared blocks match the template (${changed} rewritten). Now record them: check-suite-i18n-doc.js --lock --only <app>`
    : 'OK: i18n guides shared blocks match the template');
}

main();
