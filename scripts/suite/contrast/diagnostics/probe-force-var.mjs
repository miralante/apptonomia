/* Comprueba si el navegador esta leyendo de verdad el custom property en
   la regla que pinta el fondo: se le pone un color imposible en vivo y
   se vuelve a leer el fondo calculado. Si no cambia, la regla que pinta
   no es la que creemos. */
import { chromium } from '@playwright/test';

const [url, theme, token] = process.argv.slice(2);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: 'load', timeout: 30000 });
if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
await page.waitForTimeout(300);

const out = await page.evaluate((tok) => {
  const antes = getComputedStyle(document.body).backgroundImage.slice(0, 110);
  document.body.style.setProperty(tok, '#00ff00');
  const despues = getComputedStyle(document.body).backgroundImage.slice(0, 110);
  document.body.style.removeProperty(tok);
  return {
    'antes de forzar': antes,
    'con --x en linea = #00ff00': despues,
    'hojas cargadas': [...document.styleSheets].map((s) => (s.href || 'inline').split('/').pop()).join(' | '),
  };
}, token);

console.log(JSON.stringify(out, null, 2));
await browser.close();
