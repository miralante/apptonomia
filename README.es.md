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
dominio. No tiene actividades propias. Este repositorio también guarda la
documentación y las herramientas comunes de la suite.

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
[`doc/es/spec.md`](doc/es/spec.md) §1 y §6.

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

Los tres roles (persona usuaria, apoyo y construcción) están definidos una sola
vez en [`doc/es/roles.md`](doc/es/roles.md), igual en todos los proyectos. Para
este repositorio:

| Rol | Qué hace aquí |
|---|---|
| 👤 **Persona usuaria** | Abre la landing y elige una app. No hace falta leer nada más. |
| ❤️ **Apoyo / familia** | Ayuda a la persona usuaria a elegir y abrir una app de la suite. |
| 💻 **Construcción / desarrollador/a** | Mantiene la landing, la documentación común y las herramientas de la suite. Empieza por [`CLAUDE.md`](CLAUDE.md). |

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
| Entender qué son la suite y este repo | [`doc/es/spec.md`](doc/es/spec.md) |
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
  `js/strings.es.js` y `js/strings.en.js`; el español es la fuente de verdad.
- Para añadir una app a la suite, sigue [`doc/es/crear-app.md`](doc/es/crear-app.md)
  y [`doc/es/tecnico.md`](doc/es/tecnico.md) §3.

---

## ✅ Validar cambios

Ejecuta `npm run lint` antes de subir cambios. CI hace más comprobaciones: marcado, términos prohibidos, secretos, control de versiones, plantilla, pruebas de navegador y drift. Detalles: [`CI-CD.md`](CI-CD.md).

---

## ☁️ Despliegue

La landing es un Worker estático con static assets en Cloudflare. Workers Builds,
mediante el Git connector de Cloudflare, publica cada push a `main`; el workflow de
GitHub solo valida. Guía completa y rollback: [`CI-CD.md`](CI-CD.md). Configuración:
[`doc/es/tecnico.md`](doc/es/tecnico.md) §5.

---

## 🛡️ Seguridad

El sitio es totalmente del lado del cliente: sin backend, sin base de datos y sin
telemetría. Para reportar una sospecha de problema de forma privada, consulta
[`SECURITY.es.md`](SECURITY.es.md).

---

## 📄 Licencia

GNU AGPL v3.0 — ver [`LICENSE`](LICENSE).

---

## 🤝 Contribuir

Issues y pull requests son bienvenidos. Consulta [`CONTRIBUTING.es.md`](CONTRIBUTING.es.md)
(en inglés: [`CONTRIBUTING.md`](CONTRIBUTING.md)). Todas las personas participantes
deben seguir el [`CODE_OF_CONDUCT.es.md`](CODE_OF_CONDUCT.es.md).

---

## 🧹 Mantenimiento

El índice `graphify-out-meta/` se reconstruye con
`node scripts/sync-graphify-skill.js update --apply`. El resto de scripts de apoyo
está listado en [`doc/es/tecnico.md`](doc/es/tecnico.md) §7.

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
