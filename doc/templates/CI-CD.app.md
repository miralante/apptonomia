# CI/CD: app-specific facts

Rendered from the suite template `apptonomia/doc/templates/CI-CD.app.md` with this app's values (`apptonomia/scripts/suite/ci-cd-app-md.js`). Do not edit this copy by hand: change the values in the renderer, or the template for every app. It holds only what the repository cannot show: dashboard settings and domains.

## Worker

| Item | Value |
|---|---|
| Worker name | `{{WORKER}}` (`wrangler.toml`) |
| Canonical URL | `{{CANONICAL_URL}}` |
| Fallback URL | {{FALLBACK_URL}} |
| Custom domain set in | {{DOMAIN_SOURCE}} |

## Notes

{{NOTES}}
