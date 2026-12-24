# Referencia técnica — metaproyecto Apptonomia

> 🌐 **Other language:** [English](../en/technical.md)

Este documento es la **referencia técnica** del metaproyecto
Apptonomia: el desglose archivo por archivo del portal, la
arquitectura del plumbing entre proyectos, el sistema i18n, y
el contrato de despliegue. Para la arquitectura por hermano, lee
el `doc/<lang>/tecnico.md` propio de cada uno.

---

## 1. Disposición del repo

```
apptonomia/
├── index.html                       ← El propio portal (siete tarjetas)
├── _headers                         ← Cabeceras HTTP de seguridad de Cloudflare
├── wrangler.toml                    ← Configuración de Cloudflare Workers + static assets
├── 404.html                         ← Fallback de Cloudflare para rutas sin match
├── assets/js/
│   ├── i18n.js                      ← Motor i18n compartido (window.App.i18n)
│   ├── prepaint.js                  ← Pasada de traducción previa al pintado, en el <head>
│   ├── script.js                    ← Comportamiento del portal sobre el motor
│   ├── strings.es.js                ← Copy de UI en es
│   └── strings.en.js                ← Copy de UI en en
├── css/
│   └── styles.css                   ← Tokens de diseño + componentes
├── assets/
│   ├── fonts/                       ← Atkinson Hyperlegible + Nunito (woff2)
│   ├── icons/                       ← Favicon, iconos PWA
│   └── og-image.png (+ og-image.svg source) ← Imagen Open Graph
├── about/                           ← Sub-página "Sobre este proyecto"
├── legal/                           ← Sub-página legal
├── team/                            ← Sub-página "Equipo"
├── project/                         ← Sub-página "Proyecto"
├── doc/                             ← Esta carpeta (docs bilingües + plantillas)
├── graphify-out-meta/               ← Knowledge graph cross-project
│   ├── graph.json                   ← Índice ligero (un nodo por hermano)
│   └── graph.html                   ← Render visual
├── scripts/
│   ├── check.js                     ← Lint estructural + paridad i18n
│   ├── check-forbidden-terms.js     ← Escaneo de blocklist de "discapacidad" / etc.
│   ├── sync-graphify-skill.js       ← Sincronización cross-project de graphify
│   ├── build-meta-graph.js          ← Reconstruye graphify-out-meta desde los grafos de los hermanos
│   ├── build-head.js                ← Regeneración idempotente de SEO/OG/Twitter
│   ├── sync-cloudflare-skills.js     ← Sincroniza skills relacionados con Cloudflare a un hermano
│   └── rename-doc-lowercase.js      ← Helper one-off para renombrar docs a minúsculas
├── CLAUDE.md                        ← Manual operativo + políticas de la suite
├── CI-CD.md                    ← Runbook de despliegue (el canónico)
├── README.md, README.es.md          ← Intro pública (es + en)
├── CONTRIBUTING.md, .es.md          ← Flujo de contribución
├── CODE_OF_CONDUCT.md, .es.md       ← Pacto del colaborador
├── SECURITY.md, .es.md              ← Divulgación de vulnerabilidades
├── LICENSE                          ← GNU AGPL v3.0
└── og-image.png, og-image.svg        ← Imagen Open Graph
```

---

## 2. El portal (`index.html`)

`index.html` es un único archivo HTML estático. Contiene:

- El `<head>` con los metadatos SEO, Open Graph, Twitter Card,
  JSON-LD `ItemList`, URL canónica y la etiqueta `<html lang>`.
- El motor i18n compartido (`assets/js/i18n.js`), cargado antes que los
  archivos de textos. Resuelve el locale: `?lang=`, después la
  elección guardada, después los idiomas del navegador (el primero
  soportado, recorriendo la lista entera) y por último `en`.
- El `<script>` de pre-paint (`assets/js/prepaint.js`), en el `<head>`,
  antes de las hojas de estilo y del motor. Fija `<html lang>` y el
  título antes de la primera pintura; el motor traduce el texto al cargar.
- El `<script>` del portal (`assets/js/script.js`), que gestiona el cambio
  de idioma en el sitio desde el selector, el inyector del pie y la
  recarga al volver atrás en el historial.
