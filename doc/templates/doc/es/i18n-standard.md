# Estándar de i18n de la suite

> 🌐 **Other language:** [English](../en/i18n-standard.md)

Este estándar obliga al **código** multilingüe y a la **documentación** multilingüe de las siete
apps hermanas y del portal. Dice qué es común y no debe variar, y señala dónde vive la parte
concreta de cada app. Cada app, el portal incluido, mantiene su propia guía,
`doc/es/i18n.md`, que sigue el orden de secciones del §12 y añade solo los valores concretos de
la app y sus desviaciones declaradas.

Fuentes de verdad:

- Motor compartido: [`scripts/suite/i18n-core.js`](../../../../scripts/suite/i18n-core.js). Se copia en cada app como `assets/js/i18n.js`. Su bloque `suite:i18n-core` es idéntico en las nueve copias: las siete apps, el portal y la plantilla (ver el Anexo A).
- Comprobador compartido: [`scripts/suite/check-i18n.js`](../../../../scripts/suite/check-i18n.js). Se copia en cada app como `scripts/checks/i18n.js`.
- Bloqueo de ficheros: `scripts/checks/suite.lock.json` y `scripts/suite/suite-lock.js`.

Si este documento y el código no coinciden, manda el código y este documento se corrige. Si la guía de una app y este estándar no coinciden, la guía debe ajustarse o declarar la desviación (§13).

---

## 1. Política de idioma

- **Locales soportados**: `es` y `en`. `es` es la fuente de verdad del contenido. `en` es el idioma de interfaz por defecto y el de reserva.
- **El código está en inglés.** Identificadores, comentarios, claves de diccionario, nombres de fichero (kebab-case en minúsculas) y mensajes de commit van en inglés. Los *valores* de `strings.<locale>.js` son el texto traducible.
- **La interfaz es multilingüe.** Todo texto visible existe en todos los locales soportados y nunca va escrito a mano en `app.js` o `index.html`.
- **El contenido mantiene paridad.** Lecciones, palabras, adivinanzas, historias y demás contenido didáctico existen en todos los locales soportados. Una app puede declarar una excepción de contenido en su guía (por ejemplo, las barajas de memofun se escriben en un solo idioma y se etiquetan con él).
- **Ningún locale se descarga de un CDN.** Todo viaja con la app y funciona sin conexión.

## 2. Resolución del idioma (motor compartido)

El motor resuelve el locale activo en este orden. Gana el primer valor válido:

1. **Resolvers** que la app registra con `addResolver(fn)` (por ejemplo, un router por hash que conoce el idioma de la pantalla actual).
2. **Parámetro de URL** `?lang=<locale>`, si el locale está soportado.
3. **Preferencia guardada** bajo la `STORAGE_KEY` de la app (§3).
4. **Idioma del navegador**: la lista de idiomas del navegador (`navigator.languages`), recorrida en orden. Gana la primera entrada cuyo prefijo de dos letras está soportado; una lista como `fr-FR, es-ES` recibe español (decisión 5).
5. **`DEFAULT_LOCALE`** (`en`).

`setLocale(loc)` guarda la preferencia y, si la URL lleva `?lang=`, pone ahí el idioma elegido: `?lang=` gana a la preferencia, así que uno antiguo desharía la elección. Después recarga la página, salvo que la página haya registrado un repintado con `window.LocalePicker.repaint(fn)`; en ese caso el picker repinta en sitio y no debe recargar, para conservar el estado de la página. El picker compartido (`locale-picker.js`) hace la parte común de todo cambio en sitio: pone `<html lang>`, actualiza el `?lang=` de la barra de direcciones solo si ya está, llama a `App.i18n.apply()`, ejecuta cada `fn(locale)` registrada y cierra el cajón de ajustes. Una página registra su repintado después de `DOMContentLoaded`, porque el picker es diferido. Una página sin texto dinámico registra una función vacía.

