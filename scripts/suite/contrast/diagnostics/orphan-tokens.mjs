/* Detecta custom properties usadas en CSS que no defines NINGUN sitio:
   ni en las hojas del proyecto, ni en un style="" del HTML, ni por JS con
   setProperty. Un token huerfano no da error de build: la declaracion
   entera queda invalida y la propiedad (color, font-size, padding) no se
   aplica. Asi es como en routime --text-base (el token real es
   --texto-base) dejaba el conmutador de tamano de letra sin efecto en 92
   sitios, y --color-texto-secundario caia a un gris #666 ilegible en
   oscuro.

   Uso: node scripts/suite/contrast/diagnostics/orphan-tokens.mjs <proyecto> */
import fs from 'node:fs';
import path from 'node:path';

const root = process.argv[2];
if (!root) {
  console.error('Uso: node scripts/suite/contrast/diagnostics/orphan-tokens.mjs <proyecto>');
  process.exit(2);
}

const SKIP = new Set([
  'node_modules', '.git', 'test-results', 'graphify-out', 'graphify-out-meta',
  'doc', 'docs', 'ingest', 'download', '.claude', 'tools-out', '.dev',
  '.vscode', '.wrangler', 'playwright-report',
]);

const css = [];
const html = [];
const js = [];

function walk(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.css')) css.push(full);
    else if (entry.name.endsWith('.html')) html.push(full);
    else if (/\.(js|mjs)$/.test(entry.name)) js.push(full);
  }
}
walk(root);

const read = (f) => {
  try {
    return fs.readFileSync(f, 'utf8');
  } catch {
    return '';
  }
};

// Definidos en alguna hoja del proyecto.
const defined = new Set();
for (const f of css) {
  for (const m of read(f).matchAll(/(--[a-zA-Z0-9-]+)\s*:/g)) defined.add(m[1]);
}

// Definidos en caliente por el HTML o por JS: no son errores.
const runtime = new Set();
for (const f of html) {
  const s = read(f);
  for (const m of s.matchAll(/style="[^"]*?(--[a-zA-Z0-9-]+)\s*:/g)) runtime.add(m[1]);
  for (const m of s.matchAll(/(--[a-zA-Z0-9-]+)\s*:\s*var\(/g)) runtime.add(m[1]);
}
for (const f of js) {
  const s = read(f);
  for (const m of s.matchAll(/setProperty\(\s*['"](--[a-zA-Z0-9-]+)/g)) runtime.add(m[1]);
  // Las vistas se pintan con plantillas: `style="--cols:${cols}"`. Sin
  // esto, --cols y --piece-cols de ludia salian como huerfanos.
  for (const m of s.matchAll(/style="[^"]*?(--[a-zA-Z0-9-]+)\s*:/g)) runtime.add(m[1]);
  for (const m of s.matchAll(/style='[^']*?(--[a-zA-Z0-9-]+)\s*:/g)) runtime.add(m[1]);
}

const orphans = new Map();
for (const f of css) {
  // Solo cuenta como huerfano el uso SIN fallback: `var(--x, algo)` es
  // una sobrescritura opcional a proposito —asi son los --lp-* del
  // componente locale-picker— y la declaracion sigue siendo valida.
  // `var(--x)` a secas, en cambio, invalida la regla entera.
  for (const m of read(f).matchAll(/var\(\s*(--[a-zA-Z0-9-]+)\s*([,)])/g)) {
    if (m[2] === ',') continue;
    const token = m[1];
    if (defined.has(token) || runtime.has(token)) continue;
    orphans.set(token, (orphans.get(token) || 0) + 1);
  }
}

const rows = [...orphans.entries()].sort((a, b) => b[1] - a[1]);
const name = path.basename(root);
if (!rows.length) {
  console.log(`${name}: sin tokens huerfanos (${css.length} hojas revisadas)`);
  process.exit(0);
}
console.log(`### ${name}  (${css.length} hojas)`);
for (const [token, n] of rows) console.log(`  ${String(n).padStart(4)}  ${token}`);
process.exit(1);
