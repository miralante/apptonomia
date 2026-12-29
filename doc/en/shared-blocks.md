# Shared blocks

A **shared block** is code that every suite app uses and that is defined
once, in the metaproject, then copied into each app. The copy is byte for
byte, so a block never drifts between apps. This page lists the blocks, where
each one is copied, and how to change or extend them. The rule behind it is
in [`../../CLAUDE.md`](../../CLAUDE.md) (§ "Shared components: one definition").

> 🌐 **Other language:** [Español](../es/bloques-compartidos.md)

## The rule

- The canonical source lives in `apptonomia/scripts/suite/`.
- Never edit a copy inside an app. The next `--apply` overwrites it, and the
  `--check` mode reports the drift as a failure.
- Change the canonical file, run the sync script with `--apply`, then refresh
  the asset tokens and bump the service-worker `VERSION` of every app that
  changed (see below).

The CI `suite-drift` gate checks **all suite-owned code used by each app**, not
just the header: the shared header and footer component, interaction and
achievement blocks, stars/achievements engines, the Playwright/server test kit,
the rendered 404 page, the base stylesheet where adopted, and the copied markup
auditor. The crawler is checked separately by `npm run test:crawl`.
`npm run lint:markup` runs that auditor
to check each app's HTML pages for the shared header and footer mounts. For a
local drift check from Apptonomia:

```bash
node scripts/suite/check-drift.js --app ../calculia --project calculia
node scripts/suite/check-drift.js --app doc/templates --project template
```

App-owned styles and scripts remain app-owned; only whole files and marked
blocks with a canonical source are compared.

## The blocks

