# Apptonomia

> 🌐 **Otros idiomas:** [English](README.md)
>
> 🚀 **Pruébalo en vivo:** [apptonomia.uk](https://apptonomia.uk/)

[![Licencia GNU AGPL v3.0](https://img.shields.io/badge/licencia-AGPL--3.0-blue.svg)](LICENSE)
[![Sin dependencias](https://img.shields.io/badge/dependencias-ninguna-success.svg)](#-caracter%C3%ADsticas)
[![Sitio estático](https://img.shields.io/badge/build-ninguno-informational.svg)](#-caracter%C3%ADsticas)
[![Sin PWA](https://img.shields.io/badge/PWA-ninguna-lightgrey.svg)](#-caracter%C3%ADsticas)
[![i18n](https://img.shields.io/badge/i18n-es%20%7C%20en-yellow.svg)](#-documentaci%C3%B3n-del-proyecto-biling%C3%BCe)
[![CI](https://img.shields.io/badge/CI-GitHub%20Actions-blue.svg)](.github/workflows/validate.yml)
[![Pacto del colaborador](https://img.shields.io/badge/Pacto%20del%20colaborador-2.1-4baaaa.svg)](CODE_OF_CONDUCT.es.md)

Apptonomia es el **portal de la suite Apptonomia**: una landing estática que
presenta las siete aplicaciones de la suite y enlaza con cada una en su propio
dominio. No tiene actividades propias. Este repositorio es también la plantilla
de la que se genera cada app nueva de la suite (`doc/templates/`, con
`scripts/dev/new-app.js`), y guarda el kit común que las apps copian.

- 🌐 **Landing**: [apptonomia.uk](https://apptonomia.uk/)
- 📦 **Repositorio**: [github.com/miralante/apptonomia](https://github.com/miralante/apptonomia)
- 💻 **Ejecutar en local**: abre `index.html` en un navegador, o sirve la carpeta
  con cualquier servidor estático (`npx serve .`).

---

## 📖 Acerca de

La landing es la puerta de entrada de la suite. Muestra una tarjeta por
aplicación y lleva a la persona visitante al sitio de esa aplicación. Las
aplicaciones son independientes: la landing no incluye su código.

La suite está pensada para el usuario/persona tipo: aplicaciones cortas y
visuales que funcionan en el navegador, sin cuentas, sin telemetría y sin datos
personales. Qué es este repositorio y qué no es se define en
[`doc/es/producto.md`](doc/es/producto.md) §1 y §4.

---

## 🎯 Objetivos

- 🧭 **Ayudar a cualquier visitante a encontrar rápido la app adecuada.**
- 🌐 **Mantenerse bilingüe**, con el español como fuente de verdad y el inglés en paridad.
- ♿ **Cumplir la base de accesibilidad de la suite**: lectura fácil y WCAG AA como mínimo.
- 🔒 **Mantenerse privada y sin dependencias.**

Los principios en los que se apoyan estos objetivos están en
[`doc/es/spec.md`](doc/es/spec.md) §2.

---

## 👥 Audiencia y roles

Apptonomia está pensada para el usuario/persona tipo: quien quiera encontrar rápido una app de la suite, sin cuenta ni instalación. Los tres roles están definidos una sola vez, en [`doc/es/roles.md`](doc/es/roles.md). Para este repositorio:

| Rol | Qué hace aquí |
|---|---|
| 👤 **Persona usuaria** | Abre la landing y elige una app. No hace falta leer nada más. |
| ❤️ **Apoyo** | Ayuda a la persona usuaria a elegir y abrir una app de la suite. |
| 💻 **Construcción** | Mantiene la landing, la documentación común y las herramientas de la suite. Empieza por [`CLAUDE.md`](CLAUDE.md). |

---

## ✨ Características

- 🗂️ **Una tarjeta por app**, bilingüe, con enlace al dominio de cada una.
- 🌍 **Español e inglés**, elegidos según el idioma del navegador o a mano.
- 🔒 **Sin backend, sin telemetría y sin servicios de terceros en tiempo de ejecución.**
- 🔍 **Preparada para buscadores**: metadatos Open Graph, una lista estructurada de
  la suite y [`llms.txt`](llms.txt).

Cómo está construida la página: [`doc/es/tecnico.md`](doc/es/tecnico.md) §2.

---

## 📚 Documentación del proyecto (bilingüe)

Empieza por este índice y abre el documento que responde a tu pregunta.

| Quiero… | Leer |
|---|---|
| Conocer los principios generales de la suite | [`doc/es/spec.md`](doc/es/spec.md) |
| Entender qué es Apptonomia y para quién es | [`doc/es/producto.md`](doc/es/producto.md) |
| Ver el diseño y la interfaz | [`doc/es/diseno.md`](doc/es/diseno.md) |
| Conocer las reglas de accesibilidad y a la persona usuaria | [`doc/es/accesibilidad.md`](doc/es/accesibilidad.md) |
| Saber quién hace qué | [`doc/es/roles.md`](doc/es/roles.md) |
| Ver cómo funcionan la landing y las herramientas comunes | [`doc/es/tecnico.md`](doc/es/tecnico.md) |
| Añadir o cambiar un idioma | [`doc/es/i18n.md`](doc/es/i18n.md) |
| Crear una nueva app para la suite | [`doc/es/crear-app.md`](doc/es/crear-app.md) |
| Revisar las reglas de accesibilidad y de lenguaje | [`doc/es/guia-de-cumplimiento.md`](doc/es/guia-de-cumplimiento.md) |
| Saber cómo se despliega | [`CI-CD.md`](CI-CD.md) |
| Ver todos los documentos | [`doc/es/indice.md`](doc/es/indice.md) |

Las versiones en inglés de cada documento están en `doc/en/` (índice:
[`doc/en/index.md`](doc/en/index.md)).

### 📄 Otros documentos del repo

| Documento | Para quién |
|---|---|
| [`CONTRIBUTING.es.md`](CONTRIBUTING.es.md) | Cualquiera que quiera contribuir |
| [`CODE_OF_CONDUCT.es.md`](CODE_OF_CONDUCT.es.md) | Pacto del colaborador (Contributor Covenant 2.1) |
| [`SECURITY.es.md`](SECURITY.es.md) | Cómo reportar un problema de seguridad de forma privada |
| [`CLAUDE.md`](CLAUDE.md) | Agentes de IA: reglas operativas |

---

## 🛠️ Añadir o ampliar contenido

- La landing tiene una tarjeta por app en `index.html`. Sus textos están en
  `assets/js/strings.es.js` y `assets/js/strings.en.js`; el español es la fuente de verdad.
- Para añadir una app a la suite, sigue [`doc/es/crear-app.md`](doc/es/crear-app.md)
  y [`doc/es/tecnico.md`](doc/es/tecnico.md) §3.

---

## ✅ Validar cambios

Ejecuta `npm run lint` antes de subir cambios. CI hace más comprobaciones: marcado, términos prohibidos, secretos, control de versiones, plantilla, pruebas de navegador y drift. Detalles: [`CI-CD.md`](CI-CD.md).

---

## ☁️ Despliegue

Este proyecto es un sitio totalmente estático (HTML/CSS/JS, sin necesidad de paso de build para ejecutarlo), por lo que se publica directamente en **[Cloudflare Workers (static assets)](https://developers.cloudflare.com/workers/static-assets/)** mediante su integración nativa con GitHub. Las cabeceras de seguridad HTTP están en [`_headers`](_headers) y los metadatos del proyecto en [`wrangler.toml`](wrangler.toml). Consulta [`CI-CD.md`](CI-CD.md) para el runbook completo (rebuild, rollback, dominio propio, rotación de credenciales).

---

## 🛡️ Seguridad

Este proyecto es un sitio estático puramente del lado del cliente: sin backend, sin base de datos, sin telemetría y sin runtime de terceros. El modelo de amenaza es, esencialmente, «lo que una página maliciosa sin conexión podría hacer sobre el mismo origen», algo que el navegador ya aísla. Consulta [`SECURITY.es.md`](SECURITY.es.md) (o [`SECURITY.md`](SECURITY.md)) para saber cómo reportar de forma privada un posible problema.

---

## 📄 Licencia

GNU AGPL v3.0 — ver [`LICENSE`](LICENSE).

---

## 🤝 Contribuir

Las issues y las pull requests son bienvenidas. Consulta [`CONTRIBUTING.es.md`](CONTRIBUTING.es.md) para el flujo de trabajo (y [`CONTRIBUTING.md`](CONTRIBUTING.md) para la versión en inglés). Se espera que todas las personas participantes sigan [`CODE_OF_CONDUCT.es.md`](CODE_OF_CONDUCT.es.md).

---

## 🧹 Mantenimiento

`node_modules` y los artefactos de compilación están ignorados por git y nunca se suben al repositorio. Para limpiar la caché PWA local durante el desarrollo, desregistra el service worker desde DevTools (`Application → Service workers → Unregister`) y borra los datos del sitio.

---

## 🌐 La suite Miralante — proyectos del grupo

Cada app tiene su propio repositorio, README y documentación.

| Proyecto | Qué es | Repositorio |
|---|---|---|
| **Apptonomia** *(este repo — portal)* | Landing que presenta la suite | [github.com/miralante/apptonomia](https://github.com/miralante/apptonomia) |
| [Routime](https://routime.apptonomia.uk/) | Actividades para rutinas y vida cotidiana | [github.com/miralante/routime](https://github.com/miralante/routime) |
| [Calculia](https://calculia.apptonomia.uk/) | Cálculo y razonamiento lógico | [github.com/miralante/calculia](https://github.com/miralante/calculia) |
| [Memofun](https://memofun.apptonomia.uk/) | Tarjetas de memoria con aprendizaje significativo | [github.com/miralante/memofun](https://github.com/miralante/memofun) |
| [Okeymoney](https://okeymoney.apptonomia.uk/) | Finanzas personales y autonomía cotidiana | [github.com/miralante/okeymoney](https://github.com/miralante/okeymoney) |
| [Sinonimia](https://sinonimia.apptonomia.uk/) | Diccionario en lectura fácil | [github.com/miralante/sinonimia](https://github.com/miralante/sinonimia) |
| [Teclatlon](https://teclatlon.apptonomia.uk/) | Mecanografía con el teclado físico | [github.com/miralante/teclatlon](https://github.com/miralante/teclatlon) |
| [Ludia](https://ludia.apptonomia.uk/) | Juegos adaptados con reglas, ejercicios y partidas | [github.com/miralante/ludia](https://github.com/miralante/ludia) |
