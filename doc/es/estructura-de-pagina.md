# Estructura de página

> Cada tipo de página tiene su propio encaje de componentes: qué lleva, en qué orden y qué no
> puede llevar. Este documento es la referencia de ese encaje. Las reglas las aplica
> `suite-markup.js`; si el documento y el script no coinciden, manda el script (§7).

> 🌐 **Other language:** [`page-structure.md`](../en/page-structure.md).

Fecha de la verificación: 2026-12-15.

---

## 1. Los seis tipos de página

| Tipo | Para qué sirve | Ejemplo |
|---|---|---|
| `home` | Portada: el menú de la app | `index.html` |
| `hub` | Menú de segundo nivel: agrupa actividades de un tema | `calculia/tools/mental-math/index.html` |
| `activity` | Pantalla de trabajo de un ejercicio | `calculia/tools/clock/index.html` |
| `info` | Página de contenido: acerca de, legal | `teclatlon/about/index.html` |
| `error` | Página 404 | `404.html` |
| `celebration` | Pantalla de logro, el final del recorrido | `celebration/index.html` |

El tipo de página no es el tipo de app ([`tipos-de-app.md`](tipos-de-app.md) §1). Una app de
cualquier tipo tiene páginas de los seis tipos.

## 2. Encaje de componentes por tipo

Leyenda: **✓** obligatorio · **○** opcional · **✗** prohibido · **—** no aplica.

Cada tipo declara su tipo en `<body data-suite-kind="…">`. Las columnas siguen ese orden.

### 2.1 Componentes comunes

| Componente | home | hub | activity | info | error | celebration |
|---|---|---|---|---|---|---|
| Cabecera compartida (`data-suite-header`, con logo, byline y portal) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Pie compartido (`data-suite-footer`, con `data-suite-contact` y `data-suite-base`) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Cuerpo `<main class="suite-main">` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Enlace de salto al cuerpo | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Scripts `suite-chrome.js` y `locale-picker.js` | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Contador de estrellas (`data-suite-stars`, en la cabecera) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Enlace «atrás» en la página | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `data-pie-app` (pie antiguo) | ✗ | ✗ | ✗ | ✗ | ✗ | ✗ |

El enlace de salto lo pone la cabecera compartida cuando hay `<main>`. Una página puede escribir el
suyo propio (○), pero solo uno, y debe apuntar a un `id` de la página.

### 2.2 Componentes propios de cada tipo

| Componente | home | hub | activity | info | error | celebration |
|---|---|---|---|---|---|---|
| Encabezado de portada (`data-suite-heading`, en la cabecera) | ✓ | — | — | — | — | — |
| Franja de detalles (`data-suite-details`: saludo o eslogan) | ✓ | ✗ | ✗ | ✗ | ✗ | ✗ |
| `<main id="content">` | ✓ | ✓ | ✓ | — | ✓ | ✓ |
| Bloques del cuerpo (`data-suite-blocks`) | `catalogue` ✓ | `catalogue` ✓ | ✗ | `content` ✓ | `message` ✓ | `achievement` ✓ |
| Bloque de actividad (`data-suite-activity`: título, en la cabecera) | ○ ¹ | ✓ | ✓ | ✓ | — | — |
| Icono del bloque de actividad (`data-suite-icon`) | — | ✓ | ✓ | ✓ | — | — |
| Bloque de instrucción (`data-suite-instruction-block`, antes de `<main>`) | ○ | ✓ | ○ | ✗ | ✗ | ✗ |
| Barra de progreso (`#progressBar`, `data-suite-progress`) | — | ✗ | ○ ² | — | — | — |
| Barra de flujo (`data-suite-flow-block`, un `<div>` vacío entre `<main>` y el pie) | ✗ ³ | ✓ | ✓ | ✓ | ✓ | ✗ |
| Nivel de arriba (`data-suite-up`, en la barra de flujo) | — | ✓ | ✓ | ✓ | ○ | — |
| Botones de flujo (`data-suite-flow-button`, dentro de `<main>`) | — | — | ○ ⁴ | — | — | ✗ |
| Pantalla de logro (`#app-celebration`) | — | — | ○ ⁵ | — | — | ✓ |
| Pantallas internas (`data-suite-screens` en `<body>`) | ○ ⁶ | ✗ | ✗ | ✗ | ✗ | ✗ |

