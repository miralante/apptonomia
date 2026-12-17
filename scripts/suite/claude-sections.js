#!/usr/bin/env node
// claude-sections.js — keeps the shared CLAUDE.md sections identical across the suite.
//
// The canonical wording comes from the template itself (doc/templates/CLAUDE.md),
// never from a copy kept here, so changing the template changes what every app must match.
//
// Rules, per section of the template:
//   exact    File index, CI/CD and browser tests, Responsive design contract,
//            Shared components: one definition (suite-wide). The body must equal
//            the template body (blank lines and indentation ignored).
//   prefix   Scripts layout (suite-wide), How to work here, After every change,
//            Suite-wide rules. The text before the first ### must start with the template
//            text, and every template ### subsection must exist, in the same order,
//            and start with the template text. Extra text and extra ### subsections
//            (project-specific) are kept. The Triggers table is project-specific: only its presence is checked.
//   table    ### A.1 Canonical sources: the topic column (first column) of the
//            template table must appear in the same order; the source column is
//            project-specific.
//   exists   About this project, Other projects in the Apptonomia suite: heading only.
//   last     Project-specific rules must exist and be the last ## section.
//
// Apptonomia is the metaproject (its CLAUDE.md is not an app template) and is not checked.
//
// Usage (from apptonomia):
//   node scripts/suite/claude-sections.js --check                 every sibling repo
//   node scripts/suite/claude-sections.js --apply                 rewrite drifted sections
//   node scripts/suite/claude-sections.js --check --app <dir> [--app-id <id>]
//
// Exit code 1 when --check finds drift. Items marked "by hand" are reported, never rewritten.
'use strict';

