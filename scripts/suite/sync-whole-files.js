#!/usr/bin/env node
// scripts/suite/sync-whole-files.js
//
// Keeps the whole-file shared scripts identical in every app that carries them. Each entry
// is one canonical file in scripts/suite/ and the copies it is written to:
//
//   carousel.js     -> calculia assets/js/carousel.js, the template assets/js/carousel.js
//   recall-card.js  -> memofun assets/js/recall-card.js, the template assets/js/recall-card.js
//   check-suite-css.js -> scripts/checks/check-suite-css.js of every suite app
//   check-emojis.js -> scripts/checks/check-emojis.js of every suite app and of the template
//   doc/templates/about/styles.css -> about/styles.css of the portal and of every app (about/ and legal/)
//   doc/<lang>/roles.md -> doc/<lang>/roles.md of every sibling (canon: apptonomia/doc/<lang>/roles.md)
//   doc/en/accessibility.md, doc/es/accesibilidad.md -> the same path of every sibling and of the template
//
// An entry with `from` takes its canonical file from apptonomia's own tree (relative to its root),
// not from scripts/suite/.
//
// The marked blocks (CSS, and the JS blocks of feedback.js) are synced by sync-suite-blocks.js.
//
//   node scripts/suite/sync-whole-files.js                       # --check (default): report drift, change nothing
//   node scripts/suite/sync-whole-files.js --apply               # copy the canonical files where they differ
//   node scripts/suite/sync-whole-files.js --only <app>[,<app>]  # limit the run (e.g. apptonomia/doc/templates)
//
// Node only, no dependencies. Exit code 1 when any copy differs (check mode).

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const SUITE_DIR = __dirname;
const APP_ROOT = path.resolve(__dirname, '..', '..'); // apptonomia

