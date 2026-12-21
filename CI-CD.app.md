# CI/CD: app-specific facts

Rendered from the suite template `apptonomia/doc/templates/CI-CD.app.md` with this app's values (`apptonomia/scripts/suite/ci-cd-app-md.js`). Do not edit this copy by hand: change the values in the renderer, or the template for every app. It holds only what the repository cannot show: dashboard settings and domains.

## Worker

| Item | Value |
|---|---|
| Worker name | `apptonomia` (`wrangler.toml`) |
| Canonical URL | `https://apptonomia.uk` |
| Fallback URL | None. |
| Custom domain set in | Cloudflare dashboard, Workers & Pages, the Worker, Custom domains (the apex, in the Cloudflare account that owns the zone) |

## Notes

- The `www` host redirects to the apex with a 308 configured in Cloudflare, not in this repository.
