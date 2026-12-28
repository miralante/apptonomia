# Adding a new app to the suite

This guide is the **recipe** for adding a new sibling to the
Miralante suite — the eighth app, or any future one. It is the
practical companion to [`guia-de-cumplimiento.md`](guia-de-cumplimiento.md);
read both before starting, then use [`templates/`](../templates/)
as the file scaffolds.

> 🌐 **Other language:** [Español](../es/crear-app.md)

---

## Contents

1. [Before you start](#1-before-you-start)
2. [Decide the basics](#2-decide-the-basics)
3. [Set up the new repo](#3-set-up-the-new-repo)
4. [Required file anatomy](#4-required-file-anatomy)
5. [Wire the shared core](#5-wire-the-shared-core)
6. [Cache contract for PWA siblings](#6-cache-contract-for-pwa-siblings)
7. [Doc tree (bilingual)](#7-doc-tree-bilingual)
8. [Register the new sibling in apptonomia/](#8-register-the-new-sibling-in-apptonomia)
9. [CI gates](#9-ci-gates)
10. [First deploy](#10-first-deploy)
11. [Maintenance scripts](#11-maintenance-scripts)

---

## 1. Before you start

You need:

- **A scope one sentence long.** "An app that teaches X to Y". If
  you can't say it in one sentence, the scope is too big — split
  it.
- **The audience profile** the app is for (read
  [`accessibility.md` §2](accessibility.md)
  for the easy-read contract; §2 for the WCAG AAA target).
- **One existing sibling** as the closest architectural reference.
  Pick from `routime/` (multi-activity catalogue),
  `calculia/` (multi-activity catalogue with shared core),
  `memofun/` (deck-driven), `okeymoney/` (single shared-state
  app), `sinonimia/` (single-page app), `teclatlon/` (single-
  activity app). The closest match tells you which `app.js`
  skeleton to start from.
- **Permission to create a new repo** under the `miralante/`
  GitHub organisation, and to add a card to the Apptonomia
  landing. Both need explicit user approval before the first push
  (see metaproject `../../CLAUDE.md` §A.3).

If any of these is missing, stop and ask. Creating a new sibling
is not a one-person surprise.

---

## 2. Decide the basics

Before touching files, write these decisions down in a one-pager
(saved as `doc/en/product.md` §1 once the docs are written):

| Decision | What to choose | Where to look for guidance |
|---|---|---|
| **Display name** (Spanish) | "Mi App" / "Calculia" / … | Each sibling's `README.es.md` heading |
| **Display name** (English) | "My App" / "Calculia" / … | Each sibling's `README.md` heading |
| **Third-party assets?** | Optional. Default: no (vanilla code, CC0 fonts). "Yes — CC BY-SA lexicon content" (`THIRD_PARTY_LICENSES.md` ships), or "Yes — deck images from Openverse / Wikimedia Commons" (TASL per card; `THIRD_PARTY_LICENSES.md` ships documenting the source). | See [`THIRD_PARTY_LICENSES.md`](../templates/THIRD_PARTY_LICENSES.md) |
| **Slug** | `mi-app`, lowercase, hyphens, ASCII | The folder name; also used as `localStorage` prefix and JSON-LD id |
| **Domain** | `<slug>.apptonomia.uk` | Other siblings' `wrangler.toml` |
| **Shape** | multi-activity catalogue / single-purpose app / deck-driven | See §2.1 below |
| **PWA or not** | Yes if it ships activities the visitor revisits; no if it's a one-shot tool | Each sibling's `manifest.json` presence |
| **Layout** | Three-level (shared core + per-activity + landing), single-file, or deck-driven with hubs | See §2.2 below |
| **Shared core** | Reuse `assets/js/{utils,i18n,tts,storage,feedback}.js` from Apptonomia (port and trim), or write your own | See §5 below |

### 2.1 Shape

- **Multi-activity catalogue** — a landing that lists N activities,
  each with its own folder (`tools/<slug>/`).
  Example: Routime (69 activities), Calculia (15).
- **Single-purpose app** — one app, one screen, but several practice
  modes declared in `data.js`. Example: Teclatlon.
- **Single shared-state app** — one app, one screen, one shared
  `localStorage` ledger that every flow reads and writes. Example:
  Okeymoney.
- **Deck-driven** — the unit of content is a deck (JSON file); the
  app is one render activity that knows how to play any deck.
  Example: Memofun.
- **Single-page app** — the unit of content is data (a dictionary);
  the app is one search/browse experience. Example: Sinonimia.

The shape is declared as "shape" in each app's app.config.json. scripts/checks/check-shape.js (in every app's lint) fails when it is missing, unknown, or when its files do not match the shape. A deck-driven app also runs tests/shape-smoke.spec.js, which walks home, course, subject, topic and deck, and checks the header of a deck on every topic (scripts/suite/shape-smoke.spec.js).

Which components, pages and tests each type carries, and where they are declared, is in
[`app-types.md`](app-types.md).

### 2.2 Layout

- **Three-level**: `assets/` (shared core) + `tools/<slug>/` (one
  folder per activity) + root `index.html` (landing).
- **Single-file**: `index.html` + `app.js` + `data.js` +
  `strings.<locale>.js` + `styles.css` at the repo root.
- **Deck-driven with hubs**: `decks/` (one JSON per deck, plus a
  `decks/manifest.json`), root `index.html` as the hub that groups
  decks by level (course, subject, topic) read from that manifest,
  and one folder per study mode under `tools/<mode>/`, each playing
  any deck. A deck never gets its own folder: it is data, not code.
  Example: Memofun.

The three-level layout is the suite default for catalogues > 3
activities. Single-file is appropriate for Sinonimia-style
dictionaries or Teclatlon-style trainers.

Use the deck-driven layout when the content is a large set of data
(decks) and the activities are the modes that play it. A catalogue
of activities with its own code keeps the three-level layout, even
when it has group hubs: in Calculia the hubs are folders with code,
not data.

---

## 3. Set up the new repo

```
# 1. Create the repo on GitHub under miralante/<slug> (do it via
#    the web UI; org membership may be required).
# 2. Generate the app from the metaproject template. new-app.js copies
#    doc/templates/, fills every placeholder in UTF-8 and refuses to
#    finish if one is left without a value. It never touches git.
cd apptonomia
node scripts/dev/new-app.js --slug <slug> --es "<Nombre>" --en "<Name>"   [--email <support address>] [--shape single-purpose]   [--with HAS_CONTENT_CC_BY_SA] [--set KEY=value]
cd ../<slug>
git init -b main
git remote add origin git@github.com:miralante/<slug>.git

# 3. Add the graphify skill and check the new app.
node ../apptonomia/scripts/sync-graphify-skill.js sync --apply
npm run validate
```

Do not copy the folder by hand and replace placeholders with `sed`
or PowerShell: `sed -i ''` only works on macOS, and Windows
PowerShell 5.1 `Get-Content`/`Set-Content` without `-Encoding UTF8`
mangle accents and emoji. `node scripts/checks/check-template.js --ui`
(run in the metaproject's CI) proves the template still produces an
app that passes its own gates.

The [`templates/`](../templates/) folder has a copy-paste scaffold
for every required file. After renaming placeholders, you'll have
the file anatomy in place without writing anything from scratch.

### 3.1 What every app inherits

- **Synced versus app-owned.** The shared pieces (shared header and footer, stars
  and achievements engines, design tokens, shared components, test kit, local
  server) are copies of the canonical kit in `scripts/suite/`. Never edit a copy:
  edit the file there and run its sync script (`sync-suite-test-kit.js`,
  `sync-check-common.js`, `sync-suite-crawler.js`). Files that belong to the app
  (`app.js`, `i18n.js`, its strings and its own specs) are edited in the app.
  [`templates/TEMPLATES.md`](../templates/TEMPLATES.md) says which is which.
- **Same `CLAUDE.md` layout.** Every app's `CLAUDE.md` has the same numbered
  sections 0 to 9 (context, standards, layout, rules, workflows, commands,
  verification, documentation lookup). Blocks marked `fixed` are identical in
  every app; the app fills the `slot` comments. Start from the template's
  `CLAUDE.md`, fill the slots and do not reorder the sections;
  `scripts/suite/claude-sections.js` checks it.

---

## 4. Required file anatomy

Every sibling ships this baseline. See
[`guia-de-cumplimiento.md` §8](guia-de-cumplimiento.md#8-required-file-anatomy-per-sibling)
for the canonical list with purpose and rationale. The minimum
viable subset you must have **before** the first deploy:

- `CLAUDE.md` (copied from `templates/CLAUDE.md`, then trimmed)
- `README.md` + `README.es.md`
- `LICENSE` (GNU AGPL v3.0)
- `CONTRIBUTING.md` + `CONTRIBUTING.es.md`
- `CODE_OF_CONDUCT.md` + `CODE_OF_CONDUCT.es.md`
- `SECURITY.md` + `SECURITY.es.md` (canonical template at
  [`doc/templates/SECURITY.md`](../templates/SECURITY.md) ↔
  [`doc/templates/SECURITY.es.md`](../templates/SECURITY.es.md);
  see §11 below — these are *not* edited by hand, they're
  rendered from the template by `scripts/suite/security-md.js`
  and locked by hash; the channel `{{SUPPORT_EMAIL}}` resolves to
  each repo's `app.config.json > supportEmail`, with a hard
  fallback in the script)
- `CI-CD.md` (deploy runbook)
- `CI-CD.app.md` (the app's own dashboard facts; copy `doc/templates/CI-CD.app.md` and fill it in)
- `_headers`, `wrangler.toml`, `404.html`
- `index.html` + `app.js` (or `tools/<slug>/app.js` for catalogues)
- `strings.es.js` + `strings.en.js`
- `assets/css/styles.css` (or `css/styles.css`)
- `assets/fonts/*.woff2` (Atkinson Hyperlegible + Nunito)
- `scripts/checks/check.js` (port from `templates/scripts/checks/check.js`)
- If PWA: `manifest.json` + `sw.js` + `scripts/checks/check-version-bump.js`
  + `scripts/checks/smoke-sw.js`
- `package.json` with the canonical gates (`lint`, `validate`,
  `test:ui`, and `test:sw` / `test:crawl` when the app ships them) — see
  §4.3
- `playwright.config.js` + `tests/playwright.js` (the shim) +
  `tests/smoke.spec.js` (the canonical smoke) + the app's own specs in
  `tests/`
- `scripts/dev/serve.js` (the canonical test server)
- `404.html` (the canonical 404 page, no redirect)
- `.github/workflows/validate.yml` with the CI job that runs the gates
  (see §9)

### 4.1 What is the *minimum* minimum

If the app is a one-shot tool (not revisited) and ships no
progress data, you can skip PWA entirely: no `manifest.json`, no
`sw.js`. The rest of the file anatomy still applies.

### 4.2 Default branch convention

New siblings must default to `main`. The seven current siblings
are a mix of `main` (apptonomia, memofun, sinonimia) and
`master` (calculia, okeymoney, teclatlon, routime); the SECURITY
template is parametrized by `{{DEFAULT_BRANCH}}`, so each repo's
file stays truthful today. Migration to `main` is a one-line edit
in the `REPOS` table of [`scripts/suite/security-md.js`](../../scripts/suite/security-md.js)
after the rename is pushed.

### 4.3 The test contract

The 8 apps of the suite share the **same gate names** and the same
meaning. The gate name describes the contract, not the technology behind
it:

| Gate | What it does | File that implements it | Mandatory |
|---|---|---|---|
| `npm run lint` | Every static check, several at the same time: JS syntax, file anatomy, `sw.js` ↔ disk parity, es/en key parity, leftover placeholders, the shared header and footer | `scripts/checks/run-checks.js`, with the list of checks in `package.json` | Yes |
| `npm run validate` | The one gate before a push: the lint, the `VERSION` check, the checks CI adds (secrets in new commits, suite drift against the local apptonomia) and the browser tests below, leaving out those that already passed with the same files (`-- --all` runs them all) | `scripts/checks/validate.js` | Yes |
| `npm run test:ui` | The Playwright spec suite (`tests/*.spec.js`) in real Chromium; includes the canonical smoke | `tests/smoke.spec.js` + the app's specs | Yes |
| `npm run test:crawl` | The crawler: it walks every public route and presses every control | `scripts/browser/ui-smoke.js` | Optional — only if the app ships it |
| `npm run test:sw` | Service-worker smoke: every precache entry loads and the 404 does not redirect | `scripts/checks/smoke-sw.js` | Yes if the app is a PWA |
| `npm run test:sw-redirects` | The service worker's 307 redirects | `scripts/browser/check-sw-redirects.js` | No — only if the app ships it |
| `npm run serve` | The canonical test server: it replicates Cloudflare (CSP from `_headers`, folder → `index.html`, `404.html` with a 404 status) | `scripts/dev/serve.js` | Manual use — CI never calls it |

Rules that don't get broken:

- **`test:ui` is ALWAYS the Playwright spec suite** and **`test:crawl`
  is ALWAYS the crawler**. Those two gates used to swap names depending
  on the app; not any more. The old name `test:playwright` exists in no
  app.
- **The crawler is optional.** Seven of the eight apps ship it today
  (calculia, ludia, memofun, okeymoney, routime, sinonimia, teclatlon);
  apptonomia, which is a landing portal, does not. An app that does
  **not** ship `scripts/browser/ui-smoke.js` **does not declare** `test:crawl`:
  a gate pointing at a missing file is worse than no gate at all.
- **Playwright is never a runtime dependency.** The apps that ship specs
  declare `@playwright/test` in `devDependencies` (and `playwright` too when
  they also run the crawler), so `npm ci` gives a reproducible runner. The
  new-app template declares neither: the app decides at birth, and the CI
  installs them on the fly with
  `npm install --no-save --no-audit --no-fund @playwright/test@1.63.0`
  (plus `playwright` if the app also needs it for the crawler). The
  `tests/playwright.js` shim loads the API from the copy the runner has
  already loaded, so the test and the runner use the SAME copy.
- **The 404 does not redirect.** Cloudflare serves it at the requested
  URL, so the page is all root-absolute, with no meta refresh and no
  redirect JS. If a doc anywhere says a 404 "redirects to the home", it
  is wrong.
- **The canonical test server is `scripts/dev/serve.js`** (a byte-for-byte
  copy of `apptonomia/scripts/suite/serve.js`, distributed by
  `apptonomia/scripts/suite/sync-suite-test-kit.js`). It replicates the
  Cloudflare behaviour, and `playwright.config.js` runs it as the
  `webServer`.
- **The canonical smoke is `tests/smoke.spec.js`** (the parts of
  each kind of page, no horizontal scroll at 320 px, and the 404 with its
  status). `tests/config.spec.js` proves that the settings drawer and the
  language picker work in the app. Both are synced; the app's own flows go
  in `tests/app.spec.js`.
- **A shared part is tested once**, in apptonomia. The app does not repeat that test: see
  [`technical.md`](technical.md) §6.2.1.

### 4.4 New-app checklist

To be born with the full test contract, the new app brings:

- [ ] `package.json` with the `lint`, `validate` and `test:ui` gates;
      plus `test:sw` if it is a PWA and `test:crawl` **only** if it ships
      `scripts/browser/ui-smoke.js`.
- [ ] `playwright.config.js` + `tests/playwright.js` (the shim) +
      `tests/smoke.spec.js` (the canonical smoke) + `tests/app.spec.js` (the
      app's flows).
- [ ] `scripts/dev/serve.js` (the canonical server), which is also the
      `webServer` of `playwright.config.js`.
- [ ] `404.html` (the canonical page): all root-absolute, no redirect,
      with the shared header and footer.
- [ ] The workflow that runs the gates in CI
      (`.github/workflows/validate.yml`), copied verbatim from the template.
- [ ] No gate in the workflow without its command in `package.json`, and
      no test gate in `package.json` that the workflow never calls
      (except `serve`, which is for manual use).
- [ ] Playwright **not** in `dependencies`. In `devDependencies` only if the
      app wants a reproducible runner (`@playwright/test`, plus `playwright`
      when it ships the crawler); the template declares neither.

The [`doc/templates/`](../templates/) scaffold already carries all of
this: it is generated with `node scripts/dev/new-app.js` and verified with
`node scripts/checks/check-template.js`.

---

## 5. Wire the shared core

The shared core is what makes a sibling feel like part of the
suite. It is **port-and-trim**, not "copy verbatim" — start from
Apptonomia's `assets/js/{utils,i18n,tts,storage,feedback}.js` and
remove functions the sibling doesn't use.

### 5.1 Port steps

1. **Copy** each core file from `apptonomia/assets/js/` into the
   sibling's own `assets/js/`.
2. **Rename the storage prefix.** In `storage.js`, find the
   `STORAGE_PREFIX` constant and change it from `apptonomia:` to
   `<slug>:`. This is the prefix every `localStorage` key in the
   sibling starts with (see
   [`guia-de-cumplimiento.md` §5.2 rule 1](guia-de-cumplimiento.md#5-settings--data-reset-pattern)).
3. **Trim**. `node scripts/checks/check.js` reports `unused exports` per
   core module after it has been imported by the sibling's code.
   Remove what is unused; keep what is referenced.
4. **Run** the sibling's `scripts/checks/check.js` — it asserts the
   storage prefix exists and that no key is written outside it.

### 5.2 Don't

- **Don't introduce a build step.** No webpack, vite, parcel, esbuild,
  rollup, or any bundler. The sibling ships plain HTML/CSS/JS that
  Cloudflare serves as static assets. Adding a build step is the
  most common rejection reason for new siblings.
- **Don't add npm/pip dependencies.** Plain Node for `scripts/`,
  vanilla JS for the browser. See metaproject `../../CLAUDE.md`
  §A.2.2.
- **Don't fork the core into the sibling.** A copy in
  `<sibling>/assets/js/` is fine (we trim it). A git fork is not.
- **Don't add `localStorage.clear()`.** See
  [`guia-de-cumplimiento.md` §5.2 rule 3](guia-de-cumplimiento.md#5-settings--data-reset-pattern).

---

## 6. Cache contract for PWA siblings

If the sibling is a PWA, ship a `sw.js` with a `VERSION` string
and a `FILES` array listing every file the SW
pre-caches:

```js
// sw.js (canonical shape; see templates/sw.js)
var VERSION = '<slug>-v1';
var FILES = [
  './',
  './index.html',
  './manifest.json',
  // ...one entry per file the visitor sees on first load
];
```

Then on **every** commit that touches a file listed in
`FILES`:

1. Bump `VERSION` (e.g. `<slug>-v1` → `<slug>-v2`).
2. Add the new file to `FILES` if it is a new file.
3. Run `node scripts/checks/check-version-bump.js` — it fails CI when
   a cached file changed but `VERSION` didn't, so this is the
   automated gate that catches the "forgot to bump" mistake.

The full rule is in
[`guia-de-cumplimiento.md` §7](guia-de-cumplimiento.md#7-service-worker-cache-contract).

---

## 7. Doc tree (bilingual)

Every sibling ships `doc/<lang>/` with at least:

```
doc/
├── en/
│   ├── index.md          ← entry point, links to the others
│   ├── readme.md         ← easy-read intro for end users / families
│   ├── spec.md          ← general principles (shared block) and map of the documents
│   ├── product.md       ← what belongs to this app
│   ├── design.md        ← design and interface (with a shared block)
│   ├── accessibility.md ← accessibility and the user (a copy, never edited)
│   ├── roles.md          ← the three project roles
│   ├── team.md           ← guide for families / therapists / teachers
│   ├── technical.md      ← architecture, structure, APIs, deploy
│   ├── i18n.md           ← how the es/en UI works, recipe to add a language
│   ├── activities.md     ← activity catalogue (if catalogue > 1)
│   ├── creating-elements-guide.md ← didactic + gamification + neuromarketing
│   └── quick-guide.md    ← how to open the app (4 methods)
└── es/
    ├── indice.md
    ├── readme.md
    ├── spec.md
    ├── producto.md
    ├── diseno.md
    ├── accesibilidad.md
    ├── roles.md
    ├── equipo.md
    ├── tecnico.md
    ├── i18n.md
    ├── actividades.md
    ├── guia-crear-elementos.md
    └── guia-rapida.md
```

The Spanish file names use `indice`, `equipo`, `tecnico`,
`guia-rapida`, `actividades`, `guia-crear-elementos` (no accents,
all lowercase, hyphens). The English file names use `index`,
`team`, `technical`, `quick-guide`, `activities`,
`creating-elements-guide`. This pattern is enforced by the
metaproject and is what `scripts/checks/check.js` checks.

### 7.1 Per-language minimum

- `index.md` / `indice.md` — entry point with the directory tree
  and "where to start by profile" table.
- `readme.md` — easy-read intro mirroring the routime shape (see
  [`accessibility.md` §2](accessibility.md)).
- `spec.md` — general principles of the suite (shared block) and map of the
  documents.
- `product.md` / `producto.md` — what the app is, who it is for and what it does not do.
- `design.md` / `diseno.md` — what its screens are like, with the shared design block.
- `accessibility.md` / `accesibilidad.md` — a copy from the suite: never edited, it comes with the template.
- `roles.md` — the three project roles (end user / support / build).
- `team.md` / `equipo.md` — guide for families and support
  professionals (when, why, how).
- `technical.md` / `tecnico.md` — architecture, structure,
  activity anatomy, APIs, contracts, tests, deploy.
- `i18n.md` — how the es/en UI works, recipe to add a locale.
- `quick-guide.md` / `guia-rapida.md` — four ways to open the
  app (internet, ZIP, Python, Node).
- `activities.md` / `actividades.md` — only if the catalogue has
  more than one activity; otherwise `product.md` covers it.
- `creating-elements-guide.md` / `guia-crear-elementos.md` —
  didactic + gamification + neuromarketing recipes for the
  audience; only if the catalogue has more than one activity.

### 7.2 Why bilingual

The suite's audience reads Spanish first; the maintainer docs
default to es + en to match. Every product change to UI copy
**must** apply to both locales — see
[`guia-de-cumplimiento.md` §9 row 3](guia-de-cumplimiento.md#9-compliance-self-check-before-opening-a-pr).

---

## 8. Register the new sibling in apptonomia/

The Apptonomia landing is the public face of the suite. Adding a
new sibling means adding its card there. Files to touch in the
`apptonomia/` repo:

1. **`index.html`** — add a new card linking to `<slug>.apptonomia.uk`.
   Follow the existing card shape; do not invent a new design.
2. **`assets/js/strings.es.js` + `assets/js/strings.en.js`** — add the slug's
   name, tagline and `aria-label` in both languages. Match the
   existing entries' tone (one sentence per language, easy-read).
3. **`graphify-out-meta/graph.json`** — regenerated automatically
   by `node scripts/sync-graphify-skill.js update --apply`. Do not
   edit by hand.
4. **`CLAUDE.md` §A.1.1** — add a row to the sibling table so the
   metaproject's canonical-source table stays complete.
5. **`doc/en/index.md` + `doc/es/indice.md`** — add a "where to
   start" entry that points to the new sibling's own `CLAUDE.md`
   and `README.md`.
6. **The suite table in each sibling README (EN and ES)** — add the new
   row to "The Miralante suite" in the seven existing READMEs. Each repo has
   its own commit, so this step cannot ride in the registration commit; track
   it as a follow-up.

All five changes ride in the same commit; do not split them across
siblings (the metaproject rule "Edits to a sibling are scoped to
that sibling" is reversed for registration — registration IS
cross-cutting by design).

---

## 9. CI gates

A new sibling's first push to `main` triggers the jobs of
`.github/workflows/validate.yml` (the workflow template lives in
[`templates/.github/workflows/validate.yml`](../templates/.github/workflows/validate.yml)):
copy it verbatim and adjust the `name:` field.

| Job | Gate it calls | What it checks | Where to fix |
|---|---|---|---|
| `check` | `npm run lint` | Every static check, the shared header and footer and the secrets included | The check named in the output |
| `cache-bump` | `node scripts/checks/check-version-bump.js` (PWA only) | A cached file changed but `VERSION` didn't | Bump `VERSION` in `sw.js` |
| `secrets-scan` | `node scripts/checks/check-secrets.js` | No API key / token / PEM in the commits of the push | Move the secret out of the repo, rotate it |
| `changes` | `validate.js --needs-browser` | Whether the push changes more than documents; if not, the browser jobs are skipped | — |
| `ui-smoke` | `npm run test:ui`, in two parallel parts | Canonical smoke + the app's specs in Chromium | The failing spec |
| `ui-crawl` | `npm run test:crawl` (optional), in four parallel jobs | The crawler: it walks every public route and presses every control | The failing route or control |
| `ui-app` | `npm run test:sw`, `test:sw-redirects` and the tests only this app has | The service worker and its redirects | The failing test |
| `contrast` | `npm run test:contrast` | The contrast of every text in the three themes | The colour named in the output |
| `suite-drift` | `check-drift.js` and the document checks of apptonomia | The shared files match the template | Fix the canon and replicate it |
| `i18n-smoke` (optional, not in the template) | `node scripts/checks/i18n-keys-smoke.js` | Every `data-i18n*` key is registered for every locale | Add the missing key to `strings.<locale>.js` |

Rules of that job:

- **One gate, one name.** The workflow calls `npm run test:ui` (never
  `npx playwright test` or a bare `playwright test`): when a gate is
  renamed, the workflow changes in the same commit. And the other way
  round: a gate the workflow calls but `package.json` doesn't define is a
  silent CI failure.
- **Every test gate in `package.json` is called by the workflow** (except
  `serve`, which is for manual use). `npm run test:crawl` only shows up
  if the app ships `scripts/browser/ui-smoke.js`.
- **Playwright is installed on the fly in CI**
  (`npm install --no-save --no-audit --no-fund @playwright/test@1.63.0`
  and `npx playwright install --with-deps chromium`), never as a project
  dependency.

### Playwright in the suite

Three layers, each with one owner:

| Layer | Where it lives | Owner | Reaches the apps |
|---|---|---|---|
| Kit: `playwright.config.js`, `tests/playwright.js`, `tests/smoke.spec.js`, `scripts/dev/serve.js` | `doc/templates/` and `scripts/suite/` | The template | Copied by `sync-suite-test-kit.js`, and only the files in its table |
| App specs (`tests/*.spec.js` other than the smoke) | each app | The app | Never written by the template or the sync |
| Suite tools (contrast measurement, diagnostics) | `scripts/suite/contrast/` | The template | `measure.mjs` and `discover-pages.mjs` are copied by `sync-whole-files.js` to `scripts/browser/contrast/`; the diagnostics are not copied |

Rules:

- `sync-suite-test-kit.js` writes only the files listed in its table. Its `--check` mode reports drift without writing anything. An app's own specs are outside its reach.
- An app in development may not declare Playwright yet. CI installs it on the fly as described above, so the app can join the suite without the dependency.
- Per-app contrast checks stay where they are (teclatlon `tests/contrast-check.spec.js`, calculia `scripts/browser/probe-temas-contraste.js`). The suite tool does not replace them.
- `npm run test:contrast` is a gate: CI measures every page of the app in the three themes (`scripts/suite/contrast/README.md`). Gates are the `test:*` scripts that CI calls.
- A script or workflow that points outside its repo breaks silently when the folder moves. Before moving or deleting anything in the suite root, search the `package.json` scripts, the workflows and the docs of every app for references to it.

The `lint`, `validate` and `test:ui` gates are mandatory: every sibling
must define them. While editing, run `npm run lint` and the test that covers
the change. Before pushing, run `npm run validate` once (see `CI-CD.md`, "Flow").
Do not push if a required test is missing, fails, or could not be run.

---

## 10. First deploy

The suite deploys to **Cloudflare Workers + static assets** via the
Cloudflare Git connector. `CI-CD.md` is the one runbook for the whole
suite (rebuild, rollback, custom domain, routes); the per-app facts are
in the repository's `wrangler.toml` and `validate.yml`.

A first-deploy checklist:

- [ ] Repo created under `miralante/<slug>` with admin rights for
      the maintainer.
- [ ] Cloudflare dashboard project created with framework preset
      "None", `wrangler.toml` pinned (project name), `[assets]
      directory = "."`, `not_found_handling = "404-page"`.
- [ ] Custom domain `<slug>.apptonomia.uk` attached to the
      Worker in Cloudflare (Settings, Domains & Routes).
- [ ] Git connector enabled in Cloudflare (or Workers Builds
      pointed at the repo).
- [ ] First push → Cloudflare builds → first preview URL.
- [ ] Smoke test the preview URL in a real browser (desktop +
      mobile if PWA).
- [ ] **Manual user approval** for the production deploy (this is
      a network operation — see metaproject `CLAUDE.md` §A.3).

---

## Responsive layout requirement

Every new sibling must follow the suite responsive design contract: declare
UTF-8 and the real mobile viewport, use fluid containers and flexible grids/stacks,
prevent horizontal overflow, collapse columns at narrow widths, preserve
usable touch targets, and avoid fixed heights or decorative gaps that create
excessive scrolling. Verify the layout at 320px, 375px, 768px and desktop,
checking both overflow and unused space.

The HTML must also declare UTF-8. Assets are served `no-cache`, so no cache token is needed. When a cached CSS/JS file of the
new app changes, bump its `sw.js` `VERSION` (`<slug>-vN`) in the same change,
and the final check must be made against the deployed URL in a fresh session,
not only against a local preview.

## 11. Maintenance scripts

These are quality-of-life helpers run from
`scripts/one-off/`, modeled on the suite's manual housekeeping
pattern (build once, re-run when values change, never on every
commit).

### `security-md.js`

Renders `SECURITY.{md,es.md}` for every app from the two templates at
`doc/templates/`, with that app's values. The `REPOS` table at the top
of the script holds the per-app values, and it is the only place to
edit when one of them changes:

| Field | When to edit |
|---|---|
| `gitOrg` / `repo` | Repo is renamed or moved across orgs. |
| `branch` | Repo migrates from `master` to `main` (target convention). |
| `supportEmail` | Hard fallback only. The real value comes from the repo's `app.config.json > supportEmail` (printed by the script). Edit there, not here. |
| `extraThreat` / `extraThreatEs` | A new sibling has a project-specific threat-model addendum. |

```bash
# from apptonomia/ (any cwd):
node scripts/suite/security-md.js            # check every app: changes nothing
node scripts/suite/security-md.js --apply    # write the rendered copies
```

The check exits non-zero when a copy is not its rendering, or when a
template token has no value. The copies are also locked by hash
(`suite-lock.js`), and `npm run test:security-md` proves the
rendering and the check. No side effects beyond the copies: doesn't
touch `git`, doesn't `npm install`, doesn't open the browser.

## See also

- [`guia-de-cumplimiento.md`](guia-de-cumplimiento.md) — the
  cross-project compliance checklist that every new sibling must
  pass before merging.
- [`technical.md`](technical.md) — how the metaproject plumbing
  (`scripts/sync-graphify-skill.js`, the meta-graph) ties the
  siblings together.
- [`templates/`](../templates/) — copy-paste file scaffolds for
  every required file.
- The metaproject [`../../CLAUDE.md`](../../CLAUDE.md) §A.1.1 — the
  canonical table of existing siblings.