// sinonimia and ludia do not use these. The template is the file-scaffold every new sibling
// starts from (doc/templates/), so it carries every whole-file script.
const FILES = [
  {
    // The stylesheet of the information pages (about/ and legal/).
    from: 'doc/templates/about/styles.css',
    targets: [
      { app: 'apptonomia', dest: 'about/styles.css' },
      { app: 'calculia', dest: 'about/styles.css' },
      { app: 'ludia', dest: 'about/styles.css' },
      { app: 'memofun', dest: 'about/styles.css' },
      { app: 'okeymoney', dest: 'about/styles.css' },
      { app: 'routime', dest: 'about/styles.css' },
      { app: 'sinonimia', dest: 'about/styles.css' },
      { app: 'teclatlon', dest: 'about/styles.css' }
    ]
  },
  {
    // The Node version of CI and of the Cloudflare build.
    from: 'doc/templates/.node-version',
    targets: [
      { app: 'apptonomia', dest: '.node-version' },
      { app: 'calculia', dest: '.node-version' },
      { app: 'ludia', dest: '.node-version' },
      { app: 'memofun', dest: '.node-version' },
      { app: 'okeymoney', dest: '.node-version' },
      { app: 'routime', dest: '.node-version' },
      { app: 'sinonimia', dest: '.node-version' },
      { app: 'teclatlon', dest: '.node-version' }
    ]
  },
  {
    // Node, packages and Chromium for the browser jobs of validate.yml.
    from: 'doc/templates/.github/actions/ui-setup/action.yml',
    targets: [
      { app: 'apptonomia', dest: '.github/actions/ui-setup/action.yml' },
      { app: 'calculia', dest: '.github/actions/ui-setup/action.yml' },
      { app: 'ludia', dest: '.github/actions/ui-setup/action.yml' },
      { app: 'memofun', dest: '.github/actions/ui-setup/action.yml' },
      { app: 'okeymoney', dest: '.github/actions/ui-setup/action.yml' },
      { app: 'routime', dest: '.github/actions/ui-setup/action.yml' },
      { app: 'sinonimia', dest: '.github/actions/ui-setup/action.yml' },
      { app: 'teclatlon', dest: '.github/actions/ui-setup/action.yml' }
    ]
  },
  {
    // Is the last commit of main what visitors get? smoke-prod.yml runs it in every repository.
    canonical: 'check-deploy.js',
    targets: [
      { app: 'apptonomia', dest: 'scripts/checks/check-deploy.js' },
      { app: 'calculia', dest: 'scripts/checks/check-deploy.js' },
      { app: 'ludia', dest: 'scripts/checks/check-deploy.js' },
      { app: 'memofun', dest: 'scripts/checks/check-deploy.js' },
      { app: 'okeymoney', dest: 'scripts/checks/check-deploy.js' },
      { app: 'routime', dest: 'scripts/checks/check-deploy.js' },
      { app: 'sinonimia', dest: 'scripts/checks/check-deploy.js' },
      { app: 'teclatlon', dest: 'scripts/checks/check-deploy.js' },
      { app: 'apptonomia/doc/templates', dest: 'scripts/checks/check-deploy.js' }
    ]
  },
  {
    // The measured text contrast (npm run test:contrast). apptonomia runs the original.
    canonical: 'contrast/measure.mjs',
    targets: [
      { app: 'calculia', dest: 'scripts/browser/contrast/measure.mjs' },
      { app: 'ludia', dest: 'scripts/browser/contrast/measure.mjs' },
      { app: 'memofun', dest: 'scripts/browser/contrast/measure.mjs' },
      { app: 'okeymoney', dest: 'scripts/browser/contrast/measure.mjs' },
      { app: 'routime', dest: 'scripts/browser/contrast/measure.mjs' },
      { app: 'sinonimia', dest: 'scripts/browser/contrast/measure.mjs' },
      { app: 'teclatlon', dest: 'scripts/browser/contrast/measure.mjs' },
      { app: 'apptonomia/doc/templates', dest: 'scripts/browser/contrast/measure.mjs' }
    ]
  },
  {
    canonical: 'contrast/discover-pages.mjs',
    targets: [
      { app: 'calculia', dest: 'scripts/browser/contrast/discover-pages.mjs' },
      { app: 'ludia', dest: 'scripts/browser/contrast/discover-pages.mjs' },
      { app: 'memofun', dest: 'scripts/browser/contrast/discover-pages.mjs' },
      { app: 'okeymoney', dest: 'scripts/browser/contrast/discover-pages.mjs' },
      { app: 'routime', dest: 'scripts/browser/contrast/discover-pages.mjs' },
      { app: 'sinonimia', dest: 'scripts/browser/contrast/discover-pages.mjs' },
      { app: 'teclatlon', dest: 'scripts/browser/contrast/discover-pages.mjs' },
      { app: 'apptonomia/doc/templates', dest: 'scripts/browser/contrast/discover-pages.mjs' }
    ]
  },
  {
    // npm run lint: the checks of the app at the same time.
    canonical: 'run-checks.js',
    targets: [
      { app: 'calculia', dest: 'scripts/checks/run-checks.js' },
      { app: 'ludia', dest: 'scripts/checks/run-checks.js' },
      { app: 'memofun', dest: 'scripts/checks/run-checks.js' },
      { app: 'okeymoney', dest: 'scripts/checks/run-checks.js' },
      { app: 'routime', dest: 'scripts/checks/run-checks.js' },
      { app: 'sinonimia', dest: 'scripts/checks/run-checks.js' },
      { app: 'teclatlon', dest: 'scripts/checks/run-checks.js' },
      { app: 'apptonomia/doc/templates', dest: 'scripts/checks/run-checks.js' }
    ]
  },
  {
    // npm run validate: the one local gate before a push. It never repeats a browser test on the same files.
    canonical: 'validate.js',
    targets: [
      { app: 'calculia', dest: 'scripts/checks/validate.js' },
      { app: 'ludia', dest: 'scripts/checks/validate.js' },
      { app: 'memofun', dest: 'scripts/checks/validate.js' },
      { app: 'okeymoney', dest: 'scripts/checks/validate.js' },
      { app: 'routime', dest: 'scripts/checks/validate.js' },
      { app: 'sinonimia', dest: 'scripts/checks/validate.js' },
      { app: 'teclatlon', dest: 'scripts/checks/validate.js' },
      { app: 'apptonomia', dest: 'scripts/checks/validate.js' },
      { app: 'apptonomia/doc/templates', dest: 'scripts/checks/validate.js' }
    ]
  },
  {
    // The sw.js VERSION gate: the live version (origin/main) decides the number of a change, so
    // parallel sessions never publish the same number and a version never goes back under it.
    canonical: 'check-version-bump.js',
    targets: [
      { app: 'calculia', dest: 'scripts/checks/check-version-bump.js' },
      { app: 'memofun', dest: 'scripts/checks/check-version-bump.js' },
      { app: 'okeymoney', dest: 'scripts/checks/check-version-bump.js' },
      { app: 'routime', dest: 'scripts/checks/check-version-bump.js' },
      { app: 'teclatlon', dest: 'scripts/checks/check-version-bump.js' },
      { app: 'ludia', dest: 'scripts/checks/check-version-bump.js' },
      { app: 'sinonimia', dest: 'scripts/checks/check-version-bump.js' },
      { app: 'apptonomia', dest: 'scripts/checks/check-version-bump.js' },
      { app: 'apptonomia/doc/templates', dest: 'scripts/checks/check-version-bump.js' }
    ]
  },
  {
    // Git hooks of the VERSION gate: pre-commit aligns sw.js, pre-push verifies it. sinonimia keeps
    // its own hooks (LFS, ingest) and gets the lines by hand, so it is not a target here.
    canonical: 'git-hooks/pre-commit',
    targets: [
      { app: 'apptonomia', dest: '.githooks/pre-commit' },
      { app: 'calculia', dest: '.githooks/pre-commit' },
      { app: 'memofun', dest: '.githooks/pre-commit' },
      { app: 'okeymoney', dest: '.githooks/pre-commit' },
      { app: 'routime', dest: '.githooks/pre-commit' },
      { app: 'teclatlon', dest: '.githooks/pre-commit' },
      { app: 'ludia', dest: '.githooks/pre-commit' },
      { app: 'apptonomia/doc/templates', dest: '.githooks/pre-commit' }
    ]
  },
  {
    // No edits and no commits in a main checkout. The pre-commit hook runs it.
    canonical: 'worktree-guard.js',
    targets: [
      { app: 'apptonomia', dest: 'scripts/checks/worktree-guard.js' },
      { app: 'calculia', dest: 'scripts/checks/worktree-guard.js' },
      { app: 'memofun', dest: 'scripts/checks/worktree-guard.js' },
      { app: 'okeymoney', dest: 'scripts/checks/worktree-guard.js' },
      { app: 'routime', dest: 'scripts/checks/worktree-guard.js' },
      { app: 'teclatlon', dest: 'scripts/checks/worktree-guard.js' },
      { app: 'ludia', dest: 'scripts/checks/worktree-guard.js' },
      { app: 'sinonimia', dest: 'scripts/checks/worktree-guard.js' },
      { app: 'apptonomia/doc/templates', dest: 'scripts/checks/worktree-guard.js' }
    ]
  },
  {
    // The publishing turn: one session publishes at a time. The pre-push hook runs it.
    canonical: 'publish-turn.js',
    targets: [
      { app: 'apptonomia', dest: 'scripts/checks/publish-turn.js' },
      { app: 'calculia', dest: 'scripts/checks/publish-turn.js' },
      { app: 'memofun', dest: 'scripts/checks/publish-turn.js' },
      { app: 'okeymoney', dest: 'scripts/checks/publish-turn.js' },
      { app: 'routime', dest: 'scripts/checks/publish-turn.js' },
      { app: 'teclatlon', dest: 'scripts/checks/publish-turn.js' },
      { app: 'ludia', dest: 'scripts/checks/publish-turn.js' },
      { app: 'sinonimia', dest: 'scripts/checks/publish-turn.js' },
      { app: 'apptonomia/doc/templates', dest: 'scripts/checks/publish-turn.js' }
    ]
  },
  {
    // sinonimia keeps its own pre-push (LFS) and gets the line by hand.
    canonical: 'git-hooks/pre-push',
    targets: [
      { app: 'apptonomia', dest: '.githooks/pre-push' },
      { app: 'calculia', dest: '.githooks/pre-push' },
      { app: 'memofun', dest: '.githooks/pre-push' },
      { app: 'okeymoney', dest: '.githooks/pre-push' },
      { app: 'routime', dest: '.githooks/pre-push' },
      { app: 'teclatlon', dest: '.githooks/pre-push' },
      { app: 'ludia', dest: '.githooks/pre-push' },
      { app: 'apptonomia/doc/templates', dest: '.githooks/pre-push' }
    ]
  },
  {
    // Commit subject limit. A new hook file, so sinonimia and apptonomia take it too.
    canonical: 'git-hooks/commit-msg',
    targets: [
      { app: 'calculia', dest: '.githooks/commit-msg' },
      { app: 'memofun', dest: '.githooks/commit-msg' },
      { app: 'okeymoney', dest: '.githooks/commit-msg' },
      { app: 'routime', dest: '.githooks/commit-msg' },
      { app: 'teclatlon', dest: '.githooks/commit-msg' },
      { app: 'ludia', dest: '.githooks/commit-msg' },
      { app: 'sinonimia', dest: '.githooks/commit-msg' },
      { app: 'apptonomia', dest: '.githooks/commit-msg' },
      { app: 'apptonomia/doc/templates', dest: '.githooks/commit-msg' }
    ]
  },
  {
    // The one shuffle of the suite (App.shuffle): questions and options of every test.
    canonical: 'shuffle-engine.js',
    targets: [
      { app: 'calculia', dest: 'assets/js/shuffle-engine.js' },
      { app: 'apptonomia/doc/templates', dest: 'assets/js/shuffle-engine.js' }
    ]
  },
  {
    canonical: 'carousel.js',
    targets: [
      { app: 'calculia', dest: 'assets/js/carousel.js' },
      { app: 'apptonomia/doc/templates', dest: 'assets/js/carousel.js' }
    ]
  },
  {
    // The service worker stores no redirected response (npm run test:sw-redirects). apptonomia has no service worker.
    canonical: 'check-sw-redirects.js',
    targets: [
      { app: 'calculia', dest: 'scripts/browser/check-sw-redirects.js' },
      { app: 'ludia', dest: 'scripts/browser/check-sw-redirects.js' },
      { app: 'memofun', dest: 'scripts/browser/check-sw-redirects.js' },
      { app: 'okeymoney', dest: 'scripts/browser/check-sw-redirects.js' },
      { app: 'routime', dest: 'scripts/browser/check-sw-redirects.js' },
      { app: 'sinonimia', dest: 'scripts/browser/check-sw-redirects.js' },
      { app: 'teclatlon', dest: 'scripts/browser/check-sw-redirects.js' }
    ]
  },
  {
    // The stylesheet organisation check, with the names of the pages, scripts and stylesheets. Each app
    // runs its copy in its own lint; apptonomia runs the original.
    canonical: 'check-suite-css.js',
    targets: [
      { app: 'calculia', dest: 'scripts/checks/check-suite-css.js' },
      { app: 'memofun', dest: 'scripts/checks/check-suite-css.js' },
      { app: 'routime', dest: 'scripts/checks/check-suite-css.js' },
      { app: 'teclatlon', dest: 'scripts/checks/check-suite-css.js' },
      { app: 'okeymoney', dest: 'scripts/checks/check-suite-css.js' },
      { app: 'ludia', dest: 'scripts/checks/check-suite-css.js' },
      { app: 'sinonimia', dest: 'scripts/checks/check-suite-css.js' }
    ]
  },
  {
    // The emoji check: Windows 10 must draw every emoji of the app. Each app runs its copy in its own
    // lint; apptonomia runs the original.
    canonical: 'check-emojis.js',
    targets: [
      { app: 'calculia', dest: 'scripts/checks/check-emojis.js' },
      { app: 'memofun', dest: 'scripts/checks/check-emojis.js' },
      { app: 'routime', dest: 'scripts/checks/check-emojis.js' },
      { app: 'teclatlon', dest: 'scripts/checks/check-emojis.js' },
      { app: 'okeymoney', dest: 'scripts/checks/check-emojis.js' },
      { app: 'ludia', dest: 'scripts/checks/check-emojis.js' },
      { app: 'sinonimia', dest: 'scripts/checks/check-emojis.js' },
      { app: 'apptonomia/doc/templates', dest: 'scripts/checks/check-emojis.js' }
    ]
  },
  {
    // The shape check. Each app runs its copy in its own lint: the shape it declares must match its files.
    canonical: 'check-shape.js',
    targets: [
      { app: 'calculia', dest: 'scripts/checks/check-shape.js' },
      { app: 'memofun', dest: 'scripts/checks/check-shape.js' },
      { app: 'routime', dest: 'scripts/checks/check-shape.js' },
      { app: 'teclatlon', dest: 'scripts/checks/check-shape.js' },
      { app: 'okeymoney', dest: 'scripts/checks/check-shape.js' },
      { app: 'ludia', dest: 'scripts/checks/check-shape.js' },
      { app: 'sinonimia', dest: 'scripts/checks/check-shape.js' }
    ]
  },
  {
    // The achievement check. Each app runs its copy in its own lint: the achievement screen
    // (celebrate) carries the short congratulation only, never the explanation.
    canonical: 'check-achievement.js',
    targets: [
      { app: 'calculia', dest: 'scripts/checks/check-achievement.js' },
      { app: 'memofun', dest: 'scripts/checks/check-achievement.js' },
      { app: 'routime', dest: 'scripts/checks/check-achievement.js' },
      { app: 'teclatlon', dest: 'scripts/checks/check-achievement.js' },
      { app: 'okeymoney', dest: 'scripts/checks/check-achievement.js' },
      { app: 'ludia', dest: 'scripts/checks/check-achievement.js' },
      { app: 'sinonimia', dest: 'scripts/checks/check-achievement.js' }
    ]
  },
  {
    // The file lock: checks and restores every protected file against scripts/checks/suite.lock.json.
    // Each app runs it in its own lint. What is locked is decided in suite-lock-files.js.
    canonical: 'suite-lock.js',
    targets: [
      { app: 'calculia', dest: 'scripts/checks/suite-lock.js' },
      { app: 'memofun', dest: 'scripts/checks/suite-lock.js' },
      { app: 'routime', dest: 'scripts/checks/suite-lock.js' },
      { app: 'teclatlon', dest: 'scripts/checks/suite-lock.js' },
      { app: 'okeymoney', dest: 'scripts/checks/suite-lock.js' },
      { app: 'ludia', dest: 'scripts/checks/suite-lock.js' },
      { app: 'sinonimia', dest: 'scripts/checks/suite-lock.js' }
    ]
  },
  {
    canonical: 'recall-card.js',
    targets: [
      { app: 'memofun', dest: 'assets/js/recall-card.js' },
      { app: 'apptonomia/doc/templates', dest: 'assets/js/recall-card.js' }
    ]
  },
  {
    // The suite i18n contract (strings.<locale>.js pairs). Every app had its own identical copy,
    // so a fix to the checker reached only the app it was made in.
    canonical: 'check-i18n.js',
    targets: [
      { app: 'calculia', dest: 'scripts/checks/i18n.js' },
      { app: 'memofun', dest: 'scripts/checks/i18n.js' },
      { app: 'okeymoney', dest: 'scripts/checks/i18n.js' },
      { app: 'routime', dest: 'scripts/checks/i18n.js' },
      { app: 'teclatlon', dest: 'scripts/checks/i18n.js' },
      { app: 'ludia', dest: 'scripts/checks/i18n.js' },
      { app: 'sinonimia', dest: 'scripts/checks/i18n.js' },
      { app: 'apptonomia', dest: 'scripts/checks/i18n.js' },
      { app: 'apptonomia/doc/templates', dest: 'scripts/checks/i18n.js' }
    ]
  },
  {
    // The protected-documents check: roles.md must equal the canon, and the README and CLAUDE.md
    // shared sections must match the template. Each app runs its copy in its own lint, against the
    // canon found through SUITE_CANON_DIR (CI) or ../apptonomia (local).
    canonical: 'check-suite-docs.js',
    targets: [
      { app: 'calculia', dest: 'scripts/checks/check-suite-docs.js' },
      { app: 'memofun', dest: 'scripts/checks/check-suite-docs.js' },
      { app: 'routime', dest: 'scripts/checks/check-suite-docs.js' },
      { app: 'teclatlon', dest: 'scripts/checks/check-suite-docs.js' },
      { app: 'okeymoney', dest: 'scripts/checks/check-suite-docs.js' },
      { app: 'ludia', dest: 'scripts/checks/check-suite-docs.js' },
      { app: 'sinonimia', dest: 'scripts/checks/check-suite-docs.js' }
    ]
  },
  {
    // The i18n guide check: the shared block and the shared validation paragraph of the suite template
    // (doc/templates/doc/{en,es}/i18n.md). Runs in each app's lint.
    canonical: 'check-suite-i18n-doc.js',
    targets: [
      { app: 'calculia', dest: 'scripts/checks/check-suite-i18n-doc.js' },
      { app: 'memofun', dest: 'scripts/checks/check-suite-i18n-doc.js' },
      { app: 'routime', dest: 'scripts/checks/check-suite-i18n-doc.js' },
      { app: 'teclatlon', dest: 'scripts/checks/check-suite-i18n-doc.js' },
      { app: 'okeymoney', dest: 'scripts/checks/check-suite-i18n-doc.js' },
      { app: 'ludia', dest: 'scripts/checks/check-suite-i18n-doc.js' },
      { app: 'sinonimia', dest: 'scripts/checks/check-suite-i18n-doc.js' }
    ]
  },
  {
    // The protected roles document, one per language. The whole file must equal the canon; check-suite-docs.js
    // fails on any hand edit in each app's lint. This entry replicates the canon to every sibling.
    from: 'doc/en/roles.md',
    targets: [
      { app: 'calculia', dest: 'doc/en/roles.md' },
      { app: 'ludia', dest: 'doc/en/roles.md' },
      { app: 'memofun', dest: 'doc/en/roles.md' },
      { app: 'okeymoney', dest: 'doc/en/roles.md' },
      { app: 'routime', dest: 'doc/en/roles.md' },
      { app: 'sinonimia', dest: 'doc/en/roles.md' },
      { app: 'teclatlon', dest: 'doc/en/roles.md' }
    ]
  },
  {
    from: 'doc/es/roles.md',
    targets: [
      { app: 'calculia', dest: 'doc/es/roles.md' },
      { app: 'ludia', dest: 'doc/es/roles.md' },
      { app: 'memofun', dest: 'doc/es/roles.md' },
      { app: 'okeymoney', dest: 'doc/es/roles.md' },
      { app: 'routime', dest: 'doc/es/roles.md' },
      { app: 'sinonimia', dest: 'doc/es/roles.md' },
      { app: 'teclatlon', dest: 'doc/es/roles.md' }
    ]
  },
  // Accessibility and the user: one document for the whole suite. Same rules as roles.md; a new app gets it from the template.
  {
    from: 'doc/en/accessibility.md',
    targets: [
      { app: 'calculia', dest: 'doc/en/accessibility.md' },
      { app: 'ludia', dest: 'doc/en/accessibility.md' },
      { app: 'memofun', dest: 'doc/en/accessibility.md' },
      { app: 'okeymoney', dest: 'doc/en/accessibility.md' },
      { app: 'routime', dest: 'doc/en/accessibility.md' },
      { app: 'sinonimia', dest: 'doc/en/accessibility.md' },
      { app: 'teclatlon', dest: 'doc/en/accessibility.md' },
      { app: 'apptonomia/doc/templates', dest: 'doc/en/accessibility.md' }
    ]
  },
  {
    from: 'doc/es/accesibilidad.md',
    targets: [
      { app: 'calculia', dest: 'doc/es/accesibilidad.md' },
      { app: 'ludia', dest: 'doc/es/accesibilidad.md' },
      { app: 'memofun', dest: 'doc/es/accesibilidad.md' },
      { app: 'okeymoney', dest: 'doc/es/accesibilidad.md' },
      { app: 'routime', dest: 'doc/es/accesibilidad.md' },
      { app: 'sinonimia', dest: 'doc/es/accesibilidad.md' },
      { app: 'teclatlon', dest: 'doc/es/accesibilidad.md' },
      { app: 'apptonomia/doc/templates', dest: 'doc/es/accesibilidad.md' }
    ]
  },
  {
    // The code of conduct, both languages, linked from the README's contributing section. The whole file must equal
    // the canon (apptonomia/CODE_OF_CONDUCT*.md); check-suite-docs.js fails on any difference in each app's lint.
    from: 'CODE_OF_CONDUCT.md',
    targets: [
      { app: 'calculia', dest: 'CODE_OF_CONDUCT.md' },
      { app: 'ludia', dest: 'CODE_OF_CONDUCT.md' },
      { app: 'memofun', dest: 'CODE_OF_CONDUCT.md' },
      { app: 'okeymoney', dest: 'CODE_OF_CONDUCT.md' },
      { app: 'routime', dest: 'CODE_OF_CONDUCT.md' },
      { app: 'sinonimia', dest: 'CODE_OF_CONDUCT.md' },
      { app: 'teclatlon', dest: 'CODE_OF_CONDUCT.md' }
    ]
  },
  {
    from: 'CODE_OF_CONDUCT.es.md',
    targets: [
      { app: 'calculia', dest: 'CODE_OF_CONDUCT.es.md' },
      { app: 'ludia', dest: 'CODE_OF_CONDUCT.es.md' },
      { app: 'memofun', dest: 'CODE_OF_CONDUCT.es.md' },
      { app: 'okeymoney', dest: 'CODE_OF_CONDUCT.es.md' },
      { app: 'routime', dest: 'CODE_OF_CONDUCT.es.md' },
      { app: 'sinonimia', dest: 'CODE_OF_CONDUCT.es.md' },
      { app: 'teclatlon', dest: 'CODE_OF_CONDUCT.es.md' }
    ]
  },
  {
    // The pre-paint locale script: <html lang> before the first paint, and the text too when the
    // engine is already loaded. Its settings are data attributes on its <script> tag.
    canonical: 'prepaint.js',
    targets: [
      { app: 'apptonomia', dest: 'assets/js/prepaint.js' },
      { app: 'apptonomia/doc/templates', dest: 'assets/js/prepaint.js' },
      { app: 'calculia', dest: 'assets/js/prepaint.js' },
      { app: 'ludia', dest: 'assets/js/prepaint.js' },
      { app: 'memofun', dest: 'assets/js/prepaint.js' },
      { app: 'okeymoney', dest: 'assets/js/prepaint.js' },
      { app: 'routime', dest: 'assets/js/prepaint.js' },
      { app: 'sinonimia', dest: 'assets/js/prepaint.js' },
      { app: 'teclatlon', dest: 'assets/js/prepaint.js' }
    ]
  },
  {
    // What Cloudflare must not publish: one list for every site.
    from: 'doc/templates/.assetsignore',
    targets: [
      { app: 'apptonomia', dest: '.assetsignore' },
      { app: 'calculia', dest: '.assetsignore' },
      { app: 'ludia', dest: '.assetsignore' },
      { app: 'memofun', dest: '.assetsignore' },
      { app: 'okeymoney', dest: '.assetsignore' },
      { app: 'routime', dest: '.assetsignore' },
      { app: 'sinonimia', dest: '.assetsignore' },
      { app: 'teclatlon', dest: '.assetsignore' }
    ]
  },
  {
    // The CI gate of the apps. apptonomia keeps its own workflow: the portal has no service worker.
    from: 'doc/templates/.github/workflows/validate.yml',
    targets: [
      { app: 'calculia', dest: '.github/workflows/validate.yml' },
      { app: 'ludia', dest: '.github/workflows/validate.yml' },
      { app: 'memofun', dest: '.github/workflows/validate.yml' },
      { app: 'okeymoney', dest: '.github/workflows/validate.yml' },
      { app: 'routime', dest: '.github/workflows/validate.yml' },
      { app: 'sinonimia', dest: '.github/workflows/validate.yml' },
      { app: 'teclatlon', dest: '.github/workflows/validate.yml' }
    ]
  },
  {
    // The AI-agent pointers: AGENTS.md and agent.md are compatibility pointers to CLAUDE.md, the same text in
    // every app. apptonomia's copy is the canon; it is replicated to the siblings and to the new-app template. The suite lock
    // protects them.
    from: 'AGENTS.md',
    targets: [
      { app: 'calculia', dest: 'AGENTS.md' },
      { app: 'ludia', dest: 'AGENTS.md' },
      { app: 'memofun', dest: 'AGENTS.md' },
      { app: 'okeymoney', dest: 'AGENTS.md' },
      { app: 'routime', dest: 'AGENTS.md' },
      { app: 'sinonimia', dest: 'AGENTS.md' },
      { app: 'teclatlon', dest: 'AGENTS.md' },
      { app: 'apptonomia/doc/templates', dest: 'AGENTS.md' }
    ]
  },
  {
    from: 'agent.md',
    targets: [
      { app: 'calculia', dest: 'agent.md' },
      { app: 'ludia', dest: 'agent.md' },
      { app: 'memofun', dest: 'agent.md' },
      { app: 'okeymoney', dest: 'agent.md' },
      { app: 'routime', dest: 'agent.md' },
      { app: 'sinonimia', dest: 'agent.md' },
      { app: 'teclatlon', dest: 'agent.md' },
      { app: 'apptonomia/doc/templates', dest: 'agent.md' }
    ]
  }
];

