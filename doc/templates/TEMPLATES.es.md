# Plantilla de app nueva

Esta carpeta es el **andamiaje canónico** de toda app nueva de la
suite Miralante. Es un único árbol: lo que ves aquí es lo que recibe
el repositorio nuevo, salvo este archivo y su versión en inglés.

> 🌐 **Otro idioma:** [English](TEMPLATES.md)

---

## Cómo se usa

No la copies a mano. Desde el metaproyecto:

```bash
cd apptonomia
node scripts/dev/new-app.js --slug mi-app --es "Mi App" --en "My App"
```

[`scripts/dev/new-app.js`](../../scripts/dev/new-app.js) copia esta carpeta a
`../mi-app`, rellena todos los marcadores (lee y escribe en UTF-8, así
que tildes y emojis llegan intactos), resuelve las secciones opcionales
`{{#FLAG}}…{{/FLAG}}` y se detiene —borrando lo que había escrito— si
algún marcador queda sin valor. No ejecuta git, no hace push ni
despliega. Después sigue [`../es/crear-app.md`](../es/crear-app.md) §3.

| Opción | Por defecto | Marcador(es) |
|---|---|---|
| `--slug` (obligatoria) | — | `SLUG`, `REPO` |
| `--es` (obligatoria) | — | `DISPLAY_ES` |
| `--en` | el valor de `--es` | `DISPLAY_EN`, `DISPLAY`, `DISPLAY_NAME` |
| `--domain` | `<slug>.apptonomia.uk` | `DOMAIN` |
| `--email` | `hello@apptonomia.uk` | `SUPPORT_EMAIL` |
| `--shape` | `single-purpose` | `SHAPE` |
| `--branch` | `main` | `PRODUCTION_BRANCH`, `DEFAULT_BRANCH` |
| `--with A,B` | ninguna | conserva las secciones `{{#A}}…{{/A}}` (`HAS_CONTENT_CC_BY_SA`, `HAS_THIRD_PARTY_IMAGES`) |
| `--set CLAVE=valor` | — | cualquier marcador; el resto de los de CI-CD.md / SECURITY.md tienen valores neutros en `new-app.js` |

**La plantilla está probada.** `node scripts/checks/check-template.js --ui`
genera una app desechable y ejecuta su `check.js`, `smoke-sw.js`,
`suite-markup.js`, `check-secrets.js`, `check-emojis.js`, el smoke compartido de
Playwright y la prueba completa del cajón de ajustes y el selector de idioma. La CI
del metaproyecto lo ejecuta en cada push: un cambio aquí que rompa una
app nueva rompe la build.

---

## Qué contiene

```
doc/templates/
├── TEMPLATES.md / .es.md      ← este archivo (no se copia)
├── index.html                 ← inicio: montajes de cabecera/pie, contador de estrellas
├── 404.html                   ← enlaces absolutos desde la raíz (se sirve en la URL pedida)
├── about/ legal/             ← las páginas que enlaza el pie compartido
│                                 (ajustes y borrado de datos: cajón del ⚙️, §B.5)
├── activity/                  ← página de actividad de ejemplo: pregunta, respuestas, pista y recompensa (activity/app.js, data.js)
├── hub/                       ← página de grupo de ejemplo: un menú de actividades, con instrucción y sin barra de progreso
├── strings.es.js / .en.js     ← textos; es es la fuente de verdad
├── assets/js/
│   ├── i18n.js                ← núcleo App.i18n (de la app)
│   ├── app.js                 ← lógica del inicio (de la app)
│   ├── sw-register.js         ← registra sw.js desde cualquier profundidad
│   ├── locale-picker*.js      ← cajón de idioma y ajustes (mismo archivo que los hermanos)
│   ├── suite-chrome.js        ← sincronizado: cabecera y pie compartidos
│   ├── stars-engine.js        ← sincronizado: objetivos de estrellas
│   ├── achievements-engine.js ← sincronizado: logros
│   └── feedback.js            ← bloques sincronizados (ronda, recompensa, celebración) + ganchos de la app
├── assets/
│   ├── css/suite-base.css     ← sincronizado: tokens de diseño (la copia canónica vive aquí)
│   ├── css/brand.css          ← el color de la app (--accent, --color-on-accent)
│   ├── css/components.css     ← sincronizado: los componentes compartidos (menú de pantalla, estilos de la pantalla de cierre)
│   ├── css/styles.css         ← reglas propias (la cabecera y el pie compartidos están en suite-base.css)
│   ├── css/locale-picker.css
│   ├── fonts/                 ← Atkinson Hyperlegible, Nunito (OFL)
│   └── img/logo.svg         ← logo / icono PWA provisional
├── sw.js / manifest.json      ← PWA: network-first, caché como respaldo offline
├── _headers / wrangler.toml / .assetsignore   ← Cloudflare
├── package.json               ← solo comandos, sin dependencias
│                                 (lint, lint:markup, serve, test:sw, test:ui)
├── playwright.config.js / tests/   ← esqueleto compartido de smoke Playwright
├── scripts/
│   ├── check.js               ← estructura, i18n, sw.js ↔ disco, marcadores
│   ├── smoke-sw.js            ← cada entrada del precache carga; comportamiento del 404
│   ├── check-version-bump.js  ← control de subida de VERSION
│   ├── sw-files.js            ← el único lector de sw.js, compartido por los tres anteriores
│   ├── serve.js               ← servidor local que se comporta como Cloudflare
│   ├── check-secrets.js
│   ├── check-emojis.js        ← Windows 10 puede dibujar todos los emojis
│   └── checks/suite-markup.js ← sincronizado: auditoría de cabecera/pie
├── .github/                   ← workflow de CI y plantillas de issues
└── CLAUDE.md, README*, CONTRIBUTING*, CODE_OF_CONDUCT*, SECURITY*,
    CI-CD.md, LICENSE, THIRD_PARTY_LICENSES.md, doc/
```