**Enlaces con `?lang=`.** Los enlaces internos no llevan `?lang=`. Si la persona llega con un `?lang=` soportado y aún no tiene preferencia guardada, el motor guarda ese idioma, y las páginas siguientes lo mantienen. Una preferencia guardada nunca se sobrescribe: ahí el enlace decide solo la página que abre. `npm run test:picker` comprueba los dos casos en la portada, `about/` y `legal/`.

## 3. Almacenamiento

- La clave de preferencia es **`<app>:locale`** (por ejemplo `calculia:locale`). Es la convención de la suite. Una app que use otra clave debe declararlo (Anexo A).
- Los ajustes de lectura (las filas de accesibilidad del cajón) viven bajo **`<app>:locale:accessibility`**, que es el valor por defecto del selector. Todas las apps lo usan: ninguna fija esa clave ni declara excepción.
- Una app escribe y borra solo sus propias claves. Nunca llama a `localStorage.clear()` y nunca toca datos de otra app.

## 4. API del motor y constantes

| Elemento | Dónde vive | Significado |
|---|---|---|
| `SUPPORTED_LOCALES`, `LOCALE_TAGS`, `NATIVE_NAMES` | cada app, encima del bloque compartido | el catálogo de locales, la etiqueta BCP-47 usada para la voz y los plurales, y los nombres de los idiomas para el selector |
| `STORAGE_KEY`, `DEFAULT_LOCALE`, `TITLE_SUFFIX`, `DICT` | constantes encima del bloque (por app) | identidad de la app y su diccionario |
| `register(dict, locale)` | compartido | añade el diccionario de un locale; el segundo argumento indica qué locale es |
| `t(key, params)` | compartido | busca una clave con puntos; sustituye los marcadores `{nombre}` con `params`; una entrada en plural (`one`, `other`…) se elige con `params.count`; una clave inexistente devuelve la propia clave y avisa en consola una vez |
| `has(key)` | compartido | `true` si la clave tiene valor en el idioma activo o en el por defecto |
| `pick(key)` | compartido | una entrada al azar de una clave de tipo array (para variantes) |
| `addResolver(fn)` | compartido | añade una función a la que se pregunta el locale antes que a `?lang=` (§2) |
| `starsWord(count)` | compartido | el nombre que sigue a un número de estrellas, de `core.starOne` y `core.starOther` |
| `labelOf(loc)` | compartido | el nombre del idioma en ese idioma, para el selector; vacío si el locale no se conoce |
| `apply(root)` | compartido | rellena `data-i18n`, `data-i18n-aria`, `data-i18n-placeholder`, `data-i18n-meta` y `data-i18n-title` |
| `applyTo(target)` | compartido | `apply()` dentro de una parte de la página; recibe un elemento o un selector CSS |
| `locale()`, `setLocale(loc)`, `lang()` | compartido | locale activo; lo guarda; etiqueta BCP-47 del locale activo |
| `data(key)` | compartido | el árbol de datos registrado bajo esa clave en el idioma activo, sin aplanar |

**Cambios en el catálogo.** `SUPPORTED_LOCALES`, `LOCALE_TAGS` y `NATIVE_NAMES` los declara cada app encima del bloque compartido: un idioma nuevo es un cambio en el `i18n.js` de cada app y en sus cadenas. El bloque compartido no cambia. Una app no debe publicar un locale del que no tiene cadenas.

## 5. Ficheros de cadenas

