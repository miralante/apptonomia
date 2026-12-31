# Technical reference — Apptonomia metaproject

> 🌐 **Other language:** [Español](../es/tecnico.md)

This document is the **technical reference** for the Apptonomia
metaproject: the file-by-file breakdown of the landing, the
architecture of the cross-project plumbing, the i18n system, and
the deploy contract. For per-sibling architecture, read each
sibling's own `doc/<lang>/technical.md`.

---

## 1. Repository layout

```
apptonomia/
├── index.html                       ← The landing itself (seven cards)
├── _headers                         ← Cloudflare HTTP security headers
├── wrangler.toml                    ← Cloudflare Workers + static-assets config
├── 404.html                         ← Cloudflare fallback for unmatched paths
├── assets/js/
│   ├── i18n.js                      ← Shared i18n engine (window.App.i18n)
│   ├── prepaint.js                  ← Pre-paint translation pass, in <head>
│   ├── script.js                    ← Landing behaviour on top of the engine
│   ├── strings.es.js                ← es UI copy
│   └── strings.en.js                ← en UI copy
├── assets/css/
│   ├── suite-base.css               ← Shared base of the suite, the one the apps load (synced)
│   ├── brand.css                    ← The portal's accent colours and its --suite-* values
│   └── locale-picker.css            ← Shared settings drawer
├── css/
│   └── styles.css                   ← The portal's own tokens and components
├── assets/
│   ├── fonts/                       ← Atkinson Hyperlegible + Nunito (woff2)
│   ├── icons/                       ← Favicon, PWA icons
│   └── og-image.png (+ og-image.svg source)  ← Open Graph image
├── about/                           ← "About this project" sub-page
├── legal/                           ← Legal sub-page
├── team/                            ← "Team" sub-page
├── project/                         ← "Project" sub-page
├── doc/                             ← This folder (bilingual docs + templates)
├── graphify-out-meta/               ← Cross-project knowledge graph
│   ├── graph.json                   ← Thin index (one node per sibling)
│   └── graph.html                   ← Visual rendering
├── scripts/
│   ├── check.js                     ← Structural lint + i18n parity
│   ├── check-forbidden-terms.js     ← Blocklist scan for "discapacidad" / etc.
│   ├── sync-graphify-skill.js       ← Cross-project graphify sync
│   ├── build-meta-graph.js          ← Rebuild graphify-out-meta from sibling graphs
│   ├── build-head.js                ← Idempotent SEO/OG/Twitter regeneration
│   ├── sync-cloudflare-skills.js     ← Sync Cloudflare-related skills into a sibling
│   └── rename-doc-lowercase.js      ← One-off doc filename lowercaser
├── CLAUDE.md                        ← Operational handbook + suite policies
├── CI-CD.md                    ← Deploy runbook (the canonical one)
├── README.md, README.es.md          ← Public intro (es + en)
├── CONTRIBUTING.md, .es.md          ← Contribution workflow
├── CODE_OF_CONDUCT.md, .es.md       ← Contributor Covenant
├── SECURITY.md, .es.md              ← Vulnerability disclosure
├── LICENSE                          ← GNU AGPL v3.0
└── og-image.png, og-image.svg        ← Open Graph image
```

---

## 2. The landing (`index.html`)

`index.html` is a single static HTML file. It contains:

- The `<head>` with the SEO metadata, Open Graph, Twitter Card,
  JSON-LD `ItemList`, canonical URL and the `<html lang>` tag.
- The shared i18n engine (`assets/js/i18n.js`), loaded before the strings
  files. It resolves the locale: `?lang=`, then the stored choice,
  then the browser languages (the first supported one, scanning the
  whole list), then `en`.
- The pre-paint `<script>` (`assets/js/prepaint.js`), in the `<head>`,
  before the stylesheets and the engine. It sets `<html lang>` and the
  page title before the first paint; the engine translates the text when it loads.
- The landing `<script>` (`assets/js/script.js`), which handles the
  in-place language change from the picker, the footer injector and
  the back-forward cache reload.
