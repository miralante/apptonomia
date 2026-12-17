<!-- TEMPLATE
Source of every app's CI-CD.md. Edit this file, never a copy: the copies are rendered from it
by apptonomia/scripts/suite/sync-ci-cd.js (per-app values in ci-cd-config.json) and by
scripts/dev/new-app.js for new apps. CI fails when a rendered CI-CD.md differs from the template.

Flags: a section wrapped in FLAG markers is kept only when the app has that flag.
  SW          the app ships sw.js (service worker with a cache contract)
  NO_SW       the app has no service worker (landing page)
  FALLBACK    the app also answers on a workers.dev URL

Placeholders: DISPLAY, SLUG, LIVE_URL, FALLBACK_URL, NODE_VERSION, VALIDATE_COMMANDS (the commands of
validate.yml, in order), DOMAIN_NOTE, PROJECT_NOTES. The VERSION literal is not copied here: it lives only in sw.js.

Deploy is the same in every app: a push to main, published by Cloudflare Workers Builds. Do not add
a deploy mode, a manual deploy path or a second deploy workflow here.
-->

# CI/CD and Cloudflare deployment — {{DISPLAY}}

> **Deploy:** automatic. A push to `main` on GitHub is the deploy: Cloudflare Workers Builds (the Git connector) builds and publishes the repository, and GitHub Actions only validates. There is no manual deploy command. The Cloudflare dashboard is the source of truth for project settings. This is a Worker with static assets, not classic Pages.

Live at <{{LIVE_URL}}>.
{{#FALLBACK}}
Fallback: <{{FALLBACK_URL}}>, the same Worker on `workers.dev`.
{{/FALLBACK}}

## CI validation

`.github/workflows/validate.yml` runs on pushes and pull requests to `main`. It validates and never deploys. Its gates, in order:

```sh
{{VALIDATE_COMMANDS}}
```

Jobs use Node.js {{NODE_VERSION}}. Before the browser gates they run `npm install --no-audit --no-fund` and `npx playwright install --with-deps chromium`. In the sibling apps, the job clones `apptonomia` into `$RUNNER_TEMP` and runs the drift checks against the canonical kit. Apptonomia checks its own scaffold: it generates a temporary app and runs the gates on it (`check-template.js --ui`).

Require the `validate` checks in branch protection before merging. Branch protection keeps a failing change from reaching `main`. Once a commit is on `main`, Cloudflare publishes it whatever CI says: a red check does not cancel that publish.

`smoke-prod.yml` checks the published site every six hours and can be started by hand (Actions → "Smoke test (production)"). It does not gate merges. It reads the repository variable `PRODUCTION_URL` when it is set and otherwise checks <{{LIVE_URL}}>; `scripts/checks/smoke-prod.js` is the script it runs.

This file is generated: `validate.yml` runs `sync-ci-cd.js --check` for this app, so a hand edit fails CI. Change the template or `ci-cd-config.json` in Apptonomia, then run the sync.

## Browser tests and the shared smoke spec

Every app has `playwright.config.js`, `tests/playwright.js`, the script `npm run test:ui`, and `tests/smoke.spec.js`. The smoke spec is synced from `apptonomia/scripts/suite/smoke.spec.js`; do not edit the copy. It checks only the shared contract: the common UI and header, the settings drawer and language, no horizontal overflow on mobile, and the 404 page with a way back. Product specs live beside it in `tests/`.

Local run, after `npm install --no-audit --no-fund` and `npx playwright install --with-deps chromium`:

```sh
npm run test:ui
```

## Configuration

| Setting | Value |
|---|---|
| Worker | `{{SLUG}}` |
| Production branch | `main` |
| Framework preset | None |
| Build command | (empty) |
| Deploy command | `npx wrangler deploy` (set in Workers Builds) |
| Output / root | `.` / repository root |
| GitHub workflow | [`.github/workflows/validate.yml`](.github/workflows/validate.yml) — validation; does not deploy |

`wrangler.toml` is the deploy configuration. It pins the Worker name, serves `[assets] directory = "."` without a `main` script, and sets `not_found_handling = "404-page"`. Keep it. Do not convert the project to classic Pages (`pages_build_output_dir` or `wrangler pages deploy`): the Worker is what Workers Builds deploys.

`_headers` applies security and cache headers at deploy time, so no dashboard rules are needed. The app needs no runtime environment variables and no Cloudflare service-account keys. `.assetsignore` limits what is uploaded, where the app has one.

## Routing and Workers.dev

Cloudflare serves static Worker assets through an active `workers.dev` subdomain or a custom domain. A deployment can succeed yet serve nothing without an active route. If a Worker shows **No active routes**, enable its Workers.dev subdomain under **Workers & Pages → `{{SLUG}}` → Settings → Triggers**. If only a route table is available, add `*/*` on the account's `workers.dev` zone for Worker `{{SLUG}}`. Routes are dashboard settings, not `wrangler.toml`; enabling one needs no rebuild. If a deployment is not active afterwards, retry or promote the latest successful deployment.

Folder pages use implicit `index.html` lookup. Do not add a catch-all rewrite: `/index.html` would match it and Cloudflare reports an infinite loop. Unknown paths are served by `404.html` through `not_found_handling`.

## Cache and service worker

{{#SW}}
`sw.js` is network-first with cache fallback for every file in its `FILES` list. Online clients get the server copy; the cache answers only offline.

Bump `VERSION` in the same commit as any change to a file in `FILES`, and add any new shipped file to `FILES`. `scripts/checks/check-version-bump.js` enforces this in CI (`cache-bump`). Assets are served `no-cache, must-revalidate`, so do not add `?v=` tokens. Bump liberally: a bump costs one integer, a missed bump leaves installed clients on the old version.
{{/SW}}
{{#NO_SW}}
No service worker: this is a landing page, not an installable PWA. `_headers` serves every asset as `no-cache, must-revalidate`.
{{/NO_SW}}

## Deploy, rollback and domains

Push to `main`: Cloudflare Workers Builds builds and publishes the repository (empty build command, deploy command `npx wrangler deploy`). No local `wrangler` command, no `wrangler login` and no GitHub deploy secret are needed. A push to `main` is a production deployment, so ask for approval before pushing (metaproject rule A.3). To rebuild in the dashboard, open **Workers & Pages → `{{SLUG}}` → Create deployment**.

Rollback: **Workers & Pages → `{{SLUG}}` → Deployments**, then retry or roll back to a prior successful version. Make the forward fix as a new commit, with a `VERSION` bump if the app has a service worker.

Custom domain: **Workers & Pages → `{{SLUG}}` → Custom domains → Set up a custom domain**. Cloudflare configures DNS for a zone in the account; otherwise follow the wizard's DNS instructions. {{DOMAIN_NOTE}}

There are no API tokens or secrets to rotate. The GitHub integration uses OAuth; revoke access at [github.com/settings/applications](https://github.com/settings/applications).

## Project-specific notes

{{PROJECT_NOTES}}

## References

- [`wrangler.toml`](wrangler.toml) — Worker and asset configuration.
- [`_headers`](_headers) — security and cache policy.
- [`.github/workflows/validate.yml`](.github/workflows/validate.yml) — validation; it does not deploy.
- [`CLAUDE.md`](CLAUDE.md) — agent workflow and, where applicable, the canonical service-worker cache contract (§B.1).
- [Miralante's shared Cloudflare runbook](https://github.com/miralante/apptonomia/blob/main/CI-CD.md) — common setup and recovery steps.
