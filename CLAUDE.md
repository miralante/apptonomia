# 0. Project: Apptonomia

This is the working handbook for AI agents in this repository. It holds what every task needs: identity, context, rules, workflows, commands and the verification checklist. Product rules live in the canonical sources listed in §9.

Blocks marked `fixed` have the same text in every app of the suite and are checked against the template. Everything else holds this repository's own content: apptonomia is the root of the suite, so its boundaries, do-not rules, policies and verification differ from an app's.

## 1. Overview
Apptonomia is the metaproject root of the Miralante suite and plays two roles. It is the public landing at `https://apptonomia.uk/`, with one card per app linking to that app's own domain. It also holds the cross-project plumbing: the canonical shared code and templates, their sync scripts, the file lock and the graphify meta-graph. It ships no activities of its own.

<!-- fixed: product-source -->
The product definition is in [`doc/en/product.md`](doc/en/product.md) (mirror [`doc/es/producto.md`](doc/es/producto.md)), the source of truth, not this file.
<!-- /fixed -->

## 2. Context

### 2.1 Stack
<!-- fixed: stack -->
- Static HTML, CSS and vanilla JavaScript, with no build step and no runtime dependency. The root `package.json` holds development and test tooling only.
- Languages: Spanish (`es`), the source of the content, and English (`en`), the default and the fallback.
- Tests: Node checks and Playwright (§7). Deploy: Cloudflare Workers Builds, see [`CI-CD.md`](CI-CD.md).
<!-- /fixed -->

Apptonomia is not a PWA: it has no `sw.js` and no `manifest.json`, and it stores no user data beyond the display settings.

### 2.2 Sibling apps
<!-- fixed: sibling-apps -->
The Miralante suite has eight apps. Paths are relative to this folder.

- **Apptonomia** — the metaproject root and the public landing, linking out to each app. Folder: [`../apptonomia/`](../apptonomia/) · CLAUDE.md: [`../apptonomia/CLAUDE.md`](../apptonomia/CLAUDE.md)
- **Calculia** — math and logical reasoning with short, visual activities. Folder: [`../calculia/`](../calculia/) · CLAUDE.md: [`../calculia/CLAUDE.md`](../calculia/CLAUDE.md)
- **Ludia** — an extensible catalogue of eight games with rules, exercises and matches. Folder: [`../ludia/`](../ludia/) · CLAUDE.md: [`../ludia/CLAUDE.md`](../ludia/CLAUDE.md)
- **Memofun** — study flashcards for autonomous review, one idea per card. Folder: [`../memofun/`](../memofun/) · CLAUDE.md: [`../memofun/CLAUDE.md`](../memofun/CLAUDE.md)
- **Okeymoney** — personal finance and everyday financial autonomy, with a personal-finance simulator. Folder: [`../okeymoney/`](../okeymoney/) · CLAUDE.md: [`../okeymoney/CLAUDE.md`](../okeymoney/CLAUDE.md)
- **Routime** — everyday activities to train mind and daily-life skills between sessions. Folder: [`../routime/`](../routime/) · CLAUDE.md: [`../routime/CLAUDE.md`](../routime/CLAUDE.md)
- **Sinonimia** — easy-read dictionary of difficult words, with synonyms and ARASAAC pictograms. Folder: [`../sinonimia/`](../sinonimia/) · CLAUDE.md: [`../sinonimia/CLAUDE.md`](../sinonimia/CLAUDE.md)
- **Teclatlon** — touch typing on the physical computer keyboard, finger by finger. Folder: [`../teclatlon/`](../teclatlon/) · CLAUDE.md: [`../teclatlon/CLAUDE.md`](../teclatlon/CLAUDE.md)
<!-- /fixed -->

### 2.3 Shape of each app

