#!/usr/bin/env node
// readme-sections.js — keeps the shared README sections identical across the suite.
//
// The canonical wording comes from the templates themselves
// (doc/templates/README.md and doc/templates/README.es.md), never from a copy
// kept here, so changing the template changes what every app must match.
//
// Fixed sections (Deploying / Despliegue, Security / Seguridad, License /
// Licencia, Contributing / Contribuir, Housekeeping / Mantenimiento) must start
// with the template's paragraph. Text after it is a project addendum and is
// kept by --apply.
//
// Audience & roles must have the template's heading, intro frame, roles
// sentence, table header and role labels. Only the project's audience text
// and the three role descriptions are project-specific and are kept.
//
// Usage (from apptonomia):
//   node scripts/suite/readme-sections.js --check            every sibling repo
//   node scripts/suite/readme-sections.js --apply            rewrite drifted sections
//   node scripts/suite/readme-sections.js --check --app <dir> [--app-id <id>]
//
// Exit code 1 when --check finds drift.
'use strict';

const fs = require('fs');
const path = require('path');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const TEMPLATE_DIR = path.resolve(__dirname, '..', '..', 'doc', 'templates');
const APPS = ['apptonomia', 'calculia', 'ludia', 'memofun', 'okeymoney', 'routime', 'sinonimia', 'teclatlon'];

const LANGS = {
  en: {
    file: 'README.md',
    templateFile: 'README.md',
    fixed: ['Deploying', 'Security', 'License', 'Contributing', 'Housekeeping'],
    audience: 'Audience',
    intro: /^(.+?) is designed for the \*\*typical user profile\*\* \(usuario\/persona tipo\): (.+?) The three roles are defined once, in \[`doc\/en\/roles\.md`\]\(doc\/en\/roles\.md\)\. For this repository:$/s,
    tail: 'The three roles are defined once, in [`doc/en/roles.md`](doc/en/roles.md). For this repository:',
    frame: (name, aud) => `${name} is designed for the **typical user profile** (usuario/persona tipo): ${aud} The three roles are defined once, in [\`doc/en/roles.md\`](doc/en/roles.md). For this repository:`,
    roleMatch: [/End user/, /Support/, /Build/],
  },
  es: {
    file: 'README.es.md',
    templateFile: 'README.es.md',
    fixed: ['Despliegue', 'Seguridad', 'Licencia', 'Contribuir', 'Mantenimiento'],
    audience: 'Audiencia',
    intro: /^(.+?) está pensada para el usuario\/persona tipo: (.+?) Los tres roles están definidos una sola vez, en \[`doc\/es\/roles\.md`\]\(doc\/es\/roles\.md\)\. Para este repositorio:$/s,
    tail: 'Los tres roles están definidos una sola vez, en [`doc/es/roles.md`](doc/es/roles.md). Para este repositorio:',
    frame: (name, aud) => `${name} está pensada para el usuario/persona tipo: ${aud} Los tres roles están definidos una sola vez, en [\`doc/es/roles.md\`](doc/es/roles.md). Para este repositorio:`,
    roleMatch: [/Persona usuaria/, /Apoyo/, /Construcci/],
  },
};

const norm = (s) => s.replace(/\s+/g, ' ').trim();

