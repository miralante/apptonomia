#!/usr/bin/env node
/* ============================================================
   Apptonomia: scripts/checks/check.js
   Structural check with no dependencies (plain Node only).
   Usage: node scripts/checks/check.js

   Why a second check script: the sibling projects (Calculia,
   Memofun, Okeymoney, Sinonimia, Teclatlon, Routime, Ludia) all ship a
   `scripts/checks/check.js` as the canonical structural gate. Apptonomia's
   zero-mention rule lives in `scripts/checks/check-forbidden-terms.js`; this file
   covers the rest of the suite's standard structural checks, so
   `node scripts/checks/check.js` means the same thing in every app.

   Shared rules (Cloudflare limits, inline scripts, CSP quoting) come from
   scripts/suite/check-common.js. Its copies in the other apps are kept in
   sync by scripts/suite/sync-check-common.js.

   Checks:
   1. JS syntax: every assets/js/*.js parses (node --check).
   2. _redirects within Cloudflare's per-file limits (skipped when absent).
   3. _headers within the 100-rule limit, the 2 000-character line limit and
      the CSP quoting rule.
   4. No shipped file reaches Cloudflare's 25 MiB per-file limit.
      Warns at 20 MiB.
   5. No executable inline <script> (the production CSP drops it silently).

   Output: list of failures with the exact file. Exit code 1 if there
   are any, "OK (N checks)" otherwise.
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const common = require('../suite/check-common.js');

const ROOT = path.join(__dirname, '..', '..');
const report = common.newReport();

/* 1. JS syntax on assets/js/*.js */
const jsDir = path.join(ROOT, 'js');
common.listDir(jsDir, /\.js$/).forEach((file) => {
  report.checks++;
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (e) {
    const stderr = e.stderr ? e.stderr.toString().trim().split('\n')[0] : e.message;
    report.failures.push(`${common.rel(ROOT, file)}: does not parse (node --check): ${stderr}`);
  }
});

/* 2 and 3. Cloudflare limits for _redirects and _headers */
common.checkRedirects(report, ROOT);
if (common.checkHeaders(report, ROOT)) common.checkCspQuoting(report, ROOT);

/* 4. Per-file size limit (25 MiB fails, 20 MiB warns) */
common.checkFileSizes(report, ROOT, common.walk(ROOT));

/* 5. No executable inline <script> */
common.checkInlineScripts(report, ROOT, { skip: common.skipDirs('doc', 'test-results'), fatal: true });

common.finish(report);