| App | Shape | Languages | Product definition |
|---|---|---|---|
| Apptonomia | landing and metaproject root, no activities | es/en | [`doc/en/spec.md`](doc/en/spec.md) |
| Calculia | multi-activity catalogue | es/en | [`../calculia/doc/en/spec.md`](../calculia/doc/en/spec.md) |
| Ludia | multi-activity catalogue (games) | es/en | [`../ludia/doc/en/spec.md`](../ludia/doc/en/spec.md) |
| Memofun | deck-driven, no fixed activity count | UI es/en; decks are outside the UI parity | [`../memofun/doc/en/spec.md`](../memofun/doc/en/spec.md) |
| Okeymoney | one app with a single shared state | es/en | [`../okeymoney/doc/en/spec.md`](../okeymoney/doc/en/spec.md) |
| Routime | multi-activity catalogue | es/en | [`../routime/doc/en/spec.md`](../routime/doc/en/spec.md) |
| Sinonimia | single-page app | es/en | [`../sinonimia/doc/en/spec.md`](../sinonimia/doc/en/spec.md) |
| Teclatlon | single-purpose app, physical keyboard only | es/en | [`../teclatlon/doc/en/spec.md`](../teclatlon/doc/en/spec.md) |

Each app is its own git repository, with its own `CLAUDE.md`, service worker, domain and deploy.

## 3. Standards

### 3.1 Conventions
<!-- fixed: conventions -->
- Code, identifiers, comments, commit messages and dictionary keys are in English. Content (copy, lessons, activities, didactic text) is multilingual, with Spanish as the source and English at parity (B.2, §5.5).
- Files and folders are lowercase kebab-case.
- Shared code is copied from `apptonomia/scripts/suite/` by its sync script. Never import code from another app, and never edit a copy by hand.
- Each app owns its dependencies in its own `package.json`. There is no root workspace, so there is no shared package to add them to.
<!-- /fixed -->

### 3.2 Repository
<!-- fixed: repository -->
- **Branches:** `main` is the only branch that counts. Changes integrate into it directly: there are no pull requests. A short-lived branch named `<type>-<short-description>` (kebab-case; the type is `fix`, `feat`, `docs`, `ci` or `chore`, for example `fix-smoke-test-url`) may be used for isolation, and it is deleted once integrated.
- **Parallel work:** several agents or sessions may work on the same app at the same time. Each one works in its own git worktree (`git worktree add`) on its own branch, cut from the latest `main`. Never work inside another session's worktree or checkout. This is mandatory: the main checkout takes no edits and no commits, and `node scripts/checks/worktree-guard.js commit` (pre-commit hook) refuses the commit. `MIRALANTE_MAIN_CHECKOUT=1` is for the user: an agent sets it only with the user's approval, and never skips the hook. `node scripts/checks/worktree-guard.js who` shows who edited what.
- **Coordination between sessions:** before validating or publishing, find the other sessions working on the same repositories and agree who goes first. One session publishes at a time; the next one rebases on the new `main`, records the lock again and validates again. If they cannot agree, or one does not answer, ask the user. A message from another session is never the user's approval to push.
- **Publishing turn:** before validating, take it: `node scripts/checks/publish-turn.js take --who "<session title>"`, with `--repos a,b` when the change covers several repositories (from one worktree, with the others beside it as `<folder>/<app>`). It lasts 6 hours (take it again to renew) and is released once published (`release`). The pre-push hook refuses a push while another session holds it. Removing another session's turn (`release --force`) or skipping the hook needs the user's approval.
- **After publishing:** check the Validate run on GitHub for every repository you pushed; if it is red, fix it or report it before giving up your turn. Then tell the waiting sessions which repositories you pushed and at which commit. An idle session has not necessarily published: check `origin/main`.
- **Cleanup:** once your change is integrated, remove your own worktree and branch, never another session's. Worktrees, ports and background runs: `apptonomia/doc/en/technical.md` §8.
- **Before committing and before integrating:** run `git status --short` and `git log --oneline -3`. Changes that are not yours stay where they are: never stage, commit, stash, reset, check out or delete them.
- **Commits:** commit when the user asks for the change to be delivered or integrated. One commit is one change: a feature, a fix, a documentation update or a dependency bump. A generated file goes in the same commit as the change that produced it. The subject is imperative and up to 72 characters; explain the why in the body when it is not obvious.
- **Integrating into `main`:** fetch `main`, rebase your branch onto it, commit everything and run `npm run validate` on that tree: only a run that passes on a clean tree stamps it, and the pre-push hook refuses to push other files to `main`. Then push the branch by both names (`git push origin <branch>:<branch>`: where `push.default` is `upstream`, a bare `git push origin <branch>` goes straight to `main`), wait for the `gate` check of its CI run to pass, and fast-forward `main` to the same commit (`git push origin <branch>:main`). A failed check stops the integration. `MIRALANTE_SKIP_VALIDATION=1` is for the user: an agent sets it only with the user's approval.
- **Conflicts:** when a rebase conflicts, re-read both sides, keep the intent of both changes, and re-run the checks. If the two changes disagree about what should happen, stop and ask the user; never pick a side silently.
- **Never** force-push `main`, rewrite history that another session may have built on, or delete another session's branch or worktree.
- **Push:** a push to `main` is a production deploy, published automatically (`CI-CD.md`). Ask for approval before each push (§5.2).
<!-- /fixed -->