- El `<body>` con las siete tarjetas, cada una renderizada desde
  un atributo data que mapea al `strings.<locale>.js` del locale
  activo.

El portal **no** renderiza contenido desde una base de datos.
Cada pieza de texto de UI vive en `assets/js/strings.<locale>.js`, y
el portal es un archivo estático puro.

### 2.1 Motor i18n

El portal usa el motor compartido de la suite. Su `assets/js/i18n.js` es el
bloque canónico (`scripts/suite/i18n-core.js`) con las constantes del
portal encima. La resolución del idioma es la del motor
(`apptonomia/doc/es/i18n.md` §2), la misma en todas las apps:

```js
// Pseudo-código, el detect() del motor en assets/js/i18n.js es el canónico.
function detect(navigatorLanguages, supported, fallback) {
  for (const lang of navigatorLanguages || []) {
    const base = lang.toLowerCase().split(/[-_]/)[0];
    if (supported.indexOf(base) !== -1) return base;
  }
  return fallback; // 'en'
}
```

La elección se guarda en `apptonomia:locale` y la página la lee en
la siguiente visita. Cambiar de idioma vuelve a aplicar la página en
el sitio (`window.LocalePicker.repaint(fn)` en `assets/js/script.js`), sin
recargar.

El locale activo se refleja en `<html lang>`, se escribe en
`<title>`, `<meta name="description">`, `<meta property="og:*">`
y el JSON-LD `ItemList`. El portal no escribe en `localStorage` nada más que su elección de idioma.

---

## 3. El plumbing entre proyectos

### 3.1 `scripts/sync-graphify-skill.js`

La herramienta autorizada para los ficheros del skill graphify de los hermanos.
El código y los documentos compartidos tienen sus propios scripts de sincronización
en `scripts/suite/` (§6.1.1). Tiene cuatro sub-comandos:

| Sub-comando | Qué hace |
|---|---|
| `sync --check` (por defecto) | Informa qué hermanos están desincronizados de `~/.claude/skills/graphify/`, sin cambiar nada. |
| `sync --apply` | Copia `SKILL.md` + `references/` en el `.claude/skills/graphify/` de cada hermano. Nunca sobreescribe `.graphifyignore` ni los archivos de estado `.graphify_*`. |
| `update --check` | Informa qué grafos por proyecto están desactualizados (HEAD != campo `Built from commit:` de `GRAPH_REPORT.md`). |
| `update --apply` | Refresca los grafos por proyecto desactualizados y reconstruye `graphify-out-meta/graph.json` + `graph.html`. Pasa `--all` para incluir el propio metaproyecto; pasa `--target <slug>` para acotar a un hermano. |
| `ask <slug> <pregunta>` | Ejecuta `python -m graphify query <pregunta> --graph <slug>/graphify-out/graph.json` desde la raíz del metaproyecto. Establece `cwd` al hermano para que `.graphifyignore` siga aplicando. |

El script es intencionalmente minimalista: sin dependencias de
npm, compara el `sha256` de `SKILL.md`, falla en alto en cualquier
edición entre proyectos que no esté en la whitelist (solo
`SKILL.md` + `references/` — nunca el `sw.js` propio del
hermano).

### 3.2 El meta-grafo (`graphify-out-meta/`)

`graph.json` contiene un nodo por hermano más dos tipos de
aristas:

- **Aristas de similitud** (no dirigidas): parejas de hermanos que
  comparten ≥2 nombres normalizados de comunidades entre sus
  grafos por proyecto.
- **Aristas de jerarquía** (dirigidas, `parent_of`):
  `apptonomia → <hermano>`, reflejando que el metaproyecto carga
  el plumbing entre proyectos.

El meta-grafo se regenera con `scripts/build/build-meta-graph.js`
después de cada ejecución de `update --apply`. No es la fuente
de verdad de ningún hermano — el `graphify-out/graph.json`
propio de cada hermano lo es.

### 3.3 Grafos profundos por hermano

Cada repo de cada hermano tiene su propio
`graphify-out/graph.json`, construido ejecutando `graphify update
.` dentro de ese hermano. El `scripts/sync-graphify-skill.js
ask` del metaproyecto es la forma orquestada de consultar esos
grafos desde la raíz del metaproyecto sin hacer `cd` al
hermano.

