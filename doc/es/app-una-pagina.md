# Contrato de app de una sola página

Una **app de una sola página** guarda todo su producto en un único `index.html`. Sus
actividades no son páginas separadas: son **pantallas** de la página de inicio, y la
app pasa de una a otra con su propio script. Es uno de tres tipos (ver
[tipos-de-app.md](tipos-de-app.md)): `single-page` (Sinonimia, diccionario y juego de
palabras), `single-purpose` (Teclatlon, entrenador de mecanografía táctil) o
`shared-state` (Okeymoney, asistente de libro de cuentas). Este contrato cubre esos tres
tipos. Los catálogos de actividades independientes (`multi-activity`: Calculia, Routime,
Ludia) y la app `deck-driven` (Memofun) usan una página por actividad y no siguen este
contrato.

Esta página es el único contrato para toda app de una sola página. La cabecera
compartida (`suite-chrome.js`, [bloques-compartidos.md](bloques-compartidos.md)) ya dibuja
la cabecera, el título de la actividad, la barra de progreso, la instrucción y el botón
«← Menú». El contrato dice cómo la página marca sus pantallas para que la cabecera y los
checks las sigan, y qué nombres de script usa cada app.

> 🌐 **Otro idioma:** [`single-page-app.md`](../en/single-page-app.md).

## 1. Marcado

```html
<body data-suite-kind="home" data-suite-screens data-suite-blocks>
  <div data-suite-header ...></div>
  <div class="suite-chrome-activity" data-suite-activity data-suite-icon="⌨️" id="suiteActivity" hidden>
    <h2>Título de la actividad</h2>
  </div>
  <main id="content">
    <section data-suite-screen="home" id="screenMenu">…el menú…</section>
    <section data-suite-screen="lessons" data-suite-parent="home" id="screenLessons" hidden>…</section>
    <section data-suite-screen="game" data-suite-parent="lessons" id="screenGame" hidden>
      <p class="instruction" data-suite-instruction>…</p>
      <div data-suite-progress class="progress-bar"><div class="progress-fill" id="…"></div></div>
    </section>
  </main>
  <div data-suite-flow-block data-suite-menu-id="btnBackToMenu"></div>
  <footer data-suite-footer data-suite-base="./" data-suite-contact="hello@apptonomia.uk"></footer>
</body>
```

| Marca | Dónde | Regla |
|---|---|---|
| `data-suite-kind="home"` en `<body>` | body | Una app de una sola página es una página de inicio. |
| `data-suite-screens` en `<body>` | body | Declara el contrato. Solo este atributo da a la portada su bloque de flujo. |
| `data-suite-screen="<id>"` | un elemento de la página por pantalla (dentro de `<main>`, o una capa tras el pie, como el asistente de Okeymoney) | Los ids son únicos. `home` es obligatoria y es la pantalla visible al cargar: no lleva `hidden` ni el atributo. |
| `data-suite-parent="<id>"` | toda pantalla salvo `home` | La pantalla a la que va el botón «← Menú» por defecto. Debe nombrar una pantalla existente. |
| `hidden` (atributo o clase) | toda pantalla salvo `home` | Las pantallas empiezan ocultas; la app muestra una cada vez. |
| `data-suite-activity` | un bloque, fuera de `<main>` | Oculto en la pantalla de inicio. La app lo muestra en las demás pantallas, con el icono y el título de la actividad. |
| `data-suite-flow-block` | una fila, entre `<main>` y el pie | Declarada en la portada. La cabecera la llena con «← Menú» en las pantallas que muestran el bloque de actividad. |
| `data-suite-instruction` | la indicación de una pantalla | La mueve la cabecera a la fila de detalles mientras la pantalla está activa (ver bloques-compartidos). |
| `data-suite-progress` | una pantalla con barra de progreso | Opcional. La cabecera muestra la fila solo mientras esa pantalla está activa. |

Una pantalla puede ser un elemento distinto de `<section>`: un asistente dibujado sobre la
portada es un elemento con `data-suite-screen`, `data-suite-parent` y `hidden` (Okeymoney).
La pantalla de inicio puede contener un catálogo de bloques, siempre que sea un único
elemento con `data-suite-screen="home"`.

## 2. Nombres de script

Cada app implementa las mismas dos funciones en su objeto `App`. La cabecera las llama;
los tests también.

| Nombre | Qué hace |
|---|---|
| `App.showScreen(id)` | Muestra la pantalla `id`, oculta las demás, muestra u oculta el bloque de actividad y fija su título e icono, y mueve la instrucción a la fila de detalles. |
| `App.backStep()` | Un nivel hacia arriba. Devuelve `true` cuando se ha movido y `false` cuando la página está en inicio. La cabecera la llama antes de seguir el enlace «← Menú»; `true` cancela el enlace. |

`data-suite-parent` es el paso por defecto de `backStep`. Una app cuyo paso depende del
estado (el juego de Teclatlon vuelve a la lista de la que venía) lo sobrescribe en
`App.backStep`; aun así, debe nombrar un padre en el marcado.

Las apps mantienen su propio código de pantallas. El contrato no comparte el script: lo
compartido son el marcado y los dos nombres de arriba.

## 3. Checks

`scripts/suite/suite-markup.js` (copiado a `scripts/checks/suite-markup.js`) lee el
marcado y falla cuando:

- `<body>` tiene `data-suite-screens` y su tipo no es `home`;
- una pantalla no tiene id, o dos pantallas comparten id;
- no hay pantalla `home`, o `home` está oculta al cargar;
- una pantalla distinta de `home` está visible al cargar, no tiene `data-suite-parent`, o nombra un padre que no es una pantalla;
- no hay exactamente un bloque de actividad, o está visible al cargar;
- la portada no declara bloque de flujo;
- aparece una marca de pantalla en una página sin `data-suite-screens`.

El check es la puerta. Los tests que manejan la app (`tests/smoke.spec.js`, la suite
Playwright propia de la app) siguen comprobando el comportamiento: la pantalla mostrada,
el paso de «← Menú» y la instrucción en la cabecera.

## 4. Excepciones

- **Una app con páginas separadas.** Los `tools/` de Okeymoney son actividades en páginas
  propias (el diseño multipágina de la suite). La portada de Okeymoney sigue siendo una
  app de una sola página; cada página `tools/<slug>/` sigue las reglas de página de
  actividad de [bloques-compartidos.md](bloques-compartidos.md).
- **El nombre de una pantalla.** Una app mantiene sus propios ids de elemento. El valor de
  `data-suite-screen` es el nombre que da el contrato a la pantalla, y no tiene que
  coincidir con el id.
