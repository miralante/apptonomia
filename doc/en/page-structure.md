# Page structure

> Each page type has its own fit of components: what it carries, in what order, and what it may
> not carry. This document is the reference for that fit. The rules are enforced by
> `suite-markup.js`; if this document and the script disagree, the script wins (§7).

> 🌐 **Other language:** [`estructura-de-pagina.md`](../es/estructura-de-pagina.md).

Verified on 2026-12-15.

---

## 1. The six page types

| Type | What it is for | Example |
|---|---|---|
| `home` | Home page: the app's menu | `index.html` |
| `hub` | Second-level menu: groups the activities of one topic | `calculia/tools/mental-math/index.html` |
| `activity` | Working screen of one exercise | `calculia/tools/clock/index.html` |
| `info` | Content page: about, legal | `teclatlon/about/index.html` |
| `error` | The 404 page | `404.html` |
| `celebration` | Achievement screen, the end of the way | `celebration/index.html` |

The page type is not the app shape ([`app-types.md`](app-types.md) §1). An app of any shape has
pages of all six types.

## 2. Fit of components by type

Legend: **✓** required · **○** optional · **✗** forbidden · **—** not applicable.

Each type declares itself on `<body data-suite-kind="…">`. The columns follow that order.

### 2.1 Common components

| Component | home | hub | activity | info | error | celebration |
|---|---|---|---|---|---|---|
| Shared header (`data-suite-header`, with logo, byline and portal) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Shared footer (`data-suite-footer`, with `data-suite-contact` and `data-suite-base`) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Body `<main class="suite-main">` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Skip link to the body | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Scripts `suite-chrome.js` and `locale-picker.js` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Star counter (`data-suite-stars`, in the header) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Back link on the page | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `data-pie-app` (old footer) | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |

The shared header adds the skip link whenever the page has a `<main>`. A page may write its own
(○), but only one, and it must point to an `id` of the page.

### 2.2 Components specific to each type

| Component | home | hub | activity | info | error | celebration |
|---|---|---|---|---|---|---|
| Home heading (`data-suite-heading`, in the header) | ✓ | — | — | — | — | — |
| Details row (`data-suite-details`: greeting or tagline) | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `<main id="content">` | ✓ | ✓ | ✓ | — | ✓ | ✓ |
| Body blocks (`data-suite-blocks`) | `catalogue` ✓ | `catalogue` ✓ | ✗ | `content` ✓ | `message` ✓ | `achievement` ✓ |
| Activity block (`data-suite-activity`: title, in the header) | ○ ¹ | ✓ | ✓ | ✓ | — | — |
| Icon of the activity block (`data-suite-icon`) | — | ✓ | ✓ | ✓ | — | — |
| Instruction block (`data-suite-instruction-block`, before `<main>`) | ○ | ✓ | ○ | ✗ | ✗ | ✗ |
| Progress bar (`#progressBar`, `data-suite-progress`) | — | ✗ | ○ ² | — | — | — |
| Flow block (`data-suite-flow-block`, an empty `<div>` between `<main>` and the footer) | ✗ ³ | ✓ | ✓ | ✓ | ✓ | ✗ |
| Level above (`data-suite-up`, on the flow block) | — | ✓ | ✓ | ✓ | ○ | — |
| Flow buttons (`data-suite-flow-button`, inside `<main>`) | — | — | ○ ⁴ | — | — | ✗ |
| Achievement screen (`#app-celebration`) | — | — | ○ ⁵ | — | — | ✓ |
| Internal screens (`data-suite-screens` on `<body>`) | ○ ⁶ | ✗ | ✗ | ✗ | ✗ | ✗ |

Notes:

1. In a single-screen app (§3.1) the activity block exists on the home page, hidden.
2. Only for sequence activities. An activity of one screen (`data-suite-flow="single"`) or of
   achievement (`data-suite-flow="celebration"`) has no bar.
3. Exception: the home page of a single-screen app has a flow block, for the "← Menu" of its
   screens.
4. Only the navigation button (next, more, start). The activity's other buttons stay in `<main>`.
5. Activities with `data-suite-flow="celebration"` are themselves the achievement screen.
6. Only in the single-screen apps (`sinonimia`, `teclatlon`, `okeymoney`).

App exceptions: `apptonomia`, `ludia` and `sinonimia` are exempt from the star-counter row and from
the header alignment (not from the mount and footer checks).

---

## 3. Order of the components, type by type

The order is the markup's, from top to bottom. A component that is not in the list for its type does
not go on that page.

### 3.1 Home (`home`)

1. Own skip link (○).
2. Header: brand, home heading, details row, star counter.
3. `<main id="content" class="suite-main">` with the `catalogue` block: the cards of the activities
   and hubs.
4. Flow block, only in a single-screen app.
5. Shared footer.