Notas:

1. En una app de una sola pantalla (§3.1) el bloque de actividad existe en la portada, oculto.
2. Solo en actividades en secuencia. Una actividad de una sola pantalla (`data-suite-flow="single"`)
   o de logro (`data-suite-flow="celebration"`) no lleva barra.
3. Excepción: la portada de una app de una sola pantalla lleva barra de flujo, para el «← Menú»
   de sus pantallas.
4. Solo el botón de navegación (siguiente, más, empezar). Los demás botones de la actividad se
   quedan en `<main>`.
5. Las actividades con `data-suite-flow="celebration"` son, en sí mismas, la pantalla de logro.
6. Solo en las apps de una sola pantalla (`sinonimia`, `teclatlon`, `okeymoney`).

Excepciones de la app: `apptonomia`, `ludia` y `sinonimia` quedan exentas de las filas de
estrellas y de la alineación de la cabecera (no de las de montaje y pie).

---

## 3. Orden de los componentes, tipo a tipo

El orden es el del marcado, de arriba abajo. Un componente que no aparece en la lista de su tipo no
va en esa página.

### 3.1 Portada (`home`)

1. Enlace de salto propio (○).
2. Cabecera: marca, encabezado de portada, franja de detalles, contador de estrellas.
3. `<main id="content" class="suite-main">` con el bloque `catalogue`: las tarjetas de las
   actividades y de los hubs.
4. Barra de flujo, solo en una app de una sola pantalla.
5. Pie compartido.

Una app de una sola pantalla (`sinonimia`, `teclatlon`, `okeymoney`) pone sus actividades como
pantallas dentro de la portada, con `data-suite-screens` en `<body>`. La pantalla `home` es la
visible al cargar. Cada pantalla es un elemento `data-suite-screen="<id>"` dentro de `<main>`, con
`data-suite-parent` hacia la suya; las demás empiezan ocultas. Hay un solo bloque de actividad,
oculto en la portada. Contrato completo: [`app-una-pagina.md`](app-una-pagina.md).

### 3.2 Hub (`hub`)

1. Cabecera: bloque de actividad (título e icono, que nombran el grupo), contador de estrellas.
2. Bloque de instrucción (`data-suite-instruction-block`), antes de `<main>`. Es obligatorio: el hub
   dice qué elegir.
3. `<main id="content" class="suite-main">` con el bloque `catalogue`: el menú de sus actividades.
4. Barra de flujo con `data-suite-up` hacia el nivel de arriba (la portada).
5. Pie compartido.

Un hub no tiene barra de progreso: no es una secuencia. Su instrucción no va dentro de `<main>`.

### 3.3 Actividad (`activity`)

1. Cabecera: bloque de actividad con `h1` o `h2` (el título nombra la actividad, no la app) e
   icono, contador de estrellas.
2. Bloque de instrucción (○), antes de `<main>`. Dentro de una pantalla, la instrucción va en la
   pantalla, marcada con `data-suite-instruction`.
3. `<main id="content" class="suite-main">` con las pantallas de la actividad. No declara
   `data-suite-blocks`: su contenido es el de la actividad.
4. Barra de progreso (○), una sola, con `id="progressBar"`, si es una secuencia.
5. Barra de flujo con `data-suite-up` hacia el hub o la portada que la lista.
6. Pie compartido.

El flujo se declara en `<body data-suite-flow="single|celebration">` cuando la actividad es de una
sola pantalla o es la pantalla de logro. Los botones de navegación se marcan con
`data-suite-flow-button` para que la barra de flujo los mueva.

### 3.4 Información (`info`)