#### Consultar un hermano desde el metaproyecto

Desde `apptonomia/`, sin hacer `cd` a la carpeta del hermano:

```
node scripts/sync-graphify-skill.js ask <slug> "<pregunta>"
node scripts/sync-graphify-skill.js ask <slug> "<concepto>" --type explain
node scripts/sync-graphify-skill.js ask <slug> "<pregunta>" --budget 800 --raw
node scripts/sync-graphify-skill.js ask --refresh-if-stale <slug> "<pregunta>"
```

Dentro del hermano también existe la vía manual: `cd <proyecto>`, `graphify query "<pregunta>"`, `graphify path "<A>" "<B>"`, `graphify explain "<concepto>"`.

`ask` valida que `<slug>` sea uno de los siete hermanos, resuelve `<hermano>/graphify-out/graph.json` (o `--graph <ruta>`), fija el directorio de trabajo en el hermano para que se respeten `.graphifyignore` y el resto de valores por defecto, y ejecuta `python -m graphify query "<pregunta>"` heredando stdout y stderr. Propaga el código de salida de graphify, así que una respuesta con error sigue apareciendo como comando fallido.

#### Flags de actualización

- `--refresh-if-stale`: ejecuta `graphify update .` en el hermano solo si su grafo está desactualizado. Es la opción recomendada para agentes.
- `--refresh`: reconstruye siempre, aunque el grafo esté al día. Úsalo tras un cambio que no sea de git (archivos generados, un ajuste de `.gitignore`).
- `--refresh-force` y `--refresh-if-stale-force`: pasan `--force` a `graphify update .` y saltan la guarda que impide sobrescribir un grafo más grande con uno más pequeño. Úsalos solo cuando el corpus haya encogido de verdad. Sin `-force`, la reconstrucción falla con `new graph has N nodes but existing graph.json has M` y la consulta usa el grafo antiguo.

Estos flags solo tocan `graphify-out/` del hermano. El meta-grafo de `graphify-out-meta/` no se regenera aquí; ejecuta `node scripts/sync-graphify-skill.js update --apply` por separado cuando haga falta.

#### Cuándo usar cada vía

- Una pregunta sobre un hermano concreto (una actividad, una función, la estructura de archivos) → `ask <slug>` desde apptonomia, nunca el meta-grafo, que tiene un nodo por proyecto. Si `graphify-out/graph.json` existe, el script pasa directo a `graphify query`.
- Una comparación entre proyectos → el meta-grafo en `graphify-out-meta/graph.json`.
- `graphify path "<A>" "<B>"` y `--type path_query` necesitan dos etiquetas, que `ask` no acepta. Ejecútalos desde dentro del hermano.

---

## 4. i18n

### 4.1 `assets/js/strings.<locale>.js`

Cada locale tiene su propio archivo, que registra una tabla en el motor:

```js
// assets/js/strings.es.js (forma)
window.App = window.App || {};
if (window.App.i18n) {
  App.i18n.register({
    meta: { description: '…' },
    cards: { calculia: { name: 'Calculia', tagline: '…' } }
    // …
  }, 'es');
}
```

Las búsquedas usan claves con puntos mediante `App.i18n.t()`. El motor
cae a `en` si falta una clave y, después, a la propia clave. Los dos
archivos deben mantener la paridad de claves; `npm run test:i18n` lo
comprueba.

### 4.2 Añadir un nuevo locale

Un locale nuevo es un cambio para toda la suite. La receta completa,
con `SUPPORTED` y `BCP47` del motor y el paso de sincronización, está en
[`i18n.md`](i18n.md) §9. En resumen: añadir el locale al motor canónico y
sincronizarlo, crear `assets/js/strings.<locale>.js` con las mismas claves y
ejecutar `npm run lint`. Después añadirlo a `requiredLocales` en
`assets/js/locale-picker-config.js`, de donde el selector toma sus
opciones.

Receta completa: ver [`i18n.md`](i18n.md).

---

## 5. Despliegue

Apptonomia se despliega a **Cloudflare Workers + static assets**
vía el conector Git de Cloudflare — automático en cada push a
`main`.

### 5.1 Configuración de Wrangler (`wrangler.toml`)