A single-screen app (`sinonimia`, `teclatlon`, `okeymoney`) puts its activities as screens inside
the home page, with `data-suite-screens` on `<body>`. The `home` screen is visible on load. Each
screen is an element `data-suite-screen="<id>"` inside `<main>`, with `data-suite-parent` pointing
to its parent; the others start hidden. There is one activity block, hidden on the home page.
Full contract: [`single-page-app.md`](single-page-app.md).

### 3.2 Hub (`hub`)

1. Header: activity block (title and icon, which name the group), star counter.
2. Instruction block (`data-suite-instruction-block`), before `<main>`. Required: the hub says what
   to choose.
3. `<main id="content" class="suite-main">` with the `catalogue` block: the menu of its activities.
4. Flow block with `data-suite-up` pointing to the level above (the home page).
5. Shared footer.

A hub has no progress bar: it is not a sequence. Its instruction does not go inside `<main>`.

### 3.3 Activity (`activity`)

1. Header: activity block with an `h1` or `h2` (the title names the activity, not the app) and an
   icon, star counter.
2. Instruction block (○), before `<main>`. Inside a screen, the instruction stays in the screen,
   marked `data-suite-instruction`.
3. `<main id="content" class="suite-main">` with the activity's screens. It does not declare
   `data-suite-blocks`: its content is the activity's own.
4. Progress bar (○), one only, with `id="progressBar"`, for a sequence.
5. Flow block with `data-suite-up` pointing to the hub or home page that lists it.
6. Shared footer.

The flow is declared on `<body data-suite-flow="single|celebration">` when the activity is one screen
or is the achievement screen. Navigation buttons are marked `data-suite-flow-button` so the flow block
moves them.

### 3.4 Info (`info`)

1. Header: activity block (the page's title and icon), star counter.
2. `<main class="suite-main">` with the `content` block: the text of the page. It does not need
   `id="content"`.
3. Flow block with `data-suite-up` (for example `../` back to the home page).
4. Shared footer.

Example: `teclatlon/about/index.html`.

### 3.5 Error (`error`, the 404)

1. Header: star counter. No activity block.
2. `<main id="content" class="suite-main">` with the `message` block.
3. Flow block (the "← Menu"). Its `data-suite-up` is optional.
4. Shared footer.

Example: `calculia/404.html`.

### 3.6 Achievement (`celebration`)

1. Header: star counter.
2. `<main id="content" class="suite-main">` with the `achievement` block: the `#app-celebration`
   element. Its button ("A por más") is a plain button inside `<main>`.
3. Shared footer.

No flow block, no progress bar, no flow buttons: it is the end of the way.

Example: `calculia/celebration/index.html`.

---

## 4. Rules for every page

- One shared header and one shared footer. The footer declares `data-suite-contact`.
- The footer's `data-suite-base` points to the app root (the `404.html` may use the site root).
- No back link: the level above goes on the flow block's `data-suite-up`.
- An activity block's title names the activity. The home heading names the app.
- The picture on an activity's home card and the one in the header of its own page are the same
  file or the same svg. The script compares them across both pages.

---

## 5. Where each type is today

Count over the HTML files of the seven siblings, on 2026-12-15:

| App | Shape | Home | Hubs | Activities | Info | Error | Achievement |
|---|---|---|---|---|---|---|---|
| calculia | multi-activity | 1 | 14 | 90 | about, legal | 1 | 1 |
| routime | multi-activity | 1 | — | 65 | about, legal | 1 | 1 |
| ludia | multi-activity | 1 | — | 8 | about, legal | 1 | 1 |
| memofun | deck-driven | 1 | 2 | 1 | about, legal, dev | 1 | 1 |
| okeymoney | shared-state | 1 (screens) | — | 11 | about, legal | 1 | 1 |
| sinonimia | single-page | 1 (screens) | — | — | about, about-app, legal | 1 | 1 |
| teclatlon | single-purpose | 1 (screens) | — | — | about, legal | 1 | 1 |

Calculia has one activity with flow `single` (`tools/timer`); routime has four (`calm`, `emotions`,
`pairs`, `word-search`).

---

## 6. How it is checked

Each app runs the same script in its own CI:

```
npm run lint:markup      # node scripts/checks/suite-markup.js
```

The canonical source is [`scripts/suite/suite-markup.js`](../../scripts/suite/suite-markup.js), which
`sync-suite-chrome.js` copies into each app byte for byte. To check one app from the metaproject root:
`node scripts/suite/suite-markup.js ../<app>`.

The browser smoke test checks some of these rules at runtime (for example the single progress bar),
as the comments in the script say. There is no single suite-wide lint.

---

## 7. Sources and precedence

1. [`suite-markup.js`](../../scripts/suite/suite-markup.js) wins over any description, this document
   included.
2. [`single-page-app.md`](single-page-app.md) defines the contract of single-page screens.
3. [`app-types.md`](app-types.md) defines the structure of the app and its components.
4. [`crear-app.md`](crear-app.md) describes the scaffolding of a new app.

If this document and the script disagree, the document is corrected and the change is flagged in
review.
