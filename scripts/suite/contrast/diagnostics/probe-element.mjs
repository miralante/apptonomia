/* Localiza un texto concreto en la pagina y dice quien manda en su color
   y su fondo: clases, valores calculados y las reglas que los fijan.
   Cuando la medicion reporta un ratio raro, esto dice si el fondo es
   transparente (y por tanto se ve el canvas) o un color de verdad.
   Uso: node scripts/suite/contrast/diagnostics/probe-element.mjs <url> <tema> "<texto>" */
import { chromium } from '@playwright/test';

const [url, theme, needle] = process.argv.slice(2);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: 'load', timeout: 30000 });
if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
await page.waitForTimeout(600);

const out = await page.evaluate((needle) => {
  const el = [...document.querySelectorAll('a,button,p,span,li,div,h1,h2,h3')]
    .find((e) => e.textContent.trim().includes(needle) && e.children.length <= 3);
  if (!el) return { error: 'no encontrado' };
  const cs = getComputedStyle(el);
  const cadena = [];
  for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
    const c = getComputedStyle(n);
    cadena.push(`${n.tagName.toLowerCase()}.${n.className || '-'} bg=${c.backgroundColor} img=${c.backgroundImage.slice(0, 40)}`);
    if (c.backgroundColor !== 'rgba(0, 0, 0, 0)' && c.backgroundImage === 'none') break;
  }
  // Reglas que REALMENTE casan con este elemento y fijan el fondo.
  // Filtrar por nombre de clase no basta: la regla que gana puede ser
  // `section.mini-banner a` y no llevar la clase del boton.
  const reglas = [];
  const gana = [];
  for (const sheet of document.styleSheets) {
    let rs;
    try { rs = sheet.cssRules; } catch { continue; }
    for (const r of rs) {
      if (!r.selectorText || !r.style) continue;
      let casa = false;
      try { casa = el.matches(r.selectorText); } catch { continue; }
      if (!casa) continue;
      const bg = (r.style.getPropertyValue('background') || r.style.getPropertyValue('background-color')).trim();
      const co = r.style.getPropertyValue('color').trim();
      if (bg) gana.push(`${(sheet.href || 'inline').split('/').pop()} ${r.selectorText} { background:${bg} }`);
      if (bg || co) reglas.push(`${(sheet.href || 'inline').split('/').pop()} ${r.selectorText} { bg:${bg} color:${co} }`);
    }
  }
  return {
    tag: el.tagName.toLowerCase(),
    className: el.className,
    texto: el.textContent.trim().slice(0, 40),
    color: cs.color,
    backgroundColor: cs.backgroundColor,
    backgroundImage: cs.backgroundImage.slice(0, 80),
    cadena,
    reglasQueFijanFondo: gana,
    reglas: reglas.slice(0, 12),
  };
}, needle);

console.log(JSON.stringify(out, null, 2));
await browser.close();
