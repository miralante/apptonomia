# CI/CD: app-specific facts

Owned by this repository. Not replicated from apptonomia and not checked against the suite canon (`CI-CD.md` is). Holds only what the repository cannot show: dashboard settings and domains.

Every repository uses this shape: the same headings, in the same order. Replace each `<...>`. Write "None." under Notes when there is nothing to add.

## Worker

| Item | Value |
|---|---|
| Worker name | `apptonomia` (`wrangler.toml`) |
| Canonical URL | `https://apptonomia.uk` |
| Fallback URL | None. |
| Custom domain set in | Cloudflare dashboard, Workers & Pages, the Worker, Custom domains (the apex, in the Cloudflare account that owns the zone) |

## Notes

- The `www` host redirects to the apex with a 308 configured in Cloudflare, not in this repository.