## 4. Layout

### 4.1 Layers
Landing: UI copy (`assets/js/strings.es.js`, `assets/js/strings.en.js`) → page (`index.html`, `assets/js/script.js`) → styles (`assets/css/suite-base.css`, `assets/css/brand.css`, `css/styles.css`, `assets/css/locale-picker.css`). Plumbing: canonical sources (`scripts/suite/`, `doc/templates/`) → sync scripts (`scripts/suite/sync-*.js`) → copies in the apps → file lock (`scripts/suite/suite-lock.js`). Full architecture: [`doc/en/technical.md`](doc/en/technical.md).

### 4.2 Folder structure
- `css/`: the landing's own styles.
- `team/`, `project/`: two information pages that only this site has.
- `doc/templates/`: the scaffold of a new app and the templates of the shared documents.
- `scripts/suite/`: the canonical shared code and its sync scripts. Only apptonomia has this folder.
- `graphify-out/`, `graphify-out-meta/`: the local graph and the cross-project index. Neither is versioned.

#### 4.2.1 Scripts folder
<!-- fixed: scripts-folder -->
Every app organises `scripts/` the same way, so a script that lives in one app can be found in the same place in the others.

| Folder | What lives there |
|---|---|
| `scripts/browser/` | scripts that drive a real browser (Playwright/Chromium) |
| `scripts/build/` | generators that write into the app (head, llms.txt, data) |
| `scripts/checks/` | gates and audits that run with plain Node, without a browser |
| `scripts/content/` | content authoring tools (entries, pictograms, translations) |
| `scripts/dev/` | local servers, git hooks and housekeeping |
| `scripts/one-off/` | one-shot scripts, kept for the record |

The npm script names are the contract (`npm run lint`, `npm run test:ui`, and so on); the folder only says what kind of script it is. The root of `scripts/` holds only entry points that run other scripts; everything else belongs to a folder.
<!-- /fixed -->

Apptonomia keeps one entry point in the root of `scripts/`: `scripts/sync-graphify-skill.js`.

#### 4.2.2 Common folders and files
<!-- fixed: common-layout -->
Every app has these, for the same purpose.

