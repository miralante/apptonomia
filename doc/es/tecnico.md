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
├── assets/css/
│   ├── suite-base.css               ← Base compartida de la suite, la que cargan las apps (sincronizada)
│   ├── brand.css                    ← Colores de acento del portal y sus valores --suite-*
│   └── locale-picker.css            ← Panel de ajustes compartido
├── css/
│   └── styles.css                   ← Tokens y componentes propios del portal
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

Es el motor de la suite: el bloque `scripts/suite/i18n-core.js`, con las constantes del portal encima. Cómo elige el idioma
está en [`i18n.md`](i18n.md).

Al cambiar de idioma, el portal se vuelve a pintar sin recargar (`window.LocalePicker.repaint(fn)`, en
`assets/js/script.js`). Solo guarda esa elección.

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

Está en [`i18n.md`](i18n.md): cómo se elige el idioma, qué archivos hay y cómo se añade otro. En el portal, los textos están en
`assets/js/strings.<idioma>.js` y `npm run test:i18n` comprueba su paridad.

## 5. Despliegue

Está en [`CI-CD.md`](../../CI-CD.md): cómo se publica, las cabeceras y la caché. El portal no tiene
service worker. En su CSP, `style-src` admite `'unsafe-inline'` por los estilos del primer dibujo; los scripts en línea no
están permitidos.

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
| Cajón de ajustes y selector de idioma en la app, `tests/config.spec.js` | `scripts/suite/config.spec.js` | todas las apps, con `sync-suite-test-kit.js` | `npm run test:ui` | sí |
| Cajón de ajustes y selector de idioma, completo | `scripts/suite/settings.spec.js`, `scripts/suite/picker-smoke.js` y la parte de ajustes de `ui-smoke.js` | ninguna: se ejecutan una vez, sobre la app de la plantilla | `node scripts/checks/check-template.js --ui` en apptonomia | sí, en apptonomia |
| Cabecera, pie, 404 y página de celebración, completo | `scripts/suite/page-parts.spec.js` | ninguna: se ejecuta una vez, sobre la app de la plantilla | `node scripts/checks/check-template.js --ui` en apptonomia | sí, en apptonomia |
| Rastreador de UI, `scripts/browser/ui-smoke.js` | `scripts/suite/ui-smoke.js` | todas las apps, con `sync-suite-crawler.js`; teclatlon mantiene la suya | `npm run test:crawl` (la CI reparte sus rutas en cuatro trabajos, `UI_SMOKE_SHARD=1/4`; cada uno recorre dos a la vez, `UI_SMOKE_WORKERS`) | sí |
| Pruebas de actividades | ninguno: `scripts/browser/smoke.js` en routime, `scripts/browser/run-activity-tests.js` en calculia | routime, calculia | `npm run test:activities` | sí en las dos |
| Contraste del texto, `scripts/browser/contrast/` | `scripts/suite/contrast/` | todas las apps, con `sync-whole-files.js` | `npm run test:contrast` | sí |
| Humo de precarga del service worker, `scripts/checks/smoke-sw.js` | `doc/templates/scripts/checks/smoke-sw.js` (aún no se sincroniza) | cada app, bifurcada | `npm run test:sw` | sí |
| Humo de producción, `scripts/checks/smoke-prod.js` y `smoke-prod.yml` | `doc/templates/`, generado por `sync-ci-cd.js` | cada app | tras cada push a `main` y cada 6 horas | no: solo informa |
| Comprobación de la publicación, `scripts/checks/check-deploy.js` | `scripts/suite/check-deploy.js` | todas las apps, con `sync-whole-files.js` | en `smoke-prod.yml` | no: solo informa |

Estado conocido en el momento de escribir esto:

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

### 6.2.1 Lo compartido se prueba una sola vez

Esta es la norma para las partes y las pruebas nuevas, en todas las apps de la suite.

1. **La prueba completa de una parte compartida se ejecuta una vez, en apptonomia**, sobre la app que genera la
   plantilla (`node scripts/checks/check-template.js --ui`, que ejecuta su CI). Es compartida la parte que copia un
   script de sincronización o que genera la plantilla: la cabecera, el pie, el cajón de ajustes, el selector de
   idioma, los premios, los motores.
2. **Una app no repite esa prueba.** Conserva tres cosas:
   - la comprobación de que su copia es la original (`suite-lock.js`, `check-drift.js`), sin navegador;
   - una prueba corta de que la parte funciona allí: se abre, hace su función principal y no da errores;
   - las pruebas de lo que es solo suyo: actividades, contenido, rutas, sus colores y sus ajustes.
