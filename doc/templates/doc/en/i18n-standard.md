# Suite i18n standard

> 🌐 **Other language:** [Español](../es/i18n-standard.md)

This standard binds the multilingual **code** and the multilingual **documentation** of the seven
sibling apps and the landing. It states what is common and must not vary, and it says where each
app's concrete part lives. Each app, the landing included, keeps its own guide,
`doc/en/i18n.md`, which follows the section order in §12 and adds only the app's concrete values
and its declared deviations.

Sources of truth:

- Shared engine: [`scripts/suite/i18n-core.js`](../../../../scripts/suite/i18n-core.js). Copied into each app as `assets/js/i18n.js`. Its `suite:i18n-core` block is identical in all nine copies: the seven apps, the landing and the template (see Annex A).
- Shared checker: [`scripts/suite/check-i18n.js`](../../../../scripts/suite/check-i18n.js). Copied into each app as `scripts/checks/i18n.js`.
- File lock: `scripts/checks/suite.lock.json` and `scripts/suite/suite-lock.js`.

Where this document and the code disagree, the code wins and this document is corrected. Where an app's guide and this standard disagree, the app's guide must either conform or declare the deviation (§13).

---

## 1. Language policy

- **Supported locales**: `es` and `en`. `es` is the source of truth for the content. `en` is the default UI language and the fallback.
- **Code is English.** Identifiers, comments, dictionary keys, file names (lowercase kebab-case) and commit messages are in English. The *values* of `strings.<locale>.js` are the translatable text.
- **UI is multilingual.** Every visible string exists in every supported locale and never appears hardcoded in `app.js` or `index.html`.
- **Content keeps parity.** Lessons, words, riddles, stories and other learning content exist in every supported locale. An app may declare a content exception in its guide (for example, memofun decks are written in one language and labelled with it).
- **No locale is fetched from a CDN.** Everything ships with the app and works offline.

## 2. Locale resolution (shared engine)

The engine resolves the active locale in this order. The first valid value wins:

1. **Resolvers** registered by the app with `addResolver(fn)` (for example, a hash router that knows the language of the current screen).
2. **URL parameter** `?lang=<locale>`, if the locale is supported.
3. **Stored preference** under the app's `STORAGE_KEY` (§3).
4. **Browser language**: the browser's list of languages (`navigator.languages`), scanned in its order. The first entry whose two-letter prefix is supported wins; a list such as `fr-FR, es-ES` gets Spanish (decision 5).
5. **`DEFAULT_LOCALE`** (`en`).

`setLocale(loc)` stores the preference and, when the URL carries `?lang=`, writes the chosen locale there: `?lang=` wins over the preference, so a stale one would undo the choice. It then reloads the page, unless the page has registered a repaint with `window.LocalePicker.repaint(fn)`; in that case the picker repaints in place and must not reload, to keep the page's state. The shared picker (`locale-picker.js`) does the common part of every in-place change: it sets `<html lang>`, updates `?lang=` in the address bar only when it is already there, calls `App.i18n.apply()`, runs each registered `fn(locale)`, and closes the settings drawer. A page registers its repaint after `DOMContentLoaded`, because the picker is deferred. A page with no dynamic text registers an empty function.

**Links with `?lang=`.** Internal links carry no `?lang=`. When a reader arrives with a supported `?lang=` and has no stored preference yet, the engine stores that locale, and the next pages keep it. A stored preference is never overwritten: there the link decides only the page it opens. `npm run test:picker` checks both cases on the landing, `about/` and `legal/`.

## 3. Storage

- The preference key is **`<app>:locale`** (for example `calculia:locale`). This is the suite convention. An app that uses another key must declare it (Annex A).
- The reading settings (the accessibility rows of the drawer) live under **`<app>:locale:accessibility`**, which is the picker's default. Every app uses it, so no app sets that key and none declares an exception.
- An app writes and removes only its own keys. It never calls `localStorage.clear()` and never touches another app's data.

## 4. Engine API and constants