// Documents (.md) are compared line endings aside, as the other document checks do (a copy written with CRLF
// is not drift). Scripts and git hooks are compared byte for byte: a CRLF hook is a real change.
function sha256(file) {
  const raw = fs.readFileSync(file);
  const data = file.endsWith('.md') ? Buffer.from(raw.toString('utf8').replace(/\r\n/g, '\n'), 'utf8') : raw;
  return crypto.createHash('sha256').update(data).digest('hex');
}

function onlyFilter() {
  const at = process.argv.indexOf('--only');
  if (at === -1) return () => true;
  const names = String(process.argv[at + 1] || '').split(',').filter(Boolean);
  return (app) => names.includes(app);
}

function main() {
  const apply = process.argv.includes('--apply');
  const wanted = onlyFilter();
  let drift = 0;

  for (const file of FILES) {
    const canonical = file.from ? path.join(APP_ROOT, file.from) : path.join(SUITE_DIR, file.canonical);
    const canonicalHash = sha256(canonical);

    for (const t of file.targets) {
      if (!wanted(t.app)) continue;
      const dest = path.join(SUITE_ROOT, t.app, t.dest);
      const rel = path.join(t.app, t.dest);
      const exists = fs.existsSync(dest);
      if (exists && sha256(dest) === canonicalHash) {
        console.log(`ok       ${rel}`);
        continue;
      }
      drift += 1;
      if (apply) {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.copyFileSync(canonical, dest);
        console.log(`${exists ? 'updated ' : 'created '}  ${rel}`);
      } else {
        console.log(`${exists ? 'drift   ' : 'missing '}  ${rel}`);
      }
    }
  }

  // The locks follow the copies: record them after an apply, so no sync leaves one behind.
  if (apply && require('./suite-lock.js').refreshCopies() > 0) process.exitCode = 1;
  if (!apply && drift > 0) {
    console.log(`\n${drift} copy(ies) differ from their canonical file in scripts/suite/. Run with --apply.`);
    process.exitCode = 1;
  }
}

// The exports come first: suite-lock-files.js reads them while main() runs.
module.exports = { FILES };

if (require.main === module) main();