3. **Lo que depende de la app se prueba en la app**, aunque la herramienta sea compartida: el contraste (cada app
   tiene sus colores), el rastreador (cada app tiene sus rutas), el service worker (cada app tiene su lista de
   ficheros) y la pantalla estrecha (cada app tiene sus textos).
4. **Una prueba repetida se quita solo cuando su prueba completa pasa en la plantilla.** Antes se rompe la parte a
   propósito: la prueba de la plantilla tiene que fallar.
5. **Un fallo que solo aparece en una app** lleva su prueba en esa app. Si la causa está en la parte compartida, la
   prueba va también a la plantilla.

El cajón de ajustes, el selector de idioma, la cabecera, el pie, el 404 y la página de celebración ya siguen esta
norma. `tests/smoke.spec.js` abre en cada app las páginas que todas tienen y comprueba que las partes están, en su
orden y sin errores; también comprueba lo que declara cada app: sus actividades, sus menús y sus estrellas. El rastreador sigue probando en cada app sus
sonidos, el tamaño de letra que guardó una versión anterior de la app y sus propios datos: cada app tiene su
código para eso.

Antes de añadir una prueba, pregunta qué podría hacerla fallar en una app y no en las demás. Si la respuesta es
«nada», su sitio es la plantilla.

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

## 8. Trabajo con varias sesiones

Las reglas están en `CLAUDE.md` §3.2. Esta sección recoge el detalle práctico.

### 8.1 Worktrees

Créalos fuera de OneDrive, una carpeta por tarea con las apps como hermanas: `D:\worktrees-<tarea>\<app>`. Las comprobaciones comparan cada app con las carpetas vecinas, así que si el cambio toca un original compartido, mantén un worktree de `apptonomia` junto a las apps.

La regla es obligatoria y `scripts/checks/worktree-guard.js` la impone dos veces. El hook pre-commit rechaza un commit en un checkout principal. Un hook PreToolUse de cada agente rechaza allí la edición de un fichero versionado y anota cada edición (hora, agente, sesión, worktree, fichero) en `.git/edit-log.jsonl`; `who` la lista junto al trabajo sin confirmar de cada checkout. Los hooks de agente se configuran una vez por equipo, a partir de los ejemplos de `scripts/suite/agent-hooks/` (`<SUITE_ROOT>` es la carpeta que contiene las apps): Claude Code los lee en su `settings.json` y Codex en `$CODEX_HOME/hooks.json`, donde cada hook nuevo o cambiado hay que aprobarlo con `/hooks`. Solo ven las herramientas de edición: un fichero escrito por un script pasa y se detiene al hacer commit. Pruebas: `npm run test:worktree-guard`.

### 8.2 Puertos de prueba

Cada app tiene su propio puerto por defecto en `playwright.config.js`, así que las pruebas de dos apps nunca coinciden en un servidor: apptonomia 4173, sinonimia 4174, calculia 4175, ludia 4176, okeymoney 4177, routime 4178, memofun 4179, teclatlon 4180. Una app nueva toma el siguiente libre. `PORT` lo cambia (`PORT=4300 npm run test:ui`), y hace falta cuando dos worktrees de la misma app prueban a la vez.

Ninguna app reutiliza un servidor que ya esté en su puerto: si lo encuentra ocupado, la ejecución falla en vez de probar los ficheros de otro worktree.

Además, dos validaciones completas a la vez sobrecargan la máquina y provocan timeouts en los clics.

### 8.3 Turno de publicación

Anuncia tu turno al empezar a validar, no solo al publicar: una validación tarda horas. Publica solo lo que ha pasado la validación sobre el último `origin/main`: si se ha movido, haz rebase y valida otra vez. Cuando cambia un original compartido, el turno incluye todas las apps que reciben la copia, con apptonomia primero.

El turno es además un fichero, `.git/publish-turn.json`, común a todos los worktrees de un repositorio y que nunca se sube. `scripts/checks/publish-turn.js` lo toma, lo muestra y lo libera (`take`, `status`, `release`), y el hook pre-push rechaza un push mientras lo tenga otro worktree. Un turno libre o caducado no bloquea a nadie. Con `--repos`, el titular en cada uno de los demás repositorios es su worktree situado junto al actual (`<carpeta>/<repo>`), y `take` se niega si falta. Solo funciona en este equipo: no llega a otro ordenador, a una sesión en la nube ni a Dependabot, y dos sesiones que comparten un checkout cuentan como una. Su prueba: `npm run test:publish-turn`.