| Element | Where it lives | Meaning |
|---|---|---|
| `SUPPORTED_LOCALES`, `LOCALE_TAGS`, `NATIVE_NAMES` | each app, above the shared block | the locale catalogue, the BCP-47 tag used for speech and plurals, and the language names for the selector |
| `STORAGE_KEY`, `DEFAULT_LOCALE`, `TITLE_SUFFIX`, `DICT` | constants above the block (per app) | app identity and the dictionary |
| `register(dict, locale)` | shared | adds a locale's dictionary; the second argument says which locale |
| `t(key, params)` | shared | looks up a dotted key; replaces `{name}` placeholders from `params`; a plural entry (`one`, `other`…) is chosen by `params.count`; a missing key returns the key itself and logs a warning once |
| `has(key)` | shared | `true` when the key has a value in the active or the default locale |
| `pick(key)` | shared | a random entry of an array key (for variants) |
| `addResolver(fn)` | shared | adds a function that is asked for the locale before `?lang=` (§2) |
| `starsWord(count)` | shared | the noun that follows a number of stars, from `core.starOne` and `core.starOther` |
| `labelOf(loc)` | shared | the language's own name, for the selector; empty when the locale is unknown |
| `apply(root)` | shared | fills `data-i18n`, `data-i18n-aria`, `data-i18n-placeholder`, `data-i18n-meta` and `data-i18n-title` |
| `applyTo(target)` | shared | `apply()` inside one part of the page; takes an element or a CSS selector |
| `locale()`, `setLocale(loc)`, `lang()` | shared | active locale; saves it; BCP-47 tag of the active locale |
| `data(key)` | shared | the data tree registered under that key in the active locale, not flattened |

**Catalogue changes.** `SUPPORTED_LOCALES`, `LOCALE_TAGS` and `NATIVE_NAMES` are declared by each app above the shared block, so a new language is a change to each app's `i18n.js` and its strings. The shared block does not change. An app must not ship a locale it has no strings for.

## 5. Strings files

- **One file per language per scope.** `strings.es.js` and `strings.en.js` at the root, one pair per tool or activity (`tools/<slug>/`), and one pair per legal or settings page (`legal/`). Each file registers one locale with `App.i18n.register(dict, '<locale>')`.
- **Keys are English, dotted and namespaced** (`core.back`, `nivel.c1`).
- **The engine gives the default text of the shared keys** (`core.*`, `feedback.*`, `ui.*`, money keys). A strings file may register one of them only to change its text in that app or activity. Repeating the same text in every locale is an error, and the checker rejects it.
- **Parity is checked.** Every locale has the same keys. A value is blank in all locales or in none. Every `{placeholder}` appears in every locale. The rule has no exception for `core.*`, `feedback.*` or `ui.*`.
- **Placeholders** are `{name}`. Pass them as an object: `App.i18n.t('maximo', { n: 10 })`. Do not substitute them by hand, with no exceptions: the checker rejects a `.replace('{n}', …)` on what `t()` returns, and also a text with placeholders read without its values. A shared module receives `t` and the key, not the text already read. A text that waits for a value not known yet is kept as a function: `function (value) { return t('key', { n: value }); }`.
- **No arrays for position-indexed data.** `t()` joins an array with commas. Use an object with text keys (`{ 0: '', 1: 'miles' }`) and read it with `t('grupo.' + i)`.
- **Where the text of an activity lives.** There are three patterns; each activity uses the one that fits:
  1. **Data by id and text in the strings files**, when almost everything is structure (coordinates, colours, amounts): `data.js` holds `{ id: 'casa', … }` and the name is read with `t('dibujo.' + d.id)`.
  2. **Data per locale** (`{ es: […], en: […] }`), when almost everything is text or the content changes with the language: riddles, sayings, stories.
  3. **Shared data**, when the value does not depend on the language: amounts in cents, Roman numerals.
- **The checker** is `scripts/checks/i18n.js` (copy of `check-i18n.js`). It runs as `npm run test:i18n` and first in `npm run lint`. Every app runs it with `--html`, which also checks each page that loads the engine: its `data-i18n*` keys and the literal keys of the scripts it loads are registered (a key that the script tests with `has()` is optional), a key built with a fixed start (`t('level' + n)`) has some text that starts so, the placeholders a script fills are those of the text, something reads every `data-i18n-*` attribute, and the title is translatable. A file may call `register()` several times: every call is checked.

## 6. HTML, pre-paint and load order

