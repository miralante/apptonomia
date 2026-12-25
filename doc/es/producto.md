# Producto — Apptonomia

> Qué es Apptonomia, qué ofrece y qué no hace. Los principios de la suite están en [`spec.md`](spec.md), y para
> quién es, en [`accesibilidad.md`](accesibilidad.md): aquí solo está lo propio de Apptonomia.
>
> 🌐 **Other language:** [English](../en/product.md)

## 1. Qué es Apptonomia

La **raíz del metaproyecto** de la suite. Aloja dos cosas en un solo repositorio:

1. **El portal público**, en `https://apptonomia.uk/`: una tarjeta por cada app, con enlace a su dominio.
2. **Lo común de la suite**: el código compartido original (`scripts/suite/`), las plantillas (`doc/templates/`), los documentos
   iguales para todas y las herramientas que los sincronizan y comprueban.

### 1.1 Las siete apps y la raíz

| Proyecto | Qué ofrece | Forma |
|---|---|---|
| `apptonomia/` | Portal de la suite y piezas comunes | raíz del metaproyecto, sin actividades |
| `calculia/` | Cálculo y razonamiento lógico | catálogo de actividades |
| `ludia/` | Ocho juegos con reglas visuales, ejercicios y partidas | catálogo de actividades |
| `memofun/` | Estudio con tarjetas de memoria | barajas |
| `okeymoney/` | Dinero de cada día | una app con estado compartido |
| `routime/` | Habilidades de la vida diaria | catálogo de actividades |
| `sinonimia/` | Diccionario de palabras difíciles | una sola página |
| `teclatlon/` | Mecanografía con teclado físico | propósito único |

Cada app tiene su repositorio, su dominio, su `CLAUDE.md` y su carpeta `doc/`.

## 2. El portal

### 2.1 Las tarjetas

Hay **siete tarjetas**, una por app. Cada una tiene el nombre, una frase que la describe, su icono y un enlace que la abre en
una pestaña nueva. Una app que todavía no se ofrece lleva la marca "Próximamente" y no abre nada; cuáles son está en
`index.html`.

No hay carrusel, animaciones que empiecen solas ni textos de marketing.

### 2.2 Lo que lee un buscador o un lector de pantalla

- Título y descripción, Open Graph y Twitter Card.
- JSON-LD `ItemList` con las siete apps.
- Dirección canónica `https://apptonomia.uk/`.
- `<html lang>` con el idioma activo desde el primer dibujo.

### 2.3 El subsitio `/project`

`/project` explica cómo se construye la suite a quien quiera participar. No está pensado para la persona usuaria.

## 3. Lo común de la suite

- **Se edita en un solo sitio.** El original vive aquí y un programa lo copia en cada app, con un candado que avisa si alguien
  cambia una copia. Ver [`bloques-compartidos.md`](bloques-compartidos.md).
- **El meta-grafo** (`graphify-out-meta/`) sirve para comparar apps entre sí: un nodo por proyecto y aristas entre los que se
  parecen. Para saber algo de una app por dentro se consulta su propio grafo. Ver [`tecnico.md`](tecnico.md) §3.

## 4. Lo que Apptonomia no es

- **No es una app.** Ofrece enlaces, no actividades, y no se instala: no tiene service worker.
- **No define el producto de ninguna app.** Lo hace el `producto.md` de cada una.
- **No es una dependencia.** Las apps reciben copias de sus archivos; no enlazan con este repositorio.
