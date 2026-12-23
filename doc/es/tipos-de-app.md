# Tipos de app y sus componentes

> Este documento dice qué componentes lleva cada tipo de app de la suite y dónde se
> declara cada uno. Es la referencia para añadir funcionalidad sin copiar código. La
> definición de los cinco tipos está en [`crear-app.md` §2.1](crear-app.md#21-forma);
> aquí se recoge lo que cada tipo exige y lo que comparte.

> 🌐 **Other language:** [`app-types.md`](../en/app-types.md).

Fecha de la verificación: 2026-12-15. Cada afirmación de las tablas se comprobó contra
los ficheros de los siete hermanos. Si el código cambia, la fuente manda: ver §6.

---

## 1. Qué declara cada app

Cada hermano declara su tipo en `app.config.json`, en la clave `shape`:

| App | `shape` |
|---|---|
| `calculia/` | `multi-activity` |
| `routime/` | `multi-activity` |
| `ludia/` | `multi-activity` |
| `memofun/` | `deck-driven` |
| `okeymoney/` | `shared-state` |
| `sinonimia/` | `single-page` |
| `teclatlon/` | `single-purpose` |

`apptonomia/` no declara `shape`: es el metaproyecto y no envía un producto.

---

## 2. Qué exige cada tipo

`scripts/checks/check-shape.js` (en cada app, dentro de `npm run lint`) falla si el tipo
falta, no es uno de los cinco, o si no existe lo mínimo de su forma:

| Tipo | Lo mínimo que exige el check | Carpeta de contenido |
|---|---|---|
| `multi-activity` | al menos una actividad: `tools/<slug>/index.html` | `tools/`, una carpeta por actividad |
| `deck-driven` | `decks/manifest.json` y la pantalla de estudio `tools/study/index.html` | `decks/`: una baraja JSON por fichero, sin código |
| `shared-state` | `index.html` | un libro de estado compartido (`data.js` y `localStorage`) |
| `single-purpose` | `index.html` | modos de práctica declarados en `data.js` |
| `single-page` | `index.html` | un diccionario de datos (`assets/js/data.*.js`) y una experiencia de búsqueda |

El check solo comprueba lo mínimo. Lo que sigue (componentes compartidos, contratos de
página y de pruebas) está en las secciones 3 y 4.

---

## 3. Componentes por tipo

Leyenda: **✓** lo lleva; **—** no aplica o no lo lleva; **◐** lo lleva con una
excepción, explicada abajo.

| Componente | Fuente | multi-activity | deck-driven | shared-state | single-purpose | single-page |
|---|---|:-:|:-:|:-:|:-:|:-:|
| Cabecera y pie compartidos (`suite-chrome`) | `scripts/suite/sync-suite-chrome.js` | ✓ | ✓ | ✓ | ✓ | ✓ |
| i18n de la interfaz (`i18n.js`, `strings.es.js`, `strings.en.js`) | `sync-suite-blocks.js` | ✓ | ✓ | ✓ | ✓ | ✓ |
| Página de celebración (`celebration/`) | plantilla | ✓ | ✓ | ✓ | ✓ | ✓ |
| Página 404 (`404.html`) | plantilla | ✓ | ✓ | ✓ | ✓ | ✓ |
| Respuesta y pista (`feedback.js`, `answer-round`) | `sync-suite-blocks.js` | ◐ | ✓ | ✓ | ✓ | ◐ |
| Motor de logros (`achievements-engine.js`) | `sync-achievements-engine.js` | ◐ | ✓ | ✓ | ✓ | — |
| Motor de estrellas (`stars-engine.js`) | `sync-stars-engine.js` | ◐ | ✓ | ✓ | ✓ | ✓ |
| Pantalla de cuerpo y menú (`screen-body`, `screen-menu`, `reward-screen`) | `sync-suite-blocks.js` | ◐ | ✓ | ✓ | ✓ | — |
| Carrusel de explicación (`carousel.js`) | `sync-whole-files.js` | ◐ | — | — | — | — |
| Barajado de preguntas (`shuffle-engine.js`) | `sync-whole-files.js` | ◐ | — | — | — | — |
| Tarjeta de recuerdo (`recall-card.js`) | `sync-whole-files.js` | — | ✓ | — | — | — |
| Actividades en `tools/<slug>/` | forma | ✓ | ◐ | ◐ | — | — |
| Baraja JSON en `decks/` | forma | — | ✓ | — | — | — |
| Contrato de página única (`data-suite-screens`) | `doc/en/single-page-app.md` | — | — | ✓ | ✓ | ✓ |
| Check de forma (`check-shape.js`) | `sync-whole-files.js` | ✓ | ✓ | ✓ | ✓ | ✓ |
| Prueba de contrato de forma (`shape-smoke.spec.js`) | `sync-suite-test-kit.js` | ✓ | ✓ | ✓ | ✓ | ✓ |

Las excepciones (◐ y —) son de la app, no del tipo; cada una tiene su motivo:

- **Respuesta y pista, en `single-page` y `multi-activity`.** `sinonimia` tiene
  `assets/js/feedback.js` y lo carga, pero el sync le envía solo `buttons` y `celebrate`: ningún
  script de la app llama a las rondas de respuesta. `ludia` no es destino de `feedback.js`.
- **Motor de logros, en `multi-activity`.** `calculia` y `routime` lo llevan; `ludia`
  no está en la lista de destinos.
- **Motor de estrellas en `single-page`.** `sinonimia` lo lleva; `ludia` no es destino.
- **Pantalla de cuerpo y menú, en `multi-activity`.** `calculia` y `routime` lo llevan;
  `ludia` no es destino.
- **Actividades en `deck-driven` y `shared-state`.** `memofun` tiene `tools/study/` y
  `tools/autoevaluacion/`; `okeymoney` tiene ocho actividades en `tools/` (sección
  «Aprender»). Un tipo es el mínimo: una app puede añadir actividades si lo documenta.
- **Carrusel, barajado y tarjeta de recuerdo.** Cada uno tiene una única app destino
  (`calculia`, `calculia`, `memofun`). No son de la forma sino de un uso concreto.

**Regla:** la lista de destinos de cada script de `scripts/suite/` es la fuente de
verdad sobre qué copia recibe cada app. Esta tabla debe coincidir con ella.

---

## 4. Contratos de página y de pruebas

### 4.1 Páginas

Estructura completa de cada página (tipos, orden de los componentes, anatomía de una
actividad, inventario por app): [`estructura-de-pagina.md`](estructura-de-pagina.md).

Toda página lleva `data-suite-kind` en `<body>`. `suite-markup.js` comprueba que los
bloques del `<main>` coincidan con `BODY_BLOCKS`:

| Tipo de página | Bloques, en orden |
|---|---|
| `home` | `catalogue` |
| `hub` | `catalogue` |
| `info` | `content` |
| `error` (404) | `message` |
| `celebration` | `achievement` |

Estos tipos de página son distintos de los cinco tipos de app. Una app de cualquier tipo
puede tener páginas `home`, `info`, `error` y `celebration`.

- **`multi-activity`, `deck-driven`:** una página por actividad o por modo; la portada
  es una `home` con bloque `catalogue`.
- **`shared-state`, `single-purpose`, `single-page`:** la portada es una página con
  pantallas internas. El contrato está en [`doc/en/single-page-app.md`](../en/single-page-app.md).
  Se activa con `data-suite-screens` en `<body>`; `suite-markup.js` lo comprueba cuando
  esa marca aparece.

### 4.2 Pruebas

`tests/shape-smoke.spec.js` se copia a todas las apps. Hoy solo define un contrato de
navegador para `deck-driven`, que recorre inicio, curso, asignatura, tema y baraja. Los demás
tipos se comprueban con la prueba común y con `check-shape.js`.

---

## 5. Cómo añadir funcionalidad sin duplicar código

1. **Mira la tabla de la §3 antes de escribir.** Si el componente ya existe para tu tipo,
   úsalo. No copies su código a una hoja o un script de la app.
2. **Si lo necesita otro tipo, no lo copies: súbelo al canónico.** El canónico vive en
   `apptonomia/scripts/suite/` (o en `doc/templates/` para lo que va en una app nueva).
   Añade la app destino a su lista de `sync-*.js` y ejecuta el sync.
3. **Si necesitas un componente que no existe**, decide primero si es de la forma (un
   tipo lo exige) o de un uso concreto (una app). Solo lo primero va a la tabla. Lo
   segundo se queda en su app, documentado.
4. **Cambiar el tipo de una app** es una decisión de producto. Cambia `shape` en
   `app.config.json`, pasa `check-shape.js`, mueve los ficheros que la nueva forma exige
   y actualiza la fila de esa app en §1 y la columna en §3.
5. **Cualquier cambio en un fichero canónico** exige subir `VERSION` en el `sw.js` de cada
   app que lo copie (`CLAUDE.md` §B.1).

---

## 6. Fuentes y precedencia

Si dos fuentes no coinciden, manda la de arriba:

1. `scripts/checks/check-shape.js` y los scripts `scripts/suite/sync-*.js`: son el código
   que se ejecuta.
2. `app.config.json` de cada app: su `shape`.
3. Este documento: la matriz y su explicación.

Cuando el código y la tabla no coincidan, corrige la tabla. Cuando no coincida la tabla
con el código, corrige el código y después la tabla.

---

## 7. Estado de las discrepancias

**Resueltas el 2026-12-15:**

- `doc/en/single-page-app.md` ya no llama «single-page» a Teclatlon ni a Okeymoney: el
  contrato cubre los tres tipos de una sola página. Se ha creado su espejo en español,
  [`app-una-pagina.md`](app-una-pagina.md).
- La descripción de Okeymoney ya no dice «de propósito único» en `doc/en/spec.md` ni en
  `doc/es/spec.md`. Su tipo es `shared-state`.
- `sinonimia/assets/js/feedback.js` no es un fichero huérfano: lo carga su `index.html`. Su copia
  parcial es intencional, porque Sinonimia no usa rondas de respuesta (ver §3).
- El motor i18n de Teclatlon, Sinonimia y Ludia usa ya el bloque canónico `i18n-core`, con
  sus constantes y cadenas propias por encima del bloque. `sync-suite-blocks.js` lo
  mantiene en las tres apps.

**Pendientes de decisión (sin cambios de código):**

- **Ludia no usa los motores compartidos.** Tiene su propio logro por reto en código
  propio (`ludia/doc/es/spec.md`). Decidir si migra a `achievements-engine`, `stars-engine`
  y `feedback.js`. Hasta entonces, la matriz lo marca con —.