- **Default content in HTML is Spanish** (the source of truth). The page reads correctly before scripts run, and `apply()` overwrites it on startup.
- **Attributes.** `data-i18n` sets text, `data-i18n-aria` sets `aria-label`, `data-i18n-placeholder` sets `placeholder`, `data-i18n-meta` sets the `content` of a meta element, and the `data-i18n-title` key on the root `<html>` element sets the document title followed by `TITLE_SUFFIX`. The suffix carries the app's name, so the title of a home page says what the app does and does not repeat the name. A page whose title is fixed on purpose declares it with `data-title-fixed` on `<html>`. An app that needs another `data-i18n-*` attribute reads it in its own script.
- **Pre-paint.** A synchronous script in `<head>`, `prepaint.js`, sets `<html lang>` before any stylesheet loads, so the first paint is already in the right language. It is an external file because the CSP forbids inline scripts. Every app with a visible selector has one. Its tag repeats on each page three constants of the engine, which has not loaded yet: `data-locales`, `data-default` and `data-storage-key`; the checker fails when a page does not match `assets/js/i18n.js`. `data-title-<locale>` and `data-description-<locale>` are optional and only for the home page; today only Sinonimia uses them. On other pages they would replace the page's own title before the engine loads.
- **Load order is mandatory:** engine (`assets/js/i18n.js`), then every registered strings file, then `data.js`, then `app.js`. The engine also goes before `tts.js`, `feedback.js` and `money.js`, which read the active language. Use synchronous `<script>` tags only. Do not use `document.write`, because its scripts run after the first render and `t()` would return keys.
- **Loading.** All locale files of a scope load synchronously. Conditional loading of only the active locale is allowed, but the guide must say so, because the fallback and the selector need the other locale to exist.

## 7. Language selector

- The selector is the shared `locale-picker` component. It lives as the first row of the header's ⚙️ settings drawer (`languageInDrawer: true`); the header has no language buttons. The page contains no hand-written language buttons.
- The selector lists the locales from `SUPPORTED_LOCALES`. Each option shows the **language name in that language** (Español, English). A flag may be added, but a flag alone is not a label, because a flag names a country and not a language.
- The page must expose `App.i18n.locale()` and `setLocale()`. Without them the selector changes its label and translates nothing.

## 8. Formats: numbers, money and time are not translated

Translating a number, an amount or a time word by word produces a value that reads wrong or is false. The format follows the app's active language (§2): the one the person chose or, if none was chosen, the browser's.

- **Separators, amounts and dates** come from the browser, through `Intl` with the tag of `App.i18n.lang()`: Spanish `1.234,50`, English `1,234.50`. An app keeps no separator table and needs no formatting module for this. Always pass the tag: without it `Intl` uses the browser's language, which may not be the one chosen in the app.
- **What `Intl` does not give** (numbers in words, clock phrases) is kept per locale by each app, and its guide lists it.
- **Numeric scale.** Spanish uses the long scale (`1 000 000 000` is "mil millones", `10¹²` is "un billón"); English uses the short scale (`10⁹` is "one billion"). Translating "billón" as "billion" gives a value one thousand times too small. Read-aloud activities use locale-specific group words, not a translated copy of the same list.
- **Clock phrases** are a phrase table per locale. "y cuarto", "menos cuarto" and "y media" are "quarter past", "quarter to" and "half past" in English. They are not "and a quarter".
- **Money** is stored as integer cents. The currency is not a function of the language: an app that adds a currency models it as a `(locale, currency)` pair in a separate map.
- **Rule of thumb:** before any text that includes a number, date, time or amount is translated, check how a native speaker would say it. The sentence template may differ per locale.

## 9. Cultural content is not translated literally

Riddles, stories, puns, sayings, proper names, geographic references and examples that depend on wordplay or culture are **re-written** for the target language, with the same difficulty and teaching intent. A word-for-word translation of a riddle stops working. Everyday vocabulary (objects, food, measures) can be translated directly. Each app lists in its guide which of its content is stored per locale.

## 10. Binary `es`/`en` spots

Every app's guide has a table of the places that branch by language, with `file:line` and the change that generalises each one. A grep such as `grep -rn "locale() === 'en'" assets/ tools/` is the reference. The table is updated in the same change as the code. No third locale ships while a binary spot remains.

The spots common to every app are not repeated in each guide. They are:

- the engine constants, `data-locales`, `requiredLocales` and `sw.js`, covered by the recipe (§11);
- the `DEFAULTS` table of `suite-chrome.js`, which has only `es` and `en` and gives the label when a key is missing;
- `settingsLocale()` in `locale-settings.js`, which only tells `en` from the rest to choose the texts of the drawer.

## 11. Adding a language (recipe)