| Path | What it holds |
|---|---|
| `index.html`, `404.html` | the entry page and the error page |
| `about/`, `legal/` | the information pages |
| `celebration/` | the shared celebration page, rendered from the suite's original; never edit it by hand |
| `assets/js/`, `assets/css/`, `assets/fonts/`, `assets/img/` | scripts, styles, fonts and images: the suite's shared copies and the app's own files |
| `doc/en/`, `doc/es/` | the canonical documents, in both languages |
| `tests/` | the Playwright tests |
| `app.config.json` | the app's identity and SEO data, read by the build scripts |
| `robots.txt`, `sitemap.xml`, `_headers`, `wrangler.toml` | crawler, server and deploy configuration |
| `scripts/checks/check.js` | the app's structural gate; read it before changing the file layout |
| `scripts/checks/suite.lock.json` | the file lock's record; never edit it by hand |

Every app except Apptonomia is also installable and works offline: `manifest.json` describes it, and `sw.js` is its service worker, whose `VERSION` and file list are the cache contract (B.1).
<!-- /fixed -->

### 4.3 File structure
- `index.html`: the landing, with its SEO metadata and the JSON-LD `ItemList` of the suite.
- `app.config.json`: the SEO, Dublin Core and FAQ data that the build scripts render.
- `scripts/suite/suite-lock-files.js`: the only list of locked files.

## 5. Rules

### 5.1 Boundaries
- Work on the landing and the plumbing stays in this repository. The landing links to each app; it never ships an app's code.
- When the user names an app, or the task is product work inside one, read that app's own `CLAUDE.md` first and scope the edits to that app. Never auto-edit the others.
- Only the sync scripts write into the apps in bulk: `scripts/suite/sync-*.js` and the other generators of `scripts/suite/` for shared code and documents, and `scripts/sync-graphify-skill.js` for the graphify skill files. They run in check mode by default. Before `--apply`, get the user's approval and look for uncommitted work in the target apps.
- Do not introduce cross-project dependencies. Each app stays dependency-free and shippable on its own: share code by copying it with a sync script, never with a package, a submodule or a workspace.
- Read the affected source files before editing. Several sessions may work here: re-read a file before editing it and reconcile with any change made since your last read.
- Product rules have one home: the canonical sources in §9. Never copy them into this file.

### 5.2 Do-not rules
- Do not push, deploy, publish or open or close external resources without explicit approval. A push to `main` is a production deploy, published automatically by Cloudflare Workers Builds ([`CI-CD.md`](CI-CD.md)). Never run `wrangler deploy` by hand.
- Do not delete or revert changes from the user or another session to simplify your task. Integrate them or explain the conflict.
- Do not edit a copy of a shared file by hand, in any app. Edit the original here and run its sync script.
- Do not edit a lock record (`scripts/checks/suite.lock.json`) by hand, and never record a file just to make the check pass (§5.6, File lock).
- Do not edit an app's `sw.js` as part of work on this repository. A changed cached file is bumped in that app's own change (B.1).
- Do not write "discapacidad intelectual" or "intellectual disability" in anything the end user sees or hears. Use "usuario/persona tipo" (B.3).

### 5.3 Working principles
<!-- fixed: working-principles -->
- Follow the existing patterns of the app before introducing new ones.
- Keep changes focused on the task.
- Avoid unrelated refactors, reformatting and renames.
- Prefer simple solutions.
- Verify changes before the final response (§8).
<!-- /fixed -->

### 5.4 Working style
<!-- fixed: working-style -->
- Report only the checks you actually ran, with their result. Flag the checks you could not run, such as a manual browser walk-through or a WebKit check.
- When a request says "the project" or "this repo" without naming an app, ask which one before editing.
- Ask before any action that is hard to reverse or visible outside the repo: deploys, pushes, publishing, deleting data.
<!-- /fixed -->

### 5.5 Suite-wide policies
The apps carry the same list in their own §5.5. Here each bullet names the canonical source, which for most of them is a document of this repository.