- The `<body>` with the seven cards, each rendered from a data
  attribute that maps to the active locale's `strings.<locale>.js`.

The landing does **not** render content from a database. Every
piece of UI text lives in `assets/js/strings.<locale>.js`, and the
landing is a pure static file.

### 2.1 i18n engine

It is the engine of the suite: the `scripts/suite/i18n-core.js` block, with the portal's constants above it. How it chooses the
language is in [`i18n.md`](i18n.md).

When the language changes, the portal is painted again without reloading (`window.LocalePicker.repaint(fn)`, in
`assets/js/script.js`). That choice is the only thing it saves.

## 3. The cross-project plumbing

### 3.1 `scripts/sync-graphify-skill.js`

The sanctioned tool for the graphify skill files of the siblings. Shared code and
documents have their own sync scripts in `scripts/suite/` (§6.1.1). It has four
sub-commands:

| Sub-command | What it does |
|---|---|
| `sync --check` (default) | Reports which siblings are drifted from `~/.claude/skills/graphify/`, without changing anything. |
| `sync --apply` | Copies `SKILL.md` + `references/` into each sibling's `.claude/skills/graphify/`. Never overwrites `.graphifyignore` or `.graphify_*` runtime state files. |
| `update --check` | Reports stale per-project graphs (HEAD != `Built from commit:` field of `GRAPH_REPORT.md`). |
| `update --apply` | Refreshes stale per-project graphs and rebuilds `graphify-out-meta/graph.json` + `graph.html`. Pass `--all` to include the metaproject itself; pass `--target <slug>` to scope to one sibling. |
| `ask <slug> <question>` | Runs `python -m graphify query <question> --graph <slug>/graphify-out/graph.json` from the metaproject root. Sets `cwd` to the sibling so `.graphifyignore` still applies. |

The script is intentionally minimal: no npm dependencies,
sha256-compares `SKILL.md`, fail-loud on any cross-project edit
that's not on the whitelist (`SKILL.md` + `references/` only —
never the siblings' own `sw.js`).

### 3.2 The meta-graph (`graphify-out-meta/`)

`graph.json` holds one node per sibling plus two edge kinds:

- **Similarity edges (undirected)**: pairs of siblings that share
  ≥2 normalised community names across their per-project graphs.
- **Hierarchy edges (directed, `parent_of`)**: `apptonomia →
  <sibling>`, reflecting that the metaproject carries the
  cross-project plumbing.

The meta-graph is regenerated by `scripts/build/build-meta-graph.js`
after each `update --apply` run. It is not the source of truth
for any sibling — each sibling's own `graphify-out/graph.json` is.

### 3.3 Per-sibling deep graphs

Each sibling's repo has its own `graphify-out/graph.json`,
built by running `graphify update .` inside that sibling. The
metaproject's `scripts/sync-graphify-skill.js ask` is the
orchestrated way to query those graphs from the metaproject root
without `cd`-ing into the sibling.

#### Querying a sibling from apptonomia

For any codebase question about a single project, prefer the
per-project graph before reading source files. Two ways to invoke
it:

**From inside the sibling (the manual path — what each sibling's
own `CLAUDE.md` says):**

```
cd <project>
graphify query "<question>"
graphify path "<A>" "<B>"
graphify explain "<concept>"
```

**From apptonomia (the orchestrated path — what the metaproject
root does on behalf of any agent working here):**

```
# Default: query the sibling's deep graph from apptonomia, no `cd` needed.
node scripts/sync-graphify-skill.js ask <slug> "<question>"

# Equivalent to graphify explain on that sibling's graph.
node scripts/sync-graphify-skill.js ask <slug> "<concept>" --type explain

# Cap output tokens or switch to DFS traversal.
node scripts/sync-graphify-skill.js ask <slug> "<question>" --budget 800 --raw

# Refresh the sibling's graph before answering (auto-rebuild only when stale).
# Recommended when the sibling code has changed since its last build.
node scripts/sync-graphify-skill.js ask --refresh-if-stale <slug> "<question>"
```