1. **Constants.** Add the code to `SUPPORTED_LOCALES`, its BCP-47 tag to `LOCALE_TAGS` and its name to `NATIVE_NAMES`, in the `i18n.js` of every app, above the shared block. The shared block is not edited. Also add the code to `data-locales` in the `prepaint.js` tag of **every** page (one replacement across all `.html` files); `npm run test:i18n` reports the ones left out. In the same `i18n.js`, add the block of the language to the app's own dictionary (`core`, `feedback`), if it has one.
2. **Formats.** Add the clock phrases and the number words of the language, if the app uses them (§8). Separators, amounts and dates come from `Intl`: only check how they look.
3. **Strings.** Create `strings.<code>.js` for every scope, with the same keys as the existing files. Translate them as a native writer would. Add their `<script>` tag to every page, next to those of the other languages. `npm run test:i18n` must pass.
4. **Content.** Add the per-locale content (`data.js` arrays, riddles, stories, words, lessons). Write it for the locale; do not translate it literally (§9).
5. **Selector and header.** Add the code to `requiredLocales` in `assets/js/locale-picker-config.js`, if the app declares it. The selector takes the languages and their names from the engine. Also add the table of the language to `DEFAULTS` in the canonical `suite-chrome.js`, and its texts to the canonical `locale-settings.js`, whose `settingsLocale()` must return the new code. Sync both.
6. **Service worker.** Add every new strings file to `sw.js` `FILES` and bump `VERSION`.
7. **Gates.** Add the code to the app's checks that hold a fixed list of locales (its guide lists them). `npm run lint` must pass.
8. **Functional check.** Read a few numbers, times and amounts aloud in the new locale, switch the language on every page, and have a native speaker review the content.

## 12. Documentation