- **Un fichero por idioma y por ámbito.** `strings.es.js` y `strings.en.js` en la raíz, un par por herramienta o actividad (`tools/<slug>/`) y un par por página legal o de ajustes (`legal/`). Cada fichero registra un locale con `App.i18n.register(dict, '<locale>')`.
- **Las claves van en inglés, con puntos y espacios de nombres** (`core.back`, `nivel.c1`).
- **El motor da el texto por defecto de las claves compartidas** (`core.*`, `feedback.*`, `ui.*`, claves de dinero). Un fichero de cadenas solo puede registrar una de ellas para cambiar su texto en esa app o actividad. Repetir el mismo texto en todos los locales es un error, y el comprobador lo rechaza.
- **Se comprueba la paridad.** Todos los locales tienen las mismas claves. Un valor está vacío en todos los locales o en ninguno. Todo marcador `{placeholder}` aparece en todos los locales. La regla no tiene excepción para `core.*`, `feedback.*` ni `ui.*`.
- **Los marcadores** son `{nombre}`. Se pasan como objeto: `App.i18n.t('maximo', { n: 10 })`. No se sustituyen a mano, sin excepciones: el comprobador rechaza un `.replace('{n}', …)` sobre lo que devuelve `t()`, y también un texto con marcadores leído sin sus valores. Un módulo compartido recibe `t` y la clave, no el texto ya leído. Un texto que espera un valor que aún no se conoce se guarda como función: `function (valor) { return t('clave', { n: valor }); }`.
- **Nada de arrays para datos indexados por posición.** `t()` une un array con comas. Usa un objeto con claves de texto (`{ 0: '', 1: 'miles' }`) y léelo con `t('grupo.' + i)`.
- **Dónde vive el texto de una actividad.** Hay tres patrones; cada actividad usa el que encaja:
  1. **Datos por id y texto en los ficheros de cadenas**, cuando casi todo es estructura (coordenadas, colores, importes): `data.js` guarda `{ id: 'casa', … }` y el nombre se lee con `t('dibujo.' + d.id)`.
  2. **Datos por idioma** (`{ es: […], en: […] }`), cuando casi todo es texto o el contenido cambia con el idioma: adivinanzas, refranes, cuentos.
  3. **Datos compartidos**, cuando el valor no depende del idioma: importes en céntimos, numerales romanos.
- **El comprobador** es `scripts/checks/i18n.js` (copia de `check-i18n.js`). Se ejecuta como `npm run test:i18n` y primero en `npm run lint`. Todas las apps lo ejecutan con `--html`, que comprueba también cada página que carga el motor: sus claves `data-i18n*` y las claves literales de los scripts que carga están registradas (una clave que el script consulta con `has()` es opcional), una clave compuesta con un comienzo fijo (`t('nivel' + n)`) tiene algún texto que empieza así, los marcadores que rellena un script son los del texto, algo lee cada atributo `data-i18n-*`, y el título es traducible. Un fichero puede llamar a `register()` varias veces: se comprueban todas las llamadas.

## 6. HTML, arranque previo al pintado y orden de carga

- **El contenido por defecto del HTML está en español** (la fuente de verdad). La página se lee bien antes de que se ejecuten los scripts, y `apply()` lo sobrescribe al arrancar.
- **Atributos.** `data-i18n` pone texto, `data-i18n-aria` pone `aria-label`, `data-i18n-placeholder` pone `placeholder`, `data-i18n-meta` pone el `content` de un elemento meta, y la clave `data-i18n-title` en el elemento raíz `<html>` pone el título del documento seguido de `TITLE_SUFFIX`. El sufijo lleva el nombre de la app, así que el título de una portada dice qué hace la app y no repite el nombre. Una página con un título fijo a propósito lo declara con `data-title-fixed` en `<html>`. Una app que necesite otro atributo `data-i18n-*` lo lee en su propio script.
- **Arranque previo al pintado.** Un script síncrono en `<head>`, `prepaint.js`, fija `<html lang>` antes de cargar cualquier hoja de estilo, para que el primer pintado ya esté en el idioma correcto. Es un fichero externo porque la CSP prohíbe los scripts en línea. Toda app con selector visible lo tiene. Su etiqueta repite en cada página tres constantes del motor, que aún no ha cargado: `data-locales`, `data-default` y `data-storage-key`; el comprobador falla si una página no coincide con `assets/js/i18n.js`. `data-title-<locale>` y `data-description-<locale>` son opcionales y solo para la portada; hoy solo los usa Sinonimia. En las demás páginas sustituirían su propio título antes de cargar el motor.
- **El orden de carga es obligatorio:** motor (`assets/js/i18n.js`), después todos los ficheros de cadenas registrados, después `data.js`, después `app.js`. El motor va también antes que `tts.js`, `feedback.js` y `money.js`, que leen el idioma activo. Usa solo etiquetas `<script>` síncronas. No uses `document.write`, porque sus scripts se ejecutan después del primer render y `t()` devolvería claves.
- **Carga.** Todos los ficheros de locale de un ámbito se cargan de forma síncrona. Cargar solo el locale activo es válido, pero la guía debe decirlo, porque la reserva y el selector necesitan que exista el otro locale.

