# Suite contrast tools

Real text-contrast measurement for the suite. `check.js` and `ui-smoke.js` do not
assert colour; a token overwritten by a hard-coded colour passes every structural
check and still ships unreadable. This folder measures what the eye sees.

- `measure.mjs`: opens each page of an app in Chromium under the light, dark and
  contrast themes, measures the computed colour of every text against its effective
  background, and reports the texts below WCAG 2.1 (4.5:1 normal, 3:1 large).
- `discover-pages.mjs`: lists the app's HTML pages (used by `measure.mjs`).
- `diagnostics/`: one-off probes for a specific failure: `orphan-tokens.mjs` (custom
  properties used but never defined), `light-on-token-check.mjs` (fixed light text
  over a token background), `find-css-brace.mjs` (unbalanced CSS), and the
  `probe-*.mjs` scripts that read one element or one variable in the live page.

## Usage

The tool does not start a server. Serve the app first, then measure it:

```powershell
node scripts/dev/serve.js 4173          # in the app folder, or: node ludia/scripts/dev/serve.js 4173
node scripts/suite/contrast/measure.mjs ludia /          # one page
node scripts/suite/contrast/measure.mjs ludia all        # every page
```

Environment: `SMOKE_BASE` (default `http://127.0.0.1:4173`), `SMOKE_THEMES`
(e.g. `light,dark`), `SMOKE_CRAWL=0` to skip link discovery.

It runs from the suite template, against any sibling in the same folder. It is not a
CI gate: nothing in `package.json` named `test:*` depends on it.