`ask` validates that `<slug>` is one of the seven siblings, resolves
`<sibling>/graphify-out/graph.json` (or `--graph <path>` if you
pass it explicitly), sets cwd to the sibling so `.graphifyignore`
and other defaults still apply, then runs
`python -m graphify query "<question>"` inheriting stdout/stderr.
It propagates graphify's exit code, so a non-zero answer still
surfaces as a failed command.

#### Refresh flags

The per-project graph is built by `graphify update .` and stays on
disk until rebuilt. By default `ask` will answer whatever the
current graph says; if the sibling's `HEAD` has moved past the
commit recorded in `graphify-out/GRAPH_REPORT.md`, the script
prints a one-line warning (`NOTE: graph is COMMITS-SINCE-BUILD`)
and proceeds. To avoid stale answers without a manual `update
--apply`, two flags are available:

- `--refresh-if-stale` — run `graphify update .` in the sibling
  first, but only when its graph is actually stale. Silently skips
  when fresh. **This is the recommended flag for agents** — combine
  it with every `ask` so the answer reflects the latest code.
- `--refresh` — always rebuild, even when the graph is fresh. Use
  after a non-git change (e.g. generated files, a `gitignore`
  tweak) or to force a clean baseline.
- `--refresh-force` and `--refresh-if-stale-force` — variants of
  the above that pass `--force` through to `graphify update .`,
  overriding graphify's safety guard that refuses to overwrite a
  smaller graph with an older (larger) one. Use when the corpus
  has legitimately shrunk (entries/files deleted) and the new
  size is known to be correct. Without `-force`, those rebuilds
  fail with the warning `new graph has N nodes but existing
  graph.json has M` and the script falls back to the stale graph
  for the query.

Both flags only touch the sibling's `graphify-out/`; the
meta-graph at `graphify-out-meta/` is **not** regenerated here. Run
`node scripts/sync-graphify-skill.js update --apply` separately
when the meta-graph needs an update (e.g. after several siblings
have been refreshed).

#### Which path to use

- A question **about a specific sibling** (`calculia`'s Wallet
  keypad, `memofun`'s `App.decks`, `routime`'s
  `tools/differences`, etc.) → **always use `ask <slug>` from
  apptonomia**, never the meta-graph. The meta-graph is one node
  per project; it can't tell you anything about a specific
  activity inside a project. The skill's "Fast path — existing
  graph" rule applies here too: if
  `<sibling>/graphify-out/graph.json` exists, the script jumps
  straight to `graphify query` and skips re-extraction.
