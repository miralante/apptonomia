/* Lee el valor de un custom property en varios nodos, para ver DONDE se
   rompe la herencia. `--lidia-hero-glow` valia #000 en <html> pero el
   gradiente de <body> salia con el color claro: o la propiedad no llega
   a body, o hay otra regla que la define.
   Uso: node scripts/suite/contrast/diagnostics/probe-var-inherit.mjs <url> <tema> <token> */
import { chromium } from '@playwright/test';

const [url, theme, token] = process.argv.slice(2);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: 'load', timeout: 30000 });
if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
await page.waitForTimeout(300);

const out = await page.evaluate((tok) => {
  const val = (el) => getComputedStyle(el).getPropertyValue(tok).trim();
  const res = {
    tema: document.documentElement.getAttribute('data-theme'),
    html: val(document.documentElement),
    body: val(document.body),
    main: val(document.querySelector('main') || document.body),
  };
  // Reglas que mencionan el token, con su selector y su valor.
  res.reglas = [];
  for (const sheet of document.styleSheets) {
    let rules;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const r of rules) {
      if (!r.style) continue;
      const v = r.style.getPropertyValue(tok);
      if (v) res.reglas.push(`${(sheet.href || 'inline').split('/').pop()} :: ${r.selectorText} -> ${v.trim()}`);
    }
  }
  // Atributo style en linea en body o sus ancestros.
  res.enLinea = [];
  for (const el of [document.documentElement, document.body]) {
    if (el.getAttribute('style')) res.enLinea.push(`${el.tagName}: ${el.getAttribute('style')}`);
  }
  res.clasesBody = document.body.className || '(ninguna)';
  res.clasesHtml = document.documentElement.className || '(ninguna)';
  return res;
}, token);

console.log(JSON.stringify(out, null, 2));
await browser.close();
