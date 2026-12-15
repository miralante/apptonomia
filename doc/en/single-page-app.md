# Single-page app contract

A **one-page app** keeps its whole product in one `index.html`. It is one of three
shapes (see [app-types.md](app-types.md)): `single-page` (Sinonimia, dictionary and
word game), `single-purpose` (Teclatlon, touch-typing trainer) or `shared-state`
(Okeymoney, ledger wizard). Its activities are not separate pages: they are
**screens** of the home page, and the app moves between them with its own script.
This contract covers those three shapes. Catalogues of independent activities
(`multi-activity`: Calculia, Routime, Ludia) and the `deck-driven` app (Memofun) use
one page per activity and do not follow this contract.

This page is the one contract for every one-page app. The shared chrome
(`suite-chrome.js`, [shared-blocks.md](shared-blocks.md)) already draws the
header, the activity title, the progress bar, the instruction and the "← Menú"
button. The contract says how the page marks its screens so that the chrome and
the checks can follow them, and which script names every app uses.

> 🌐 **Other language:** [`app-una-pagina.md`](../es/app-una-pagina.md).

## 1. Markup

```html
<body data-suite-kind="home" data-suite-screens data-suite-blocks>
  <div data-suite-header ...></div>
  <div class="suite-chrome-activity" data-suite-activity data-suite-icon="⌨️" id="suiteActivity" hidden>
    <h2>Activity title</h2>
  </div>
  <main id="content">
    <section data-suite-screen="home" id="screenMenu">…the menu…</section>
    <section data-suite-screen="lessons" data-suite-parent="home" id="screenLessons" hidden>…</section>
    <section data-suite-screen="game" data-suite-parent="lessons" id="screenGame" hidden>
      <p class="instruction" data-suite-instruction>…</p>
      <div data-suite-progress class="progress-bar"><div class="progress-fill" id="…"></div></div>
    </section>
  </main>
  <div data-suite-flow-block data-suite-menu-id="btnBackToMenu"></div>
  <footer data-suite-footer data-suite-base="./" data-suite-contact="hello@apptonomia.uk"></footer>
</body>
```

| Mark | Where | Rule |
|---|---|---|
| `data-suite-kind="home"` on `<body>` | body | A single-page app is a home page. |
| `data-suite-screens` on `<body>` | body | Declares the contract. Only this attribute gives the home its flow block. |
| `data-suite-screen="<id>"` | one element of the page per screen (inside `<main>`, or an overlay after the footer, as Okeymoney's wizard) | Ids are unique. `home` is required, and it is the screen visible on load: it carries no `hidden` class or attribute. |
| `data-suite-parent="<id>"` | every screen except `home` | The screen the "← Menú" button goes to by default. It must name an existing screen. |
| `hidden` (attribute or class) | every screen except `home` | Screens start hidden; the app shows one at a time. |
| `data-suite-activity` | one block, outside `<main>` | Hidden on the home screen. The app shows it on every other screen, with the activity's icon and title. |
| `data-suite-flow-block` | one row, between `<main>` and the footer | Declared on the home. The header fills it with "← Menú" on screens that show the activity block. |
| `data-suite-instruction` | the prompt of a screen | Moved by the chrome to the details row while the screen is on (see shared-blocks). |
| `data-suite-progress` | a screen with a progress bar | Optional. The chrome shows the row only while that screen is on. |

A screen may be an element other than `<section>`: a wizard that is drawn over the
home is an element with `data-suite-screen`, `data-suite-parent` and `hidden`
(Okeymoney). The home screen may hold a catalogue of blocks, as long as it is
one element with `data-suite-screen="home"`.

## 2. Script names

Every app implements the same two functions on its `App` object. The chrome
calls them; the tests call them.

| Name | What it does |
|---|---|
| `App.showScreen(id)` | Shows screen `id`, hides the others, shows or hides the activity block and sets its title and icon, and moves the instruction into the details row. |
| `App.backStep()` | One level up. Returns `true` when it moved, `false` when the page is on home. The chrome calls it before following the "← Menú" link; `true` cancels the link. |

`data-suite-parent` is the default step of `backStep`. An app whose step depends
on state (Teclatlon's game returns to the list it came from) overrides it in
`App.backStep`; it still must name a parent in the markup.

Apps keep their own screen code. The contract does not share the script: the
shared part is the markup and the two names above.

## 3. Checks

`scripts/suite/suite-markup.js` (copied to `scripts/checks/suite-markup.js`)
reads the markup and fails when:

- `<body>` has `data-suite-screens` and its kind is not `home`;
- a screen has no id, or two screens share one;
- there is no `home` screen, or `home` is hidden on load;
- a screen other than `home` is visible on load, has no `data-suite-parent`, or names a parent that is not a screen;
- there is not exactly one activity block, or it is visible on load;
- the home declares no flow block;
- a screen mark appears in a page without `data-suite-screens`.

The check is the gate. Tests that drive the app (`tests/smoke.spec.js`, the app's
own Playwright suite) still check the behaviour: the screen shown, the "← Menú"
step, and the instruction in the header.

## 4. Exceptions

- **An app with separate pages.** Okeymoney's `tools/` are activities on their own
  pages (the suite's multi-page layout). The home of Okeymoney stays a single-page
  app; each `tools/<slug>/` page follows the activity-page rules in
  [shared-blocks.md](shared-blocks.md).
- **The name of a screen.** An app keeps its own element ids. The `data-suite-screen`
  value is the contract's name for the screen, and it need not match the id.
