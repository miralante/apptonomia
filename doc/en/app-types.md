# App types and their components

> This document says which components each app type carries and where each one is
> declared. It is the reference for adding functionality without copying code. The
> definition of the five types is in [`crear-app.md` §2.1](crear-app.md#21-shape);
> here we record what each type requires and what it shares.

> 🌐 **Otro idioma:** [`tipos-de-app.md`](../es/tipos-de-app.md).

Verified on 2026-12-15. Every claim in the tables was checked against the files of the
seven siblings. If the code changes, the source wins: see §6.

---

## 1. What each app declares

Each sibling declares its type in `app.config.json`, under the `shape` key:

| App | `shape` |
|---|---|
| `calculia/` | `multi-activity` |
| `routime/` | `multi-activity` |
| `ludia/` | `multi-activity` |
| `memofun/` | `deck-driven` |
| `okeymoney/` | `shared-state` |
| `sinonimia/` | `single-page` |
| `teclatlon/` | `single-purpose` |

`apptonomia/` does not declare `shape`: it is the metaproject and ships no product.

---

## 2. What each type requires

`scripts/checks/check-shape.js` (in every app, run by `npm run lint`) fails when the
type is missing, is not one of the five, or when the minimum of its shape is absent:

| Type | Minimum the check requires | Content folder |
|---|---|---|
| `multi-activity` | at least one activity: `tools/<slug>/index.html` | `tools/`, one folder per activity |
| `deck-driven` | `decks/manifest.json` and the study screen `tools/study/index.html` | `decks/`: one JSON deck per file, no code |
| `shared-state` | `index.html` | one shared-state ledger (`data.js` and `localStorage`) |
| `single-purpose` | `index.html` | practice modes declared in `data.js` |
| `single-page` | `index.html` | a data dictionary (`assets/js/data.*.js`) and a search experience |

The check only tests the minimum. What follows (shared components, page and test
contracts) is in sections 3 and 4.

---

## 3. Components by type

Legend: **✓** carries it; **—** not applicable or not carried; **◐** carries it with an
exception, explained below.

| Component | Source | multi-activity | deck-driven | shared-state | single-purpose | single-page |
|---|---|:-:|:-:|:-:|:-:|:-:|
| Shared header and footer (`suite-chrome`) | `scripts/suite/sync-suite-chrome.js` | ✓ | ✓ | ✓ | ✓ | ✓ |
| Interface i18n (`i18n.js`, `strings.es.js`, `strings.en.js`) | `sync-suite-blocks.js` | ✓ | ✓ | ✓ | ✓ | ✓ |
| Celebration page (`celebration/`) | template | ✓ | ✓ | ✓ | ✓ | ✓ |
| 404 page (`404.html`) | template | ✓ | ✓ | ✓ | ✓ | ✓ |
| Answer and hint (`feedback.js`, `answer-round`) | `sync-suite-blocks.js` | ◐ | ✓ | ✓ | ✓ | ◐ |
| Achievements engine (`achievements-engine.js`) | `sync-achievements-engine.js` | ◐ | ✓ | ✓ | ✓ | — |
| Stars engine (`stars-engine.js`) | `sync-stars-engine.js` | ◐ | ✓ | ✓ | ✓ | ✓ |
| Body and menu screen (`screen-body`, `screen-menu`, `reward-screen`) | `sync-suite-blocks.js` | ◐ | ✓ | ✓ | ✓ | — |
| Explanation carousel (`carousel.js`) | `sync-whole-files.js` | ◐ | — | — | — | — |
| Question shuffle (`shuffle-engine.js`) | `sync-whole-files.js` | ◐ | — | — | — | — |
| Recall card (`recall-card.js`) | `sync-whole-files.js` | — | ✓ | — | — | — |
| Activities in `tools/<slug>/` | shape | ✓ | ◐ | ◐ | — | — |
| JSON deck in `decks/` | shape | — | ✓ | — | — | — |
| Single-page contract (`data-suite-screens`) | `doc/en/single-page-app.md` | — | — | ✓ | ✓ | ✓ |
| Shape check (`check-shape.js`) | `sync-whole-files.js` | ✓ | ✓ | ✓ | ✓ | ✓ |
| Shape contract test (`shape-smoke.spec.js`) | `sync-suite-test-kit.js` | ✓ | ✓ | ✓ | ✓ | ✓ |

The exceptions (◐ and —) belong to the app, not to the type. Each has its reason:

- **Answer and hint, in `single-page` and `multi-activity`.** `sinonimia` has
  `assets/js/feedback.js` and loads it, but the sync sends it only `buttons` and `celebrate`:
  no script of the app calls the answer rounds. `ludia` is not a target of `feedback.js`.
- **Achievements engine, in `multi-activity`.** `calculia` and `routime` carry it;
  `ludia` is not in the target list.
- **Stars engine, in `single-page`.** `sinonimia` carries it; `ludia` is not a target.
- **Body and menu screen, in `multi-activity`.** `calculia` and `routime` carry it;
  `ludia` is not a target.
- **Activities in `deck-driven` and `shared-state`.** `memofun` has `tools/study/` and
  `tools/autoevaluacion/`; `okeymoney` has eight activities in `tools/` (the "Aprender"
  section). A type is the minimum: an app may add activities if it documents them.
- **Carousel, shuffle and recall card.** Each has a single target app (`calculia`,
  `calculia`, `memofun`). They are not about the shape but about one specific use.

**Rule:** the target list of each `scripts/suite/sync-*.js` script is the source of truth
for which copy each app receives. This table must match it.

---

## 4. Page and test contracts

### 4.1 Pages

The full structure of each page (kinds, order of the components, anatomy of an activity, inventory
by app): [`page-structure.md`](page-structure.md).

Every page carries `data-suite-kind` on `<body>`. `suite-markup.js` checks that the blocks
in `<main>` match `BODY_BLOCKS`:

| Page kind | Blocks, in order |
|---|---|
| `home` | `catalogue` |
| `hub` | `catalogue` |
| `info` | `content` |
| `error` (404) | `message` |
| `celebration` | `achievement` |

These page kinds are different from the five app types. An app of any type may have
`home`, `info`, `error` and `celebration` pages.

- **`multi-activity`, `deck-driven`:** one page per activity or per mode; the front page
  is a `home` with the `catalogue` block.
- **`shared-state`, `single-purpose`, `single-page`:** the front page is one page with
  internal screens. The contract is in [`doc/en/single-page-app.md`](single-page-app.md).
  It is activated by `data-suite-screens` on `<body>`; `suite-markup.js` checks it when
  that attribute is present.

### 4.2 Tests

`tests/shape-smoke.spec.js` is copied to every app. Today it defines a browser contract
only for `deck-driven`, which walks home, course, subject, topic and deck. The other types
are checked by the shared smoke test and by `check-shape.js`.

---

## 5. How to add functionality without duplicating code

1. **Check the table in §3 before writing.** If the component already exists for your
   type, use it. Do not copy its code into a sheet or script of the app.
2. **If another type needs it, do not copy it: promote it to the canonical source.** The
   canonical source lives in `apptonomia/scripts/suite/` (or in `doc/templates/` for what
   goes into a new app). Add the target app to its `sync-*.js` list and run the sync.
3. **If you need a component that does not exist**, first decide whether it belongs to the
   shape (a type requires it) or to one specific use (one app). Only the first goes into
   the table. The second stays in its app, documented.
4. **Changing an app's type** is a product decision. Change `shape` in `app.config.json`,
   pass `check-shape.js`, move the files the new shape requires, and update that app's
   row in §1 and its column in §3.
5. **Any change to a canonical file** requires bumping `VERSION` in the `sw.js` of every
   app that copies it (`CLAUDE.md` §B.1).

---

## 6. Sources and precedence

If two sources disagree, the one higher up wins:

1. `scripts/checks/check-shape.js` and the `scripts/suite/sync-*.js` scripts: the code that
   runs.
2. Each app's `app.config.json`: its `shape`.
3. This document: the matrix and its explanation.

When the code and the table disagree, correct the table. When the table and the code
disagree, correct the code first and then the table.

---

## 7. Status of the discrepancies

**Resolved on 2026-12-15:**

- `doc/en/single-page-app.md` no longer calls Teclatlon or Okeymoney «single-page»: the
  contract covers the three one-page types. Its Spanish mirror now exists,
  [`app-una-pagina.md`](../es/app-una-pagina.md).
- Okeymoney's description no longer says «single-purpose» in `doc/en/spec.md` or
  `doc/es/spec.md`. Its type is `shared-state`.
- `sinonimia/assets/js/feedback.js` is not an orphan file: its `index.html` loads it. The partial
  copy is intentional, because Sinonimia does not use answer rounds (see §3).
- The i18n engine of Teclatlon, Sinonimia and Ludia now uses the canonical `i18n-core`
  block, with its own constants and strings above the block. `sync-suite-blocks.js`
  keeps it in those three apps.

**Pending a decision (no code changes):**

- **Ludia does not use the shared engines.** It has its own challenge achievement in its
  own code (`ludia/doc/es/spec.md`). Decide whether it moves to `achievements-engine`,
  `stars-engine` and `feedback.js`. Until then, the matrix marks it with —.
