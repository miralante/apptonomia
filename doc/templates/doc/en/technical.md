# Technical document — {{DISPLAY_EN}}

> How {{DISPLAY_EN}} is built. The principles are in [`spec.md`](spec.md). Languages are in
> [`i18n.md`](i18n.md), and deployment and cache in [`CI-CD.md`](../../CI-CD.md): they are not repeated here.
>
> 🌐 **Other language:** [Español](../es/tecnico.md)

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
