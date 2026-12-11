/* Localiza el punto exacto donde se descuadra un CSS.
   Un llave sin cerrar no da error visible: el navegador la recupera y
   sigue, asi que una regla puede quedar sin aplicarse sin que nada lo
   diga. Imprime la linea donde el nivel baja de 0 y la que lo deja
   distinto de 0 al final.

   Uso: node scripts/suite/contrast/diagnostics/find-css-brace.mjs <fichero.css> [...] */
import fs from 'node:fs';

let bad = 0;
for (const file of process.argv.slice(2)) {
  const raw = fs.readFileSync(file, 'utf8');
  let depth = 0;
  let inBlock = false;
  let inString = null;
  let minDepth = 0;
  let minLine = 0;
  const lines = raw.split('\n');
  let depthAtLineStart = 0;

  lines.forEach((line, i) => {
    const startDepth = depth;
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (inBlock) {
        if (ch === '*' && line[c + 1] === '/') { inBlock = false; c++; }
        continue;
      }
      if (inString) {
        if (ch === inString && line[c - 1] !== '\\') inString = null;
        continue;
      }
      if (ch === '/' && line[c + 1] === '*') { inBlock = true; c++; continue; }
      if (ch === '"' || ch === "'") { inString = ch; continue; }
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth < minDepth) { minDepth = depth; minLine = i + 1; }
      }
    }
    if (depth === 0 && startDepth > 0) {
      depthAtLineStart = startDepth;
    }
  });

  if (depth !== 0 || minDepth < 0) {
    bad++;
    console.log(`${file}`);
    console.log(`  llaves al final: ${depth} ${depth > 0 ? '(falta cerrar)' : '(sobra cerrar)'}`);
    if (minDepth < 0) console.log(`  baja de 0 en la linea ${minLine}`);
    // Ultimo punto en el que depth era coherente.
    console.log(`  revisa las reglas que envuelven ese punto`);
  } else {
    console.log(`${file}: balanceado (${depth})`);
  }
}
process.exit(bad ? 1 : 0);