- **B.1 Service worker cache.** Each app's `sw.js` has a `VERSION` that must be bumped in the same change as any edit to a cached file. Contract: `CI-CD.md`, "Cache and service worker". Not applicable to the landing.
- **B.2 Language.** Code, comments and commit messages are in English. Every visible string exists in `es` and `en`, lives in `assets/js/strings.<locale>.js` and is never hardcoded. No product change ships in one language only. Policy: [`doc/en/i18n.md`](doc/en/i18n.md); suite standard: [`doc/templates/doc/en/i18n-standard.md`](doc/templates/doc/en/i18n-standard.md).
- **B.3 Accessibility and wording.** Easy-read (UNE 153101); WCAG AA, with AAA where feasible. Public-facing wording is "usuario/persona tipo". Canon: [`doc/en/accessibility.md`](doc/en/accessibility.md), copied whole into every app.
- **B.4 graphify.** A question about one app goes to `node scripts/sync-graphify-skill.js ask --refresh-if-stale <slug> "<question>"`. A comparison between apps goes to the meta-graph, `graphify-out-meta/graph.json`, which has one node per project and says nothing about an app's inside. `graphify path` needs two labels: run it from inside the app. Commands and refresh flags: [`doc/en/technical.md`](doc/en/technical.md) §3.
- **B.5 GEO, AEO and LLMO.** Dublin Core meta tags, FAQPage JSON-LD and `llms.txt`, built from `app.config.json` by `scripts/build/build-head.js` and `scripts/build/build-llms-txt.js`, with the AI-crawler allowlist in `robots.txt`. `scripts/checks/check.js` enforces them. Canon: [`doc/en/guia-de-cumplimiento.md`](doc/en/guia-de-cumplimiento.md) §7.
- **B.6 Stars.** The landing shows none. The apps use the shared engine, `scripts/suite/stars-engine.js`. Canon: [`doc/en/spec.md`](doc/en/spec.md) §2.6 (policy) and [`doc/en/shared-blocks.md`](doc/en/shared-blocks.md) (engine).
- **B.7 Rewards.** The landing gives none. One common policy for the apps. Canon: [`doc/en/spec.md`](doc/en/spec.md) §2.6.
- **B.8 Layout.** Canon: §5.7 of this file.
- **B.9 Shared components.** A component used by two pages is defined once, in the shared stylesheet, and never copied into a page's own stylesheet. Copies drift apart unnoticed, because every copy is valid CSS. An app documents its shared components in its design guide and guards them with a check; Calculia is the reference. The landing's shared stylesheet is `assets/css/locale-picker.css`.
- **B.10 Settings and data reset.** In every app they live in the header gear drawer, with a two-step confirmation, no network and never `localStorage.clear()`. Canon: [`doc/en/crear-app.md`](doc/en/crear-app.md) and [`doc/en/guia-de-cumplimiento.md`](doc/en/guia-de-cumplimiento.md) §5.

### 5.6 Project-specific rules
- **File lock.** `scripts/suite/suite-lock.js` detects unreviewed changes in protected files, in every app. In this repository every file of `scripts/suite/` and `doc/templates/` is locked too, because they are the originals. Before `--restore`, look at the change: it may be another session's work. After an intended and reviewed change, run the sync script of the original, then record it with `node scripts/suite/suite-lock.js --lock --only <app>`. Commit a change together with its record. Full description: [`doc/en/technical.md`](doc/en/technical.md) §6.1.1.
- **Smoke tests.** A smoke file is changed in its canonical file and then synced. Files, runners and known gaps: [`doc/en/technical.md`](doc/en/technical.md) §6.2. Report the known gaps as they stand, not as fixed. A shared part is tested in full once, here; an app only proves that it works there (§6.2.1 of that document).
- **New app.** Follow [`doc/en/crear-app.md`](doc/en/crear-app.md) and start from [`doc/templates/`](doc/templates/). Add the app to §2.3, to the template's sibling list and to the landing.
- **This file and the template.** The `fixed` blocks come from [`doc/templates/CLAUDE.md`](doc/templates/CLAUDE.md). Edit them there and run `node scripts/suite/claude-sections.js --apply`.

### 5.7 Responsive design contract
Canonical for every page of the suite, this landing included.