El `wrangler.toml` del metaproyecto pinea el nombre del proyecto
(`name = "apptonomia"`), el directorio de static assets
(`directory = "."`) y el manejo de rutas no encontradas
(`not_found_handling = "404-page"`, que hace que Cloudflare
sirva el propio `404.html` de este repo).

### 5.2 Cabeceras HTTP de seguridad (`_headers`)

El archivo `_headers` lo lee Cloudflare en el edge. Establece las
cabeceras estándar transversales de la suite (HSTS,
X-Content-Type-Options, X-Frame-Options, Referrer-Policy,
Permissions-Policy, Cross-Origin-Opener-Policy,
Content-Security-Policy) más controles de caché por ruta.

El `Content-Security-Policy` es intencionalmente estricto:
`default-src 'self'; script-src 'self'; style-src 'self'
'unsafe-inline'; img-src 'self' data:; font-src 'self';
connect-src 'self'; frame-ancestors 'none'; base-uri 'self';
form-action 'self'`. El `style-src` incluye `'unsafe-inline'`
porque el portal inline algunos estilos críticos para el primer
paint (tipografía, anillo de foco). Los scripts inline no
están permitidos.

### 5.3 Control de caché

Apptonomia no envía un `sw.js`. Todos los ficheros se sirven con
`Cache-Control: no-cache, must-revalidate` (ver `_headers`), así que el navegador revalida
en cada petición y un despliegue se ve de inmediato. No se usan tokens `?v=`.

### 5.4 Primer despliegue

El primer despliegue de un proyecto nuevo sigue
[`../../CI-CD.md`](../../CI-CD.md). El
`CI-CD.md` es un único documento, idéntico en todos los
repositorios de la suite; los datos de cada app (nombre del Worker,
URL, gates, service worker) se leen de su `wrangler.toml`, su
`validate.yml` y su `sw.js`.

---

## 6. Testing

No hay `npm test` en este repo. El chequeo estructural es
`node scripts/checks/check.js`, que:

1. Verifica que cada archivo `.js` del árbol enviado parsee.
2. Verifica que `_redirects` se mantenga dentro de los límites
   por archivo de Cloudflare.
3. Verifica que `_headers` se mantenga dentro del límite por
   archivo de Cloudflare de 100 reglas de cabecera.
4. Verifica que ningún archivo enviado exceda los 25 MB
   (límite por archivo de Cloudflare).

El script `check-forbidden-terms.js` escanea el árbol del portal
en busca de términos clínicos que no deben aparecer en
superficies públicas (ver la [`../../CLAUDE.md`](../../CLAUDE.md)
§B.3 para la regla).

### 6.1 Ejecutar la comprobación en cada proyecto

Cada hermano expone su comprobación estructural bajo el mismo nombre de script
de npm, así que el comando no depende de la carpeta en la que estés:

```
cd ../apptonomia && npm run lint
cd ../calculia   && npm run lint
cd ../ludia      && npm run lint
cd ../memofun    && npm run lint
cd ../okeymoney  && npm run lint
cd ../routime    && npm run lint
cd ../sinonimia  && npm run lint
cd ../teclatlon  && npm run lint
```

En apptonomia, `npm run lint` ejecuta sus checks a la vez con
`scripts/suite/run-checks.js`: `i18n.js --html`, `check.js`, el marcado compartido, el bloqueo de archivos y los secretos. La CI de cada app ejecuta el mismo comando
(`.github/workflows/validate.yml`).

`npm run lint:suite`, ejecutado desde apptonomia, lanza
`scripts/suite/lint-suite-sync.js` sobre los siete hermanos. Imprime una línea por
comprobación y devuelve un código de salida distinto de cero ante cualquier
diferencia. Es la vista local entre repositorios; no sustituye a la CI de cada app,
porque cada app es su propio repositorio git.

`npm run lint:suite` ejecuta también el bloqueo de ficheros (§6.1.1). Los tests que
demuestran que las herramientas funcionan son `npm run test:lock` (el bloqueo de
ficheros), `npm run test:ci-cd-doc` (replicado y comprobación de CI-CD.md) y
`npm run test:i18n-doc` (la comprobación de las guías de i18n).