const fs = require('fs');
const path = require('path');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const TEMPLATE = path.resolve(__dirname, '..', '..', 'doc', 'templates', 'CLAUDE.md');
const APPS = ['calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];

const EXACT = ['File index', 'CI/CD and browser tests', 'Responsive design contract', 'Shared components: one definition (suite-wide)'];
const PREFIX = ['Scripts layout (suite-wide)', 'How to work here', 'After every change', 'Suite-wide rules'];
const EXISTS = ['About this project', 'Other projects in the Apptonomia suite'];
const LAST = 'Project-specific rules';
const HOW_TO = 'How to work here';

const norm = (lines) => lines.map((l) => l.trim()).filter((l) => l !== '');
const normStr = (lines) => norm(lines).join('\n');
const eolOf = (raw) => (raw.includes('\r\n') ? '\r\n' : '\n');

// Split a document into ## sections: { title, start, end } (end exclusive, start is the ## line).
function h2Sections(lines) {
  const idx = [];
  lines.forEach((l, i) => { if (/^## /.test(l)) idx.push(i); });
  return idx.map((s, k) => ({ title: lines[s].slice(3).trim(), start: s, end: k + 1 < idx.length ? idx[k + 1] : lines.length }));
}

// Inside a ## section: intro (before first ###) and ### subsections.
function h3Parts(lines, sec) {
  const body = [];
  for (let i = sec.start + 1; i < sec.end; i++) body.push(i);
  const firstH3 = body.find((i) => /^#{3,} /.test(lines[i]));
  const introEnd = firstH3 === undefined ? sec.end : firstH3;
  const subs = [];
  body.forEach((i) => { if (/^### /.test(lines[i])) subs.push(i); });
  return {
    intro: { start: sec.start + 1, end: introEnd },
    subs: subs.map((s, k) => ({ title: lines[s].slice(4).trim(), start: s, end: k + 1 < subs.length ? subs[k + 1] : sec.end })),
  };
}

// Pipe-table first-column values, in order (data rows only, header and separator skipped).
function topicColumn(lines, from, to) {
  const rows = [];
  for (let i = from; i < to; i++) {
    const l = lines[i].trim();
    if (!/^\|/.test(l) || /^\|[\s-|:]+\|?$/.test(l)) continue;
    rows.push(l.split('|')[1].trim());
  }
  return rows.slice(1); // first row is the header
}

function parse(text) {
  const raw = text.replace(/\r\n/g, '\n');
  const lines = raw.split('\n');
  const secs = h2Sections(lines);
  const byTitle = new Map(secs.map((s) => [s.title, s]));
  return { lines, secs, byTitle };
}

function checkApp(appDir, appId, tpl, apply, report) {
  const file = path.join(appDir, 'CLAUDE.md');
  if (!fs.existsSync(file)) { report.push(`SKIP ${appId}/CLAUDE.md: no such file`); return false; }
  const raw = fs.readFileSync(file, 'utf8');
  const eol = eolOf(raw);
  let lines = raw.replace(/\r\n/g, '\n').split('\n');
  let changed = false;
  const note = (msg) => report.push(`${msg}`);

  // Exact sections: body replaced by the template body.
  for (const title of EXACT) {
    const t = tpl.byTitle.get(title);
    const sec = parse(lines.join('\n')).byTitle.get(title);
    if (!sec) { note(`DRIFT ${appId} ${title}: section missing (by hand)`); continue; }
    const tb = tpl.lines.slice(t.start + 1, t.end);
    const ab = lines.slice(sec.start + 1, sec.end);
    if (normStr(ab) === normStr(tb)) continue;
    if (!apply) { note(`DRIFT ${appId} ${title}: body differs from template`); continue; }
    lines = [...lines.slice(0, sec.start + 1), ...tb, ...lines.slice(sec.end)];
    changed = true;
    note(`FIXED ${appId} ${title}`);
  }

  // Prefix sections: intro and ### subsections must start with the template text.
  for (const title of PREFIX) {
    const t = tpl.byTitle.get(title);
    const cur = parse(lines.join('\n'));
    const sec = cur.byTitle.get(title);
    if (!sec) { note(`DRIFT ${appId} ${title}: section missing (by hand)`); continue; }
    const tp = h3Parts(tpl.lines, t);

    // Missing subsections (apply only): insert the template text before the next
    // template subsection that exists here, or at the end of the section.
    if (apply) {
      for (const ts of tp.subs) {
        const cur2 = parse(lines.join('\n')).byTitle.get(title);
        const ap2 = h3Parts(lines, cur2);
        if (ap2.subs.some((s) => s.title === ts.title)) continue;
        const after = tp.subs.slice(tp.subs.indexOf(ts) + 1)
          .map((n) => ap2.subs.find((s) => s.title === n.title)).find(Boolean);
        const block = tpl.lines.slice(ts.start, ts.end);
        while (block.length && block[block.length - 1].trim() === '') block.pop();
        let at;
        if (after) {
          at = after.start;
        } else {
          at = cur2.end;
          while (at > cur2.start + 1 && lines[at - 1].trim() === '') at--;
          if (at > cur2.start + 1 && lines[at - 1].trim() === '---') at--;
        }
        lines = [...lines.slice(0, at), ...block, '', ...lines.slice(at)];
        changed = true;
        note(`FIXED ${appId} ${title} / ${ts.title}: inserted`);
      }
    }
    const ap = h3Parts(lines, parse(lines.join('\n')).byTitle.get(title));
    const introTpl = normStr(tpl.lines.slice(tp.intro.start, tp.intro.end));
    const introApp = normStr(lines.slice(ap.intro.start, ap.intro.end));
    if (!introApp.startsWith(introTpl)) note(`DRIFT ${appId} ${title}: introduction does not start with the template text (by hand)`);

    let order = -1;
    for (const ts of tp.subs) {
      const as = ap.subs.find((s) => s.title === ts.title);
      const pos = as ? ap.subs.indexOf(as) : -1;
      if (!as) { note(`DRIFT ${appId} ${title} / ${ts.title}: subsection missing`); continue; }
      if (pos < order) note(`DRIFT ${appId} ${title} / ${ts.title}: out of template order (by hand)`);
      order = Math.max(order, pos);
      const tBody = normStr(tpl.lines.slice(ts.start + 1, ts.end));
      const aBody = normStr(lines.slice(as.start + 1, as.end));
      if (!ts.title.startsWith("A.1") && ts.title !== "Triggers" && !aBody.startsWith(tBody)) {
        note(`DRIFT ${appId} ${title} / ${ts.title}: does not start with the template text (by hand)`);
      }
    }

    // A.1 table: the topic column must match the template, in order.
    if (title === HOW_TO) {
      const tsA1 = tp.subs.find((s) => s.title.startsWith('A.1'));
      const asA1 = ap.subs.find((s) => s.title.startsWith('A.1'));
      if (tsA1 && asA1) {
        const tTopics = topicColumn(tpl.lines, tsA1.start, tsA1.end);
        const aTopics = topicColumn(lines, asA1.start, asA1.end);
        const same = tTopics.length === aTopics.length && tTopics.every((v, i) => v === aTopics[i]);
        if (!same) note(`DRIFT ${appId} A.1 Canonical sources: topic rows differ from the template (by hand)`);
      }
    }
  }

  // Top-level order: the template's sections must appear in the template's order.
  let lastPos = -1;
  const appOrder = parse(lines.join('\n')).secs.map((s) => s.title);
  for (const s of tpl.secs) {
    const pos = appOrder.indexOf(s.title);
    if (pos < 0) continue;
    if (pos < lastPos) note(`DRIFT ${appId} ${s.title}: out of template order (by hand)`);
    lastPos = Math.max(lastPos, pos);
  }

  // Existence and final section.
  for (const title of EXISTS) {
    if (!parse(lines.join('\n')).byTitle.has(title)) note(`DRIFT ${appId} ${title}: section missing (by hand)`);
  }
  const secsNow = parse(lines.join('\n')).secs;
  const last = secsNow[secsNow.length - 1];
  if (!last || last.title !== LAST) note(`DRIFT ${appId} ${LAST}: must be the last section (by hand)`);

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
  console.log(report.join('\n') || 'OK: every shared CLAUDE.md section matches the template');
  const drift = report.filter((r) => r.startsWith('DRIFT')).length;
  if (!apply && drift) {
    console.error(`\n${drift} drifted item(s). Fix the "(by hand)" ones; run --apply for the rest.`);
    process.exit(1);
  }
}

if (require.main === module) main();
module.exports = { checkApp, parse };