// Lines of the H2 section whose heading contains `key`. Exactly one must match.
function findSection(lines, key) {
  const hits = [];
  lines.forEach((l, i) => { if (/^## /.test(l) && l.includes(key)) hits.push(i); });
  if (hits.length !== 1) throw new Error(`expected one "${key}" heading, found ${hits.length}`);
  const start = hits[0];
  let end = start + 1;
  while (end < lines.length && !/^## /.test(lines[end])) end++;
  return { start, end };
}

// Raw paragraphs (blocks separated by blank lines) inside the section body,
// stopping at the section's closing rule.
function bodyBlocks(lines, start, end) {
  const body = [];
  for (let k = start + 1; k < end; k++) {
    if (lines[k].trim() === '---') break;
    body.push(lines[k]);
  }
  const blocks = [];
  let cur = [];
  for (const l of body) {
    if (l.trim() === '') { if (cur.length) { blocks.push(cur); cur = []; } } else cur.push(l);
  }
  if (cur.length) blocks.push(cur);
  return blocks;
}

const blockText = (b) => norm(b.join(' '));

// Template heading and canonical paragraphs for a fixed section.
function templateFixed(tplLines, key) {
  const { start, end } = findSection(tplLines, key);
  return { heading: tplLines[start], blocks: bodyBlocks(tplLines, start, end) };
}

function appName(lines) {
  const h1 = lines.find((l) => /^# /.test(l)) || '';
  return h1.replace(/^# /, '').replace(/[\s\p{Extended_Pictographic}️‍]+$/u, '').trim();
}

// Template Audience rows: role labels and the table header.
function templateAudience(tplLines, key) {
  const { start, end } = findSection(tplLines, key);
  const header = tplLines.slice(start, end).find((l) => /^\| (Role|Rol) \|/.test(l));
  const labels = tplLines.slice(start, end)
    .filter((l) => /^\| .*\*\*/.test(l))
    .map((l) => l.split('|')[1].trim());
  return { header, labels };
}

function checkOrApply(repoDir, repoId, lang, tplLines, apply, report) {
  const file = path.join(repoDir, LANGS[lang].file);
  if (!fs.existsSync(file)) { report.push(`SKIP ${repoId}/${LANGS[lang].file}: no such file`); return false; }
  const raw = fs.readFileSync(file, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  let lines = raw.replace(/\r\n/g, '\n').split('\n');
  let changed = false;
  const L = LANGS[lang];

  // Fixed sections: heading identical, canonical paragraph first, addenda kept.
  for (const key of L.fixed) {
    const tpl = templateFixed(tplLines, key);
    let sec;
    try { sec = findSection(lines, key); } catch (e) { report.push(`DRIFT ${repoId}/${L.file} ${key}: ${e.message}`); continue; }
    const headingOk = lines[sec.start] === tpl.heading;
    const blocks = bodyBlocks(lines, sec.start, sec.end);
    const canon = norm(tpl.blocks.map(blockText).join(' '));
    const have = norm(blocks.map(blockText).join(' '));
    const canonOk = have.startsWith(canon);
    if (headingOk && canonOk) continue;
    if (!apply) { report.push(`DRIFT ${repoId}/${L.file} ${key}: ${!headingOk ? 'heading differs' : 'canonical text differs'}`); continue; }
    // Addenda: whole blocks after the canonical ones, or the rest of the block
    // where the canonical text ends (flattened to one paragraph).
    const n = tpl.blocks.length;
    let addenda = [];
    if (blocks.length >= n && tpl.blocks.every((b, k) => blockText(blocks[k]) === blockText(b))) {
      addenda = blocks.slice(n);
    } else if (have.length > canon.length) {
      addenda = [[have.slice(canon.length).trim()]];
    }
    const newBody = [];
    tpl.blocks.forEach((b) => { newBody.push(...b, ''); });
    addenda.forEach((b) => { newBody.push(...b, ''); });
    const newSec = [tpl.heading, '', ...newBody, '---', ''];
    // replace from heading up to (and including) the rule line, keep the rest
    let ruleAt = sec.start + 1;
    while (ruleAt < sec.end && lines[ruleAt].trim() !== '---') ruleAt++;
    const after = ruleAt < sec.end ? ruleAt + 1 : sec.end;
    lines = [...lines.slice(0, sec.start), ...newSec.slice(0, -1), ...lines.slice(after)];
    changed = true;
    report.push(`FIXED ${repoId}/${L.file} ${key}${addenda.length ? ` (kept ${addenda.length} addendum block(s))` : ''}`);
  }

  // Audience & roles.
  let sec;
  try { sec = findSection(lines, L.audience); } catch (e) { report.push(`DRIFT ${repoId}/${L.file} ${L.audience}: ${e.message}`); return finish(file, lines, eol, changed, apply); }
  const tpl = templateAudience(tplLines, L.audience);
  const blocks = bodyBlocks(lines, sec.start, sec.end);
  const intro = blocks[0] ? blockText(blocks[0]) : '';
  const m = intro.match(L.intro);
  const table = lines.slice(sec.start, sec.end).filter((l) => /^\|/.test(l));
  const header = table[0];
  const labelsOk = tpl.labels.every((lab, k) => table[k + 2] && table[k + 2].split('|')[1].trim() === lab);
  const headingOk = lines[sec.start] === tplLines[findSection(tplLines, L.audience).start];
  if (m && headingOk && header === tpl.header && labelsOk && intro.endsWith(L.tail)) {
    return finish(file, lines, eol, changed, apply);
  }
  if (!apply) {
    const why = [];
    if (!headingOk) why.push('heading');
    if (!m) why.push('intro frame');
    if (header !== tpl.header) why.push('table header');
    if (!labelsOk) why.push('role labels');
    report.push(`DRIFT ${repoId}/${L.file} ${L.audience}: ${why.join(', ')}`);
    return finish(file, lines, eol, changed, apply);
  }
  if (!m) { report.push(`DRIFT ${repoId}/${L.file} ${L.audience}: cannot read the audience sentence, fix it by hand`); return finish(file, lines, eol, changed, apply); }
  const name = appName(lines);
  const aud = m[2];
  const cell = (k) => {
    const row = table.find((r, idx) => idx >= 2 && L.roleMatch[k].test(r.split('|')[1] || ''));
    return row ? row.split('|').slice(2, -1).join('|').trim() : null;
  };
  const cells = [cell(0), cell(1), cell(2)];
  if (cells.some((c) => c === null)) { report.push(`DRIFT ${repoId}/${L.file} ${L.audience}: a role row is missing, fix it by hand`); return finish(file, lines, eol, changed, apply); }
  const newSec = [
    tplLines[findSection(tplLines, L.audience).start],
    '',
    L.frame(name, aud),
    '',
    tpl.header,
    tplLines.slice(findSection(tplLines, L.audience).start, findSection(tplLines, L.audience).end).find((l) => /^\|---/.test(l)),
    ...tpl.labels.map((lab, k) => `| ${lab} | ${cells[k]} |`),
    '',
    '---',
    '',
  ];
  lines = [...lines.slice(0, sec.start), ...newSec, ...lines.slice(sec.end)];
  report.push(`FIXED ${repoId}/${L.file} ${L.audience}`);
  return finish(file, lines, eol, true, apply);
}

function finish(file, lines, eol, changed, apply) {
  if (apply && changed) fs.writeFileSync(file, lines.join('\n').replace(/\n/g, eol), 'utf8');
  return changed;
}

function main() {
  const argv = process.argv.slice(2);
  const apply = argv.includes('--apply');
  const arg = (name) => { const at = argv.indexOf(name); return at < 0 ? null : argv[at + 1]; };
  const appDir = arg('--app');
  const appId = arg('--app-id');
  const tplLines = {};
  for (const lang of Object.keys(LANGS)) {
    tplLines[lang] = fs.readFileSync(path.join(TEMPLATE_DIR, LANGS[lang].templateFile), 'utf8').replace(/\r\n/g, '\n').split('\n');
  }
  const targets = appDir
    ? [{ dir: path.resolve(appDir), id: appId || path.basename(path.resolve(appDir)) }]
    : APPS.map((id) => ({ dir: path.join(SUITE_ROOT, id), id }));
  const report = [];
  for (const t of targets) {
    if (!fs.existsSync(t.dir)) { report.push(`SKIP ${t.id}: folder not found`); continue; }
    for (const lang of Object.keys(LANGS)) checkOrApply(t.dir, t.id, lang, tplLines[lang], apply, report);
  }
  // Heading-level check is done per section above; report everything.
  console.log(report.join('\n') || 'OK: every shared README section matches the template');
  const drift = report.filter((r) => r.startsWith('DRIFT')).length;
  if (!apply && drift) {
    console.error(`\n${drift} drifted section(s). Run: node scripts/suite/readme-sections.js --apply`);
    process.exit(1);
  }
}

if (require.main === module) main();
module.exports = { checkOrApply };