## 7. Selector de idioma

- El selector es el componente compartido `locale-picker`. Vive como primera fila del cajón de ajustes ⚙️ de la cabecera (`languageInDrawer: true`); la cabecera no tiene botones de idioma. La página no contiene botones de idioma escritos a mano.
- El selector lista los locales de `SUPPORTED_LOCALES`. Cada opción muestra el **nombre del idioma en ese mismo idioma** (Español, English). Se puede añadir una bandera, pero una bandera sola no es una etiqueta, porque una bandera nombra un país y no un idioma.
- La página debe exponer `App.i18n.locale()` y `setLocale()`. Sin ellos el selector cambia su etiqueta y no traduce nada.

## 8. Formatos: números, dinero y hora no se traducen

Traducir un número, un importe o una palabra de hora palabra por palabra produce un valor que se lee mal o es falso. El formato sigue el idioma activo de la app (§2): el elegido por la persona o, si no ha elegido ninguno, el del navegador.

- **Los separadores, los importes y las fechas** los da el navegador con `Intl` y la etiqueta de `App.i18n.lang()`: español `1.234,50`, inglés `1,234.50`. Una app no guarda una tabla de separadores ni necesita un módulo de formatos para esto. Se pasa siempre la etiqueta: sin ella, `Intl` usa el idioma del navegador, que puede no ser el elegido en la app.
- **Lo que `Intl` no da** (números en palabras, frases de hora) lo guarda cada app por idioma, y su guía lo enumera.
- **Escala numérica.** El español usa la escala larga (`1 000 000 000` es "mil millones", `10¹²` es "un billón"); el inglés usa la escala corta (`10⁹` es "one billion"). Traducir "billón" como "billion" da un valor mil veces menor. Las actividades que leen en voz alta usan palabras de grupo propias de cada locale, no una copia traducida de la misma lista.
- **Las expresiones de hora** son una tabla de frases por locale. "y cuarto", "menos cuarto" y "y media" son "quarter past", "quarter to" y "half past" en inglés. No son "and a quarter".
- **El dinero** se guarda en céntimos enteros. La moneda no depende del idioma: una app que añade una moneda la modela como un par `(locale, moneda)` en un mapa aparte.
- **Regla práctica:** antes de traducir cualquier texto con número, fecha, hora o importe, comprueba cómo lo diría un hablante nativo. La plantilla de la frase puede cambiar según el locale.

## 9. El contenido cultural no se traduce literalmente

Las adivinanzas, historias, juegos de palabras, refranes, nombres propios, referencias geográficas y ejemplos que dependen de la expresión o de la cultura se **reescriben** para el idioma de destino, con la misma dificultad y la misma intención didáctica. Una adivinanza traducida palabra por palabra deja de funcionar. El vocabulario cotidiano (objetos, comida, medidas) sí admite traducción directa. Cada app enumera en su guía qué contenido guarda por locale.

## 10. Espacios binarios `es`/`en`

La guía de cada app tiene una tabla de los puntos del código que se bifurcan por idioma, con `fichero:línea` y el cambio que generaliza cada uno. La referencia es una búsqueda como `grep -rn "locale() === 'en'" assets/ tools/`. La tabla se actualiza en el mismo cambio que el código. No se publica un tercer locale mientras quede un espacio binario.

Los puntos comunes a todas las apps no se repiten en cada guía. Son:

- las constantes del motor, `data-locales`, `requiredLocales` y `sw.js`, que cubre la receta (§11);
- la tabla `DEFAULTS` de `suite-chrome.js`, que solo tiene `es` y `en` y da la etiqueta cuando falta una clave;
- `settingsLocale()` de `locale-settings.js`, que solo distingue `en` del resto para elegir los textos del cajón.

