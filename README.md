# Apptonomia

> 🌐 **Other languages:** [Español](README.es.md)
>
> 🚀 **Try it live:** [apptonomia.uk](https://apptonomia.uk/)

[![GNU AGPL v3.0 License](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](LICENSE)
[![No dependencies](https://img.shields.io/badge/dependencies-none-success.svg)](#-features)
[![Static site](https://img.shields.io/badge/build-none-informational.svg)](#-features)
[![No PWA](https://img.shields.io/badge/PWA-none-lightgrey.svg)](#-features)
[![i18n](https://img.shields.io/badge/i18n-es%20%7C%20en-yellow.svg)](#-project-documentation-bilingual)
[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-blue.svg)](.github/workflows/validate.yml)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.1-4baaaa.svg)](CODE_OF_CONDUCT.md)

Apptonomia is the **portal of the Apptonomia suite**: a static landing page that
introduces the seven apps of the suite and links to each one on its own domain.
It has no activities of its own. This repository is also the template every new
app of the suite is generated from (`doc/templates/`, with
`scripts/dev/new-app.js`), and it keeps the shared kit that the apps copy.

- 🌐 **Landing**: [apptonomia.uk](https://apptonomia.uk/)
- 📦 **Repository**: [github.com/miralante/apptonomia](https://github.com/miralante/apptonomia)
- 💻 **Run locally**: open `index.html` in a browser, or serve the folder with any
  static server (`npx serve .`).

---

## 📖 About

The landing is the front door of the suite. It shows one card per app and sends
the visitor to that app's own site. The apps are independent: the landing ships
none of their code.

The suite is made for our typical user profile: short, visual apps that work in
the browser, with no accounts, no telemetry and no personal data. What this
repository is, and what it is not, is defined in
[`doc/en/product.md`](doc/en/product.md) §1 and §4.

Apptonomia is part of the **Miralante** suite; see [🌐 The Miralante suite](#-the-miralante-suite--projects-in-the-suite) below.

---

## 🎯 Goals

- 🧭 **Help a visitor find the right app quickly.**
- 🌐 **Stay bilingual**, with Spanish as the source of truth and English in parity.
- ♿ **Meet the suite's accessibility baseline**: easy-read text, WCAG AA minimum.
- 🔒 **Stay private and dependency-free.**

Each goal is backed by a section of [`doc/en/spec.md`](doc/en/spec.md) §2.

---

## 👥 Audience & roles

Apptonomia is designed for the **typical user profile** (usuario/persona tipo): anyone who wants to find a suite app quickly, with no account and no install. The three roles are defined once, in [`doc/en/roles.md`](doc/en/roles.md). For this repository:

| Role | What they do here |
|---|---|
| 👤 **End user** | Opens the landing and picks an app. Nothing to read. |
| ❤️ **Support** | Helps the end user choose and open a suite app. |
| 💻 **Build** | Maintains the landing, the shared docs and the suite tooling. Starts with [`CLAUDE.md`](CLAUDE.md). |

---

## ✨ Features

- 🗂️ **One card per app**, bilingual, linking to each app's own domain.
- 🌍 **Spanish and English**, chosen from the browser language or by hand.
- 🔒 **No backend, no telemetry, no third-party runtime.**
- 🔍 **Search-ready**: Open Graph metadata, a structured list of the suite, and
  [`llms.txt`](llms.txt).

How the app is built: [`doc/en/technical.md`](doc/en/technical.md) §2.

---

## 📚 Project documentation (bilingual)

Start from this index and open the document that answers your question.

| I want to… | Read |
|---|---|
| Learn the general principles of the suite | [`doc/en/spec.md`](doc/en/spec.md) |
| Understand what Apptonomia is and who it is for | [`doc/en/product.md`](doc/en/product.md) |
| See the design and the interface | [`doc/en/design.md`](doc/en/design.md) |
| Learn the accessibility rules and who the user is | [`doc/en/accessibility.md`](doc/en/accessibility.md) |
| Know who does what | [`doc/en/roles.md`](doc/en/roles.md) |
| See how the landing and the shared tooling work | [`doc/en/technical.md`](doc/en/technical.md) |
| Add or change a language | [`doc/en/i18n.md`](doc/en/i18n.md) |
| Create a new app for the suite | [`doc/en/crear-app.md`](doc/en/crear-app.md) |
| Check the accessibility and wording rules | [`doc/en/guia-de-cumplimiento.md`](doc/en/guia-de-cumplimiento.md) |
| Know how it is deployed | [`CI-CD.md`](CI-CD.md) |
| Browse every document | [`doc/en/index.md`](doc/en/index.md) |

The Spanish version of every document is in `doc/es/` (index: [`doc/es/indice.md`](doc/es/indice.md)).

### 📄 Other repo documents

| Document | Audience |
|---|---|
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Anyone who wants to contribute |
| [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) | Contributor Covenant 2.1 |
| [`SECURITY.md`](SECURITY.md) | How to report a security issue privately |
| [`CLAUDE.md`](CLAUDE.md) | AI agents: operational workflow and approvals |

---

## 🛠️ Adding or expanding content

The landing has one card per app in `index.html`. Its texts live in `assets/js/strings.es.js` and `assets/js/strings.en.js`; Spanish is the source of truth. To add an app to the suite, follow [`doc/en/crear-app.md`](doc/en/crear-app.md) and [`doc/en/technical.md`](doc/en/technical.md) §3.

---

## ✅ Validating changes

```bash
npm run lint
```

Run it before pushing. CI runs more checks: markup, forbidden terms, secrets, version bump, template, browser tests and drift. Details: [`CI-CD.md`](CI-CD.md).

---

## ☁️ Deploying

This project is a fully static site (HTML/CSS/JS, no build step needed to run it), so it ships directly to **[Cloudflare Workers (static assets)](https://developers.cloudflare.com/workers/static-assets/)** through its built-in GitHub integration. The HTTP security headers live in [`_headers`](_headers), and the project metadata in [`wrangler.toml`](wrangler.toml). See [`CI-CD.md`](CI-CD.md) for the full runbook (rebuild, rollback, custom domain, credential rotation).

---


## 🛡️ Security

This project is a fully client-side static site: no backend, no database, no telemetry, no third-party runtime. The threat model is essentially "what a hostile offline page could do to the same origin", which the browser already sandboxes. See [`SECURITY.md`](SECURITY.md) (or [`SECURITY.es.md`](SECURITY.es.md)) for how to report a suspected issue privately.

---


## 📄 License

GNU AGPL v3.0 — see [`LICENSE`](LICENSE).

---

## 🤝 Contributing

Issues and pull requests are welcome. See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the workflow (and [`CONTRIBUTING.es.md`](CONTRIBUTING.es.md) for the Spanish version). All participants are expected to follow [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

---


## 🧹 Housekeeping

`node_modules` and build artifacts are git-ignored and never committed. To clear the local PWA cache during development, unregister the service worker from DevTools (`Application → Service workers → Unregister`) and clear site data.

---


## 🌐 The Miralante suite — projects in the suite

Each app has its own repository, README and documentation.

| Project | What it is | Repository |
|---|---|---|
| **Apptonomia** *(this repo — portal)* | Landing page that introduces the Miralante suite | [github.com/miralante/apptonomia](https://github.com/miralante/apptonomia) |
| [Calculia](https://calculia.apptonomia.uk/) | Math and logical reasoning | [github.com/miralante/calculia](https://github.com/miralante/calculia) |
| [Ludia](https://ludia.apptonomia.uk/) | Adapted games with rules, exercises and matches | [github.com/miralante/ludia](https://github.com/miralante/ludia) |
| [Memofun](https://memofun.apptonomia.uk/) | Flashcards built around meaningful learning | [github.com/miralante/memofun](https://github.com/miralante/memofun) |
| [Okeymoney](https://okeymoney.apptonomia.uk/) | Personal finance and everyday autonomy | [github.com/miralante/okeymoney](https://github.com/miralante/okeymoney) |
| [Routime](https://routime.apptonomia.uk/) | Activities for routines and daily-life skills | [github.com/miralante/routime](https://github.com/miralante/routime) |
| [Sinonimia](https://sinonimia.apptonomia.uk/) | Easy-read dictionary | [github.com/miralante/sinonimia](https://github.com/miralante/sinonimia) |
| [Teclatlon](https://teclatlon.apptonomia.uk/) | Touch-typing with a physical keyboard | [github.com/miralante/teclatlon](https://github.com/miralante/teclatlon) |
