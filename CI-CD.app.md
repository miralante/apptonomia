# CI/CD: app-specific facts

Owned by this repository. Not replicated from apptonomia and not checked against the suite canon (`CI-CD.md` is). Holds only what the repository cannot show: dashboard settings and domains.

## Live URLs

- Canonical: `https://apptonomia.uk` (apex custom domain, set in the Cloudflare account that owns the zone).
- The `www` host redirects to the apex through a 308 configured in Cloudflare, not in this repository.
- The Worker is `apptonomia`. It is a landing page with no service worker.