## 11. Añadir un idioma (receta)

1. **Constantes.** Añade el código a `SUPPORTED_LOCALES`, su etiqueta BCP-47 a `LOCALE_TAGS` y su nombre a `NATIVE_NAMES`, en el `i18n.js` de cada app, encima del bloque compartido. El bloque compartido no se edita. Añade también el código a `data-locales` en la etiqueta de `prepaint.js` de **todas** las páginas (un reemplazo en todos los `.html`); `npm run test:i18n` señala las que falten. En el mismo `i18n.js`, añade el bloque del idioma al diccionario propio de la app (`core`, `feedback`), si lo tiene.
2. **Formatos.** Añade las frases de hora y las palabras de números del idioma, si la app las usa (§8). Los separadores, los importes y las fechas salen de `Intl`: solo hay que comprobar cómo se ven.
3. **Cadenas.** Crea `strings.<código>.js` para cada ámbito, con las mismas claves que los ficheros existentes. Tradúcelas como lo haría un redactor nativo. Añade su etiqueta `<script>` a cada página, junto a las de los otros idiomas. `npm run test:i18n` debe pasar.
4. **Contenido.** Añade el contenido por locale (arrays de `data.js`, adivinanzas, historias, palabras, lecciones). Escríbelo para el locale; no lo traduzcas literalmente (§9).
5. **Selector y cabecera.** Añade el código a `requiredLocales` en `assets/js/locale-picker-config.js`, si la app lo declara. El selector toma los idiomas y sus nombres del motor. Añade también la tabla del idioma a `DEFAULTS` en el `suite-chrome.js` canónico, y sus textos al `locale-settings.js` canónico, cuyo `settingsLocale()` debe devolver el código nuevo. Sincroniza los dos.
6. **Service worker.** Añade cada fichero de cadenas nuevo a `FILES` de `sw.js` y sube `VERSION`.
7. **Puertas.** Añade el código a las comprobaciones de la app que tengan una lista fija de idiomas (su guía las enumera). `npm run lint` debe pasar.
8. **Comprobación funcional.** Lee en voz alta algunos números, horas e importes en el nuevo idioma, cambia el idioma en todas las páginas y pide a un hablante nativo que revise el contenido.

## 12. Documentación

- **Ficheros.** Cada app tiene `doc/en/i18n.md` y `doc/es/i18n.md`. El portal tiene `doc/en/i18n.md` y `doc/es/i18n.md`. Los ficheros en inglés y en español comparten raíz en la misma carpeta, con el enlace al espejo en la línea 3.
- **Orden de secciones.** Toda guía de app usa estas secciones en este orden. Las secciones 0–10 y la validación son el bloque compartido, idéntico en todas; detrás va "Particularidades del proyecto".
  0. Política de idioma
  1. Piezas del sistema
  2. Resolución del idioma y almacenamiento (la `STORAGE_KEY` de la app y sus resolvers)
  3. Ficheros de cadenas y claves
  4. Atributos HTML y orden de carga
  5. Selector
  6. Números, dinero y hora (solo lo que `Intl` no da)
  7. Contenido cultural (qué contenido es por locale)
  8. Espacios binarios `es`/`en` (la tabla)
  9. Receta: añadir un idioma
  10. Qué no hacer
  - **Validación compartida** (párrafo fijo, abajo; lo comprueba `check-suite-i18n-doc.js`)
- **Particularidades del proyecto.** Recoge solo lo que es cierto en esa app y no en las demás. La prueba: si la frase vale igual para otra app cambiando el nombre, es común y va en este estándar o en el bloque compartido.
  - Lleva: ficheros de textos y de contenido propios, qué se repinta al cambiar de idioma, contenido escrito para cada idioma, puntos binarios de su código, pasos propios de la receta y desviaciones con su motivo.
  - No lleva: la API ni las constantes del motor, el orden de resolución, la clave `<app>:locale`, el pre-pintado, el selector, las claves `core.*`, el estado actual de los idiomas ni la receta general.
  - Cada dato aparece una sola vez: no hay una "guía detallada" detrás. El historial está en git.
