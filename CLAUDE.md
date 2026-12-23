# CLAUDE.md — AI agent workflow

## About this project
Apptonomia is the **metaproject root** of the Miralante suite: it hosts the public landing at `https://apptonomia.uk/` and the cross-project plumbing (sync scripts, the meta-graph, this handbook). It ships no product of its own.

## File index
This file is the working handbook for AI agents in this repository. Every app
of the suite has the same sections in the same order, so an agent finds the
same rule in the same place everywhere. Sections marked *fixed* have the same
text in every app. The product slots (About this project, the source table in
How to work here, What this is, Commands and Architecture) and the last
section, **Project-specific rules**, hold this app's own content.

| # | Section | What it holds | Kind |
|---|---|---|---|
| 1 | About this project | what the app is, in one sentence | product slot |
| 2 | File index | this table and how the file is organised | fixed |
| 3 | Other projects in the Apptonomia suite | the seven siblings and their CLAUDE.md files | fixed |
| 4 | How to work here | canonical sources (A.1), mandatory steps (A.2), external and destructive operations (A.3), scope of this file (A.4) | fixed; the A.1 table is a product slot |
| 5 | Suite-wide rules | inherited policies B.1 to B.7 (service worker, languages, accessibility, graphify, search visibility, stars, rewards) | fixed; the app adds only its own rules |
| 6 | Responsive design contract | the layout standard | fixed |
| 7 | Shared components: one definition (suite-wide) | where each shared component is defined | fixed |
| 8 | Scripts layout (suite-wide) | the scripts folder; Commands and Architecture | fixed; the content is a product slot |
| 9 | CI/CD and browser tests | test commands and the release process | fixed |
| 10 | After every change | the triggers to run before a change is reported as done, and development practices | fixed |
| 11 | Project-specific rules | this app's own rules | app only, always last |

The numbers A.1 to A.4 and B.1 to B.7 are kept, so existing references such as
"§B.1" stay valid. This file is intentionally short and stable; anything that
grows beyond a short rule belongs in the canonical sources listed in A.1.

If two rules disagree, the more specific one wins: a rule in Project-specific
rules overrides a suite-wide rule for this app only, and a rule about one
topic wins over a general one.

## Other projects in the Apptonomia suite
The seven siblings (Calculia, Ludia, Memofun, Okeymoney, Routime, Sinonimia, Teclatlon) are listed with their folders and CLAUDE.md files in §A.1.1. For per-project guidance, read each sibling's own `CLAUDE.md`; never auto-edit a sibling from here.

## How to work here
### A.1 Canonical sources

The canonical source for each topic prevails on that topic. If two
documents conflict, do not turn `CLAUDE.md` into a copy of both:
cross-check the code and fix the outdated doc in its canonical
location.