- UTF-8 (`<meta charset="UTF-8">`), the real viewport (`width=device-width, initial-scale=1`) and `box-sizing: border-box`.
- Fluid containers: flexible grids or stacks (`minmax(min(100%, ...), 1fr)`, flex wrapping), never fixed desktop columns. Columns collapse progressively.
- No horizontal scrolling at narrow widths. Touch targets stay usable, and decorative vertical gaps shrink so that the primary content shows without excessive scrolling.
- Check 320, 375 and 768 px and desktop, for both overflow and wasted empty space. Teclatlon may keep its physical-keyboard mobile gate.
- Assets are served `no-cache`, so no `?v=` token is needed.
- After a deploy, check the published asset URL and use a hard reload or a private window before judging the result. A local check alone is not enough.

## 6. Workflows

### 6.1 Session start
<!-- fixed: session-start -->
Run before any modification:

```bash
git status --short
git log --oneline -3
```

Keep uncommitted changes that are not yours. If the validate command (§7) already fails, find out whether the failure belongs to in-flight work before adding changes.
<!-- /fixed -->

### 6.2 Change triggers

| If the change… | Then, before reporting it done |
|---|---|
| touches any script or source file | run `npm run lint` and the test that covers the file; read the diff once more |
| changes the landing (`index.html`, strings, SEO metadata, the JSON-LD list) | change both locales in the same change (B.2), run `npm run lint` and `npm run test:ui` |
| changes an original (`scripts/suite/`, `doc/templates/`) | run its sync script, record the change (§5.6, File lock), then run `npm run lint:suite` |
| changes the CLAUDE.md template or any `CLAUDE.md` | run `npm run lint:claude` |
| changes behaviour, a rule or the data format | update the canonical doc first (both languages), then the code; never write the rule into this file |
| adds, moves or renames a file, folder or script | update the links that point to it, and §4 if the layout changed |
| changes an app's cached file | do it in that app's own change and bump its `VERSION` there (B.1) |
| changes dependencies or server config (`package.json`, `_headers`, `wrangler.toml`) | run `npm run lint` and ask before any deploy (§5.2) |
| is documentation only | check the links; no code gate is needed |

## 7. Commands
There is no build step. To preview the landing, serve the folder with any static server (for example `npx serve .`).

- `npm run lint`: the gate CI runs. It checks i18n parity, structure, markup, branding, this repository's lock and secrets.
- `npm run lint:suite`: every sync script in check mode, the lock and the shared documents, across all the apps. It needs the sibling folders, so CI does not run it.
- `npm run lint:claude`: the `CLAUDE.md` of every app against the template, and the links, commands, files and sections they cite.
- `npm run lint:lock`: the file lock in every app.
- `npm run test:ui`, `npm run test:contrast`, `npm run test:i18n`: the landing's browser, contrast and locale tests.
- Before a push, and only then: `npm run validate`, `node scripts/checks/check-forbidden-terms.js` and `node scripts/suite/check-drift.js --app . --project apptonomia`. Do not push if one fails.

Running the gate in every app: [`doc/en/technical.md`](doc/en/technical.md) §6.1. Test matrix, release steps and deployment: [`CI-CD.md`](CI-CD.md).

## 8. Verification
Before a change is reported as done:

- [ ] `npm run lint` passes, and so does the test that covers the change.
- [ ] A shared original changed: its copies are synced, the lock is recorded and `npm run lint:suite` passes.
- [ ] Every trigger in §6.2 that matches the change has run.
- [ ] User-visible text changed: both locales are changed in the same change (B.2).
- [ ] An app's cached file changed: its `VERSION` is bumped in that app (B.1).
- [ ] Before a push, and only then: the three commands in §7 pass.
- [ ] The report lists only the checks that ran, and flags the ones that did not (§5.4).