Sinonimia es, con mucho, la app más lenta. Comprueba la sintaxis de unos 3.000
fragmentos del diccionario y después los carga todos en memoria, lo que tarda
mucho más en una carpeta sincronizada con OneDrive que en la CI de Linux.

#### 6.1.1 El bloqueo de ficheros

El bloqueo detecta un cambio que nadie ha revisado en un fichero protegido y repone el contenido original. Trata
igual todos los ficheros, sean código, documentos, tests o hooks de git.

| Pieza | Dónde | Qué hace |
|---|---|---|
| Herramienta | `scripts/suite/suite-lock.js`, copiada a `scripts/checks/suite-lock.js` de cada app | comprueba, restaura y registra |
| Lista | `scripts/suite/suite-lock-files.js` | decide qué ficheros se bloquean; es la única lista |
| Registro | `scripts/checks/suite.lock.json` de cada repositorio | una entrada por fichero |

Cada entrada lleva un tipo y el identificador de blob de git del contenido:

| Tipo | Qué ficheros | Su original |
|---|---|---|
| `copy` | los ficheros y bloques marcados (`fichero#bloque`) que escriben los scripts de sincronización | el fichero de apptonomia |
| `rendered` | los ficheros SECURITY, `CI-CD.app.md`, `404.html`, `celebration/index.html` y los ficheros de la prueba de producción | la plantilla con los valores de la app |
| `reviewed` | `CLAUDE.md`, los README y las guías de contribución y de i18n; en apptonomia, también los documentos compartidos y todos los ficheros de `scripts/suite/` y `doc/templates/` | la última versión revisada, que guarda git |

Un fichero con un bloque marcado se bloquea solo dentro del bloque. El resto de cada app (páginas, textos, datos,
`sw.js`) no se bloquea.

Comandos, desde `apptonomia/`. `--file <ruta>` limita cualquiera de ellos a un fichero:

```bash
node scripts/suite/suite-lock.js                         # comprueba todas las apps, no cambia nada
node scripts/suite/suite-lock.js --restore --only <app>  # repone el contenido registrado
node scripts/suite/suite-lock.js --lock --only <app>     # registra el contenido actual, ya revisado
```

Desde una app, `node scripts/checks/suite-lock.js [--restore]` hace lo mismo para esa app.

- **Restaurar.** El contenido sale del original de apptonomia o de git, y solo se usa si coincide con el registro. La
  versión sustituida se guarda antes en `.git/suite-lock-backup/` de ese repositorio. En un clon superficial puede
  faltar una versión antigua: ejecuta `git fetch --unshallow`.
- **Registrar.** Una copia o un renderizado se registran a partir de su original, así que se rechaza una copia
  editada. Un script de sincronización con `--apply` registra solo las copias y los renderizados; los ficheros
  revisados cambian únicamente con `--lock`.
- **Cambiar un original.** Se edita en apptonomia, se ejecuta su script de sincronización con `--apply` y se registra
  apptonomia.
- **Bloquear otro fichero.** Se añade a `REVIEWED` en la lista, o a la tabla de su script de sincronización si es una
  copia.
- **Confirmar.** El registro va en el mismo commit que los ficheros que registra.
- **Límite.** El bloqueo evita errores, no intenciones: quien puede editar un fichero también puede registrarlo. Eso lo
  cubre la revisión del diff.

### 6.2 Pruebas de humo en toda la suite

Una prueba de humo comprueba que una app sigue cargando y que su estructura
compartida se mantiene. No es una prueba funcional: no juega una actividad ni
comprueba una lista de palabras. Cada fila indica el fichero canónico, las copias
que escriben los scripts de sincronización y dónde se ejecuta la prueba. Las copias
nunca se editan a mano.