- **Describe el motor por referencia, no de memoria.** Una guía dice solo lo que añade la app. Cualquier descripción del comportamiento del motor debe coincidir con el código. La sección 2 de este estándar es la referencia.
- **Validación compartida.** Cada guía de app lleva el mismo párrafo, bajo el encabezado "Validación compartida" (ES) o "Shared validation" (EN). El párrafo canónico está en la plantilla de la suite, `doc/templates/doc/es/i18n.md` (y `doc/templates/doc/en/i18n.md` para EN), que comprueba `check-suite-i18n-doc.js`. Una app puede añadir después un párrafo de adenda.
- **Bloqueo de ficheros.** `scripts/checks/suite.lock.json` registra cada guía revisada, junto con los demás ficheros protegidos de la app. Una guía editada falla la comprobación hasta que se restaura (`suite-lock.js --restore`) o se revisa y se registra (`suite-lock.js --lock --only <app>`).

## 13. Desviaciones

Una app puede desviarse de este estándar solo en su propia guía, en una sección titulada "Desviaciones del estándar de la suite", con el motivo. Una desviación sin motivo es un defecto. El Anexo A lista las desviaciones conocidas hoy.

---

## Anexo A. Estado por app

Verificado contra el código y las guías el 2026-12-26. El bloque del motor compartido es idéntico en las nueve copias, la del portal incluida.

| App | Bloque del motor | Clave de almacenamiento | Defecto | `test:i18n` en `lint` | Guía | Desviaciones conocidas |
|---|---|---|---|---|---|---|
| Apptonomia (portal) | compartido, en `assets/js/i18n.js` (sus constantes van encima del bloque). Pre-pintado en `assets/js/prepaint.js`, en el head, antes de las hojas de estilo y del motor | `apptonomia:locale` | `en` | sí (`test:i18n`, con `--html`) | `doc/*/i18n.md` | el pre-pintado va en el head, como en todas las apps de la suite, así que la primera pintura ya está traducida. Las páginas de equipo, de proyecto y de desarrollo usan el mismo motor (ver decisión 4). No tiene `data.js` ni `app.js` (declarado) |
| Calculia | compartido | `calculia:locale` | `en` | sí | `doc/*/i18n.md` | los módulos de números y fracciones se bifurcan por locale en el código, porque su texto hablado se genera (declarado). Discrepancias antiguas: Anexo B |
| Ludia | compartido | `ludia:locale` | `en` | sí | `doc/*/i18n.md` | ninguna |
| Memofun | compartido | `memofun:locale` | `en` | sí | `doc/*/i18n.md` | el contenido de las barajas queda fuera de la regla de paridad (declarado) |
| Okeymoney | compartido | `okeymoney:locale` | `en` | sí | `doc/*/i18n.md` | la moneda es solo el euro (declarado) |
| Routime | compartido | `routime:locale` | `en` | sí | `doc/*/i18n.md` | `tools/vocabulary/` tiene sus 440 palabras solo en español; falta escribir el inglés (declarado) |
| Sinonimia | compartido | `sinonimia:locale` (el idioma) y `sinonimia:locale:accessibility` (los ajustes de lectura). Las claves antiguas `sinonimia-idioma`, `sinonimia-idioma:accessibility` y `sinonimia:accessibility` se migran una vez (ver Anexo A) | `en` | sí | `doc/*/i18n.md` | `about/` y `legal/` usan bloques `data-lang-block` en lugar de ficheros de cadenas; el título y la descripción de la portada están también en su etiqueta `prepaint.js` (declaradas las dos). Tiene su propio manual para añadir idiomas, en `doc/*/` |
| Teclatlon | compartido | `teclatlon:locale` | `en` | sí | `doc/*/i18n.md` | `data.js` guarda listas por locale (declarado). `assets/js/gate.js` es el control del dispositivo, no el idioma |