Entre un cambio y `main` hay dos controles. `npm run validate` sella los ficheros que ha aprobado (`.git/suite-validate.json`) y el hook pre-push rechaza otros (`npm run test:validate-stamp`). En GitHub, `scripts/suite/require-ci.js` muestra, activa (`--apply`) y retira (`--remove`) la regla que solo admite en `main` un commit cuyo trabajo `gate` haya pasado, también para administradores; activarla requiere la aprobación del usuario.

### 8.4 Ejecuciones en segundo plano

Una ejecución lanzada por una sesión muere cuando la sesión termina. Antes de ceder o esperar un turno, comprueba que sigue viva y, si no, avisa a las sesiones que esperan.

<!-- suite:technical:begin -->
## C. Técnica común de la suite

Este bloque es el mismo en todas las apps y está bloqueado: se cambia en
`apptonomia/doc/templates/doc/es/tecnico.md` y se replica. Lo que una app hace de otra manera está en el resto
de este documento, con su motivo.

### C.1 La forma

- Cada app es un **sitio estático**: HTML, CSS y JavaScript sin frameworks y sin paso de build. La raíz del
  repositorio es lo que se publica.
- **Cada página es una dirección real.** Se navega con enlaces `<a>`. Las pantallas internas de una app de una
  sola página siguen el contrato de `apptonomia/doc/es/app-una-pagina.md`.
- `about/`, `legal/`, `celebration/` y `404.html` tienen la misma forma en todas. No hay página de ajustes: los
  ajustes y el borrado de datos están en el cajón del engranaje.
- El tipo de la app está en `shape`, dentro de `app.config.json`; `check-shape.js` comprueba lo que exige.

### C.2 El código compartido

- Un componente que usan dos apps se define **una vez** en `apptonomia/scripts/suite/` y se copia. La copia
  nunca se edita a mano: `scripts/checks/suite.lock.json` guarda su registro y el lint falla si cambia.
- Hay dos tipos de copia: el fichero entero y el bloque entre las marcas `suite:<nombre>:begin` y
  `suite:<nombre>:end`. Lo que queda fuera de las marcas es de la app.
- Los scripts son clásicos y cuelgan de `window.App`. El orden de carga es parte del contrato: primero el
  núcleo, luego los textos, luego los datos y al final la lógica.

### C.3 Datos en el dispositivo

- Solo `localStorage`, `sessionStorage` o IndexedDB. Sin servidor, sin cuentas y sin cookies.
- Todas las claves llevan el prefijo propio de la app. El borrado se limita a ese prefijo; nunca se usa
  `localStorage.clear()`, porque borraría datos de otras.
- Qué se guarda y qué no lo decide [`spec.md`](spec.md) §2.4.

### C.4 Qué no se hace

| No | Por qué |
|---|---|
| Dependencias de ejecución. `package.json` solo tiene herramientas de prueba | La app tiene que seguir funcionando sin mantenimiento |
| Recursos de otros dominios: CDN, letras, analítica o API | Privacidad y uso sin conexión |
| Módulos ES (`<script type="module">`) | La app se puede abrir desde `file://` |
| Fundir `about/` o `legal/` dentro de `index.html` | Se probó y se retiró: rompía la navegación |
| Textos de interfaz dentro del HTML o de la lógica | Van en `strings.<idioma>.js` |
| Repetir aquí `i18n.md` o `CI-CD.md` | Dos copias acaban diciendo cosas distintas |

### C.5 Navegadores

Las versiones actuales de Chrome, Edge, Firefox y **Safari, también en iPhone y iPad**. Una función que
Safari no tenga necesita una alternativa que haga lo mismo.

### C.6 Antes de dar un cambio por bueno

`npm run lint` mientras se edita y `npm run validate` antes de integrar. Después se abre en el navegador lo que
se ha tocado.
<!-- suite:technical:end -->

## Ver también

- [`spec.md`](spec.md) — definición de producto (no técnica).
- [`i18n.md`](i18n.md) — cómo funciona la UI es/en del portal.
- [`guia-de-cumplimiento.md`](guia-de-cumplimiento.md) — checklist
  de cumplimiento de la suite.
- [`../../CI-CD.md`](../../CI-CD.md) — runbook canónico
  de despliegue para toda la suite.
- [`../../CLAUDE.md`](../../CLAUDE.md) §A — manual operativo.
