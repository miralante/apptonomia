# CI/CD: app-specific facts

Owned by this repository. Not replicated from apptonomia and not checked against the suite canon (`CI-CD.md` is). Holds only what the repository cannot show: dashboard settings and domains.

Every repository uses this shape: the same headings, in the same order. Replace each `<...>`. Write "None." under Notes when there is nothing to add.

## Worker

| Item | Value |
|---|---|
| Worker name | `<name>` (`wrangler.toml`) |
| Canonical URL | `https://<host>` |
| Fallback URL | `https://<name>.miralante.workers.dev`, the same Worker on `workers.dev`; or "None." |
| Custom domain set in | Cloudflare dashboard, Workers & Pages, the Worker, Custom domains; or `wrangler.toml` `routes`, when declared there |

## Notes

- Only facts the repository cannot show: account-level redirects, repository variables, and dashboard settings that affect the URLs above.