| Block | Canonical source | Copied into | Sync script |
|---|---|---|---|
| **suite-chrome** (shared header, footer, instruction and progress rows) | `scripts/suite/suite-chrome.js` (whole file) and `scripts/suite/suite-chrome.css` (marked block) | JS: `assets/js/suite-chrome.js`. CSS: the template's `assets/css/suite-base.css`, which is copied whole to the portal and the seven apps | `scripts/suite/sync-suite-chrome.js` (JS) and `npm run sync:design` (CSS) |
| **suite-skin** (the look of the header, the footer, the body, the instruction and the progress bar, as variables; see [Skin](#skin-the-look-of-the-header-the-footer-and-the-other-modules)) | `scripts/suite/suite-skin.css` (marked block) | the template's `assets/css/suite-base.css`, which is copied whole to the portal and the seven apps | `npm run sync:design` |
| **feedback-messages** (the praise "¡Muy bien!" with 👍 and the encouragement "Casi. ¡Inténtalo otra vez!" with 👀; the explanation or hint goes on the line below) | `scripts/suite/feedback-messages.js` (marked block) | `assets/js/feedback.js`. Targets: calculia, memofun, okeymoney, routime, the scaffold. Each app defines `successSound()` and `encourageSound()` outside the block. Teclatlon keeps its own (its signature takes a stereo pan) | `scripts/suite/sync-suite-blocks.js` |
| **answer-round** (right and wrong answer, hint) | `scripts/suite/answer-round.js` and `.css` (marked blocks) | `assets/js/feedback.js` and the shared stylesheet. Targets: calculia, memofun, okeymoney, routime, teclatlon, the scaffold (JS only) | `scripts/suite/sync-suite-blocks.js` |
| **reward-screen** (stars and summary) | `scripts/suite/reward-screen.js` and `.css` (marked blocks) | same as answer-round | `scripts/suite/sync-suite-blocks.js` |
| **celebrate** (achievement screen: congratulation, "Ya tienes X · A por las Y", button "A por más"; shown in the page, not as a layer; no timer, no end screen) | `scripts/suite/celebrate.js` and `.css` (marked blocks) | same as answer-round; also the new-app template's `assets/css/suite-base.css` | `scripts/suite/sync-suite-blocks.js` |
| **screen-body** (the body of a screen: a column at full width; the gap comes from the app's own `.stack`) | `scripts/suite/screen-body.css` (marked block) | the template's `assets/css/suite-base.css`, which is copied whole to the portal and the seven apps | `npm run sync:design` |
| **information pages** (about/ and legal/: one stylesheet for both, with the same class names in every app; `scripts/checks/check-about-css.js` checks the names) | `doc/templates/about/styles.css` (whole file) | `about/styles.css` of the portal and of the seven apps | `scripts/suite/sync-whole-files.js` |
| **carousel** (explanation carousel: card, ← and → arrows, wiring) | `scripts/suite/carousel.css` (marked block) and `scripts/suite/carousel.js` (whole file) | calculia (`assets/css/components.css`, `assets/js/carousel.js`); the template (`assets/css/suite-base.css`, `assets/js/carousel.js`) | `scripts/suite/sync-suite-blocks.js` (CSS) and `scripts/suite/sync-whole-files.js` (JS) |
| **recall-card** (one question, the answer hidden until revealed; ← and → or swipe; `App.utils.recallCard`) | `scripts/suite/recall-card.css` (marked block) and `scripts/suite/recall-card.js` (whole file) | the template only (`assets/css/suite-base.css`, `assets/js/recall-card.js`); sibling apps are not targets yet | `scripts/suite/sync-suite-blocks.js` (CSS) and `scripts/suite/sync-whole-files.js` (JS) |
| **stars-engine** (`window.MiralanteStars`) | `scripts/suite/stars-engine.js` (whole file) | `assets/js/stars-engine.js` (sinonimia: `assets/js/stars-engine.js`). Targets: calculia, memofun, routime, sinonimia, teclatlon, the scaffold | `scripts/suite/sync-stars-engine.js` |
| **achievements-engine** (`window.ApptonomiaAchievements`) | `scripts/suite/achievements-engine.js` (whole file) | `assets/js/achievements-engine.js`. Targets: calculia, okeymoney, memofun, routime, teclatlon, the scaffold | `scripts/suite/sync-achievements-engine.js` |
| **shuffle-engine** (`App.shuffle`: the one shuffle of the suite, for the questions of a round, the options of a question and the draw of a battery; `keepOrder` is the only opt-out) | `scripts/suite/shuffle-engine.js` (whole file) | `assets/js/shuffle-engine.js` (calculia, which loads it before its test engine). Targets: calculia, the scaffold (`assets/js/shuffle-engine.js`); the other apps are not targets yet | `scripts/suite/sync-whole-files.js` |

Two kinds of copy exist:

- **Whole file** (suite-chrome.js, stars-engine.js, achievements-engine.js, shuffle-engine.js): the
  app's file is the canonical file. The sync creates it when it is missing.
- **Marked block** (answer-round, reward-screen, celebrate, suite-chrome.css):
  only the text between `/* suite:<name>:begin` and `/* suite:<name>:end */` is
  owned by the block. The rest of the file belongs to the app. A missing block
  is inserted (JS: before the IIFE's last `})();`; CSS: at the end of the file).

### Shared documents

| Document | Canonical source | Copied to | Sync script |
|---|---|---|---|
| **accessibility** (accessibility and the user, whole file) | `doc/en/accessibility.md` and `doc/es/accesibilidad.md` | the same path of the seven apps and of the template | `scripts/suite/sync-whole-files.js` |
| **spec** (general principles and map of the documents, marked block) | `doc/templates/doc/en/spec.md` and `es/spec.md` | `spec.md` of the landing and of the seven apps | `scripts/suite/sync-doc-blocks.js` |
| **design** (common design, marked block) | `doc/templates/doc/en/design.md` and `es/diseno.md` | `design.md` and `diseno.md`, the same targets | `scripts/suite/sync-doc-blocks.js` |
| **technical** (common technical rules, marked block) | `doc/templates/doc/en/technical.md` and `es/tecnico.md` | `technical.md` and `tecnico.md`, the same targets | `scripts/suite/sync-doc-blocks.js` |

The block goes between `<!-- suite:<name>:begin -->` and `<!-- suite:<name>:end -->`. What is outside belongs to the
app. Change the original, run the script with `--apply` and record it with `suite-lock.js --lock --only <app>`.

## Skin: the look of the header, the footer and the other modules

The look changes through CSS variables (`--suite-<module>-<property>`), not by rewriting rules.
They are all in one file, `scripts/suite/suite-skin.css`. There is no build and no JavaScript:
the browser resolves the variables, so it works the same on a static site.

### Where to change it

| I want to change… | I change it in | It reaches |
|---|---|---|
| the look of the whole suite | `apptonomia/scripts/suite/suite-skin.css` | the portal, the template and every app that does not say otherwise |
| the look of one app | `<app>/assets/css/brand.css` | that app |
| the look of one part of an app | the same variable, on the selector of that part | that part |
| which elements there are, or their order | `suite-chrome.js` and `suite-chrome.css` | all of them, Ludia and Sinonimia too |

The width and the gutters of the page (`--suite-main-max`, `--suite-main-gutter`) are set in `:root`,
never on a list of classes (`.suite-main, .suite-chrome-progress…`): the body, the instruction, the bar
and the row of buttons read the same value, and a list that forgets one leaves it out of line.
`smoke.spec.js` checks that the row of buttons and the body share their edges.

The most specific level always wins. Removing the variable from `brand.css` takes the app back to
the look of the suite.

```css
/* teclatlon/assets/css/brand.css: only this footer changes */
:root { --suite-footer-bg: #E3EEF6; --suite-footer-align: center; }
[data-theme="dark"] { --suite-footer-bg: #19354D; }
```

Give every new colour in the three themes (light, dark and `contrast`) and measure it with
`npm run test:contrast`. A colour made of the app's variables (`var(--accent-soft)`) already
changes with the theme.

### Publish a change of the suite

From `apptonomia/`, after editing `suite-skin.css`:

```bash
npm run sync:design                                       # copies to the template, the portal and the apps
node scripts/suite/suite-lock.js --lock --only apptonomia # records the original, once reviewed
npm run lint:suite
```

In each app, `node scripts/checks/check-version-bump.js --align` bumps `VERSION` (the pre-commit
hook does it too). Publish apptonomia first, because the CI of each app compares itself with it.

### Ludia and Sinonimia

They have an **independent** skin: their `brand.css` carries the mark `suite-skin: independent` and
sets every variable. They hold the same shared files as the others, so they pass the same checks,
and a change of `suite-skin.css` does not alter their look. To change them, edit their `brand.css`.
A change of structure (`suite-chrome.js` or `suite-chrome.css`) does reach them. The list is
`INDEPENDENT`, in `scripts/suite/sync-suite-skin.js`.

### Add a variable or a module

1. Add the variable to `suite-skin.css` with the value that element **already has today**.
2. Make the shared rule read it: `height: var(--suite-progress-height)`. The progress bar
   (`--suite-progress-*`), the body (`--suite-main-*`) and the instruction (`--suite-instruction-*`)
   are the examples.
3. Run `npm run sync:design`: it copies the variable and sets it in Ludia and Sinonimia with that value.
4. Only then give it the new value, and sync again.

If the value changes before step 3, Ludia and Sinonimia receive the new value.

A variable that uses another one (`var(--accent)`) takes the value of the whole page. A part that
changes `--accent` for itself must set again there the skin variables that use it; Okeymoney's
`.activity` is the example.

### What is checked

- `check-suite-css.js` (each app's `npm run lint`): `brand.css` uses only variables that exist, so a
  typo fails; an independent skin sets them all; nobody copies the block.
- `sync-suite-skin.js` (`npm run lint:suite`): the independent apps are the ones in the list.
- `npm run test:skin`: the shared rules read only variables that are defined, and read all of them.

### The same names in pages, scripts and stylesheets

`check-suite-css.js` also compares the names of the whole app, in each app's `npm run lint` and in the
portal's. It fails when a stylesheet uses a variable nobody sets, a script looks up an id nobody
creates, an element has a class with no style that no script reads, or a stylesheet has a rule for a
name nobody uses.

Before you delete an "unused" rule, look for the element it was written for: a rule and a class that
both fail are usually one name, renamed on one side only. The app's `app.config.json` holds the
exceptions: `"checkNames": { "allow": ["name"], "data": ["assets/js/data."] }`, with the names that must
stay and the start of the paths of scripts that hold content.

### Emojis that every computer can draw

`check-emojis.js` runs in each app's `npm run lint` and in the portal's. It fails when a page, a script,
a stylesheet or a JSON file has an emoji that Windows 10 cannot draw. Windows 10 gets no new emojis, so a
newer one shows as an empty box (🪙, 🪥) and a newer joined one is split into two pictures (🧑‍⚕️). In many
activities the picture is the clue.

Use an older emoji with the same meaning: 👩‍⚕️ for a doctor, 🦷 for brushing teeth. When none says the same,
draw the picture as SVG or change the word. The check has no exceptions. It does not look at country flags,
which Windows always draws as two letters.

## Main blocks

Each kind of page has its `main` made of named blocks, in a fixed order. A block is a
direct child of `<main class="suite-main">` marked `data-suite-block="<name>"`. Every page
of a kind that has blocks declares `data-suite-blocks` on `<body>`, and `suite-markup.js`
(`BODY_BLOCKS`) checks that it has exactly those blocks, in that order. Without the
attribute, the check fails.

| Kind (`data-suite-kind`) | Blocks, in order |
|---|---|
| home | `catalogue` |
| info | `content` |
| error (404) | `message` |
| celebration | `achievement` |

The hub is left out until its structure is defined. The template, the generated pages
(404 and celebration), and the home and about/legal pages of the seven suite apps already
carry the blocks.

The block wraps the content of `<main>`. The layout classes `<main>` had (`stack`,
`modulos`, `modules`, `stack-list`) move to the block, and `<main>` keeps only
`suite-main`, so the spacing and the margin of the children do not change.

## Scripts layout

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
`npm run test:sw`, `npm run test:sw-redirects`, `npm run test:offline`);
the folder only says what kind of script it is. `scripts/ingest/` (the content
pipeline), `scripts/download/` (caches) and `scripts/suite/` (the canonical
kit) are app-specific.

The canonical kit lives in `apptonomia/scripts/suite/` and is copied into the
apps by `scripts/suite/sync-suite-test-kit.js`, `scripts/suite/sync-check-common.js` and
`scripts/suite/sync-suite-crawler.js`. `scripts/suite/check-drift.js` is the CI gate
that compares every copy with its canonical source.

## Commands

Run from `apptonomia/`:

```bash
node scripts/suite/sync-suite-chrome.js            # --check (default): report drift, change nothing
node scripts/suite/sync-suite-chrome.js --apply    # copy the canonical sources where they differ
```

The other sync scripts take the same two modes. Check mode exits with code 1
when any copy differs, so it can run in a gate.

After `--apply` on an app:

```bash
cd ../calculia                              # any sibling; the scaffold is apptonomia/doc/templates
node scripts/checks/check.js                       # the app's structural gate
```

No `?v=` token is needed: assets are served `no-cache`.

## suite-chrome in detail

The header and footer block is the one most often changed, so it has its own
contract. The full usage comment is at the top of `scripts/suite/suite-chrome.js`.

- **Mounts.** Every page mounts the shared header with `data-suite-header` and the
  shared footer with `data-suite-footer`. A mount that already has children is
  skipped. The page's own content is not part of the block: it sits next to the
  mount, inside the same `<header>` or `<footer>` (the tool's title and
  stars; teclatlon's "clear my progress" button; sinonimia's ARASAAC credits).
- **Header.** Draws the brand (`core.chrome.appName`) and the locale picker, which
  is the ⚙️ drawer with language, theme, text size and high contrast. Pages whose own
  markup already names the app use `data-suite-brand="off"`, so the mount draws only
  the picker in the control block the page already had.
- **Subtitle.** A second line under the title row names the **subactivity** on
  screen (such as "Factorial" inside a tool). The app calls
  `App.suiteChrome.setSubtitle(name, icon)`, or `setSubtitle('')` at the top level; the
  template creates the line on demand and hides it while it is empty, so a page with
  no subactivity shows none. Icon and name sit on one line; the icon may be
  the app's own trusted markup, and a name is always text. The name never goes in `main`.
- **Flow block.** Every page that is not a home page declares one empty
  `<div data-suite-flow-block></div>` between `<main>` and the footer. The header fills
  it with the exit button ("Salir" / "Exit"), always the last of the row, which links
  one level up: the flow block's `data-suite-up` (the page names its level above), or the footer's `data-suite-base`. The screen's
  own next and "more" buttons, and the stage buttons (start of practice, real-life examples,
  restart), marked `data-suite-flow-button` inside `<main>`, are moved into the same row,
  before the exit. The check (`suite-markup.js`) accepts only those buttons in the flow block;
  an activity button (repeat, clear, the answer) stays in `<main>`. They keep their ids and listeners, and they are
  hidden with the screen they came from. The header draws no menu button, and a home page
  has no flow block (it is the menu itself). `suite-markup.js` checks the block on every
  non-home page; `smoke.spec.js` checks it at run time. A page written without the mount
  still gets its menu, since the header makes the block above the footer, but the check
  fails until the mount is in the markup. The achievement screen has no flow block: neither the celebration page (`celebration/`) nor the celebration activity (`data-suite-flow="celebration"`) declares one, and the header does not make one for them. Its "A por más" button is a plain button inside `<main>`, not a `data-suite-flow-button`. While an achievement shows inside an activity, `celebrate.css` hides the flow row.
- **Level-back button.** The "← Chats" of a digital activity (`backChats`) takes the screen one level up, so it is navigation, not an activity button: mark it `data-suite-flow-button` inside `<main>` and the flow block takes it. The check fails it when it is in `<main>` without that mark.
- **Where buttons go.** A screen's buttons are written inside `<main>`. The markup has no `<button>` before `<main>` or after `</main>`: the header, the footer and the flow block draw their own buttons from the shared scripts. The check (`suite-markup.js`) fails any other button there. A page that breaks this fails the check, so its button moves inside `<main>` before the check is copied to that app.
- **Skip link.** The template adds it as the first element of every page that has the
  shared header and a `<main>`. It stays hidden until the keyboard focuses it, and it
  moves the focus to the content without changing the page address. A page that writes
  its own (`.skip-link`) keeps it and gets no second one. The default text is
  `core.chrome.skip`, in es and en.
- **Size of the buttons.** Every suite button (`.btn`, including the "← Menu" of the flow row and
  the screen's buttons marked `data-suite-flow-button`) has the same geometry in every app: minimum
  height and width 48px, padding 12px 24px, 3px border, text 18px scaled by the reader's
  text-size preference (`--text-scale`). The rule is the template's `suite-base.css`, copied
  whole into each app; no app's tokens change it. The app sets only the colours (`--accent`,
  `--color-on-accent` in `brand.css`), and its own states (hover, focus, disabled) and variants.
- **Branding of the buttons.** Every suite button is the app's `.btn`: the template's
  `.btn` paints the background with `var(--accent)` and the text with
  `var(--color-on-accent)`, and each app's stylesheet declares both tokens. The menu button
  of the flow block takes its look from there; the shared chrome gives it none. The
  contract is checked on every page by `suite-branding.js`, run by `npm run lint:markup`:
  the brand tokens, the `.btn` rule, the class `btn` on the flow buttons, and no menu rule
  in the shared block.
- **Colour.** The flow block's menu button (and the subpage title) are painted
  with the app's own colour: the brand slot the app declares — `--accent` — and
  the ink on it — `--color-on-accent`. Both names are English, like the rest of
  the code: a token of the app's palette is named in English, not in Spanish.
  An app that declares no brand slot gets a neutral outline button, never the
  colour of another app. The ink is declared **in the same stylesheet as the
  colour**: some pages (the 404) load one stylesheet and not the other, and if
  the colour arrives without its ink the button falls back to the inherited ink
  — black on the app's dark colour — and cannot be read.
  `scripts/suite/check-drift.js` fails the build when the app declares neither
  the colour nor the ink, or when it declares them in different stylesheets.
- **One interface colour.** The app's brand colour (`--accent`) is the only
  colour that paints the interface: the menu button, the buttons (`.btn`,
  `.btn-secondary`), the progress bar (`.progress-fill`), the links and the
  focus ring. Module colours (`--mod-*`) are not interface colours: they mark
  the identity of a section or of an activity (the title, the cards, the
  drawings) and never paint a control. That is why an activity does not
  declare a button colour of its own: it inherits the brand colour, and no
  page mixes another app's blue with the colour of its own app.
- **Footer.** The same block in every page of every app: it links to `about/`, to `legal/`
  and to the contact. The mount is a `<footer>` element — the page's only `<footer>` — and
  it carries `data-suite-base` (the relative path to the app root) and `data-suite-contact`
  (the address shown as a `mailto:` link). The page's own content (the link back to the
  cover, the ARASAAC credits, the "clear my progress" button) goes **next to** the mount,
  inside a plain `<div>`: a `<footer>` inside another `<footer>` is not valid HTML, and a
  page with two `<footer>` elements shows two different footers. `suite-markup.js` checks
  these rules in **every** page of **every** app — activity pages and the apps exempt from
  the shell included — so a footer that leaves the standard fails the gate.
- **Labels.** The header needs one string, `core.chrome.appName`, in the app's
  locale files. The footer labels (`core.chrome.about`, `core.chrome.legal`) have built-in
  es and en defaults, so an app needs no strings for them.
  An app may still word them itself; its value wins over the default. The footer
  labels carry `data-suite-label`, not `data-i18n`: an app's own translation pass
  rewrites every `data-i18n` node it has no key for (calculia does), so the labels
  are drawn by the block and redrawn when `<html lang>` or `data-lang` changes.
- **Order.** `suite-chrome.js` must run before `locale-picker.js`. Both are usually
  deferred, so the block goes first in the document: the picker looks for
  `#locale-picker` when it runs, and the header mount draws it.
- **Timing.** The script renders as soon as it runs, which must happen after the
  mounts it fills. It also renders again on `DOMContentLoaded`, so it works from
  `<head>` too.
- **Markup audit.** `scripts/suite/sync-suite-chrome.js` checks every HTML page of the
  suite for both mounts and for both scripts (`suite-chrome.js`, `locale-picker.js`),
  and fails on the old `data-pie-app` marker. A page that cannot carry them is listed
  in `AUDIT_EXEMPT` with its reason.

- **Level above.** A subpage names its parent level on its flow block, `data-suite-up="../"`; the header has no back link. The menu is a plain link to that level.
  It never goes back through the browser history, so it always lands one level up, even
  when the reader opened the page in a new tab. `suite-markup.js` checks that the target
  exists and lists the activity.
- **Progress bar.** An activity has **one single progress bar**, the suite's one:
  `#progressBar`. It carries `data-suite-progress` and is moved right under the
  header, before `<main>`. It is moved, not copied. The row of the bar follows the
  screen that is on: the one that says it has a bar (`data-suite-bar`). A page with
  one screen needs no mark: the row follows the screen the bar sat in (its
  `<section>`), hidden and shown with that screen. With no `<section>` around the bar and no
  mark in the page, the row follows the bar itself and the place it came from. An activity with several screens
  that need a bar marks them, and the bar is shown with the one that is on. Two bars
  in a page would show both at once, one on top of the other: that is why
  `suite-markup.js` (markup) and the smoke (at run time) check that there is one and
  that it is `#progressBar`. The achievement screen forbids a progress bar: neither the celebration page nor the celebration activity has one, and `suite-markup.js` and the smoke check it. While an achievement shows, `celebrate.css` hides the bar row too.

- **Instruction.** It has its own block, `<div data-suite-instruction-block>` (with the class
  `suite-chrome-instruction`), written **before `<main>`**: header, progress bar, instruction
  block, `main` and footer. Home, hub and activity pages may carry it; a hub always carries
  it. No page instruction goes inside `main`: `suite-markup.js` fails it. In an activity, each
  screen's instruction stays inside its `<section>`, marked `data-suite-instruction`: the
  header moves it into the instruction row when that screen shows, and it is hidden with the
  screen. An instruction block on an info, error or celebration page is forbidden. teclatlon
  does not use the screen mark: it takes each screen's instruction to the header with its own
  code (`assets/js/core.js`).

## Adding an app

1. Get the maintainer's approval for the rollout. The rule for cross-project
   changes is in [`../../CLAUDE.md`](../../CLAUDE.md) § A.2.2.
2. Add one line to the list of targets (`TARGETS` or `APPS`, depending on the
   script) of the sync script of each block the app will take.
3. Run the sync with `--apply`, then the asset tokens, then the app's
   `scripts/checks/check.js`.
4. For a PWA, add the new file to the service worker's cache list and bump its
   `VERSION` in the same change.

## Known exceptions

- **sinonimia** keeps its own i18n (not `App.i18n`). Its footer carries the ARASAAC
  credits and the offline controls, next to the footer mount.
- **teclatlon `index.html`** keeps its "clear my progress" button next to the footer
  mount, and its header mount sits in its own tool header.
- **Tool pages** (`tools/`): the shared header mount comes first; the title and
  the star counter stay in the tool's own `tool-header`, which is a
  function of the activity.
- **`doc/templates/index.html`** is an example of the markup. Its i18n
  core is the app's own.
- **Stubs**: `apptonomia/project/index.html` (the slide deck, with its own footer)
  and `ludia/refresh.html` and `ludia/legal/index.html` (redirect stubs) are not
  audited.
- **404 pages** mount the header and the footer like any page. They load no
  dictionary: each text is in the page once per language (`data-suite-lang`), and
  `locale-picker.css` shows the one of the active language.

## Related

- [`../../scripts/suite/`](../../scripts/suite/) — the canonical sources.
- [`navigation-flow.md`](navigation-flow.md) — the navigation flow the achievement
  screen uses (the `App.navigation` object lives in the **celebrate** block).
- [`crear-app.md`](crear-app.md) — the recipe for a new sibling, which runs the
  sync scripts as part of the bootstrap.
- [`guia-de-cumplimiento.md`](guia-de-cumplimiento.md) — the suite compliance
  checklist.

## Header title and subtitle

Both follow one template: an icon, then the name.

- **Title.** Every activity block declares its icon: `<div class="suite-chrome-activity" data-suite-activity data-suite-icon="⚖️">`, with the heading inside. Use the icon of the activity's menu card. A single-page app calls `App.suiteChrome.setTitle(name, icon)`.
- **Subtitle.** Declared in the page's HTML, like the title: `<p class="suite-chrome-subtitle" data-suite-subtitle><span class="suite-chrome-subtitle-text">Name</span></p>` (add `hidden` on a page that has none). Icon and name sit on one line. The page's text is in its locale strings. Only a subtitle that changes while the page is open is set from JS, with `App.suiteChrome.setSubtitle(name, icon)` (or `setSubtitle('')` to hide it); it uses the element the page already declares, and builds one only when the page has none.
- **Checks.** `suite-markup.js` fails on an activity block without `data-suite-icon`; the shared smoke fails on a rendered header with no title, no icon, or a subtitle on two lines.