- A **cross-project comparison** ("which siblings share the X
  community?", "how does `apptonomia` relate to `calculia`?") →
  use the meta-graph at
  [graphify-out-meta/graph.json](../../graphify-out-meta/graph.json) (or
  `graphify-out-meta/graph.html` for the visual).
- `graphify path "<A>" "<B>"` and `graphify --type path_query`
  need two positional labels, which `ask` doesn't take — run
  those from inside the sibling instead.

---

## 4. i18n

It is in [`i18n.md`](i18n.md): how the language is chosen, which files there are and how to add another one. In the portal, the texts are in
`assets/js/strings.<locale>.js` and `npm run test:i18n` checks their parity.

## 5. Deploy

It is in [`CI-CD.md`](../../CI-CD.md): how it is published, the headers and the cache. The portal has no
service worker. In its CSP, `style-src` allows `'unsafe-inline'` for the styles of the first paint; inline scripts are not
allowed.

## 6. Testing

There is no `npm test` in this repo. The structural check is
`node scripts/checks/check.js`, which:

1. Verifies that every `.js` file in the shipped tree parses.
2. Verifies that `_redirects` stays within Cloudflare's per-file
   limits.
3. Verifies that `_headers` stays within Cloudflare's per-file
   limit of 100 header rules.
4. Verifies that no shipped file exceeds 25 MB (Cloudflare's
   per-file limit).

The `check-forbidden-terms.js` script scans the landing tree for
clinical terms that should not appear on public surfaces (see
[`../../CLAUDE.md`](../../CLAUDE.md) §B.3 for the rule).

### 6.1 Running the gate in every project

Each sibling exposes its structural gate under the same npm script name, so
the command does not depend on which folder you are in:

```
cd ../apptonomia && npm run lint
cd ../calculia   && npm run lint
cd ../ludia      && npm run lint
cd ../memofun    && npm run lint
cd ../okeymoney  && npm run lint
cd ../routime    && npm run lint
cd ../sinonimia  && npm run lint
cd ../teclatlon  && npm run lint
```

In apptonomia, `npm run lint` runs its checks at the same time with
`scripts/suite/run-checks.js`: `i18n.js --html`, `check.js`, the shared markup, the file lock and the secrets. Each app's CI runs the same command
(`.github/workflows/validate.yml`).

`npm run lint:suite`, run from apptonomia, executes
`scripts/suite/lint-suite-sync.js` over the seven siblings. It prints one line
per check and exits non-zero on any difference. It is the local, cross-repo
view; it does not replace the per-app CI, because every app is its own git
repository.

`npm run lint:suite` also runs the file lock (§6.1.1). The tests that prove the
tools work are `npm run test:lock` (the file lock), `npm run test:ci-cd-doc`
(replicate and check of CI-CD.md) and `npm run test:i18n-doc` (the i18n-guide check).

Sinonimia is by far the slowest app. It syntax-checks about 3,000 dictionary
shards and then loads them all into memory, which takes much longer on a
OneDrive-synced folder than in CI on Linux.

#### 6.1.1 The file lock

The lock detects a change nobody reviewed in a protected file, and puts the original content back. It treats
every file the same way, whether it is code, a document, a test or a git hook.

| Piece | Where | What it does |
|---|---|---|
| Tool | `scripts/suite/suite-lock.js`, copied to `scripts/checks/suite-lock.js` of each app | checks, restores and records |
| List | `scripts/suite/suite-lock-files.js` | decides which files are locked; the only list |
| Record | `scripts/checks/suite.lock.json` of each repository | one entry per file |

Each entry has a type and the git blob id of the content:

| Type | Which files | Its original |
|---|---|---|
| `copy` | the files and marked blocks (`file#block`) that the sync scripts write | the file in apptonomia |
| `rendered` | the SECURITY files, `CI-CD.app.md`, `404.html`, `celebration/index.html` and the production smoke files | the template with the app's values |
| `reviewed` | `CLAUDE.md`, the README, contributing and i18n guides; in apptonomia, also the shared documents and every file of `scripts/suite/` and `doc/templates/` | the last reviewed version, kept by git |

A file that carries a marked block is locked only inside the block. The rest of each app (pages, strings, data,
`sw.js`) is not locked.

Commands, from `apptonomia/`. `--file <path>` limits any of them to one file:

```bash
node scripts/suite/suite-lock.js                         # check every app, change nothing
node scripts/suite/suite-lock.js --restore --only <app>  # put the recorded content back
node scripts/suite/suite-lock.js --lock --only <app>     # record the current content, once reviewed
```

From an app, `node scripts/checks/suite-lock.js [--restore]` does the same for that app.

- **Restoring.** The content comes from the original in apptonomia or from git, and is used only if it matches the
  record. The replaced version is first saved in `.git/suite-lock-backup/` of that repository. In a shallow clone an
  old version may be missing: run `git fetch --unshallow`.
- **Recording.** A copy or a rendering is recorded from its original, so an edited copy is refused. A sync script run
  with `--apply` records the copies and renderings by itself; reviewed files change only with `--lock`.
- **Changing an original.** Edit it in apptonomia, run its sync script with `--apply`, and record apptonomia.
- **Locking another file.** Add it to `REVIEWED` in the list, or to the table of its sync script if it is a copy.
- **Committing.** The record goes in the same commit as the files it records.
- **Limit.** The lock stops mistakes, not intent: whoever can edit a file can also record it. The review of the diff
  covers that.

### 6.2 Smoke tests across the suite

A "smoke" test checks that an app still loads and that its shared structure
holds. It is not a functional test: it does not play an activity or check a
word list. Each row names the canonical file, the copies that the sync scripts
write, and where the test runs. Copies are never edited by hand.

| Test | Canonical file | Copies | Runs | Blocks a merge? |
|---|---|---|---|---|
| Page-structure smoke, `tests/smoke.spec.js` | `scripts/suite/smoke.spec.js` | every app, by `sync-suite-test-kit.js` | `npm run test:ui` in `validate.yml` | yes |
| Deck header contract, `tests/shape-smoke.spec.js` | `scripts/suite/shape-smoke.spec.js` | every app; it runs only for `shape: deck-driven` | `npm run test:ui` | yes |
| Settings drawer and language picker in the app, `tests/config.spec.js` | `scripts/suite/config.spec.js` | every app, by `sync-suite-test-kit.js` | `npm run test:ui` | yes |
| Settings drawer and language picker, in full | `scripts/suite/settings.spec.js`, `scripts/suite/picker-smoke.js` and the settings part of `ui-smoke.js` | none: they run once, on the app of the template | `node scripts/checks/check-template.js --ui` in apptonomia | yes, in apptonomia |
| Header, footer, 404 and celebration page, in full | `scripts/suite/page-parts.spec.js` | none: it runs once, on the app of the template | `node scripts/checks/check-template.js --ui` in apptonomia | yes, in apptonomia |
| UI crawler, `scripts/browser/ui-smoke.js` | `scripts/suite/ui-smoke.js` | every app, by `sync-suite-crawler.js`; teclatlon keeps its own | `npm run test:crawl` (CI splits its routes over four jobs, `UI_SMOKE_SHARD=1/4`; each walks two at a time, `UI_SMOKE_WORKERS`) | yes |
| Activity tests | none: `scripts/browser/smoke.js` in routime, `scripts/browser/run-activity-tests.js` in calculia | routime, calculia | `npm run test:activities` | yes in both |
| Text contrast, `scripts/browser/contrast/` | `scripts/suite/contrast/` | every app, by `sync-whole-files.js` | `npm run test:contrast` | yes |
| Service-worker precache smoke, `scripts/checks/smoke-sw.js` | `doc/templates/scripts/checks/smoke-sw.js` (not synced yet) | each app, forked | `npm run test:sw` | yes |
| Production smoke, `scripts/checks/smoke-prod.js` and `smoke-prod.yml` | `doc/templates/`, rendered by `sync-ci-cd.js` | each app | after every push to `main` and every 6 hours | no: it reports only |
| Publication check, `scripts/checks/check-deploy.js` | `scripts/suite/check-deploy.js` | every app, by `sync-whole-files.js` | in `smoke-prod.yml` | no: it reports only |

Known state at the time of writing:

- **The service-worker smoke has forked.** The seven app copies differ from the
  template, which is 57 lines and needs `scripts/dev/serve.js` and
  `scripts/checks/sw-files.js`. Only `serve.js` exists in the apps. Making them
  equal is a per-app change, because each copy gates that app's CI.

Triggers:

- A change to a canonical smoke file: edit it in `apptonomia/scripts/suite/`
  (or in `doc/templates/` for the production and service-worker smokes), then run
  its sync script. Never edit a copy.
- A new smoke script in an app: add its npm script name to this table and to the
  app's `validate.yml`, or say in the table why it runs by hand.
- A change to a smoke's behaviour: run the app's `npm run` command for it before
  reporting the change done.

### 6.2.1 A shared part is tested once

This is the rule for new parts and new tests, in every app of the suite.

1. **The full test of a shared part runs once, in apptonomia**, on the app that the template builds
   (`node scripts/checks/check-template.js --ui`, which its CI runs). A shared part is one that a sync script
   copies or that the template renders: the header, the footer, the settings drawer, the language picker,
   the rewards, the engines.
2. **An app does not repeat that test.** It keeps three things:
   - the check that its copy is the original (`suite-lock.js`, `check-drift.js`), with no browser;
   - one short test that the part works there: it opens, it does its main job and it raises no error;
   - the tests of what is only its own: activities, content, routes, its colours and its settings.
3. **What depends on the app is tested in the app**, even when the tool is shared: the contrast (each app has its
   colours), the crawler (each app has its routes), the service worker (each app has its list of files) and
   the narrow screen (each app has its texts).
4. **A repeated test is removed only after its full test passes on the template.** Break the part on purpose first:
   the template test must fail.
5. **A fault that only one app shows** gets its test in that app. If the cause is in the shared part, the test goes
   to the template too.

The settings drawer, the language picker, the header, the footer, the 404 and the celebration page follow this
rule. `tests/smoke.spec.js` opens in each app the pages that every app has and checks that the parts are there, in
order and with no error; it also checks what each app declares: its activities, its menus and its stars. The crawler still tests in each app its sounds,
the text size that an older version of the app saved, and its own data: each app has its own code for them.

Before adding a test, ask what could make it fail in one app and not in the others. If the answer is
"nothing", it belongs to the template.

---

## 7. Housekeeping scripts

The `scripts/` folder holds one-off Node scripts that have proven
useful during development. They are plain Node, no dependencies:

- `build-head.js` — idempotent SEO/OG/Twitter regeneration.
  Run after changing the SEO copy or the JSON-LD `ItemList`.
- `build-meta-graph.js` — rebuilds `graphify-out-meta/` from each
  sibling's `graphify-out/`. Usually invoked by
  `sync-graphify-skill.js update --apply`.
- `rename-doc-lowercase.js` — one-off helper used by the in-flight
  rename refactor in some siblings. Idempotent.

None of these scripts run automatically in CI. Each one is
explicit.

---

## 8. Working with several sessions

The rules are in `CLAUDE.md` §3.2. This section holds the practical detail.

### 8.1 Worktrees

Create them outside OneDrive, one folder per task with the apps side by side: `D:\worktrees-<task>\<app>`. The checks compare each app with the folders beside it, so keep an `apptonomia` worktree next to the apps when the change touches a shared original.

The rule is mandatory and `scripts/checks/worktree-guard.js` enforces it twice. The pre-commit hook refuses a commit in a main checkout. A PreToolUse hook of each agent refuses the edit of a versioned file there, and records every edit (time, agent, session, worktree, file) in `.git/edit-log.jsonl`; `who` lists it with the uncommitted work of every checkout. The agent hooks are set up once per machine, from the examples in `scripts/suite/agent-hooks/` (`<SUITE_ROOT>` is the folder that holds the apps): Claude Code takes them in its `settings.json`, Codex in `$CODEX_HOME/hooks.json`, where each new or changed hook must be trusted with `/hooks`. They see edit tools only: a file written by a script passes and is stopped at commit. Tests: `npm run test:worktree-guard`.

### 8.2 Test ports

Each app has its own default port in `playwright.config.js`, so the suites of two apps never meet on a server: apptonomia 4173, sinonimia 4174, calculia 4175, ludia 4176, okeymoney 4177, routime 4178, memofun 4179, teclatlon 4180. A new app takes the next free one. `PORT` changes it (`PORT=4300 npm run test:ui`), which two worktrees of the same app need when they test at once.

No app reuses a server that is already on its port: a run that finds it taken fails instead of testing another worktree's files.

Two full validations at once also overload the machine and cause click timeouts.

### 8.3 Publishing turn

Announce your turn when you start validating, not only when you publish: a validation takes hours. Push only what passed validation on top of the latest `origin/main`: if it moved, rebase and validate again. When a shared original changes, the turn covers every app that takes the copy, apptonomia first.

The turn is also a file, `.git/publish-turn.json`, shared by all the worktrees of a repository and never committed. `scripts/checks/publish-turn.js` takes, shows and releases it (`take`, `status`, `release`), and the pre-push hook refuses a push while another worktree holds it. A free or expired turn blocks nobody. With `--repos`, the holder in each other repository is its worktree beside the current one (`<folder>/<repo>`), and `take` refuses if it is missing. It only works on this machine: it does not reach another computer, a cloud session or Dependabot, and two sessions that share a checkout count as one. Its test: `npm run test:publish-turn`.

Two checks stand between a change and `main`. `npm run validate` stamps the files it passed (`.git/suite-validate.json`) and the pre-push hook refuses others (`npm run test:validate-stamp`). On GitHub, `scripts/suite/require-ci.js` shows, sets (`--apply`) and removes (`--remove`) the rule that takes into `main` only a commit whose `gate` job passed, administrators included; setting it needs the user's approval.

### 8.4 Background runs

A run started by a session dies when the session ends. Before handing over or waiting for a turn, check that it is still running, and tell the waiting sessions if it is not.

<!-- suite:technical:begin -->
## C. Common technique of the suite

This block is the same in every app and is locked: it is changed in
`apptonomia/doc/templates/doc/en/technical.md` and replicated. What an app does differently is in the rest of
this document, with the reason.

### C.1 The shape

- Every app is a **static site**: HTML, CSS and JavaScript with no frameworks and no build step. The root of
  the repository is what gets published.
- **Every page is a real address.** Navigation uses `<a>` links. The inner screens of a single-page app follow
  the contract in `apptonomia/doc/en/single-page-app.md`.
- `about/`, `legal/`, `celebration/` and `404.html` have the same shape in all of them. There is no settings
  page: the settings and the data deletion are in the gear drawer.
- The type of the app is `shape`, in `app.config.json`; `check-shape.js` checks what it requires.

### C.2 The shared code

- A component that two apps use is defined **once** in `apptonomia/scripts/suite/` and copied. The copy is never
  edited by hand: `scripts/checks/suite.lock.json` holds its record and the lint fails if it changes.
- There are two kinds of copy: the whole file, and the block between the `suite:<name>:begin` and
  `suite:<name>:end` markers. What is outside the markers belongs to the app.
- Scripts are classic and hang from `window.App`. The load order is part of the contract: first the core, then
  the texts, then the data and last the logic.

### C.3 Data on the device

- Only `localStorage`, `sessionStorage` or IndexedDB. No server, no accounts and no cookies.
- Every key carries the app's own prefix. The deletion is limited to that prefix;
  `localStorage.clear()` is never used, because it would delete data of others.
- What is saved and what is not is decided in [`spec.md`](spec.md) §2.4.

### C.4 What is not done

| No | Why |
|---|---|
| Run-time dependencies. `package.json` only has test tools | The app has to keep working without maintenance |
| Resources from other domains: CDN, fonts, analytics or APIs | Privacy and offline use |
| ES modules (`<script type="module">`) | The app can be opened from `file://` |
| Merging `about/` or `legal/` into `index.html` | It was tried and withdrawn: it broke the navigation |
| Interface text inside the HTML or the logic | It goes in `strings.<locale>.js` |
| Repeating `i18n.md` or `CI-CD.md` here | Two copies end up saying different things |

### C.5 Browsers

The current versions of Chrome, Edge, Firefox and **Safari, on iPhone and iPad too**. A feature Safari does not
have needs an alternative that does the same.

### C.6 Before calling a change done

`npm run lint` while editing and `npm run validate` before integrating. Then open in the browser what was
touched.
<!-- suite:technical:end -->

## See also

- [`spec.md`](spec.md) — product definition (non-technical).
- [`i18n.md`](i18n.md) — how the es/en landing UI works.
- [`guia-de-cumplimiento.md`](guia-de-cumplimiento.md) — suite
  compliance checklist.
- [`../../CI-CD.md`](../../CI-CD.md) — canonical
  deploy runbook for the whole suite.
- [`../../CLAUDE.md`](../../CLAUDE.md) §A — operational
  handbook.