**Las claves de Sinonimia siguen la norma.** Guarda el idioma en `sinonimia:locale` y los ajustes de lectura en `sinonimia:locale:accessibility`, en `assets/js/i18n.js`, `assets/js/locale-picker-config.js`, `assets/js/app.js`, `about/about.js` y la etiqueta `prepaint.js` de cada página. Las claves anteriores, `sinonimia-idioma`, `sinonimia-idioma:accessibility` y `sinonimia:accessibility`, se copian una vez a las nuevas y luego se borran: `assets/js/i18n.js` y `assets/js/locale-picker-config.js` ejecutan esa migración, y `about/about.js` lee la clave antigua como respaldo porque carga antes que ellos. El prefijo de reinicio sigue siendo `sinonimia`, que cubre las claves nuevas y las de progreso (`sinonimia-…`).

## Anexo B. Discrepancias entre las guías y el código

Detectadas al escribir este estándar y corregidas en cada guía el 2026-12-17. Se conservan como registro:

- **Calculia**, §0 decía que solo se carga el locale activo. Se cargan los dos (§1.6). Corregido.
- **Calculia**, §1.1 decía que `t()` devuelve la clave cuando falta. El motor devolvía `""` y avisaba en consola. Corregido.
- **Motor (cambio posterior)**, la regla de arriba se invirtió a propósito: una clave inexistente devuelve la propia clave, avisa una vez por clave e idioma, y una etiqueta vacía ya no llega al lector. El código que escribía `t(clave) || valor` ahora comprueba `has(clave)`. suite-chrome y feedback ya comprobaban la clave.
- **Calculia**, §1.3 decía que no hay interpolación. El `t(key, params)` del motor rellena `{nombre}`. Corregido.
- **Calculia**, §1.1 daba el orden de resolución sin resolvers ni `?lang=`. Corregido según §2 de este estándar.
- **Calculia**, §1.1 y la receta usaban `SOPORTADOS`, `POR_DEFECTO` y `datos()`. Los nombres del motor son `SUPPORTED`, `DEFAULT_LOCALE` y `data()`. Corregido.
- **Calculia**, la receta ponía el catálogo en `assets/js/i18n.js`. Va en el motor canónico (§11). Corregido.
- **Calculia**, §1.7 describía dos botones fijos de selector. El selector es la fila del cajón compartido. Corregido.
- **Apptonomia (portal)**, la guía decía que el defecto era `es` y que la elección no se guardaba. Corregido según el comportamiento de §2.

## Decisiones

1. **Dónde vive el catálogo.** Resuelto: `SUPPORTED_LOCALES`, `LOCALE_TAGS` y `NATIVE_NAMES` los declara cada app encima del bloque compartido del motor. Añadir un idioma toca las constantes de cada app, no el bloque compartido.
2. **Defecto del portal.** Resuelto: el portal se comporta como el resto de la suite. Defecto `en`, la elección se guarda en `apptonomia:locale` y se detecta el idioma del navegador. Sin excepción declarada.
3. **Claves de Sinonimia.** Cerrado: el idioma se guarda en `sinonimia:locale` y los ajustes de lectura en `sinonimia:locale:accessibility`, con migraciones únicas desde `sinonimia-idioma`, `sinonimia-idioma:accessibility` y `sinonimia:accessibility` (Anexo A). Las guías solo nombran las claves antiguas en la frase de esa migración.
4. **Motor del portal.** Resuelto: el portal usa el motor compartido (`assets/js/i18n.js`, el bloque canónico más sus constantes). Desaparecen su `App.i18n` propio y `assets/js/bootstrap.js`; el `locale()` del motor resuelve el idioma. Las páginas de equipo y de proyecto también usan el motor: la de equipo registra sus claves `team.*` y la de proyecto anida sus textos para `register`.
5. **Lista de idiomas del navegador.** Resuelto: toda copia de la detección recorre la lista entera `navigator.languages` en su orden, y gana el primer prefijo soportado. Lo cumplen el bloque del motor, el selector compartido, el portal, las páginas de equipo y de proyecto, y la detección propia de Ludia y de Teclatlon. Una lista `fr-FR, es-ES` recibe español.