1. Cabecera: bloque de actividad (título e icono de la página), contador de estrellas.
2. `<main class="suite-main">` con el bloque `content`: el texto de la página. No necesita
   `id="content"`.
3. Barra de flujo con `data-suite-up` (por ejemplo `../` hacia la portada).
4. Pie compartido.

Ejemplo: `teclatlon/about/index.html`.

### 3.5 Error (`error`, la 404)

1. Cabecera: contador de estrellas. No lleva bloque de actividad.
2. `<main id="content" class="suite-main">` con el bloque `message`.
3. Barra de flujo (el «← Menú»). Su `data-suite-up` es opcional.
4. Pie compartido.

Ejemplo: `calculia/404.html`.

### 3.6 Logro (`celebration`)

1. Cabecera: contador de estrellas.
2. `<main id="content" class="suite-main">` con el bloque `achievement`: el elemento
   `#app-celebration`. Su botón («A por más») es un botón normal dentro de `<main>`.
3. Pie compartido.

No lleva barra de flujo, ni barra de progreso, ni botones de flujo: es el final del recorrido.

Ejemplo: `calculia/celebration/index.html`.

---

## 4. Reglas que valen para todas las páginas

- Una sola cabecera compartida y un solo pie compartido. El pie declara `data-suite-contact`.
- `data-suite-base` del pie apunta a la raíz de la app (la `404.html` puede usar la raíz del sitio).
- Ningún enlace «atrás»: el nivel de arriba va en `data-suite-up` de la barra de flujo.
- Un título de bloque de actividad nombra la actividad. El título de la portada es el de la app.
- El dibujo de la tarjeta de una actividad en la portada y el de la cabecera de su página son el
  mismo fichero o el mismo svg. El script lo compara entre las dos páginas.

---

## 5. Dónde está cada tipo hoy

Conteo sobre los ficheros HTML de los siete hermanos, a 2026-12-15:

| App | Forma | Portada | Hubs | Actividades | Info | Error | Logro |
|---|---|---|---|---|---|---|---|
| calculia | multi-activity | 1 | 14 | 90 | about, legal | 1 | 1 |
| routime | multi-activity | 1 | — | 65 | about, legal | 1 | 1 |
| ludia | multi-activity | 1 | — | 8 | about, legal | 1 | 1 |
| memofun | deck-driven | 1 | 2 | 1 | about, legal, dev | 1 | 1 |
| okeymoney | shared-state | 1 (pantallas) | — | 11 | about, legal | 1 | 1 |
| sinonimia | single-page | 1 (pantallas) | — | — | about, about-app, legal | 1 | 1 |
| teclatlon | single-purpose | 1 (pantallas) | — | — | about, legal | 1 | 1 |

Calculia tiene una actividad de flujo `single` (`tools/timer`); routime tiene cuatro (`calm`,
`emotions`, `pairs`, `word-search`).

---

## 6. Cómo se comprueba

Cada app ejecuta el mismo script, con su propia CI:

```
npm run lint:markup      # node scripts/checks/suite-markup.js
```

El origen canónico es [`scripts/suite/suite-markup.js`](../../scripts/suite/suite-markup.js), que
`sync-suite-chrome.js` copia a cada app byte a byte. Para revisar una app desde la raíz del
metaproyecto: `node scripts/suite/suite-markup.js ../<app>`.

La prueba de humo en navegador comprueba en ejecución algunas de estas reglas (por ejemplo, la barra
de progreso única), según indican los comentarios del script. No hay un lint único de la suite.

---

## 7. Fuentes y precedencia

1. [`suite-markup.js`](../../scripts/suite/suite-markup.js) manda sobre cualquier descripción, este
   documento incluido.
2. [`app-una-pagina.md`](app-una-pagina.md) define el contrato de las pantallas de una sola página.
3. [`tipos-de-app.md`](tipos-de-app.md) define la estructura de la app y de sus componentes.
4. [`crear-app.md`](crear-app.md) describe el andamiaje de una app nueva.

Si este documento y el script no coinciden, se corrige el documento y se avisa en la revisión.
