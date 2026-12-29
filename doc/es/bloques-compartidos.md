# Bloques compartidos

Un **bloque compartido** es código que usan todas las apps de la suite y que se
define una sola vez, en el metaproyecto, y después se copia en cada app. La copia
es byte a byte, así que un bloque nunca se desvía entre apps. Esta página lista los
bloques, dónde se copia cada uno y cómo cambiarlos o ampliarlos. La regla que lo
sostiene está en [`../../CLAUDE.md`](../../CLAUDE.md) (§ "Shared components: one definition").

> 🌐 **Otro idioma:** [English](../en/shared-blocks.md)

## La regla

- La fuente canónica vive en `apptonomia/scripts/suite/`.
- Nunca edites una copia dentro de una app. El siguiente `--apply` la sobrescribe, y
  el modo `--check` marca la diferencia como fallo.
- Cambia el fichero canónico, ejecuta el script de sincronización con `--apply`, y
  después regenera los tokens de versión y sube la `VERSION` del service worker de
  cada app que haya cambiado (ver abajo).

La puerta `suite-drift` de CI comprueba **todo el código de suite que usa cada
app**, no solo la cabecera: el componente de cabecera y pie, los bloques
compartidos de interacción y logros, los motores de estrellas/logros, el kit de
Playwright/servidor, la página 404 generada, la hoja base cuando la app la adopta
y la copia del auditor de marcado. El crawler se valida por separado con
`npm run test:crawl`. Este auditor
se ejecuta además con `npm run lint:markup` y revisa las páginas HTML para
comprobar los montajes de cabecera y pie. Ejemplo local, desde Apptonomia:

```bash
node scripts/suite/check-drift.js --app ../calculia --project calculia
node scripts/suite/check-drift.js --app doc/templates --project template
```

Las hojas y scripts propios de cada app se conservan; solo se comparan ficheros
enteros y bloques marcados que tienen una fuente canónica.

## Los bloques

