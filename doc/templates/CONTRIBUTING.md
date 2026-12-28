# Contributing to {{DISPLAY_EN}}

> 🌐 **Other languages:** [Español](CONTRIBUTING.es.md)
>
> **Part of the [Miralante](https://apptonomia.uk) suite** —
> {{DISPLAY_EN}} is one of eight sibling projects (Apptonomia,
> Calculia, Ludia, Memofun, Okeymoney, Routime, Sinonimia, Teclatlon) that
> share the same workflow, the same accessibility rules and the same
> code of conduct. This repo ships **{{DISPLAY_EN}}** itself.

Thanks for your interest in contributing. This guide covers the GitHub
workflow we follow across the suite, the project roles, and the small
set of recipes that keep every sibling consistent.

---

## 🔀 GitHub workflow

```text
1. 🔍 Search or create an issue (in Spanish or English)
2. 💬 Comment and agree on scope
3. 🌿 Create a branch (fork if you don't have push access)
4. ✏️  Make changes following the recipes below
5. 📤 Open a Pull Request (PR) referencing the issue
6. 👀 Wait for review (at least 1 from a maintainer)
7. ✅ Merge when approved
```

**Issue labels** (used to classify incoming work):

| Label | Meaning |
|---|---|
| `UX` | Usability or experience improvement |
| `content` | Texts, translations, accessibility copy |
| `bug` | Reproducible error in behaviour |
| `tech` | Technical implementation, refactor |
| `docs` | Documentation changes |
| `good first issue` | Suitable for a first contribution |

### Branch conventions

- `feat/<slug>` — new features
- `fix/<slug>` — bug fixes
- `docs/<slug>` — documentation-only changes
- `content/<slug>` — content-only changes (decks, cards, definitions)
- `i18n/<code>` — translation to a language (e.g. `i18n/ca`, `i18n/gl`)

### Commits

- Message in **English** (repo convention), summary in imperative.
- One thing per commit — large commits can be asked to be split.
- If you close an issue, include `Closes #123` at the end.
- The subject is 72 characters at most; the `commit-msg` hook rejects longer ones.
- Enable the Git hooks once per clone: `node scripts/checks/check-version-bump.js --install-hooks`.

---

## 👥 Project roles

Most Miralante projects share three roles. The exact split depends on
the sibling; see that sibling's own `doc/en/roles.md` for the
authoritative description.

| # | Role | Reads what first |
|---|---|---|
| 1 | 👤 **End user** | The app — never this file. |
| 2 | 🤝 **Support** (family / teacher / therapist) | `doc/en/roles.md`. |
| 3 | 💻 **Contributor** (content or code) | This file, plus `doc/en/spec.md`, `doc/en/technical.md`, and `CLAUDE.md`. |

> Technical decisions live with the contributor role, **not because
> the end user is ignored, but because that is each role's domain.**
> Product, content, language and UI design decisions **are tested and
> validated with end users whenever possible**, and their feedback is
> the primary source for improvement.

---

## 📝 What you can contribute

- **Copy fixes** — typos, clearer wording, accessibility tweaks.
- **New activity / element** — see the sibling's
  `doc/en/creating-elements-guide.md` for the full recipe (six
  canonical files, catalog parity, SW bump, didactics + easy-read
  rules). Siblings with their own content shape (a shared ledger,
  decks, words, lessons) point at their own guide under `doc/en/`.
- **New language** — see the sibling's `doc/en/i18n.md` for the
  full recipe.
- **Accessibility** — contrast, focus order, focus visibility, reduced
  motion, ARIA labels, easy-read copy (UNE 153101).
- **Bug fixes** — anything that breaks in any supported browser.
- **Security headers / CSP** — tightening the policy in `_headers`.

Each of those is small enough that the recipes below should cover it
without a separate architecture review.

---

## 🌐 Recipes

### Copy fix

1. Edit the source-of-truth strings file (`es` by default per the
   suite's language policy).
2. Mirror the change in every other locale file (`en` minimum).
3. Run `npm run lint` to verify key parity.
4. Open a PR with a one-line description.

### New language

See the sibling's `doc/en/i18n.md` for the full step-by-step. The
architecture is multi-locale-ready from the start: every page goes
through `App.i18n.t()` and `data-i18n` attributes, so adding a
language requires **no changes** to the bootstrap or app code.

### Accessibility fix

Read `doc/en/spec.md` §2 first — the
non-negotiable product constraints live there (buttons ≥ 64×64 px,
WCAG AA contrast with AAA as the design target, easy-read copy,
no-pressure feedback). Anything that breaks them will be rejected.

### Adding or tightening a security header

Headers live in `_headers`. The CSP is intentionally tight
(`script-src 'self'`, no inline scripts; the JSON-LD block is parsed
as data and does not require `unsafe-inline`). Tightening is welcome;
loosening almost never is — open an issue first.

### Running the tests

Every gate has one name and one meaning, the same in every app of the
suite:

| Command | What it runs |
|---|---|
| `npm run lint` | Structural checks (`scripts/checks/check.js`): syntax, file anatomy, `sw.js` ↔ disk, es/en key parity |
| `npm run lint:markup` | The shared header/footer audit (`scripts/checks/suite-markup.js`) |
| `npm run test:ui` | The Playwright specs in `tests/`, in real Chromium |
| `npm run test:sw` | The service-worker smoke (`scripts/checks/smoke-sw.js`), PWA only |
| `npm run serve` | The canonical test server on http://127.0.0.1:8080/ — it behaves like Cloudflare |

`test:ui` is always the Playwright suite; `test:crawl` is always the
crawler (`node scripts/browser/ui-smoke.js`), and only the apps that ship it
declare that gate. Playwright is **not** a project dependency: locally it
comes from the machine-wide install, in CI it is installed on the fly.
The 404 page never redirects — Cloudflare serves it at the URL that was
asked for.

---

## ✅ Checklist before opening a PR

- [ ] `npm run lint` passes locally.
- [ ] `npm run lint:markup` passes locally.
- [ ] `npm run test:ui` passes locally (required Playwright suite: the
      canonical smoke plus the app's own specs).
- [ ] If this is a PWA, `npm run test:sw` and
      `node scripts/checks/check-version-bump.js` pass.
- [ ] If you added UI strings, **every supported locale** is in sync
      (at minimum `es` and `en`).
- [ ] You tested in at least one real desktop browser (Chrome /
      Firefox / Safari).
- [ ] You did not add any new runtime dependency — vanilla HTML / CSS /
      JS only across the whole suite.
- [ ] You did not loosen the CSP in `_headers` without an issue.
- [ ] If this PR touches a cached file, you bumped `VERSION` in
      `sw.js`.

---

## 🚫 What this repo does NOT accept

- **Loosening the CSP** (`script-src 'self'` stays strict — inline
  scripts are not allowed).
- **New runtime dependencies** — vanilla HTML / CSS / JS only, no
  npm, no CDNs, no build step.
- **Analytics / telemetry / third-party calls of any kind.**
- **Personal data** of any kind — the suite is built to be free,
  account-less, and telemetry-free.
- **A SPA, a router, or a build step.** Each sibling is plain static
  files; if you find yourself reaching for a router, you are solving
  the wrong problem.

---

## 📞 Communication

- **Issues** → main channel for proposals, bugs, questions.
- **Pull Request reviews** → for review of specific changes.

---

## 📜 Code of conduct

This project follows [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
Participating means accepting it.

---

## 🙏 Thanks

Thanks for devoting time to a tool that helps people learn at their
own pace.
