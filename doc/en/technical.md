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
├── css/
│   └── styles.css                   ← Design tokens + components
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

The landing uses the suite's shared engine. Its `assets/js/i18n.js` is the
canonical block (`scripts/suite/i18n-core.js`) with the landing's
constants above it. The locale resolution is the engine's
(`apptonomia/doc/en/i18n.md` §2), and it is the same in every app:

```js
// Pseudo-code, the engine's detect() in assets/js/i18n.js is canonical.
function detect(navigatorLanguages, supported, fallback) {
  for (const lang of navigatorLanguages || []) {
    const base = lang.toLowerCase().split(/[-_]/)[0];
    if (supported.indexOf(base) !== -1) return base;
  }
  return fallback; // 'en'
}
```

The choice is stored under `apptonomia:locale`, and the page reads
it on the next visit. Changing the language re-applies the page in
place (`window.LocalePicker.repaint(fn)` in `assets/js/script.js`), so no
reload is needed.

---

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

### 4.1 `assets/js/strings.<locale>.js`

Each locale has its own file. It registers one table with the
engine:

```js
// assets/js/strings.es.js (shape)
window.App = window.App || {};
if (window.App.i18n) {
  App.i18n.register({
    meta: { description: '…' },
    cards: { calculia: { name: 'Calculia', tagline: '…' } }
    // …
  }, 'es');
}
```

Lookups use dotted keys through `App.i18n.t()`. The engine falls
back to `en` for a missing key, then to the key itself. The two files
must keep key parity; `npm run test:i18n` checks it.

### 4.2 Adding a new locale

A new locale is a suite-wide change. The full recipe, with the
engine's `SUPPORTED` and `BCP47` and the sync step, is in
[`i18n.md`](i18n.md) §9. In short: add the locale to the canonical
engine and sync it, create `assets/js/strings.<locale>.js` with the same keys,
then add it to `requiredLocales` in `assets/js/locale-picker-config.js`,
which is where the picker takes its options from. Then run `npm run lint`.

---

## 5. Deploy

Apptonomia deploys to **Cloudflare Workers + static assets** via
the Cloudflare Git connector — automatic on every push to `main`.

### 5.1 Wrangler config (`wrangler.toml`)

The metaproject's `wrangler.toml` pins the project name
(`name = "apptonomia"`), the static-assets directory
(`directory = "."`), and the not-found handling
(`not_found_handling = "404-page"`, which makes Cloudflare
serve this repo's own `404.html`).

### 5.2 HTTP security headers (`_headers`)

The `_headers` file is read by Cloudflare at the edge. It sets
the standard suite-wide headers (HSTS, X-Content-Type-Options,
X-Frame-Options, Referrer-Policy, Permissions-Policy,
Cross-Origin-Opener-Policy, Content-Security-Policy) plus
per-path cache controls.

The `Content-Security-Policy` is intentionally strict:
`default-src 'self'; script-src 'self'; style-src 'self'
'unsafe-inline'; img-src 'self' data:; font-src 'self';
connect-src 'self'; frame-ancestors 'none'; base-uri 'self';
form-action 'self'`. The `style-src` includes `'unsafe-inline'`
because the landing inlines a few critical styles for first paint
(font, focus ring). Inline scripts are not allowed.

### 5.3 Cache control

Apptonomia does not ship a `sw.js`. Every file is served with
`Cache-Control: no-cache, must-revalidate` (see `_headers`), so browsers revalidate on each
request and a deploy is visible at once. No `?v=` tokens are used.

### 5.4 First deploy

The first deploy of a brand-new project follows
[`../../CI-CD.md`](../../CI-CD.md). That file is one document,
identical in every repository of the suite; the per-app facts (Worker
name, live URL, gates, service worker) are read from each repository's
`wrangler.toml`, `validate.yml` and `sw.js`.

---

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
| Locale picker smoke, `scripts/browser/picker-smoke.js` | `scripts/suite/picker-smoke.js` | every app except the template | `npm run test:picker` | yes, where the app wires it |
| UI crawler, `scripts/browser/ui-smoke.js` | `scripts/suite/ui-smoke.js` | every app, by `sync-suite-crawler.js`; teclatlon keeps its own | `npm run test:crawl` (CI splits its routes over four jobs, `UI_SMOKE_SHARD=1/4`) | yes |
| Activity tests | none: `scripts/browser/smoke.js` in routime, `scripts/browser/run-activity-tests.js` in calculia | routime, calculia | `npm run test:activities` | yes in both |
| Text contrast, `scripts/browser/contrast/` | `scripts/suite/contrast/` | every app, by `sync-whole-files.js` | `npm run test:contrast` | yes |
| Service-worker precache smoke, `scripts/checks/smoke-sw.js` | `doc/templates/scripts/checks/smoke-sw.js` (not synced yet) | each app, forked | `npm run test:sw` | yes |
| Production smoke, `scripts/checks/smoke-prod.js` and `smoke-prod.yml` | `doc/templates/`, rendered by `sync-ci-cd.js` | each app | after every push to `main` and every 6 hours | no: it reports only |
| Publication check, `scripts/checks/check-deploy.js` | `scripts/suite/check-deploy.js` | every app, by `sync-whole-files.js` | in `smoke-prod.yml` | no: it reports only |

Known state at the time of writing:

- **Sinonimia's picker smoke fails.** Its language picker has no gear drawer and
  no `locale-settings.js`, so the shared checks do not apply. It is not wired
  into `package.json` or `validate.yml`. Fixing it means moving sinonimia to the
  shared drawer, which is a product decision, not a test change.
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

## See also

- [`spec.md`](spec.md) — product definition (non-technical).
- [`i18n.md`](i18n.md) — how the es/en landing UI works.
- [`guia-de-cumplimiento.md`](guia-de-cumplimiento.md) — suite
  compliance checklist.
- [`../../CI-CD.md`](../../CI-CD.md) — canonical
  deploy runbook for the whole suite.
- [`../../CLAUDE.md`](../../CLAUDE.md) §A — operational
  handbook.
