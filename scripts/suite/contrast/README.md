# Suite contrast tools

Real text-contrast measurement for the suite. `check.js` and `ui-smoke.js` do not
assert colour; a token overwritten by a hard-coded colour passes every structural
check and still ships unreadable. This folder measures what the eye sees.

- `measure.mjs`: opens each page of an app once in Chromium, puts it in the light, dark and
  contrast themes in turn, measures the computed colour of every text against its effective
  background, and reports the texts below WCAG 2.1 (4.5:1 normal, 3:1 large).
- `discover-pages.mjs`: lists the app's HTML pages (used by `measure.mjs`).
- `diagnostics/`: one-off probes for a specific failure: `orphan-tokens.mjs` (custom
  properties used but never defined), `light-on-token-check.mjs` (fixed light text
  over a token background), `find-css-brace.mjs` (unbalanced CSS), and the
  `probe-*.mjs` scripts that read one element or one variable in the live page.

## Usage

Every app carries a copy of `measure.mjs` and `discover-pages.mjs` in `scripts/browser/contrast/`
(`sync-whole-files.js`), and CI runs it in the `contrast` job. The tool serves the app itself:

```powershell
npm run test:contrast                                          # in an app: every page
node scripts/browser/contrast/measure.mjs ludia /about/ .      # in an app: one page
node scripts/suite/contrast/measure.mjs ludia                  # from apptonomia: every page of a sibling
```

Environment: `SMOKE_THEMES` (e.g. `light,dark`), `SMOKE_WORKERS` (jobs at the same time, 4),
`SMOKE_CRAWL=0` to skip link discovery, `SMOKE_QUIET=1` for the summary only, `SMOKE_REPORT` (a JSON
file with every failure), `SMOKE_BASE` to measure a server that is already running.
