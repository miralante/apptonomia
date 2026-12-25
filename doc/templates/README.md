# <img src="assets/img/logo.svg" alt="" height="40"> {{DISPLAY_EN}}

> 🌐 **Other languages:** [Español](README.es.md)
>
> 🚀 **Try it live:** [{{DOMAIN}}](https://{{DOMAIN}})

[![GNU AGPL v3.0 License](https://img.shields.io/badge/license-AGPL--3.0-blue.svg)](LICENSE)
[![No dependencies](https://img.shields.io/badge/dependencies-none-success.svg)](#-features)
[![Static site](https://img.shields.io/badge/build-none-informational.svg)](#-features)
[![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8.svg)](manifest.json)
[![i18n](https://img.shields.io/badge/i18n-es%20%7C%20en-yellow.svg)](#-project-documentation-bilingual)
[![CI](https://img.shields.io/badge/CI-node%20scripts%2Fcheck.js-blue.svg)](.github/workflows/validate.yml)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.1-4baaaa.svg)](CODE_OF_CONDUCT.md)

**{{DISPLAY_EN}}** is a **free, static, dependency-free web app**
that **<one-sentence description of what the app does>**. It
belongs to the **Miralante** suite of seven sibling apps — see
[🌐 The Miralante suite](#-the-miralante-suite--projects-in-the-group)
below for the full list.

No accounts, no cookies, no analytics: everything runs in the
browser and progress is saved only in `localStorage`, on your own
device.

- 🌐 **App**: [{{DOMAIN}}](https://{{DOMAIN}})
- 📦 **Repository**: [github.com/{{GIT_ORG}}/{{REPO}}](https://github.com/{{GIT_ORG}}/{{REPO}})
- 💻 **Run locally**: open `index.html` directly in a browser, or
  serve the folder with any static server (`npx serve .` /
  `python -m http.server 8080`) for the full offline-capable PWA
  experience.

---

## 📖 About

<!-- Guidance: one paragraph (3–5 sentences): the purpose in plain language, the shape of the app, and the non-negotiable principles. doc/en/product.md is the source of truth. -->
{{ABOUT_TEXT}} {{DISPLAY_EN}} is part of the **Miralante** suite; see [🌐 The Miralante suite](#-the-miralante-suite--projects-in-the-suite) below.

---


## 🎯 Goals

<!-- Guidance: 3–5 concrete, verifiable, user-facing goals. -->
- 🎯 **{{GOAL_1}}** — {{GOAL_1_DETAIL}}.
- 🌐 **{{GOAL_2}}** — {{GOAL_2_DETAIL}}.
- 🔒 **{{GOAL_3}}** — {{GOAL_3_DETAIL}}.

Each goal is backed by a section of [`doc/en/{{SPEC}}`](doc/en/{{SPEC}}).

---


## 👥 Audience & roles

{{DISPLAY_EN}} is designed for the **typical user profile** ({{PROFILE_TERM}}): {{AUDIENCE_TEXT}} The three roles are defined once, in [`doc/en/roles.md`](doc/en/roles.md). For this repository:

| Role | What they do here |
|---|---|
| 👤 **End user** | {{END_USER_HERE}} |
| ❤️ **Support** | {{SUPPORT_HERE}} |
| 💻 **Build** | {{BUILD_HERE}} |

---


## ✨ Features

<!-- Guidance: 3–6 bullets, each a concrete thing the app does. -->
- 🎯 **{{FEATURE_1}}** — {{FEATURE_1_DETAIL}}.
- 🌐 **{{FEATURE_2}}** — {{FEATURE_2_DETAIL}}.
- 🔒 **{{FEATURE_3}}** — {{FEATURE_3_DETAIL}}.

How the app is built: [`doc/en/technical.md`](doc/en/technical.md).

---


## 📚 Project documentation (bilingual)

Start from this index and open the document that answers your question.

| I want to… | Read |
|---|---|
| {{WANT_1}} | [`doc/en/{{DOC_1}}`](doc/en/{{DOC_1}}) |
| {{WANT_2}} | [`doc/en/{{DOC_2}}`](doc/en/{{DOC_2}}) |
| {{WANT_3}} | [`doc/en/{{DOC_3}}`](doc/en/{{DOC_3}}) |

The Spanish version of every document is in `doc/es/` (index: [`doc/es/{{ES_INDEX}}`](doc/es/{{ES_INDEX}})).

### 📄 Other repo documents

| Document | Audience |
|---|---|
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Anyone who wants to contribute |
| [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) | Contributor Covenant 2.1 |
| [`SECURITY.md`](SECURITY.md) | How to report a security issue privately |
| [`CLAUDE.md`](CLAUDE.md) | AI agents: operational workflow and approvals |

---

---


## 🛠️ Adding or expanding content

<!-- Guidance: one paragraph: where a new item lives, what files it needs, how it is registered, and the creation guide to read first. -->
{{ADDING_PARAGRAPH}}

---


## ✅ Validating changes

```bash
{{GATE_COMMANDS}}
```

{{VALIDATING_PARAGRAPH}}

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


## 🙏 Credits
<!--
  OPTIONAL `## 🙏 Credits` SECTION. Keep it only when the app ships third-party
  content whose licence needs visible attribution (guia-de-cumplimiento §9.1).
  Otherwise remove the heading, this comment, its body and the trailing rule.
-->

Third-party material bundled with or loaded by this app is listed here.

{{CREDITS}}

---

## 🌐 The Miralante suite — projects in the suite

This app is one of **seven apps** in the **Miralante** suite. Apptonomia is the portal that introduces the suite; the apps are peers, each with its own repository.

| Project | What it is | Repository |
|---|---|---|
| **Apptonomia** *(portal — landing only, no app)* | Landing page that introduces the Miralante suite | [github.com/miralante/apptonomia](https://github.com/miralante/apptonomia) |
| [Calculia](https://calculia.apptonomia.uk/) | Math and logical reasoning | [github.com/miralante/calculia](https://github.com/miralante/calculia) |
| [Ludia](https://ludia.apptonomia.uk/) | Adapted games with rules, exercises and matches | [github.com/miralante/ludia](https://github.com/miralante/ludia) |
| [Memofun](https://memofun.apptonomia.uk/) | Flashcards built around meaningful learning | [github.com/miralante/memofun](https://github.com/miralante/memofun) |
| [Okeymoney](https://okeymoney.apptonomia.uk/) | Personal finance and everyday autonomy | [github.com/miralante/okeymoney](https://github.com/miralante/okeymoney) |
| [Routime](https://routime.apptonomia.uk/) | Activities for routines and daily-life skills | [github.com/miralante/routime](https://github.com/miralante/routime) |
| [Sinonimia](https://sinonimia.apptonomia.uk/) | Easy-read dictionary | [github.com/miralante/sinonimia](https://github.com/miralante/sinonimia) |
| [Teclatlon](https://teclatlon.apptonomia.uk/) | Touch-typing with a physical keyboard | [github.com/miralante/teclatlon](https://github.com/miralante/teclatlon) |