- **Files.** Each app has `doc/en/i18n.md` and `doc/es/i18n.md`. The landing has `doc/en/i18n.md` and `doc/es/i18n.md`. The English and Spanish files share the same stem in the same folder, with the link to the mirror on line 3.
- **Section order.** Every app guide uses these sections in this order. Sections 0–10 and the validation are the shared block, identical in every app; "Project specifics" comes after it.
  0. Language policy
  1. Pieces of the system
  2. Locale resolution and storage (the app's `STORAGE_KEY` and its resolvers)
  3. Strings files and keys
  4. HTML attributes and load order
  5. Selector
  6. Numbers, money and time (only what `Intl` does not give)
  7. Cultural content (which content is per locale)
  8. Binary `es`/`en` spots (the table)
  9. Recipe: adding a language
  10. What not to do
  - **Shared validation** (fixed paragraph, below; checked by `check-suite-i18n-doc.js`)
- **Project specifics.** It holds only what is true in that app and not in the others. The test: if the sentence is just as true for another app with the name changed, it is common, and it goes in this standard or in the shared block.
  - It holds: the app's own strings and content files, what is repainted on a language change, content written for each language, binary spots in its code, its own recipe steps, and deviations with their reason.
  - It does not hold: the engine's API or constants, the resolution order, the `<app>:locale` key, the pre-paint, the selector, the `core.*` keys, the current state of the languages, or the general recipe.
  - Each fact appears once: there is no "detailed guide" after it. The history is in git.
- **Describe the engine by reference, not from memory.** A guide states only what the app adds. Any restatement of the engine's behaviour must match the code. Section 2 of this standard is the reference.
- **Shared validation.** Every app guide carries the same paragraph, with the heading "Shared validation" (EN) or "Validación compartida" (ES). The paragraph is the canonical one in the suite template, `doc/templates/doc/en/i18n.md` (and `doc/templates/doc/es/i18n.md` for ES), checked by `check-suite-i18n-doc.js`. An app may add an addendum paragraph after it.
- **File lock.** `scripts/checks/suite.lock.json` records each reviewed guide, with the other protected files of the app. An edited guide fails the check until it is restored (`suite-lock.js --restore`) or reviewed and recorded (`suite-lock.js --lock --only <app>`).

## 13. Deviations

An app may deviate from this standard only in its own guide, in a section titled "Deviations from the suite standard", with the reason. A deviation without a reason is a defect. Annex A lists the deviations known today.

---

## Annex A. Status by app

Verified against the code and the guides on 2026-12-26. The shared engine block is identical in all nine copies, the landing included.

| App | Engine block | Storage key | Default | `test:i18n` in `lint` | Guide | Known deviations |
|---|---|---|---|---|---|---|
| Apptonomia (landing) | shared, in `assets/js/i18n.js` (its constants sit above the block). Pre-paint in `assets/js/prepaint.js`, in the head, before the stylesheets and the engine | `apptonomia:locale` | `en` | yes (`test:i18n`, `--html`) | `doc/*/i18n.md` | the pre-paint runs in the head, as in every app of the suite, so the first paint is already translated. The team, project and dev pages use the same engine (Decision 4). It has no `data.js` or `app.js` (declared) |
| Calculia | shared | `calculia:locale` | `en` | yes | `doc/*/i18n.md` | the number and fraction modules branch on the locale in code, because their spoken text is generated (declared). Old drift: Annex B |
| Ludia | shared | `ludia:locale` | `en` | yes | `doc/*/i18n.md` | none |
| Memofun | shared | `memofun:locale` | `en` | yes | `doc/*/i18n.md` | deck content is not in the parity rule (declared) |
| Okeymoney | shared | `okeymoney:locale` | `en` | yes | `doc/*/i18n.md` | the currency is euro only (declared) |
| Routime | shared | `routime:locale` | `en` | yes | `doc/*/i18n.md` | `tools/vocabulary/` has its 440 words only in Spanish; the English is still to be written (declared) |
| Sinonimia | shared | `sinonimia:locale` (the language) and `sinonimia:locale:accessibility` (the reading settings). The old keys `sinonimia-idioma`, `sinonimia-idioma:accessibility` and `sinonimia:accessibility` are migrated once (see Annex A) | `en` | yes | `doc/*/i18n.md` | `about/` and `legal/` use `data-lang-block` blocks instead of strings files; the title and the description of the home are also in its `prepaint.js` tag (both declared). It has its own how-to for adding languages, `doc/*/` |
| Teclatlon | shared | `teclatlon:locale` | `en` | yes | `doc/*/i18n.md` | `data.js` holds arrays per locale (declared). `assets/js/gate.js` is the device gate, not the language |

**Sinonimia's keys follow the standard.** It stores the language under `sinonimia:locale` and the reading settings under `sinonimia:locale:accessibility`, in `assets/js/i18n.js`, `assets/js/locale-picker-config.js`, `assets/js/app.js`, `about/about.js` and the `prepaint.js` tag of each page. The earlier keys `sinonimia-idioma`, `sinonimia-idioma:accessibility` and `sinonimia:accessibility` are copied once to the new keys and then deleted: `assets/js/i18n.js` and `assets/js/locale-picker-config.js` run that migration, and `about/about.js` reads the old key as a fallback because it loads before them. The reset prefix stays `sinonimia`, which covers both the new keys and the progress keys (`sinonimia-…`).

## Annex B. Drift between the guides and the code

Found while writing this standard, and corrected in each guide on 2026-12-17. Kept as the record:

- **Calculia**, §0 said only the active locale is loaded. Both are loaded (§1.6). Corrected.
- **Calculia**, §1.1 said `t()` returns the key when it is missing. The engine returned `""` and logs a warning. Corrected.
- **Engine (later change)**, the rule above was reversed on purpose: a missing key returns the key itself, warns once per key and locale, and a blank label no longer reaches the reader. Code that wrote `t(key) || fallback` now tests `has(key)`. suite-chrome and feedback already tested for the key.
- **Calculia**, §1.3 said there is no interpolation. The engine's `t(key, params)` fills `{name}`. Corrected.
- **Calculia**, §1.1 gave the resolution order without resolvers and `?lang=`. Corrected to §2 of this standard.
- **Calculia**, §1.1 and the recipe used `SOPORTADOS`, `POR_DEFECTO` and `datos()`. The engine names are `SUPPORTED`, `DEFAULT_LOCALE` and `data()`. Corrected.
- **Calculia**, the recipe put the catalogue in `assets/js/i18n.js`. It goes in the canonical engine (§11). Corrected.
- **Calculia**, §1.7 described two fixed selector buttons. The selector is the shared drawer row. Corrected.
- **Apptonomia (landing)**, the guide said the default was `es` and the choice was not stored. Corrected to the behaviour in §2.

## Decisions

1. **Where the catalogue lives.** Resolved: `SUPPORTED_LOCALES`, `LOCALE_TAGS` and `NATIVE_NAMES` are declared by each app above the shared engine block. Adding a language touches each app's constants, not the shared block.
2. **Landing default.** Resolved: the landing behaves like the rest of the suite. Default `en`, the choice is stored under `apptonomia:locale`, and the browser language is detected. No declared exception.
3. **Sinonimia keys.** Closed: the language is stored under `sinonimia:locale` and the reading settings under `sinonimia:locale:accessibility`, with one-time migrations from `sinonimia-idioma`, `sinonimia-idioma:accessibility` and `sinonimia:accessibility` (Annex A). The guides name the old keys only in that migration sentence.
4. **Landing engine.** Resolved: the landing runs on the shared engine (`assets/js/i18n.js`, the canonical block plus its own constants). Its own `App.i18n` and `assets/js/bootstrap.js` are gone; the engine's `locale()` resolves the language. The team and project pages use the same engine too: the team page registers its `team.*` keys, and the project page nests its strings for `register`.
5. **Browser language list.** Resolved: every copy of the detection scans the whole `navigator.languages` list in its order, and the first supported prefix wins. The engine block, the shared picker, the landing, the team and project pages, and the app-level detection of Ludia and Teclatlon all follow the rule. A visitor whose list is `fr-FR, es-ES` gets Spanish.