Los **archivos sincronizados** son copias de `apptonomia/scripts/suite/`.
No los edites aquí: edita la fuente canónica y ejecuta su script de
sincronización; con `--only apptonomia/doc/templates` llega a esta
carpeta sin tocar los repos hermanos.

**Las puertas del contrato de test.** La plantilla nace con
`npm run lint`, `npm run lint:markup`, `npm run test:ui` (el smoke
compartido de Playwright en `tests/smoke.spec.js`) y `npm run test:sw`, más `npm run serve` (el
servidor canónico, de uso manual). La plantilla **no** trae crawler
(`scripts/browser/ui-smoke.js`), así que **no** declara `test:crawl`: una puerta
que apunta a un fichero inexistente es peor que no tenerla. Si la app
adopta el crawler canónico, la puerta es `node scripts/browser/ui-smoke.js`.
Playwright no es una dependencia del proyecto: no va en
`devDependencies`; en local viene de la instalación de la máquina y en
CI se instala al vuelo.

---

## Convenciones

- **Código técnico en inglés**; interfaz y documentación bilingües (es/en).
- **Toda clave de localStorage empieza por `<slug>:`**, para que
  el cajón del ⚙️ borre los datos de la app sin `localStorage.clear()`.
- **El aspecto de cabecera, pie y barra de progreso** se hereda de la suite. Para
  variarlo solo en esta app, declara la variable `--suite-*` en `assets/css/brand.css`
  (la lista está en el bloque `suite-skin` de `suite-base.css`).
- **El color de la app vive en `assets/css/brand.css`**: `--accent` es el
  color de la app y `--color-on-accent` el texto sobre ese color. Es el único
  color de la interfaz: pinta el botón «← Menú», el «Volver», el título de una
  subpágina, los botones, la barra de progreso, los enlaces y el anillo de
  foco. Los colores de módulo (`--mod-*`) solo marcan la identidad de una
  sección o de una actividad (el título, las cards, los dibujos): nunca
  pintan un control. La cabecera
  compartida pinta con ese par sus botones sólidos (el «← Menú», el «Volver»
  y el título de una subpágina), así que una app que no los declara enseña una
  cabecera de un color que no es el suyo. Los dos van **en la misma hoja**,
  y los dos se adaptan al tema (en oscuro el acento se aclara y la tinta se
  oscurece): hay páginas —la 404— que cargan una hoja y no otra. La puerta
  `check-drift.js` de CI comprueba estos tokens y todos los componentes canónicos
  que usa la app: cabecera y pie, bloques y motores compartidos, kit de pruebas,
  404 generado y auditor de marcado.
- **Sin dependencias de terceros en ejecución** — ni CDN, ni analítica, ni IA remota.
- **Sin paso de build** — HTML/CSS/JS servidos como assets estáticos de Cloudflare.
- **Sin marcadores en archivos commiteados** — `check.js` falla si queda alguno.

---

## Ver también

- [`../es/crear-app.md`](../es/crear-app.md) — la receta completa.
- [`../es/bloques-compartidos.md`](../es/bloques-compartidos.md) — los bloques sincronizados.
- [`../es/guia-de-cumplimiento.md`](../es/guia-de-cumplimiento.md) —
  la lista de cumplimiento que toda app nueva debe pasar.
