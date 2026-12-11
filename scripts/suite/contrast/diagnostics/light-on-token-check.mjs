/* Busca texto claro FIJO (white / #fff / --texto-primario) puesto encima
   de un fondo solido que viene de un token de color.

   Por que existe: es el fallo que mas veces sale en la suite. El token de
   fondo se aclara en oscuro y en contraste (#C05621 -> #F2B07A,
   #B33A2A -> #F2907A) mientras el texto se queda en blanco, y el boton
   queda claro sobre claro. Ningun check de sintaxis lo ve; solo se
   detecta midiendo el color computado.

   Uso: node scripts/suite/contrast/diagnostics/light-on-token-check.mjs <proyecto> */
import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
if (!root) {
  console.error('Uso: node scripts/suite/contrast/diagnostics/light-on-token-check.mjs <proyecto>');
  process.exit(2);
}

const SKIP = new Set([
  'node_modules', '.git', 'test-results', 'graphify-out', 'graphify-out-meta',
  'doc', 'docs', 'ingest', 'download', '.claude', 'tools-out',
]);

// Solo el color CLARO LITERAL. `var(--color-texto)` o
// `var(--texto-primario)` son conscientes del tema y su pareja con la
// superficie: no son el fallo que buscamos. Lo peligroso es el blanco
// hardcodeado, que no se mueve con el fondo.
const LIGHT = /color\s*:\s*(#fff\b|#ffffff\b|white\b)/i;
// Fondo solido: un token de color, no un degradado ni una superficie.
const SOLID_BG = /background(?:-color)?\s*:\s*var\(\s*(--[a-z0-9-]+)/i;
// Tokens que SI son superficies: el texto se lee bien encima.
const SURFACE = /^--(?:color-)?(?:superficie|surface|bg|background|fondo|tarjeta|card|paper|linea)/;

const css = [];
(function walk(d) {
  let entries;
  try {
    entries = fs.readdirSync(d, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.css')) css.push(p);
  }
})(root);

const hits = [];
for (const file of css) {
  const raw = fs.readFileSync(file, 'utf8');
  // Reglas con llaves simples y anidadas: basta con trocear por llave de cierre.
  const rules = raw.matchAll(/([^{}]+)\{([^{}]*)\}/g);
  for (const [, selector, body] of rules) {
    if (!LIGHT.test(body)) continue;
    const bg = body.match(SOLID_BG);
    if (!bg) continue;
    if (SURFACE.test(bg[1])) continue;
    const line = raw.slice(0, body.indexOf(body[0])).split('\n').length;
    hits.push({
      file: path.relative(root, file),
      line,
      selector: selector.trim().replace(/\s+/g, ' ').slice(0, 60),
      token: bg[1],
    });
  }
}

const name = path.basename(root);
if (!hits.length) {
  console.log(`${name}: sin texto claro fijo sobre token solido`);
  process.exit(0);
}
console.log(`### ${name}  (${hits.length} revision(es))`);
for (const h of hits) {
  console.log(`  ${h.file}:${h.line}  ${h.selector}  ->  ${h.token}`);
}
process.exit(1);
