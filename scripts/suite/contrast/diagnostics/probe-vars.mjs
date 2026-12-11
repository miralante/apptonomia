/* Sonda: imprime el valor COMPUTADO de varios custom properties y el
   fondo real del body, para un tema dado. Cuando la medicion dice que un
   token vale X y el CSS dice Y, esta es la que zanja la duda.
   Uso: node scripts/suite/contrast/diagnostics/probe-vars.mjs <url> <attrHtml> <token> [token...] */
import { chromium } from '@playwright/test';

const url = process.argv[2];
const attr = process.argv[3] || '';
const tokens = process.argv.slice(4);

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: 'load', timeout: 30000 });
if (attr) await page.evaluate((a) => document.documentElement.setAttribute('data-theme', a), attr);
await page.waitForTimeout(400);

const out = await page.evaluate((toks) => {
  const cs = getComputedStyle(document.documentElement);
  const body = getComputedStyle(document.body);
  const res = { theme: document.documentElement.getAttribute('data-theme') };
  for (const t of toks) res[t] = cs.getPropertyValue(t).trim();
  res['body.backgroundColor'] = body.backgroundColor;
  res['body.backgroundImage'] = body.backgroundImage.slice(0, 160);
  res['body.color'] = body.color;
  const sheets = [];
  for (const s of document.styleSheets) {
    try {
      const rules = s.cssRules;
      let has = false;
      for (const r of rules) {
        if (r.selectorText && r.style && r.style.getPropertyValue('--lidia-hero-glow')) has = true;
      }
      if (has) sheets.push((s.href || 'inline').split('/').pop());
    } catch { /* hoja de otro origen */ }
  }
  res['hojas que definen --lidia-hero-glow'] = sheets.join(', ');
  return res;
}, tokens);

console.log(JSON.stringify(out, null, 2));
await browser.close();