| Topic | Canonical source |
|---|---|
| **Per-sibling product, audience, accessibility, architecture, i18n, catalogue, roadmap** | Each sibling's own `CLAUDE.md` (linked from §A.1.1 below) |
| Metaproject plumbing (sync script, meta-graph, landing) | This file + `scripts/sync-graphify-skill.js` |
| Shared blocks copied into the apps (shared header and footer, answer round, reward screen, engines) | [`doc/en/shared-blocks.md`](doc/en/shared-blocks.md) ↔ [`doc/es/bloques-compartidos.md`](doc/es/bloques-compartidos.md) |
| Public landing (SEO, Open Graph, JSON-LD `ItemList`, multilingual copy) | This repo's `index.html`, `assets/js/strings.es.js`, `assets/js/strings.en.js` |
| **Suite compliance checklist** (UNE 153101, WCAG AA with AAA where feasible, public-facing wording "usuario/persona tipo", settings/data-reset, landing typography) | [`doc/en/guia-de-cumplimiento.md`](doc/en/guia-de-cumplimiento.md) → [`doc/es/guia-de-cumplimiento.md`](doc/es/guia-de-cumplimiento.md) |
| **Pedagogical guide for creating learning elements across the suite** | [`doc/en/creating-elements-guide.md`](doc/en/creating-elements-guide.md) ↔ [`doc/es/guia-crear-elementos.md`](doc/es/guia-crear-elementos.md) |
| **Creating a new sibling** (required files, scripts, doc tree, sw.js cache contract) | [`doc/en/crear-app.md`](doc/en/crear-app.md) → [`doc/es/crear-app.md`](doc/es/crear-app.md) |
| **Suite i18n standard** (multilingual code and documentation for every app: resolution, storage, strings, formats, recipe, deviations) | [`doc/templates/doc/en/i18n-standard.md`](doc/templates/doc/en/i18n-standard.md) ↔ [`doc/templates/doc/es/i18n-standard.md`](doc/templates/doc/es/i18n-standard.md); each app's concrete part is its own `doc/*/i18n.md` |
| **File templates for new siblings** (CLAUDE.md, README.md, sw.js, scripts/checks/check.js, SECURITY, doc tree) | [`doc/templates/`](doc/templates/) |
| Cross-project convention: settings/data-reset pattern | [`doc/en/guia-de-cumplimiento.md` §5](doc/en/guia-de-cumplimiento.md#5-settings--data-reset-pattern) ↔ [`doc/es/guia-de-cumplimiento.md` §5](doc/es/guia-de-cumplimiento.md#5-settings--data-reset-pattern) — canonical reference in `crear-app.md` + `doc/templates/`, summarised under Project-specific rules |
| Cross-project convention: landing typography | [`doc/en/guia-de-cumplimiento.md` §6](doc/en/guia-de-cumplimiento.md#6-landing-typography) → [`doc/es/guia-de-cumplimiento.md` §6](doc/es/guia-de-cumplimiento.md#6-tipografía-del-portal) |
| Human contribution flow | [`CONTRIBUTING.md`](CONTRIBUTING.md) → [`CONTRIBUTING.es.md`](CONTRIBUTING.es.md) |
| **Suite-wide security policy** (`SECURITY.md` / `SECURITY.es.md`) | [`doc/templates/SECURITY.md`](doc/templates/SECURITY.md) → [`doc/templates/SECURITY.es.md`](doc/templates/SECURITY.es.md); rendered into every sibling by [`scripts/suite/security-md.js`](scripts/suite/security-md.js) (each app's copy must equal its rendering) |
| AI agent operational flow | `CLAUDE.md` (this file) |

#### A.1.1 Sibling projects (the seven)

Each of the seven siblings has its own `CLAUDE.md`, its own `sw.js` and `manifest.json`, its own domain and its own graph under `graphify-out/`. The root, apptonomia, is listed too but it is the landing: it has no `sw.js` or `manifest.json`, and its graph under `graphify-out/` is local and not versioned.

| Project | What it ships | Shape | Language policy | Source of truth |
|---|---|---|---|---|
| `apptonomia/` | Home of the suite: public landing and template catalogue, no product of its own | metaproject root (no activities) | es/en | [doc/en/spec.md](doc/en/spec.md) |
| `calculia/` | Math & logical-reasoning practice | multi-activity catalogue | es/en | [doc/en/spec.md](../calculia/doc/en/spec.md) |
| `memofun/` | Card-based study/recall trainer | deck-driven (no fixed activity count) | UI es/en, decks language-agnostic | [doc/en/spec.md](../memofun/doc/en/spec.md) |
| `okeymoney/` | Personal-finance & everyday-autonomy trainer | single shared-state app | es/en | [doc/en/spec.md](../okeymoney/doc/en/spec.md) |
| `sinonimia/` | Plain-language dictionary | single-page app | es/en | [doc/en/spec.md](../sinonimia/doc/en/spec.md) |
| `teclatlon/` | Touch-typing trainer (physical keyboard only) | single-purpose app | es/en | [doc/en/spec.md](../teclatlon/doc/en/spec.md) |
| `routime/` | Life-skills & routines activity suite | multi-activity catalogue | es/en | [doc/en/spec.md](../routime/doc/en/spec.md) |
| `ludia/` | Extensible catalogue of eight games with rules, exercises and matches | multi-activity catalogue | es/en | [doc/en/spec.md](../ludia/doc/en/spec.md) |

> When the user says "the project", "este proyecto", "el repo"
> without naming one, ask which one before editing. Each sibling has
> its own version bumping, its own cache contract, and its own deploy
> channel — touching one is never automatic for the others.

### A.2 Mandatory workflow

#### A.2.1 Session start

Run before any modification:

```bash
git status --short
git log --oneline -3
```

#### A.2.2 Metaproject rules

1. **Read the affected project's own `CLAUDE.md`** before editing it.
   Each sibling has its own canonical-doc table, its own
   service-worker contract, and its own agent rules. The metaproject
   `CLAUDE.md` (this file) is a navigation aid, not a substitute.
2. **Edits to a sibling are scoped to that sibling.** Editing
   `calculia/` never auto-edits `memofun/` even if they share the
   same pattern.
3. **Cross-project changes** (e.g. a new graphify skill version, a
   new sibling) require explicit user approval and a per-project
   check.
4. **Cache contract**: each PWA-shipping project has a `sw.js` whose
   `VERSION` must be bumped on any change to a cached file. Before editing a cached
   file, read that sibling's own `CLAUDE.md` §B.1 and its `doc/en/technical.md`
   section on the service worker (mirror `doc/es/tecnico.md`).
5. **Deploys are network operations**: a Cloudflare deploy (even to
   a preview channel) is never automatic. Ask before running.
6. **Do not introduce cross-project dependencies.** Each sibling
   stays dependency-free and shippable on its own. If two siblings
   want to share code, prefer a recipe over a `git submodule` /
   workspace.
7. **The graphify skill sync script is the only cross-project
   mutation tool sanctioned here.** It is intentionally minimal
   (Node, no deps, sha256-compares `SKILL.md`) so a future
   maintainer can read it in five minutes.

#### A.2.3 Before finishing

1. Before pushing, run what `.github/workflows/validate.yml` runs: `npm run lint`, `npm run lint:markup`, `npm run test:ui`, `node scripts/checks/check-forbidden-terms.js`, `node scripts/suite/check-secrets.js`, `node scripts/checks/check-version-bump.js` when a cached file changes, and `node scripts/suite/check-drift.js --app . --project apptonomia`. Do not push if one fails.
2. Report only verifications you actually ran; clearly flag any
   remaining manual tests.
3. If the change touched any file listed in a sibling's `sw.js`,
   confirm the sibling's `VERSION` was bumped.

### A.3 External and destructive operations

- A push to `main` is a production deploy: Cloudflare Workers Builds publishes it automatically (see `CI-CD.md`). Ask for explicit approval before pushing. Never run `wrangler deploy` by hand.
- Never publish, push, or open/close external resources without an
  explicit request or authorization.
- A push to `main` is a deploy: Workers Builds publishes every push to `main` through the Cloudflare Git connector. Treat a push as a deployment and ask first, as above. Runbook: [`CI-CD.md`](CI-CD.md).
- Never delete or revert changes from the user or another session to
  simplify your task; integrate them or explain the conflict.

### A.4 Out of scope for this file

Per-project product principles, accessibility rules, activity
catalogues, service-worker cache contracts, version-bump policy, and
roadmaps live in each project's own `CLAUDE.md` and `doc/<lang>/*.md`
files. This file only documents the **metaproject plumbing** and the
suite-wide conventions shared across siblings. Detailed change history
lives in Git; `CLAUDE.md` must stay brief, operational, and stable.
**Size and placement.** This file holds what an agent must know on every task: the project's identity, its commands, its non-negotiable rules and pointers to the canonical sources. A procedure, a content ruleset or a reference table longer than about 40 lines does not belong here. It moves to the project's technical or internal guide, in both languages, and this file keeps a pointer plus only the rules that must be seen before every action (for example a hard prohibition). Review the file when a section grows past that size.

## Suite-wide rules
### B.1 Service worker cache (cross-project contract)

The cache-bump rule is **not** owned here — it lives in each sibling's
own `CLAUDE.md` §B.1 (see `calculia` / `memofun` / `okeymoney` /
`routime` / `sinonimia` / `teclatlon` for the network-first-with-cache-fallback
variant, the one every sibling now uses). Operative summary:

- Every PWA-shipping sibling exposes `sw.js` with a `VERSION` string
  (e.g. `routime-v3`, `calculia-v22`, `teclatlon-v30`, `sinonimia-v1`, …).
- A change to any file listed in that sibling's `ARCHIVOS` /
  `FILES` requires bumping `VERSION` in that same sibling.
- A bump that doesn't land is silent: end users see the old cached
  files until the SW unregisters. The cost of bumping is one
  integer; the cost of not bumping is "the user thinks the fix
  didn't land".

When working across the suite (e.g. syncing a new graphify skill
that touches `<project>/.claude/skills/graphify/SKILL.md`), only the
`scripts/sync-graphify-skill.js sync --apply` step can edit siblings
in bulk — and even then, only the graphify skill files, never the
siblings' `sw.js`.

### B.2 Language policy

- **Project language: English (`en`).** Code, identifiers, comments, commit messages and dictionary keys are in English. `en` is the default UI language and the fallback when a key is missing.
- **Content language: Spanish (`es`).** Spanish is the source of truth for the landing copy and the suite's documents; the English version must keep parity with it.
- **UI**: multilingual. Every visible string exists in both `es` and `en`, lives in `assets/js/strings.<locale>.js` and is never hardcoded in `index.html` or `app.js`.
- **Product changes apply to all locales by default**: never ship a change that exists in one language only.
- Full policy: [`doc/en/i18n.md`](doc/en/i18n.md) ↔ [`doc/es/i18n.md`](doc/es/i18n.md).

### B.3 Accessibility and public-facing wording

The canonical source for UNE 153101 (easy-read), WCAG AA minimum, with AAA where feasible,
and the public-facing "usuario/persona tipo" euphemism is
`doc/en/guia-de-cumplimiento.md` §1 / §2 / §3 (mirror
`doc/es/guia-de-cumplimiento.md`). Per `§A.1`, that guide is the
authoritative document for the suite's accessibility and public-
facing-wording rules — `CLAUDE.md` does not duplicate them here.
Per-sibling `CLAUDE.md` files expose the same pointer against their
own `doc/en/spec.md` (which mirrors the suite-wide rules at the
product level).

**Public-facing wording (agents):** never write "discapacidad intelectual" or "intellectual disability" in anything the end user sees or hears (UI, `strings.*.js`, `about/`, `legal/`, voice, alt text, activity content). Use only the euphemism "usuario/persona tipo".

The canonical source for the public-facing "usuario/persona tipo" euphemism is
the same [`doc/en/guia-de-cumplimiento.md`](doc/en/guia-de-cumplimiento.md)
§3 (mirror `doc/es/guia-de-cumplimiento.md` §3) that the pointer above already cites for the
rest of the accessibility + public-facing-wording rules. The full rationale
(what is allowed in public surfaces, what is not, and why) lives in that
guide; this rule is listed here so that an agent looking at the metaproject
`CLAUDE.md` sees the topic explicitly.

Per `§A.1`, that guide is the authoritative document for the suite-wide
euphemism rule — `CLAUDE.md` does not duplicate it here. Per-sibling
`CLAUDE.md` files mirror this as their own `B.3` rule (the Spanish mirror; same policy, same source of truth).

### B.4 graphify (cross-project)

Every project has a `graphify-out/` built by the `graphify` skill, installed per project and at user level (`~/.claude/skills/graphify/`). The cross-project index is [`graphify-out-meta/`](graphify-out-meta/graph.json). Structure, commands and refresh flags are in [technical.md §3](doc/en/technical.md) (mirror `doc/es/tecnico.md` §3).

Rules for agents:

- A question about one sibling (an activity, a function, a file layout) goes to `node scripts/sync-graphify-skill.js ask --refresh-if-stale <slug> "<question>"`, run from apptonomia. Never use the meta-graph for it: it has one node per project.
- A cross-project comparison goes to the meta-graph at [`graphify-out-meta/graph.json`](graphify-out-meta/graph.json).
- `graphify path` and `--type path_query` need two labels, which `ask` does not take. Run them from inside the sibling.

### B.5 GEO, AEO and LLMO (search-, answer-engine- and LLM-visibility)

Beyond the classic SEO carried by `app.config.json` +
`scripts/build/build-head.js` (title, description, Open Graph, Twitter
Card, hreflang, JSON-LD `SoftwareApplication` / `BreadcrumbList`,
sitemap, robots.txt), the metaproject and the seven siblings adopt
three additional layers, all defined in
[`doc/en/guia-de-cumplimiento.md` §7](doc/en/guia-de-cumplimiento.md#7-geo-aeo-and-llmo-search--answer-engine--and-llm-visibility)
→
[`doc/es/guia-de-cumplimiento.md` §7](doc/es/guia-de-cumplimiento.md#7-geo-aeo-y-llmo-presencia-en-buscadores-answer-engines-y-llms):

- **GEO** — semantic / Dublin Core only. Six `<meta name="DC.*">`
  (title, creator, subject, description, language, type) plus
  `DC.rights`, sourced from `app.config.json > dc*` and rendered by
  `scripts/build/build-head.js`. No `geo.region` / `geo.placename` since
  the suite is global and bilingual.
- **AEO** — `FAQPage` JSON-LD only, no visible FAQ block. 3–5
  `{question, answer}` pairs per project in `app.config.json > faq`,
  injected as an extra `@type: FAQPage` node in the existing `@graph`
  by `scripts/build/build-head.js`. No `QAPage`, no `SpeakableSpecification`,
  no RSS/Atom feed (no real change surface).
- **LLMO** — `/llms.txt` per project (`scripts/build/build-llms-txt.js`),
  linked from `<head>` via `<link rel="alternate" type="text/markdown">`,
  plus a known-AI-crawler allowlist (GPTBot, ClaudeBot, Claude-Web,
  anthropic-ai, cohere-ai, PerplexityBot, CCBot, Google-Extended,
  Applebot-Extended) merged into the existing `robots.txt`.

The four gates (Dublin Core count, FAQPage node, `llms.txt`
existence, AI-crawler UA list) are enforced by `scripts/checks/check.js`
in the metaproject and in every sibling that adopts them — see
the cross-project table in §7.4 of either guide.

### B.6 Stars (shared engine)

Not applicable to this app: the landing shows no stars. The siblings use the shared stars engine; their rules are in each sibling's own `CLAUDE.md` §B.6.

### B.7 Rewards (common policy)

Not applicable to this app: the landing gives no rewards. The suite's common rewards policy is in [`doc/en/spec.md`](doc/en/spec.md) §2.6 and applies to the siblings.

The settings / data-reset pattern, which the siblings share, is documented under Project-specific rules.

## Responsive design contract
Every suite page, including this landing and every new sibling, must use
UTF-8 (`<meta charset="UTF-8">`) and the real viewport (`<meta name="viewport" content="width=device-width, initial-scale=1">`),
fluid containers and `box-sizing: border-box`. Layouts must use flexible
grids or stacks (`minmax(min(100%, ...), 1fr)`, flex wrapping) instead of
fixed desktop columns. At narrow widths, controls and cards must fit the
viewport without horizontal scrolling; collapse columns progressively,
keep touch targets usable, and reduce decorative vertical gaps so the
primary content appears without excessive scrolling. Validate at 320px,
375px, 768px and desktop widths, checking both overflow and wasted empty
space. Teclatlon may keep its explicit physical-keyboard mobile gate.

Assets are served `no-cache`, so no `?v=` token is needed. When a cached CSS or JS file
changes in a sibling PWA, bump its service-worker version (`<slug>-vN`) in the same change.
After deployment, verify the published asset URL and hard-reload or use a fresh private
session before judging the visual result.
Do not consider a local-only check sufficient.

## Shared components: one definition (suite-wide)
A component that several pages or activities use is defined once, in the
app's shared stylesheet, and never copied into a page's own stylesheet. A
page's own stylesheet holds only what is specific to it (a picture, a grid,
a symbol). Copies drift apart without anybody noticing: the same control ends
up in a different place on each page, and every copy is valid CSS, so no check
fails. A component used by two pages moves to the shared sheet in the same
change. This app keeps its shared stylesheet in `assets/css/locale-picker.css`.

Where an app has a shared component, it documents it in its design guide and
guards it with a check. Calculia is the reference: the explanation carousel
and the test sheet live in `calculia/assets/css/components.css` (`calculia/doc/en/design.md`
§3.3–3.4), and `calculia/scripts/checks/design.js` (check 18) fails on a second copy.

## Scripts layout (suite-wide)
Every app of the suite organises `scripts/` the same way, so a script that
lives in one app can be found in the same place in the others:

| Folder | What lives there |
|---|---|
| `scripts/browser/` | scripts that drive a real browser (Playwright/Chromium): the UI crawler, the SW-redirect gate, the offline smoke |
| `scripts/build/` | generators that write into the app (head, llms.txt, dictionary data) |
| `scripts/checks/` | gates and audits that run with plain Node, without a browser |
| `scripts/content/` | content authoring tools (entries, pictograms, translations) |
| `scripts/dev/` | local servers, git hooks and housekeeping |
| `scripts/one-off/` | one-shot scripts, kept for the record |

The npm script names are the contract (`npm run lint`, `npm run test:crawl`,
`npm run test:sw`, `npm run test:sw-redirects`);
the folder only says what kind of script it is. Apptonomia itself defines only
its suite checks (`lint`, `lint:suite`, `lint:markup`, `test:i18n`, `test:ui`, `suite:contrast`); the test names listed here are what every sibling app must provide. An app with an
extra check, such as sinonimia's `npm run test:offline`, lists it in its own
CLAUDE.md. `scripts/ingest/` (the content pipeline), `scripts/download/` (caches)
and `scripts/suite/` (the canonical kit in apptonomia) are app-specific.

The root of `scripts/` is not a dumping ground: it holds only the entry
points that run other scripts. Apptonomia keeps one there
(`scripts/sync-graphify-skill.js`, the CLI that drives `graphify update` and
the meta-graph builder); in every other app the root is empty. Everything
else belongs to a folder.

The canonical kit lives in `apptonomia/scripts/suite/` and is copied into the
apps by `scripts/suite/sync-suite-test-kit.js`, `scripts/suite/sync-check-common.js` and
`scripts/suite/sync-suite-crawler.js`. Edit the canonical file and run the sync;
never edit a copy by hand.

#### A.1.2 Commands

There is no build step at the metaproject level — every project
ships plain HTML/CSS/JS.

- **Validate**: run `npm run lint` in each project you changed (CI runs the
  same gate). From this directory, `npm run lint:suite` checks the seven
  siblings in one pass and exits non-zero on any difference. The per-project
  list, the suite check and the slow-app note are in `doc/en/technical.md` §6.1
  (mirror `doc/es/tecnico.md` §6.1).
- **Graphify**: the sync, refresh and query commands are in
  `doc/en/technical.md` §3.1 and §3.3 (mirror `doc/es/tecnico.md`). For which
  path to use when a question concerns one sibling, see §B.4 below.
- **Meta-graph index**: [graphify-out-meta/](graphify-out-meta/) holds one node
  per project plus similarity edges. The deep graphs stay in each project's own
  `graphify-out/`.

## CI/CD and browser tests
Use this repository's configured test commands. See the
[CI/CD guide for Miralante](CI-CD.md)
for the full test matrix, release steps, and Cloudflare deployment process.

## After every change
Every change, however small, runs the triggers that match it before it is
reported as done. Report only the checks you actually ran (§A.2.3).

### Triggers

| If the change… | Then, before reporting it done |
|---|---|
| touches any script or source file of the metaproject | run `npm run lint:suite` from this folder and the checks that cover the file; read the diff once more |
| changes the landing (`index.html`, `assets/js/strings.*.js`, SEO meta, the JSON-LD suite list) | run `npm run lint`, `npm run lint:markup` and `npm run test:ui`; keep the locale parity (§B.2) |
| changes a file of the canonical kit (`scripts/suite/`) or a file copied into the siblings | edit the canonical file and run its sync script; never edit a copy by hand |
| changes behaviour, a rule or the data format | update the canonical doc first (spec or technical, both languages), then the code; never write the rule into this file |
| adds, moves or renames a file, folder or script | update the links that point to it and the Scripts layout if a script moved |
| changes a sibling's cached file (its `sw.js` `FILES`) | do it in that sibling's own change and bump its `VERSION` there (§B.1); never edit a sibling's `sw.js` from here |
| changes dependencies or server config (`package.json`, `_headers`, `_redirects`, `wrangler`) | run the lint and ask before any deploy (§A.3) |
| is documentation only | check the links; no code gate is needed |

### Development practices

- **Naming.** Identifiers, comments and commit messages are in English (§B.2). Files and folders are lowercase kebab-case. A translated mirror keeps the stem of its canonical file (the pairs are listed in §A.1). Name things for what they are, not for the task that created them.
- **Commits.** Commit only when the user asks. Group the changes into coherent commits: one feature, one fix, one documentation update or one dependency bump each. Do not mix unrelated changes. Write the subject in the imperative, up to 72 characters, and explain the why in the body when it is not obvious.
- **Scope.** Keep each change minimal and on target. No refactors or reformatting in code the task does not touch.
- **Gates.** Never skip a hook or a gate (`--no-verify`, a disabled check). If a gate fails, fix the cause or report it; do not work around it.
- **Parallel work.** Read a file again before editing it, reconcile with any change made since you read it, and never overwrite work that is not yours (§A.2).
- **Secrets.** Never commit credentials, tokens or keys. Use environment variables and check `.gitignore` before adding a file.
- **Push and deploy.** Push and deploy only with explicit approval (§A.3).

## Project-specific rules
> **Workspace double role (apptonomia only).** This `apptonomia/`
> workspace plays two roles at once: (1) the **metaproject root** of
> the Miralante suite — it carries the cross-project plumbing
> (`scripts/sync-graphify-skill.js`, the `graphify-out-meta/` index,
> this `CLAUDE.md`); and (2) the **public landing** at
> `https://apptonomia.uk/` — `index.html` here is the portal page users
> see first, with one card per sibling linking out to its own domain.
> SEO metadata, Open Graph, JSON-LD `ItemList`, and the multilingual
> landing copy (`assets/js/strings.es.js`, `assets/js/strings.en.js`) live alongside
> the cross-project plumbing. Edits to this repo's landing
> (`index.html`, `assets/js/strings.*.js`, SEO meta, the JSON-LD suite list)
> are in scope here, but they must not bleed into the siblings: the
> landing links out to each sibling's domain, it doesn't ship their
> code. If the user names a sibling project ("calculia", "memofun", …)
> or the task is product-level inside a sibling, switch to that
> sibling's own `CLAUDE.md` and treat edits as scoped to that sibling —
> never auto-edit other siblings.

### Settings / data-reset pattern (suite-wide, documented here)

Every PWA-shipping sibling exposes a way for the device's support
person (family, teacher, therapist) to **see and clear what the
local browser stores for that app**. The shape differs per project
but the contract is the same, so contributors don't reinvent it per
app.

The canonical source for the settings / data-reset pattern is
the metaproject's
[`doc/en/crear-app.md`](doc/en/crear-app.md) (mirror
[`doc/es/crear-app.md`](doc/es/crear-app.md)) plus the file
scaffolds under
[`doc/templates/`](doc/templates/) — the gear drawer (`doc/templates/assets/js/locale-picker.js`:
theme, text size, sounds, reset and person reset, the same in every app),
the `localStorage`-prefix convention, the
two-step confirmation, the no-analytics / no-network rule, the
"never `localStorage.clear()`" rule, and the i18n parity rule all
live in the canonical documentation. New siblings are expected
to follow the recipe; existing siblings are expected to converge
towards it. Existing siblings reach the pattern from the header gear drawer, not from a separate settings page.

### Locks (suite-wide)

Some files of each sibling are protected by hash, so a change that skips the
record is caught by the checks. There are three locks:

- `scripts/checks/suite-docs.lock.json` records the protected documents as reviewed: CI-CD.md, the roles
  documents and the code of conduct (compared with the canon), CLAUDE.md, the README files, the contributing
  guides, the SECURITY files and `404.html` (compared with their rendering of the template), the test kit
  specs `tests/smoke.spec.js` and `tests/shape-smoke.spec.js` (compared with `scripts/suite/`), and
  sinonimia's i18n engine file.
- `scripts/checks/suite-sync.json` records the hash each shared copy must have: the shared header and footer
  script, the marked blocks, the checkers (`check-suite-sync.js`, `check-suite-docs.js`, `check-i18n.js`,
  `check-version-bump.js`, `suite-branding.js`) and the git hooks (except sinonimia's own). It is written by
  `scripts/suite/write-suite-manifest.js` and checked in each app's CI by its `check-suite-sync.js`. A checker
  in the manifest cannot guard itself; the comparison with the canon in `npm run lint:suite` does that.
- `scripts/checks/i18n-doc.lock.json` records the i18n guides.

The copies of the test kit in apptonomia itself have no lock file: the `suite-drift` CI job
(`check-drift.js`) compares them with `scripts/suite/`. The full list, the controls and the procedure
are in the header of `scripts/suite/lock-suite-docs.js`; the checks run in `npm run lint:suite`.

Never edit a lock by hand. After a change to a locked file, record it from this
folder with `node scripts/suite/lock-suite-docs.js --lock --only <app>` (or
`node scripts/suite/check-suite-i18n-doc.js --lock --only <app>` for a guide),
then commit the change and its lock together. Do not report the change done
before `npm run lint:suite` passes.

### Smoke tests (suite-wide triggers)

The smoke tests (page structure, locale picker, UI crawler, activity smoke,
service-worker precache, production smoke) are listed with their canonical
file, copies, runner and blocking status in
[`doc/en/technical.md` §6.2](doc/en/technical.md#62-smoke-tests-across-the-suite)
↔ [`doc/es/tecnico.md` §6.2](doc/es/tecnico.md#62-pruebas-de-humo-en-toda-la-suite).
A change to a smoke file is made in its canonical file, then synced; a copy is
never edited. Report the known gaps in §6.2 as they stand, not as fixed.
