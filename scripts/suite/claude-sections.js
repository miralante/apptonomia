#!/usr/bin/env node
// claude-sections.js — keeps each app's CLAUDE.md on the suite template (doc/templates/CLAUDE.md).
//
// The template is the only source. Its text comes from doc/templates/CLAUDE.md, never from a copy kept here.
//
// Two kinds of content in the template:
//   fixed   a block between <!-- fixed: <id> --> and <!-- /fixed -->. The app's block with the same id must
//           have the same text (blank lines and indentation ignored). --apply rewrites it from the template.
//   slot    a <!-- slot: ... --> comment. The app replaces it with its own content. The checker only
//           checks that no slot comment is left and no {{placeholder}} is left.
//
// Every heading of the template must appear in the app, in the same order (a heading with {{...}} matches any
// text in its place). The app may add its own headings, which is how project-specific subsections are kept.
//
// Apptonomia is the root of the suite, so four of its blocks have their own text (OWN_BLOCKS).
//
// The files, commands and document sections that each CLAUDE.md cites must exist (claude-refs.js).
//
// MIGRATED lists the apps already on this layout. An app not in the list is reported as PENDING and is not
// checked, so the template can change before every app is migrated. Remove an app from PENDING by adding it here
// once its CLAUDE.md is rewritten from the template.
//
// Usage (from apptonomia):
//   node scripts/suite/claude-sections.js --check                      every CLAUDE.md of the suite
//   node scripts/suite/claude-sections.js --apply                      rewrite drifted fixed blocks
//   node scripts/suite/claude-sections.js --check --app <dir> [--app-id <id>]
//
// Exit code 1 when --check finds drift. Items marked "(by hand)" are reported, never rewritten.
'use strict';

const fs = require('fs');
const path = require('path');
const { brokenRefs } = require('./claude-refs.js');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const TEMPLATE = path.resolve(__dirname, '..', '..', 'doc', 'templates', 'CLAUDE.md');
const APPS = ['apptonomia', 'calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];
const MIGRATED = ['apptonomia', 'calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];
// Fixed blocks that an app replaces with its own text under the same heading.
const OWN_BLOCKS = { apptonomia: ['boundaries', 'do-not', 'suite-policies', 'verification'] };

const FIXED_START = /^<!--\s*fixed:\s*([\w-]+)\s*-->$/;
const FIXED_END = /^<!--\s*\/fixed\s*-->$/;
const SLOT = /<!--\s*slot:/;
const PLACEHOLDER = /\{\{[^}]*\}\}/;
const HEADING = /^#{1,6} /;

const eolOf = (raw) => (raw.includes('\r\n') ? '\r\n' : '\n');
const normLines = (lines) => lines.map((l) => l.trim()).filter((l) => l !== '');
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A heading as a regular expression: {{...}} placeholders match any text.
function headingRe(heading) {
  return new RegExp(`^${heading.split(PLACEHOLDER).map(escapeRe).join('.+')}$`);
}

// Headings in order, and the fixed blocks by id: { lines, headings, fixed: Map<id, {start, end}> }.
function parse(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const headings = [];
  const fixed = new Map();
  let open = null;
  lines.forEach((line, i) => {
    const start = line.match(FIXED_START);
    if (start) { open = { id: start[1], start: i }; return; }
    if (open && FIXED_END.test(line)) {
      fixed.set(open.id, { start: open.start, end: i });
      open = null;
      return;
    }
    if (!open && HEADING.test(line)) headings.push({ text: line.trim(), line: i });
  });
  return { lines, headings, fixed };
}

function sameBlock(a, b) {
  return normLines(a).join('\n') === normLines(b).join('\n');
}

function checkApp(appDir, appId, tpl, apply, report) {
  const file = path.join(appDir, 'CLAUDE.md');
  if (!fs.existsSync(file)) { report.push(`SKIP ${appId}/CLAUDE.md: no such file`); return false; }
  if (!MIGRATED.includes(appId)) {
    report.push(`PENDING ${appId}: CLAUDE.md is on the old layout and not migrated yet (not checked)`);
    return false;
  }

  const raw = fs.readFileSync(file, 'utf8');
  const eol = eolOf(raw);
  let lines = raw.replace(/\r\n/g, '\n').split('\n');
  let changed = false;
  const drift = (msg) => report.push(`DRIFT ${appId} ${msg}`);

  // Headings of the template, in order.
  const cur = parse(lines.join('\n'));
  let from = 0;
  for (const t of tpl.headings) {
    const re = headingRe(t.text);
    const at = cur.headings.findIndex((h, i) => i >= from && re.test(h.text));
    if (at < 0) { drift(`heading missing or out of order: "${t.text}" (by hand)`); continue; }
    from = at + 1;
  }

  // Fixed blocks: same text as the template.
  for (const [id, block] of tpl.fixed) {
    if ((OWN_BLOCKS[appId] || []).includes(id)) continue;
    const here = parse(lines.join('\n')).fixed.get(id);
    if (!here) { drift(`fixed block "${id}" missing (by hand)`); continue; }
    const want = tpl.lines.slice(block.start + 1, block.end);
    const have = lines.slice(here.start + 1, here.end);
    if (sameBlock(have, want)) continue;
    if (!apply) { drift(`fixed block "${id}" differs from the template`); continue; }
    lines = [...lines.slice(0, here.start + 1), ...want, ...lines.slice(here.end)];
    changed = true;
    report.push(`FIXED ${appId} fixed block "${id}"`);
  }

  // Slots and placeholders must be filled in.
  lines.forEach((line, i) => {
    if (SLOT.test(line)) drift(`line ${i + 1}: slot comment left, write the app's content in its place (by hand)`);
    if (PLACEHOLDER.test(line)) drift(`line ${i + 1}: placeholder left, fill it in (by hand)`);
  });

  // What the file cites must exist.
  for (const ref of brokenRefs(lines.join('\n'), appDir)) drift(`line ${ref.line}: ${ref.message} (by hand)`);

  if (apply && changed) fs.writeFileSync(file, lines.join('\n').replace(/\n/g, eol), 'utf8');
  return changed;
}

function main() {
  const argv = process.argv.slice(2);
  const apply = argv.includes('--apply');
  const arg = (name) => { const at = argv.indexOf(name); return at < 0 ? null : argv[at + 1]; };
  const appDir = arg('--app');
  const appId = arg('--app-id');
  const tpl = parse(fs.readFileSync(TEMPLATE, 'utf8'));
  const targets = appDir
    ? [{ dir: path.resolve(appDir), id: appId || path.basename(path.resolve(appDir)) }]
    : APPS.map((id) => ({ dir: path.join(SUITE_ROOT, id), id }));
  const report = [];
  for (const t of targets) {
    if (!fs.existsSync(t.dir)) { report.push(`SKIP ${t.id}: folder not found`); continue; }
    checkApp(t.dir, t.id, tpl, apply, report);
  }
  console.log(report.join('\n') || 'OK: every CLAUDE.md matches the template and cites only what exists');
  // After --apply, a DRIFT line is an item that needs a hand edit: it still fails the run.
  const drifted = report.filter((r) => r.startsWith('DRIFT')).length;
  if (drifted) {
    console.error(`\n${drifted} drifted item(s) remain. Fix the "(by hand)" ones${apply ? '' : '; run --apply for the rest'}.`);
    process.exit(1);
  }
}

if (require.main === module) main();
module.exports = { checkApp, parse };
