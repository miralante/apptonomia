# Product — Apptonomia

> What Apptonomia is, what it offers and what it does not do. The principles of the suite are in
> [`spec.md`](spec.md), and who it is for, in [`accessibility.md`](accessibility.md): here is only what belongs
> to Apptonomia.
>
> 🌐 **Other language:** [Español](../es/producto.md)

## 1. What Apptonomia is

The **metaproject root** of the suite. It hosts two things in one repository:

1. **The public portal**, at `https://apptonomia.uk/`: one card per app, linking to its own domain.
2. **What the suite shares**: the original shared code (`scripts/suite/`), the templates (`doc/templates/`), the documents that
   are the same for every app and the tools that synchronise and check them.

### 1.1 The seven apps and the root

| Project | What it offers | Shape |
|---|---|---|
| `apptonomia/` | Portal of the suite and shared pieces | metaproject root, no activities |
| `calculia/` | Calculation and logical reasoning | activity catalogue |
| `ludia/` | Eight games with visual rules, exercises and matches | activity catalogue |
| `memofun/` | Study with flashcards | decks |
| `okeymoney/` | Everyday money | one app with shared state |
| `routime/` | Daily living skills | activity catalogue |
| `sinonimia/` | Dictionary of difficult words | a single page |
| `teclatlon/` | Touch typing on a physical keyboard | single purpose |

Each app has its own repository, domain, `CLAUDE.md` and `doc/` folder.

## 2. The portal

### 2.1 The cards

There are **seven cards**, one per app. Each has the name, a sentence that describes it, its icon and a link that opens it in a
new tab. An app that is not offered yet carries the "Coming soon" mark and opens nothing; which ones they are is in
`index.html`.

There is no carousel, no animation that starts by itself and no marketing copy.

### 2.2 What a search engine or a screen reader reads

- Title and description, Open Graph and Twitter Card.
- JSON-LD `ItemList` with the seven apps.
- Canonical address `https://apptonomia.uk/`.
- `<html lang>` with the active language from the first paint.

### 2.3 The `/project` sub-site

`/project` explains how the suite is built to anyone who wants to take part. It is not meant for the user.

## 3. What the suite shares

- **It is edited in one place.** The original lives here and a program copies it into each app, with a lock that warns when
  someone changes a copy. See [`shared-blocks.md`](shared-blocks.md).
- **The meta-graph** (`graphify-out-meta/`) is for comparing apps with each other: one node per project and edges between those
  that are alike. To know something about the inside of an app, its own graph is consulted. See
  [`technical.md`](technical.md) §3.

## 4. What Apptonomia is not

- **It is not an app.** It offers links, not activities, and it is not installed: it has no service worker.
- **It does not define the product of any app.** The `product.md` of each one does.
- **It is not a dependency.** The apps receive copies of its files; they do not link to this repository.