| Bloque | Fuente canónica | Se copia en | Script de sincronización |
|---|---|---|---|
| **suite-chrome** (cabecera, pie y filas de instrucción y progreso compartidos) | `scripts/suite/suite-chrome.js` (fichero entero) y `scripts/suite/suite-chrome.css` (bloque marcado) | JS: `assets/js/suite-chrome.js`. CSS: `assets/css/suite-base.css` de la plantilla, que se copia entera al portal y a las siete apps | `scripts/suite/sync-suite-chrome.js` (JS) y `npm run sync:design` (CSS) |
| **suite-skin** (el aspecto de cabecera, pie, cuerpo, instrucción y barra de progreso, en variables; ver [Skin](#skin-el-aspecto-de-cabecera-pie-y-demás-módulos)) | `scripts/suite/suite-skin.css` (bloque marcado) | `assets/css/suite-base.css` de la plantilla, que se copia entera al portal y a las siete apps | `npm run sync:design` |
| **feedback-messages** (el elogio «¡Muy bien!» con 👍 y el ánimo «Casi. ¡Inténtalo otra vez!» con 👀; la explicación o la pista va en la línea de abajo) | `scripts/suite/feedback-messages.js` (bloque marcado) | `assets/js/feedback.js`. Destinos: calculia, memofun, okeymoney, routime, la plantilla. Cada app define `successSound()` y `encourageSound()` fuera del bloque. Teclatlon conserva los suyos (su firma recibe un paneo estéreo) | `scripts/suite/sync-suite-blocks.js` |
| **answer-round** (respuesta correcta e incorrecta, pista) | `scripts/suite/answer-round.js` y `.css` (bloques marcados) | `assets/js/feedback.js` y la hoja compartida. Destinos: calculia, memofun, okeymoney, routime, teclatlon, la plantilla (solo JS) | `scripts/suite/sync-suite-blocks.js` |
| **reward-screen** (estrellas y resumen) | `scripts/suite/reward-screen.js` y `.css` (bloques marcados) | igual que answer-round | `scripts/suite/sync-suite-blocks.js` |
| **celebrate** (pantalla de logros: felicitación, "Ya tienes X · A por las Y", botón "A por más"; se muestra en la propia página, no como capa; sin temporizador ni pantalla final) | `scripts/suite/celebrate.js` y `.css` (bloques marcados) | igual que answer-round; también `assets/css/suite-base.css` de la plantilla de app nueva | `scripts/suite/sync-suite-blocks.js` |
| **screen-body** (el cuerpo de una pantalla: columna a todo el ancho; el hueco lo pone el `.stack` de cada app) | `scripts/suite/screen-body.css` (bloque marcado) | `assets/css/suite-base.css` de la plantilla, que se copia entera al portal y a las siete apps | `npm run sync:design` |
| **páginas de información** (about/ y legal/: una hoja para las dos, con los mismos nombres de clase en todas las apps; `scripts/checks/check-about-css.js` comprueba los nombres) | `doc/templates/about/styles.css` (fichero entero) | `about/styles.css` del portal y de las siete apps | `scripts/suite/sync-whole-files.js` |
| **carousel** (explicación con ← y →: tarjeta, flechas y cableado) | `scripts/suite/carousel.css` (bloque marcado) y `scripts/suite/carousel.js` (archivo entero) | calculia (`assets/css/components.css`, `assets/js/carousel.js`); la plantilla (`assets/css/suite-base.css`, `assets/js/carousel.js`) | `scripts/suite/sync-suite-blocks.js` (CSS) y `scripts/suite/sync-whole-files.js` (JS) |
| **recall-card** (una pregunta, la respuesta oculta hasta pedirla; ← y → o deslizar; `App.utils.recallCard`) | `scripts/suite/recall-card.css` (bloque marcado) y `scripts/suite/recall-card.js` (archivo entero) | solo la plantilla (`assets/css/suite-base.css`, `assets/js/recall-card.js`); las apps hermanas aún no son destino | `scripts/suite/sync-suite-blocks.js` (CSS) y `scripts/suite/sync-whole-files.js` (JS) |
| **stars-engine** (`window.MiralanteStars`) | `scripts/suite/stars-engine.js` (fichero entero) | `assets/js/stars-engine.js` (sinonimia: `assets/js/stars-engine.js`). Destinos: calculia, memofun, routime, sinonimia, teclatlon, la plantilla | `scripts/suite/sync-stars-engine.js` |
| **achievements-engine** (`window.ApptonomiaAchievements`) | `scripts/suite/achievements-engine.js` (fichero entero) | `assets/js/achievements-engine.js`. Destinos: calculia, okeymoney, memofun, routime, teclatlon, la plantilla | `scripts/suite/sync-achievements-engine.js` |
| **shuffle-engine** (`App.shuffle`: el único barajado de la suite, para las preguntas de una ronda, las opciones de una pregunta y el sorteo de una batería; `keepOrder` es la única excepción) | `scripts/suite/shuffle-engine.js` (fichero entero) | `assets/js/shuffle-engine.js` (calculia, que lo carga antes de su motor de test). Destinos: calculia, la plantilla (`assets/js/shuffle-engine.js`); las demás apps aún no son destino | `scripts/suite/sync-whole-files.js` |

Hay dos tipos de copia:

- **Fichero entero** (suite-chrome.js, stars-engine.js, achievements-engine.js, shuffle-engine.js): el
  fichero de la app es el canónico. La sincronización lo crea si falta.
- **Bloque marcado** (answer-round, reward-screen, celebrate, suite-chrome.css): solo
  el texto entre `/* suite:<nombre>:begin` y `/* suite:<nombre>:end */` pertenece al
  bloque. El resto del fichero es de la app. Un bloque que falta se inserta (en JS,
  antes del último `})();` del IIFE; en CSS, al final del fichero).

### Documentos compartidos

| Documento | Fuente canónica | Se copia en | Script de sincronización |
|---|---|---|---|
| **accesibilidad** (accesibilidad y persona usuaria, archivo entero) | `doc/es/accesibilidad.md` y `doc/en/accessibility.md` | la misma ruta de las siete apps y de la plantilla | `scripts/suite/sync-whole-files.js` |
| **spec** (principios generales y mapa de documentos, bloque marcado) | `doc/templates/doc/es/spec.md` y `en/spec.md` | `spec.md` del portal y de las siete apps | `scripts/suite/sync-doc-blocks.js` |
| **design** (diseño común, bloque marcado) | `doc/templates/doc/es/diseno.md` y `en/design.md` | `diseno.md` y `design.md`, los mismos destinos | `scripts/suite/sync-doc-blocks.js` |
| **technical** (reglas técnicas comunes, bloque marcado) | `doc/templates/doc/es/tecnico.md` y `en/technical.md` | `tecnico.md` y `technical.md`, los mismos destinos | `scripts/suite/sync-doc-blocks.js` |

El bloque va entre `<!-- suite:<nombre>:begin -->` y `<!-- suite:<nombre>:end -->`. Lo de fuera es de la app. Se
cambia el original, se ejecuta el script con `--apply` y se registra con `suite-lock.js --lock --only <app>`.

## Skin: el aspecto de cabecera, pie y demás módulos

El aspecto se cambia con variables CSS (`--suite-<módulo>-<propiedad>`), no reescribiendo
reglas. Están todas en un fichero, `scripts/suite/suite-skin.css`. No hay compilación ni
JavaScript: el navegador resuelve las variables, así que funciona igual en una web estática.

### Dónde se cambia

| Quiero cambiar… | Lo cambio en | Llega a |
|---|---|---|
| el aspecto en toda la suite | `apptonomia/scripts/suite/suite-skin.css` | el portal, la plantilla y todas las apps que no digan otra cosa |
| el aspecto en una sola app | `<app>/assets/css/brand.css` | esa app |
| el aspecto en una parte de una app | la misma variable, en el selector de esa parte | esa parte |
| qué elementos hay o en qué orden | `suite-chrome.js` y `suite-chrome.css` | todas, también Ludia y Sinonimia |

El ancho y los márgenes de la página (`--suite-main-max`, `--suite-main-gutter`) se fijan en `:root`,
nunca en una lista de clases (`.suite-main, .suite-chrome-progress…`): el cuerpo, la instrucción, la barra
y la fila de botones leen el mismo valor, y una lista que olvida una la deja descolocada.
`smoke.spec.js` comprueba que la fila de botones y el cuerpo comparten sus bordes.

Gana siempre el nivel más concreto. Quitar la variable de `brand.css` devuelve la app al
aspecto de la suite.

```css
/* teclatlon/assets/css/brand.css: solo este pie cambia */
:root { --suite-footer-bg: #E3EEF6; --suite-footer-align: center; }
[data-theme="dark"] { --suite-footer-bg: #19354D; }
```

Todo color nuevo se da en los tres temas (claro, oscuro y `contrast`) y se mide con
`npm run test:contrast`. Un color hecho con las variables de la app (`var(--accent-soft)`) ya
cambia solo con el tema.

### Publicar un cambio de la suite

Desde `apptonomia/`, después de editar `suite-skin.css`:

```bash
npm run sync:design                                       # copia a la plantilla, al portal y a las apps
node scripts/suite/suite-lock.js --lock --only apptonomia # registra el original, ya revisado
npm run lint:suite
```

En cada app, `node scripts/checks/check-version-bump.js --align` sube la `VERSION` (el hook
pre-commit también lo hace). Se publica primero apptonomia, porque el CI de cada app se compara
con ella.

### Ludia y Sinonimia

Tienen una skin **independiente**: su `brand.css` lleva la marca `suite-skin: independent` y
fija todas las variables. Llevan los mismos ficheros compartidos que las demás, así que pasan
los mismos checks, y un cambio de `suite-skin.css` no altera su aspecto. Para cambiarlas, edita
su `brand.css`. Un cambio de estructura (`suite-chrome.js` o `suite-chrome.css`) sí les llega. La
lista está en `INDEPENDENT`, en `scripts/suite/sync-suite-skin.js`.

### Añadir una variable o un módulo

1. Añade la variable a `suite-skin.css` con el valor que ese elemento **ya tiene hoy**.
2. Haz que la regla compartida la lea: `height: var(--suite-progress-height)`. La barra de
   progreso (`--suite-progress-*`), el cuerpo (`--suite-main-*`) y la instrucción
   (`--suite-instruction-*`) son los ejemplos.
3. Ejecuta `npm run sync:design`: copia la variable y la fija en Ludia y Sinonimia con ese valor.
4. Solo después, dale el valor nuevo y sincroniza otra vez.

Si se cambia el valor antes del paso 3, Ludia y Sinonimia reciben el valor nuevo.

Una variable que usa otra (`var(--accent)`) toma el valor de la página entera. Si una parte
cambia `--accent` para sí misma, tiene que volver a declarar ahí las variables de skin que lo
usan; `.activity` de Okeymoney es el ejemplo.

### Qué se comprueba

- `check-suite-css.js` (`npm run lint` de cada app): `brand.css` solo usa variables que existen, así
  que una errata falla; una skin independiente las fija todas; nadie copia el bloque.
- `sync-suite-skin.js` (`npm run lint:suite`): las apps independientes son las de la lista.
- `npm run test:skin`: las reglas compartidas solo leen variables definidas, y las leen todas.

### Los mismos nombres en páginas, scripts y hojas de estilo

`check-suite-css.js` compara también los nombres de toda la app, en el `npm run lint` de cada app y en
el del portal. Falla cuando una hoja usa una variable que nadie fija, un script busca un id que nadie
crea, un elemento lleva una clase sin estilo que ningún script lee, o una hoja tiene una regla para un
nombre que nadie usa.

Antes de borrar una regla «sin uso», busca el elemento para el que se escribió: una regla y una clase
que fallan a la vez suelen ser un mismo nombre, cambiado solo en un lado. El `app.config.json` de la app
guarda las excepciones: `"checkNames": { "allow": ["nombre"], "data": ["assets/js/data."] }`, con los
nombres que deben quedarse y el principio de las rutas de los scripts que guardan contenido.

### Emojis que cualquier ordenador puede dibujar

`check-emojis.js` se ejecuta en el `npm run lint` de cada app y en el del portal. Falla cuando una página, un
script, una hoja de estilo o un JSON lleva un emoji que Windows 10 no puede dibujar. Windows 10 ya no recibe
emojis nuevos: uno más reciente se ve como un cuadro vacío (🪙, 🪥) y uno compuesto más reciente se parte en
dos dibujos (🧑‍⚕️). En muchas actividades el dibujo es la pista.

Usa un emoji más antiguo con el mismo significado: 👩‍⚕️ para una médica, 🦷 para lavarse los dientes. Si
ninguno dice lo mismo, dibuja la imagen en SVG o cambia la palabra. El control no admite excepciones. No mira
las banderas de países, que Windows dibuja siempre como dos letras.

## Bloques del main

Cada tipo de página tiene su `main` hecho de bloques con nombre, en un orden fijo. Un
bloque es un hijo directo de `<main class="suite-main">` marcado con
`data-suite-block="<nombre>"`. Toda página de un tipo que tiene bloques declara
`data-suite-blocks` en `<body>`, y `suite-markup.js` (`BODY_BLOCKS`) comprueba que tiene
exactamente esos bloques y en ese orden. Sin el atributo, el check falla.

| Tipo (`data-suite-kind`) | Bloques, en orden |
|---|---|
| home | `catalogue` |
| info | `content` |
| error (404) | `message` |
| celebration | `achievement` |

El hub queda fuera hasta definir su estructura. Ya llevan los bloques la plantilla, las
páginas generadas (404 y celebración), y las portadas y las páginas de sobre y legal de
las siete apps de la suite.

El bloque envuelve el contenido de `<main>`. Las clases de maquetado que tenía `<main>`
(`stack`, `modulos`, `modules`, `stack-list`) pasan al bloque, y `<main>` queda solo con
`suite-main`: así el espaciado y el margen de los hijos no cambian.

## Estructura de scripts

Todas las apps de la suite organizan `scripts/` igual, de modo que un script
que vive en una app se encuentra en el mismo sitio en las demás:

| Carpeta | Qué hay dentro |
|---|---|
| `scripts/browser/` | scripts que conducen un navegador real (Playwright/Chromium): el crawler de UI, la puerta de redirecciones del SW, el smoke offline |
| `scripts/build/` | generadores que escriben en la app (head, llms.txt, datos del diccionario) |
| `scripts/checks/` | puertas y auditorías que corren con Node pelado, sin navegador |
| `scripts/content/` | herramientas de autoría de contenido (fichas, pictogramas, traducciones) |
| `scripts/dev/` | servidores locales, hooks de git y limpieza |
| `scripts/one-off/` | scripts de un solo uso, guardados por si acaso |

Los nombres de los scripts npm son el contrato (`npm run lint`,
`npm run test:crawl`, `npm run test:sw`, `npm run test:sw-redirects`,
`npm run test:offline`); la carpeta solo dice qué clase de script es.
`scripts/ingest/` (la pipeline de contenido), `scripts/download/` (cachés) y
`scripts/suite/` (el kit canónico) son de cada app.

El kit canónico vive en `apptonomia/scripts/suite/` y se reparte a las apps
con `scripts/suite/sync-suite-test-kit.js`, `scripts/suite/sync-check-common.js` y
`scripts/suite/sync-suite-crawler.js`. `scripts/suite/check-drift.js` es la puerta
de CI que compara cada copia con su fuente canónica.

## Comandos

Desde `apptonomia/`:

```bash
node scripts/suite/sync-suite-chrome.js            # --check (por defecto): informa de diferencias, no cambia nada
node scripts/suite/sync-suite-chrome.js --apply    # copia las fuentes canónicas donde difieren
```

Los demás scripts de sincronización usan los mismos dos modos. El modo de
comprobación termina con código 1 si alguna copia difiere, así que puede ir en una
puerta de calidad.

Tras `--apply` en una app:

```bash
cd ../calculia                              # cualquier hermana; la plantilla es apptonomia/doc/templates
node scripts/checks/check.js                       # la puerta estructural de la app
```

No hace falta ningún `?v=`: los recursos se sirven con `no-cache`.

## suite-chrome en detalle

El bloque de cabecera y pie es el que más cambia, así que tiene su propio contrato.
El comentario de uso completo está al principio de `scripts/suite/suite-chrome.js`.

- **Montajes.** Cada página monta la cabecera compartida con `data-suite-header` y el
  pie compartido con `data-suite-footer`. Un montaje que ya tiene hijos se salta. El
  contenido propio de la página no forma parte del bloque: va junto al montaje, dentro
  del mismo `<header>` o `<footer>` (el enlace de volver, el título y las estrellas de
  una herramienta; el botón "borrar mi progreso" de teclatlon; los créditos de ARASAAC
  de sinonimia).
- **Cabecera.** Dibuja la marca (`core.chrome.appName`) y el selector de idioma, que es
  el ⚙️ con su cajón de idioma, tema, tamaño de letra y alto contraste. Las páginas cuyo
  propio marcado ya nombra la app usan `data-suite-brand="off"`, de modo que el montaje
  solo dibuja el selector en el bloque de controles que ya tenía la página.
- **Subtítulo.** Una segunda línea bajo la fila del título nombra la **subactividad**
  en pantalla (como "Factorial" dentro de una herramienta). La app llama a
  `App.suiteChrome.setSubtitle(nombre, icono)`, o `setSubtitle('')` en el nivel superior; la
  plantilla crea la línea al hacer falta y la oculta mientras esté vacía, así que una
  página sin subactividad no muestra ninguna. Icono y nombre van en una sola línea; el icono puede ser
  marcado propio de la app y el nombre es siempre texto.
  El nombre nunca va en `main`.
- **Bloque de flujo.** Toda página que no es de inicio declara un `<div data-suite-flow-block></div>`
  vacío entre `<main>` y el pie. La cabecera lo llena con el botón de salida («Salir»),
  siempre el último de la fila, que enlaza un nivel arriba: el "Volver" de la
  actividad o el `data-suite-base` del pie. Los botones de siguiente y de "a por más" de la
  pantalla, y los botones de etapa (empezar a practicar, ejemplos de la vida real, empezar
  otra vez), marcados `data-suite-flow-button` dentro de `<main>`, se mueven a la misma fila,
  antes de la salida. La comprobación (`suite-markup.js`) solo acepta esos botones en el bloque
  de flujo; un botón de la actividad (repetir, borrar, la respuesta) se queda en `<main>`. Conservan sus ids y sus escuchas, y se ocultan con la pantalla de la que
  salieron. La cabecera no dibuja ningún botón de menú, y una página de inicio no tiene bloque
  de flujo (es el propio menú). `suite-markup.js` comprueba el bloque en toda página que no es
  de inicio; `smoke.spec.js` lo comprueba en ejecución. Una página escrita sin el montaje sigue
  teniendo su menú, porque la cabecera crea el bloque encima del pie, pero el check falla hasta
  que el montaje está en el marcado. La pantalla de logros no lleva bloque de flujo: ni la página de celebración (`celebration/`) ni la actividad de celebración (`data-suite-flow="celebration"`) lo declaran, y la cabecera no lo crea para ellas. Su botón «A por más» es un botón normal dentro de `<main>`, no un `data-suite-flow-button`. Mientras se muestra el logro dentro de una actividad, `celebrate.css` oculta la fila de flujo.
- **Botón de nivel anterior.** El «← Chats» de una actividad digital (`backChats`) lleva un nivel arriba, así que es navegación y no un botón de la actividad: márcalo `data-suite-flow-button` dentro de `<main>` y el bloque de flujo lo toma. La comprobación lo rechaza si está en `<main>` sin esa marca.
- **Dónde van los botones.** Los botones de una pantalla se escriben dentro de `<main>`. En el marcado no puede haber ningún `<button>` antes de `<main>` ni después de `</main>`: la cabecera, el pie y el bloque de flujo dibujan sus propios botones desde los scripts compartidos. La comprobación (`suite-markup.js`) rechaza cualquier otro. Una página que lo incumple falla la comprobación, así que su botón se mueve dentro de `<main>` antes de copiar la comprobación a esa app.
- **Enlace para saltar al contenido.** La plantilla lo añade como primer elemento de toda
  página con cabecera compartida y `<main>`. Está oculto hasta que recibe el foco del
  teclado y lleva el foco al contenido sin cambiar la dirección de la página. Una página
  que escribe el suyo (`.skip-link`) lo conserva y no recibe otro. El texto base es
  `core.chrome.skip`, en es y en.
- **Tamaño de los botones.** Todo botón de la suite (`.btn`, incluido el «← Menú» de la fila de
  flujo y los botones de la pantalla marcados `data-suite-flow-button`) tiene la misma geometría
  en todas las apps: alto y ancho mínimos de 48px, padding 12px 24px, borde de 3px y texto de
  18px escalado por la preferencia de tamaño de texto del lector (`--text-scale`). La regla
  está en la plantilla, `suite-base.css`, que se copia entera a cada app; ningún token de app la
  cambia. La app solo pone los colores (`--accent`, `--color-on-accent` en `brand.css`) y sus
  propios estados (hover, foco, deshabilitado) y variantes.
- **Branding de los botones.** Todo botón de la suite es el `.btn` de la app: el `.btn` de la
  plantilla pinta el fondo con `var(--accent)` y el texto con `var(--color-on-accent)`, y la
  hoja de estilos de cada app declara los dos tokens. El botón de menú del bloque de flujo toma
  su aspecto de ahí; el chrome compartido no le da ninguno (ni fondo, ni borde, ni color). El contrato lo comprueba
  `suite-branding.js` en toda página, con `npm run lint:markup`: los tokens de marca, la regla
  `.btn`, la clase `btn` en los botones de flujo y ninguna regla de menú en el bloque compartido.
- **Color.** El botón de menú del bloque de flujo (y el título de una subpágina) se pintan
  con el color de la app: el slot de marca que declara —`--accent`— y la tinta
  sobre ese color —`--color-on-accent`—. Los dos nombres van en inglés, como
  todo el código: un token de la paleta de la app se nombra en inglés, no en
  castellano. Una app que no declare color de marca recibe un botón de contorno
  neutral, nunca el color de otra app. La tinta se declara **en la misma hoja de
  estilo que el color**: hay páginas (la 404) que cargan una hoja y no otra, y
  si el color llega sin su tinta el botón sale con la tinta heredada —negra sobre
  el color oscuro de la app— y no se lee. `scripts/suite/check-drift.js` falla el
  build cuando la app no declara ni el color ni la tinta, o cuando los declara
  en hojas distintas.
- **Un solo color de interfaz.** El color de marca de la app (`--accent`) es el
  único que pinta la interfaz: el botón de menú, los botones (`.btn`,
  `.btn-secondary`), la barra de progreso (`.progress-fill`), los enlaces y el
  anillo de foco. Los colores de módulo (`--mod-*`) no son colores de
  interfaz: marcan la identidad de una sección o de una actividad (el título,
  las cards, los dibujos) y nunca se pintan en un control. Por eso una
  actividad no declara color de botón propio: lo hereda del color de marca, y
  así ninguna página mezcla el azul de otra cosa con el color de su app.
- **Pie.** Es el mismo bloque en todas las páginas de todas las apps: enlaza a `about/`,
  a `legal/` y al contacto. El montaje es un elemento `<footer>` —el único `<footer>` de
  la página— y lleva `data-suite-base` (la ruta relativa a la raíz de la app) y
  `data-suite-contact` (la dirección que se ve como enlace `mailto:`). El contenido propio
  de la página (el enlace de vuelta a la portada, los créditos de ARASAAC, el botón de
  borrar el progreso) va **al lado** del montaje, dentro de un `<div>`: un `<footer>`
  dentro de otro `<footer>` no es HTML válido, y una página con dos `<footer>` enseña
  dos pies distintos. `suite-markup.js` comprueba estas reglas en **todas** las páginas
  de **todas** las apps —también en las de actividad y en las que están exentas del
  shell—, así que un pie que se salga del estándar sale en rojo en la puerta.
- **Textos.** La cabecera necesita una sola cadena, `core.chrome.appName`, en los
  ficheros de idioma de la app. Las etiquetas del pie (`core.chrome.about`,
  `core.chrome.legal`) tienen textos base en es y en, así que una app no necesita
  cadenas para ellas. La app puede redactarlas por su cuenta; su valor gana al base.
  Las etiquetas del pie llevan `data-suite-label`, no `data-i18n`: la pasada de
  traducción de cada app reescribe todo nodo `data-i18n` para el que no tiene clave
  (calculia lo hace), así que las etiquetas las dibuja el bloque y se vuelven a dibujar
  cuando cambian `<html lang>` o `data-lang`.
- **Orden.** `suite-chrome.js` debe ejecutarse antes que `locale-picker.js`. Los dos
  suelen ir diferidos, así que el bloque va primero en el documento: el selector busca
  `#locale-picker` al ejecutarse, y el montaje de cabecera es quien lo dibuja.
- **Momento.** El script pinta en cuanto se ejecuta, lo que debe ocurrir después de los
  montajes que rellena. También vuelve a pintar en `DOMContentLoaded`, así que funciona
  desde `<head>`.
- **Auditoría de marcado.** `scripts/suite/sync-suite-chrome.js` comprueba en cada página HTML
  de la suite que están los dos montajes y los dos scripts (`suite-chrome.js`,
  `locale-picker.js`), y falla si queda la marca antigua `data-pie-app`. Una página que
  no puede llevarlos se lista en `AUDIT_EXEMPT` con su motivo.

- **Nivel superior.** Una subpágina nombra su nivel padre en su bloque de flujo, `data-suite-up="../"`; la cabecera no tiene enlace de volver. El menú es un enlace normal a ese nivel. Nunca vuelve por el historial del navegador: siempre lleva un nivel arriba, aunque la página se abriera en una pestaña nueva. `suite-markup.js`
  comprueba que el destino existe y que lista la actividad.
- **Barra de progreso.** Una actividad tiene **una sola barra de progreso**, la de la
  suite: `#progressBar`. Lleva `data-suite-progress` y se mueve justo debajo de la
  cabecera, antes de `<main>`. Se mueve, no se copia. La fila de la barra sigue a la
  pantalla que está en pantalla: la que dice que tiene barra (`data-suite-bar`). Una
  página con una sola pantalla no necesita la marca: la fila sigue a la pantalla en la
  que estaba la barra (su `<section>`), se oculta y se muestra con ella. Si la barra no está en
  ninguna `<section>` y la página no marca pantallas, la fila sigue a la propia barra y al sitio
  del que salió. Una actividad
  con varias pantallas que necesitan barra las marca, y la barra se muestra con la que
  está en pantalla. Dos barras en una página se verían las dos a la vez, una encima de
  la otra: por eso `suite-markup.js` (marcado) y el smoke (en ejecución) comprueban
  que hay una sola y que es `#progressBar`. En la pantalla de logros la barra de progreso está prohibida: ni la página de celebración ni la actividad de celebración pueden llevarla, y `suite-markup.js` y el smoke lo comprueban. Mientras se muestra el logro, `celebrate.css` oculta también la fila de la barra.

- **Instrucción.** Va en su propio bloque, `<div data-suite-instruction-block>` (con la clase
  `suite-chrome-instruction`), escrito **antes de `<main>`**: cabecera, barra de progreso,
  bloque de instrucción, `main` y pie. Pueden llevarlo las páginas de inicio, de grupo (hub) y
  de actividad; el hub lo lleva siempre. Ninguna instrucción de página va dentro de `main`:
  `suite-markup.js` lo falla. En una actividad, la instrucción de cada pantalla se queda dentro
  de su `<section>`, marcada `data-suite-instruction`: la cabecera la mueve a la fila de
  instrucción cuando esa pantalla se muestra, y se oculta con ella. Un bloque de instrucción en
  una página de información, de error o de celebración está prohibido. teclatlon no usa la
  marca de pantalla: lleva la instrucción de cada pantalla a la cabecera con su propio código
  (`assets/js/core.js`).

## Añadir una app

1. Pide la aprobación del responsable del despliegue. La regla para cambios entre
   proyectos está en [`../../CLAUDE.md`](../../CLAUDE.md) § A.2.2.
2. Añade una línea a la lista de destinos (`TARGETS` o `APPS`, según el script) de la
   sincronización de cada bloque que vaya a tomar la app.
3. Ejecuta la sincronización con `--apply`, después los tokens de versión, y después el
   `scripts/checks/check.js` de la app.
4. Si es una PWA, añade el fichero nuevo a la lista de caché del service worker y sube
   su `VERSION` en el mismo cambio.

## Excepciones conocidas

- **sinonimia** mantiene su propio i18n (no `App.i18n`). Su pie lleva los créditos de
  ARASAAC y los controles offline, junto al montaje del pie.
- **teclatlon `index.html`** conserva el botón "borrar mi progreso" junto al montaje del
  pie, y su montaje de cabecera va dentro de su propia cabecera de herramienta.
- **Páginas de herramienta** (`tools/`): el montaje de cabecera compartida va primero; el
  enlace de volver, el título y el contador de estrellas siguen en el `tool-header` de la
  propia herramienta, que depende de la actividad.
- **`doc/templates/index.html`** es un ejemplo del marcado. Su núcleo de
  i18n es el de la propia app.
- **Stubs**: `apptonomia/project/index.html` (la presentación, con su pie propio) y
  `ludia/refresh.html` y `ludia/legal/index.html` (stubs de redirección) no se auditan.
- **Páginas 404** montan la cabecera y el pie como cualquier página. No cargan
  diccionario: cada texto está en la página una vez por idioma (`data-suite-lang`), y
  `locale-picker.css` muestra el del idioma activo.

## Relacionado

- [`../../scripts/suite/`](../../scripts/suite/) — las fuentes canónicas.
- [`flujo-navegacion.md`](flujo-navegacion.md) — el flujo de navegación que usa la
  pantalla de logros (el objeto `App.navigation` vive en el bloque **celebrate**).
- [`crear-app.md`](crear-app.md) — la receta para una hermana nueva, que ejecuta los
  scripts de sincronización como parte del arranque.
- [`guia-de-cumplimiento.md`](guia-de-cumplimiento.md) — la lista de cumplimiento de la
  suite.

## Título y subtítulo de la cabecera

Los dos siguen una misma plantilla: un icono y después el nombre.

- **Título.** Cada bloque de actividad declara su icono: `<div class="suite-chrome-activity" data-suite-activity data-suite-icon="⚖️">`, con el encabezado dentro. Usa el icono de la tarjeta de la actividad en el menú. Una app de una sola página llama a `App.suiteChrome.setTitle(nombre, icono)`.
- **Subtítulo.** Se declara en el HTML de la página, igual que el título: `<p class="suite-chrome-subtitle" data-suite-subtitle><span class="suite-chrome-subtitle-text">Nombre</span></p>` (con `hidden` en una página que no lo tenga). Icono y nombre van en una sola línea. El texto de la página está en sus cadenas de idioma. Solo se cambia desde JS, con `App.suiteChrome.setSubtitle(nombre, icono)` (o `setSubtitle('')` para ocultarlo), cuando el subtítulo cambia mientras la página está abierta; usa el elemento que la página ya declara, y solo crea uno si la página no tiene ninguno.
- **Comprobaciones.** `suite-markup.js` falla si un bloque de actividad no tiene `data-suite-icon`; el smoke compartido falla si una cabecera dibujada no tiene título, no tiene icono o el subtítulo ocupa dos líneas.
