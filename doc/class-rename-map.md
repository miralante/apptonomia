# Class rename map (Spanish → English)

Suite standard (CLAUDE.md §B.2): technical identifiers are English, including
CSS and HTML class names. This table lists every class name in this repo that
was Spanish, and the English name it was renamed to.

Scope: class names only — `class` attributes, `className` and `classList`
strings, CSS selectors, JS selectors (`querySelector`, `$`, `$$`, `closest`,
`matches`, Playwright `locator`), tests and smoke scripts.

Not renamed: ids, `data-*` keys, i18n keys, data-model fields (for example an
`item.explicacion` or `picto` property), URLs, file names and prose.

The rename script reads the table below. Each row is one whole class token
(`picto` also matches the token segment in compound names, as the listed
compound rows show). Rows are applied only to class contexts.

## Mapping

| Spanish | English | Note |
|---|---|---|
| `activo` | `active` | Glossary: activa/activo → active |
| `alto-contraste` | `high-contrast` | |
| `area-cifra` | `area-figure` | Glossary: cifra → figure |
| `aviso-ruta` | `route-notice` | |
| `bloqueada` | `blocked` | |
| `btn-entendido` | `btn-got-it` | |
| `btn-secundario` | `btn-secondary-alt` | Clash: `btn-secondary` already exists (doc/templates CSS); suffix `-alt` |
| `burbuja` | `bubble` | |
| `detalle` | `detail` | Glossary: detalle → detail |
| `ellos` | `them` | Chat-bubble modifier (other side); only in `scripts/suite/ui-smoke.js` |
| `flecha-externa` | `external-arrow` | |
| `indice` | `index` | Glossary: indice → index |
| `lista` | `list` | Glossary: lista → list |
| `locale-picker-nombre` | `locale-picker-name` | Glossary: nombre → name |
| `locale-picker-sigla` | `locale-picker-code` | |
| `nombre` | `name` | Glossary: nombre → name |
| `nota-cifras` | `figures-note` | Glossary: nota → note |
| `pasos` | `steps` | Glossary: pasos → steps |
| `pie-about` | `footer-about` | `pie` = footer |
| `pie-legal` | `footer-legal` | `pie` = footer |
| `picto` | `pictogram` | Glossary: picto → pictogram |
| `suite-picto` | `suite-pictogram` | Compound, segment `picto` |
| `suite-picto--svg` | `suite-pictogram--svg` | Compound, segment `picto` |
| `slide-cover-picto` | `slide-cover-pictogram` | Compound, segment `picto` |
| `slide-product-picto` | `slide-product-pictogram` | Compound, segment `picto` |
| `principio` | `principle` | |
| `principios-grid` | `principles-grid` | |
| `saludo` | `greeting` | |
| `sibling-texto` | `sibling-text` | Glossary: texto → text |
| `volver-portada` | `back-to-cover` | |

## Not renamed on purpose

- `legal`, `area`, `areas-grid`, `correct`, `emoji`, `sibling`, `piece-names`:
  these are also valid English words, so they stay.
- `sllide-org-repos` (`project/styles.css`): a typo of `slide-org-repos`, not
  Spanish. Out of scope; fix separately if it matters.
- Spanish words in prose, file names, i18n strings and data-model fields are
  not class names and are not touched.

## Clash check

Each English target was checked against every class token in the repo before
the rename. The only clash was `btn-secondary`, which is handled with the
`-alt` suffix above.

## Shared blocks

Several renamed classes belong to shared blocks copied between apps by the
`scripts/sync-*.js` scripts (`answer-round`, `celebrate`, `locale-picker`,
`suite-chrome`, `reward-screen`, `stars-engine`, `achievements-engine`,
`suite-markup`). Their canonical copies under `scripts/suite/` and
`doc/templates/` were renamed the same way. Sibling repos keep their own
copies, so each sibling must rename the same classes to stay in sync with the
shared blocks.
