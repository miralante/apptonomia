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
├── index.html                       ← The landing itself (six cards)
├── _headers                         ← Cloudflare HTTP security headers
├── wrangler.toml                    ← Cloudflare Workers + static-assets config
├── 404.html                         ← Cloudflare fallback for unmatched paths
├── js/
│   ├── bootstrap.js                 ← Pre-paint lang detect, <html lang>
│   ├── prepaint.js                  ← Inline script before stylesheets
│   ├── script.js                    ← Main landing behaviour
│   ├── strings.es.js                ← es UI copy
│   └── strings.en.js                ← en UI copy
├── css/
│   └── styles.css                   ← Design tokens + components
├── assets/
│   ├── fonts/                       ← Atkinson Hyperlegible + Nunito (woff2)
│   ├── icons/                       ← Favicon, PWA icons
│   └── og-image.svg                 ← Open Graph image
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
└── og-image.svg                     ← Open Graph image
```

---

## 2. The landing (`index.html`)

`index.html` is a single static HTML file. It contains:

- The `<head>` with the SEO metadata, Open Graph, Twitter Card,
  JSON-LD `ItemList`, canonical URL and the `<html lang>` tag.
- The pre-paint `<script>` (`js/prepaint.js`) that sets the
  active language before any CSS is parsed.
- The bootstrap `<script>` (`js/bootstrap.js`) that detects the
  preferred locale from `navigator.languages` and falls back to
  Spanish.
- The main `<script>` (`js/script.js`) that wires the language
  picker, the card click handlers and the Open Graph meta tag
  updates.
- The `<body>` with the six cards, each rendered from a data
  attribute that maps to the active locale's `strings.<locale>.js`.

The landing does **not** render content from a database. Every
piece of UI text lives in `js/strings.<locale>.js`, and the
landing is a pure static file.

### 2.1 i18n bootstrap

The bootstrap script (`js/bootstrap.js`) is intentionally tiny:

```js
// Pseudo-code, see js/bootstrap.js for the canonical version.
function detectLocale(navigatorLanguages, supported) {
  for (const lang of navigatorLanguages || []) {
    const base = lang.toLowerCase().split('-')[0];
    if (supported.indexOf(base) !== -1) return base;
  }
  return 'es'; // default
}
```

The active locale is mirrored into `<html lang>`, written to
`<title>`, `<meta name="description">`, `<meta property="og:*">`
and the JSON-LD `ItemList`. No `localStorage` is written — the
landing is stateless on purpose.

---

## 3. The cross-project plumbing

### 3.1 `scripts/sync-graphify-skill.js`

The single sanctioned cross-project mutation tool. It has four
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

### 4.1 `js/strings.<locale>.js`

Each locale has its own file:

```js
// js/strings.es.js (canonical shape)
window.STRINGS = {
  es: {
    'meta.title': 'Apptonomia — suite de actividades',
    'meta.description': '…',
    'cards.calculia.name': 'Calculia',
    'cards.calculia.tagline': '…',
    // …
  }
};
```

The main script (`js/script.js`) reads from
`window.STRINGS[currentLocale]`; if a key is missing, it falls
back to the `es` block (which is the source of truth for every
key).

### 4.2 Adding a new locale

Recipe:

1. Create `js/strings.<locale>.js` with the same key set as
   `js/strings.es.js`, translated.
2. Add the locale to the `SUPPORTED` list in
   `js/bootstrap.js`.
3. Add a button to the language picker in `index.html`.
4. Update `scripts/checks/check.js` to include the new locale in the
   parity check.
5. Update `README.md` + `README.es.md` badges (the `i18n`
   badge) to list the new locale.

Full recipe: see [`i18n.md`](i18n.md).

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
[`../../CI-CD.md`](../../CI-CD.md). The metaproject's
`CI-CD.md` is the canonical runbook for the whole suite;
per-sibling `CI-CD.md` files describe per-app specifics.

---

## 6. Testing

There is no `npm test` in this repo. The structural check is
`node scripts/checks/check.js`, which:

1. Verifies that every `.js` file in the shipped tree parses.
2. Verifies that `_redirects` stays within Cloudflare's per-file
   limits.
3. Verifies that `_headers` stays within Cloudflare's per-file
   limit of 100 header rules.
4. Verifies that no shipped file exceeds 25 MB (Cloudflare Pages'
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

In apptonomia, `npm run lint` runs `node scripts/checks/i18n.js --html`, then
`check.js`, then `lint:markup`. Each app's CI runs the same command
(`.github/workflows/validate.yml`).

`npm run lint:suite`, run from apptonomia, executes
`scripts/suite/lint-suite-sync.js` over the seven siblings. It prints one line
per check and exits non-zero on any difference. It is the local, cross-repo
view; it does not replace the per-app CI, because every app is its own git
repository.

Sinonimia is by far the slowest app. It syntax-checks about 3,000 dictionary
shards and then loads them all into memory, which takes much longer on a
OneDrive-synced folder than in CI on Linux.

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
