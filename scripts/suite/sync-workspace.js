#!/usr/bin/env node
// scripts/suite/sync-workspace.js — the instructions of the workspace root (the folder that holds the eight
// apps). It is not a repository, so its files are copies of the originals in scripts/suite/workspace/.
//
//   node scripts/suite/sync-workspace.js            check (default): report drift, change nothing
//   node scripts/suite/sync-workspace.js --apply    write the copies
//
// A root with no CLAUDE.md is not a workspace (CI, a folder of worktrees): the check passes there.
// Node only, no dependencies. Exit code 1 when a copy differs.

'use strict';

const fs = require('fs');
const path = require('path');

const ORIGINALS = path.join(__dirname, 'workspace');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const FILES = ['CLAUDE.md', 'AGENTS.md'];
const read = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null);

const apply = process.argv.includes('--apply');
if (!apply && read(path.join(ROOT, 'CLAUDE.md')) === null) {
  console.log('ok       no workspace root here');
} else {
  let drift = 0;
  for (const name of FILES) {
    const original = read(path.join(ORIGINALS, name));
    if (read(path.join(ROOT, name)) === original) console.log(`ok       ${name}`);
    else if (apply) {
      fs.writeFileSync(path.join(ROOT, name), original, 'utf8');
      console.log(`updated  ${name}`);
    } else {
      console.log(`differs  ${name}  (--apply writes it)`);
      drift += 1;
    }
  }
  process.exitCode = drift ? 1 : 0;
}
