# Diseño — Apptonomia

> Cómo son las pantallas de Apptonomia y por qué. Los principios están en [`spec.md`](spec.md); para quién se diseña
> y las 13 reglas de interfaz, en [`accesibilidad.md`](accesibilidad.md); qué hace la app, en
> [`producto.md`](producto.md).
>
> 🌐 **Other language:** [English](../en/design.md)

<!-- suite:design:begin -->
## C. Diseño común de la suite

Este bloque es el mismo en todas las apps y está bloqueado: se cambia en
`apptonomia/doc/templates/doc/es/diseno.md` y se replica.

### C.1 Cada pantalla

1. **Una acción principal por pantalla.** Un solo botón destaca; los demás son secundarios.
2. **El botón dice lo que hace.** "Ver en la vida real", no "Siguiente". La pantalla a la que lleva cumple
   lo que promete.
3. **Las mismas piezas, en el mismo orden**: cabecera, instrucción, cuerpo, barra de botones y pie. Cada
   pieza tiene una sola definición compartida; ninguna app la vuelve a escribir.
4. **Todo el contenido cabe.** Nada se corta ni hay desplazamiento lateral a 320, 375, 768 y 1280 px.
5. **La explicación va antes que la práctica**, arriba en el móvil. Una pantalla explica o pide hacer algo, y
   se nota cuál de las dos es.
6. **Nada aparece ni desaparece por sorpresa.** Sin carruseles que avancen solos ni ventanas que
   interrumpan.

### C.2 Cabecera, título y tarjeta

- La cabecera y el pie son componentes compartidos. La cabecera es compacta para dejar el sitio a la
  actividad: marca, título, estrellas y engranaje.
- El idioma, los ajustes de lectura y el borrado de datos están en el cajón del engranaje.
- El título de una página es el nombre de su tarjeta en el menú, y su icono es el de esa tarjeta. La
  persona ve lo mismo antes y después de pulsar.
- "Menú" y "Salir" llevan siempre un nivel hacia arriba.

### C.3 Color, letra y tamaño

- **Nunca un color literal si hay una variable.** Es lo que hace que funcionen los tres temas: claro (por
  defecto), oscuro y alto contraste. Si el fondo cambia con el tema, el texto de encima también sale de una
  variable.
- Cada app tiene su **color de acento**, declarado en su `brand.css`. El aspecto común sale de las variables
  `--suite-*`.
- Dos letras, servidas desde la propia app: **Atkinson Hyperlegible** para leer y **Nunito** para títulos.
  No se añade una tercera.
- La persona puede cambiar el tamaño del texto. Ninguna pantalla se rompe con el tamaño mayor.

### C.4 Movimiento, sonido y respuesta

- Una animación cada vez, lenta (300 ms o más), sin destellos. Se apaga con `prefers-reduced-motion`.
- Acierto, pista y error se distinguen por forma, icono y texto, además del color.
- El ánimo usa un color cálido, nunca un rojo agresivo.
- La celebración aparece dentro de la página, no la tapa, no tiene reloj y ofrece seguir o salir.

### C.5 Cómo se comprueba

Una pantalla que no se ha abierto en el navegador no está comprobada. Los controles del código no ven un
botón invisible.

1. Abrir la pantalla y recorrerla en los tres temas y a 320, 375, 768 y 1280 px.
2. `npm run lint` y `npm run test:ui`.
3. Desde `apptonomia/`, `npm run test:contrast`.

El detalle de las piezas compartidas está en `apptonomia/doc/es/bloques-compartidos.md`; el orden de cada
tipo de página, en `apptonomia/doc/es/estructura-de-pagina.md`; la navegación, en
`apptonomia/doc/es/flujo-navegacion.md`.
<!-- suite:design:end -->

## 1. El portal

- **Una sola pantalla.** La rejilla de tarjetas se adapta al ancho y pasa a una columna en el móvil.
- **Toda la tarjeta es el enlace.** Una tarjeta "Próximamente" se ve distinta, lo dice con texto y se anuncia como no
  disponible.
- Los estilos comunes son los de la suite, [`assets/css/suite-base.css`](../../assets/css/suite-base.css), como en las apps. Los
  colores de acento están en [`assets/css/brand.css`](../../assets/css/brand.css) y el resto en [`css/styles.css`](../../css/styles.css).

## 2. El aspecto de la suite

Las decisiones de aspecto son las variables `--suite-*` de `scripts/suite/suite-skin.css`. Cambiar una aquí la cambia en todas
las apps que siguen el aspecto común. Ludia y Sinonimia tienen uno propio a propósito. Ver
[`bloques-compartidos.md`](bloques-compartidos.md).