## 9. Documentation lookup
<!-- fixed: doc-policy -->
The canonical source for each topic prevails on that topic. If two documents conflict, do not turn this file into a copy of both: check the code and fix the outdated document in its canonical location.

This file holds only what every task needs. A procedure, a ruleset or a reference table longer than about 40 lines belongs in the technical or internal guide, in both languages.

Former numbering, so that older references still resolve: §A.1 is §9; §A.2.1 is §6.1; §A.2.2 is §5.1; §A.2.3 is §8; §A.3 is §5.2; §A.4 is the size rule above; §B.n is §5.5, bullet B.n; Scripts layout is §4.2.1; Project-specific rules is §5.6.
<!-- /fixed -->

In this file, §A.1.1 is §2.3 and §A.1.2 is §7.

| Topic | Canonical source |
|---|---|
| General principles of the suite, and the map to the four documents below | [`doc/en/spec.md`](doc/en/spec.md) ↔ [`doc/es/spec.md`](doc/es/spec.md) |
| Product: what this app is and its own rules | [`doc/en/product.md`](doc/en/product.md) ↔ [`doc/es/producto.md`](doc/es/producto.md) |
| Design and interface | [`doc/en/design.md`](doc/en/design.md) ↔ [`doc/es/diseno.md`](doc/es/diseno.md) |
| Accessibility and the user (original of the shared file) | [`doc/en/accessibility.md`](doc/en/accessibility.md) ↔ [`doc/es/accesibilidad.md`](doc/es/accesibilidad.md) |
| Each app's product, architecture, catalogue and rules | that app's own `CLAUDE.md` (§2.2) |
| Architecture, plumbing, graphify, lock, tests | [`doc/en/technical.md`](doc/en/technical.md) ↔ [`doc/es/tecnico.md`](doc/es/tecnico.md) |
| Suite compliance: settings and reset, landing typography, GEO/AEO/LLMO | [`doc/en/guia-de-cumplimiento.md`](doc/en/guia-de-cumplimiento.md) ↔ [`doc/es/guia-de-cumplimiento.md`](doc/es/guia-de-cumplimiento.md) |
| Shared blocks and engines copied into the apps | [`doc/en/shared-blocks.md`](doc/en/shared-blocks.md) ↔ [`doc/es/bloques-compartidos.md`](doc/es/bloques-compartidos.md) |
| Suite i18n standard | [`doc/templates/doc/en/i18n-standard.md`](doc/templates/doc/en/i18n-standard.md) ↔ [`doc/templates/doc/es/i18n-standard.md`](doc/templates/doc/es/i18n-standard.md) |
| Internationalization of the landing | [`doc/en/i18n.md`](doc/en/i18n.md) ↔ [`doc/es/i18n.md`](doc/es/i18n.md) |
| Creating a new app | [`doc/en/crear-app.md`](doc/en/crear-app.md) ↔ [`doc/es/crear-app.md`](doc/es/crear-app.md) |
| Templates of a new app | [`doc/templates/`](doc/templates/) |
| Pedagogical guide for learning elements | [`doc/en/creating-elements-guide.md`](doc/en/creating-elements-guide.md) ↔ [`doc/es/guia-crear-elementos.md`](doc/es/guia-crear-elementos.md) |
| Project roles (user, support, build) | [`doc/en/roles.md`](doc/en/roles.md) ↔ [`doc/es/roles.md`](doc/es/roles.md) |
| Security policy, rendered into every app by `scripts/suite/security-md.js` | [`doc/templates/SECURITY.md`](doc/templates/SECURITY.md) ↔ [`doc/templates/SECURITY.es.md`](doc/templates/SECURITY.es.md) |
| Human contribution flow | [`CONTRIBUTING.md`](CONTRIBUTING.md) ↔ [`CONTRIBUTING.es.md`](CONTRIBUTING.es.md) |
| Cloudflare deploy and CI | [`CI-CD.md`](CI-CD.md) |
| AI agent operational flow | `CLAUDE.md` (this file) |