| Prueba | Fichero canónico | Copias | Se ejecuta | ¿Bloquea un merge? |
|---|---|---|---|---|
| Humo de estructura de páginas, `tests/smoke.spec.js` | `scripts/suite/smoke.spec.js` | todas las apps, con `sync-suite-test-kit.js` | `npm run test:ui` en `validate.yml` | sí |
| Contrato de cabecera de mazos, `tests/shape-smoke.spec.js` | `scripts/suite/shape-smoke.spec.js` | todas las apps; solo se ejecuta con `shape: deck-driven` | `npm run test:ui` | sí |
| Humo del selector de idioma, `scripts/browser/picker-smoke.js` | `scripts/suite/picker-smoke.js` | todas las apps menos la plantilla | `npm run test:picker` | sí, donde la app lo conecte |
| Rastreador de UI, `scripts/browser/ui-smoke.js` | `scripts/suite/ui-smoke.js` | todas las apps, con `sync-suite-crawler.js`; teclatlon mantiene la suya | `npm run test:crawl` (la CI reparte sus rutas en cuatro trabajos, `UI_SMOKE_SHARD=1/4`) | sí |
| Pruebas de actividades | ninguno: `scripts/browser/smoke.js` en routime, `scripts/browser/run-activity-tests.js` en calculia | routime, calculia | `npm run test:activities` | sí en las dos |
| Contraste del texto, `scripts/browser/contrast/` | `scripts/suite/contrast/` | todas las apps, con `sync-whole-files.js` | `npm run test:contrast` | sí |
| Humo de precarga del service worker, `scripts/checks/smoke-sw.js` | `doc/templates/scripts/checks/smoke-sw.js` (aún no se sincroniza) | cada app, bifurcada | `npm run test:sw` | sí |
| Humo de producción, `scripts/checks/smoke-prod.js` y `smoke-prod.yml` | `doc/templates/`, generado por `sync-ci-cd.js` | cada app | tras cada push a `main` y cada 6 horas | no: solo informa |
| Comprobación de la publicación, `scripts/checks/check-deploy.js` | `scripts/suite/check-deploy.js` | todas las apps, con `sync-whole-files.js` | en `smoke-prod.yml` | no: solo informa |

Estado conocido en el momento de escribir esto:

- **El humo del selector de idioma de Sinonimia falla.** Su selector de idioma no
  tiene el cajón de engranaje ni `locale-settings.js`, así que las comprobaciones
  compartidas no le aplican. No está conectado en `package.json` ni en
  `validate.yml`. Arreglarlo implica pasar Sinonimia al cajón compartido, que es una
  decisión de producto, no un cambio de prueba.
- **El humo del service worker se ha bifurcado.** Las siete copias de las apps
  difieren de la plantilla, que tiene 57 líneas y necesita `scripts/dev/serve.js` y
  `scripts/checks/sw-files.js`. En las apps solo existe `serve.js`. Igualarlas es un
  cambio por app, porque cada copia bloquea la CI de su app.

Disparadores:

- Un cambio en un fichero canónico de humo: editarlo en `apptonomia/scripts/suite/`
  (o en `doc/templates/` para los humos de producción y del service worker) y
  después ejecutar su script de sincronización. Nunca editar una copia.
- Un nuevo script de humo en una app: añadir su nombre de script npm a esta tabla y
  al `validate.yml` de la app, o indicar en la tabla por qué se ejecuta a mano.
- Un cambio en el comportamiento de un humo: ejecutar el comando `npm run`
  correspondiente de la app antes de dar el cambio por hecho.

---

## 7. Scripts de housekeeping

La carpeta `scripts/` contiene scripts Node one-off que han
demostrado ser útiles durante el desarrollo. Son Node plano, sin
dependencias:

- `build-head.js` — regeneración idempotente de SEO/OG/Twitter.
  Ejecutar después de cambiar el copy SEO o el JSON-LD
  `ItemList`.
- `build-meta-graph.js` — reconstruye `graphify-out-meta/` desde
  el `graphify-out/` de cada hermano. Lo suele invocar
  `sync-graphify-skill.js update --apply`.
- `rename-doc-lowercase.js` — helper one-off usado por el
  refactor de renombrado en vuelo en algunos hermanos.
  Idempotente.

Ninguno de estos scripts se ejecuta automáticamente en CI. Cada
uno es explícito.

---

## Ver también

- [`spec.md`](spec.md) — definición de producto (no técnica).
- [`i18n.md`](i18n.md) — cómo funciona la UI es/en del portal.
- [`guia-de-cumplimiento.md`](guia-de-cumplimiento.md) — checklist
  de cumplimiento de la suite.
- [`../../CI-CD.md`](../../CI-CD.md) — runbook canónico
  de despliegue para toda la suite.
- [`../../CLAUDE.md`](../../CLAUDE.md) §A — manual operativo.
