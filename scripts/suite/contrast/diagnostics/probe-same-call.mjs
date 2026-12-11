/* Lee el token y el fondo del body EN LA MISMA llamada, para que no quede
   duda de si el valor estaba ahi cuando se pinto el fondo. */
import { chromium } from '@playwright/test';

const [url, theme, token] = process.argv.slice(2);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: 'load', timeout: 30000 });
if (theme) await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
await page.waitForTimeout(300);

const out = await page.evaluate((tok) => {
  const cs = getComputedStyle(document.body);
  const csHtml = getComputedStyle(document.documentElement);
  return {
    tema: document.documentElement.getAttribute('data-theme'),
    'token en html': csHtml.getPropertyValue(tok).trim(),
    'token en body': cs.getPropertyValue(tok).trim(),
    'body.backgroundImage': cs.backgroundImage.slice(0, 120),
    'body.backgroundColor': cs.backgroundColor,
  };
}, token);

console.log(JSON.stringify(out, null, 2));
await browser.close();
