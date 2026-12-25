#!/usr/bin/env node
// scripts/suite/sync-doc-blocks.js
//
// Keeps the shared part of three documents identical in every app. The shared part is the text between two
// marker lines, <!-- suite:<name>:begin --> and <!-- suite:<name>:end -->:
//
//   spec       doc/es/spec.md     doc/en/spec.md        the general principles and the map of the documents
//   design     doc/es/diseno.md   doc/en/design.md      the design rules common to the suite
//   technical  doc/es/tecnico.md  doc/en/technical.md   the technical rules common to the suite
//
// The original is that block in apptonomia/doc/templates/doc/<lang>/. The text outside the markers belongs to
// the app: this script never writes it. The accessibility document is a whole file, so sync-whole-files.js
// copies it; the i18n guide has its own script, sync-i18n-doc.js.
//
//   node scripts/suite/sync-doc-blocks.js                    # --check (default): report, change nothing
//   node scripts/suite/sync-doc-blocks.js --apply            # rewrite the shared block where it differs
//   node scripts/suite/sync-doc-blocks.js --only <app>[,...] # limit the run
//
// A document without markers, or with broken ones, is reported and never rewritten: its owner adds them first.
// After an apply, record the result with `node scripts/suite/suite-lock.js --lock --only <app>`.
// Node only, no dependencies. Exit code 1 when a document differs or is unusable.

'use strict';

const fs = require('fs');
const path = require('path');

const CANON_ROOT = path.resolve(__dirname, '..', '..'); // apptonomia
const SUITE_ROOT = path.resolve(CANON_ROOT, '..');
const APPS = ['apptonomia', 'calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];
const DOCS = [
  { name: 'spec', file: 'doc/en/spec.md' },
  { name: 'spec', file: 'doc/es/spec.md' },
  { name: 'design', file: 'doc/en/design.md' },
  { name: 'design', file: 'doc/es/diseno.md' },
  { name: 'technical', file: 'doc/en/technical.md' },
  { name: 'technical', file: 'doc/es/tecnico.md' },
].map((doc) => ({ ...doc, original: `doc/templates/${doc.file}` }));

// Splits a document around its block. `before` and `after` keep every line outside the markers.
function splitDoc(text, name) {
  const begin = `<!-- suite:${name}:begin -->`;
  const end = `<!-- suite:${name}:end -->`;
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const at = (mark) => lines.flatMap((line, i) => (line.trim() === mark ? [i] : []));
  const [begins, ends] = [at(begin), at(end)];
  if (!begins.length && !ends.length) return { state: 'unmarked' };
  if (begins.length !== 1 || ends.length !== 1 || ends[0] <= begins[0]) return { state: 'malformed' };
  return {
    state: 'ok',
    before: lines.slice(0, begins[0]),
    block: lines.slice(begins[0], ends[0] + 1).join('\n'),
    after: lines.slice(ends[0] + 1),
  };
}

function main() {
  const apply = process.argv.includes('--apply');
  const onlyAt = process.argv.indexOf('--only');
  const only = onlyAt === -1 ? null : String(process.argv[onlyAt + 1] || '').split(',').filter(Boolean);
  const unknown = (only || []).filter((app) => !APPS.includes(app));
  if (only && (!only.length || unknown.length)) {
    console.error(`doc blocks: --only needs app names from: ${APPS.join(', ')}`);
    process.exitCode = 1;
    return;
  }

  const problems = [];
  let changed = 0;
  for (const doc of DOCS) {
    const canonFile = path.join(CANON_ROOT, doc.original);
    const canon = fs.existsSync(canonFile) ? splitDoc(fs.readFileSync(canonFile, 'utf8'), doc.name) : { state: 'missing' };
    if (canon.state !== 'ok') {
      problems.push(`apptonomia/${doc.original}: the original has no usable block "${doc.name}" (${canon.state})`);
      continue;
    }
    for (const app of APPS) {
      if (only && !only.includes(app)) continue;
      const root = app === 'apptonomia' ? CANON_ROOT : path.join(SUITE_ROOT, app);
      if (!fs.existsSync(root)) continue;
      const label = `${app}/${doc.file}`;
      const file = path.join(root, doc.file);
      if (!fs.existsSync(file)) {
        problems.push(`${label}: missing`);
        continue;
      }
      const raw = fs.readFileSync(file, 'utf8');
      const parts = splitDoc(raw, doc.name);
      if (parts.state !== 'ok') {
        problems.push(`${label}: ${parts.state} block "${doc.name}" (its owner adds the markers; never rewritten here)`);
      } else if (parts.block !== canon.block) {
        if (!apply) {
          problems.push(`${label}: block "${doc.name}" differs from apptonomia/${doc.original}`);
          continue;
        }
        const eol = raw.includes('\r\n') ? '\r\n' : '\n';
        fs.writeFileSync(file, [...parts.before, ...canon.block.split('\n'), ...parts.after].join(eol), 'utf8');
        changed += 1;
        console.log(`updated  ${label}`);
      }
    }
  }

  if (problems.length) {
    console.error(`doc blocks: ${problems.length} problem(s):`);
    for (const p of problems) console.error(`  - ${p}`);
    if (!apply) console.error('Run with --apply to rewrite the shared blocks (the text outside the markers is kept).');
    process.exitCode = 1;
    return;
  }
  console.log(`OK: the shared blocks spec, design and technical match their originals${apply ? ` (${changed} rewritten). Now record them: suite-lock.js --lock --only <app>` : ''}`);
}

module.exports = { APPS, DOCS, splitDoc };

if (require.main === module) main();
