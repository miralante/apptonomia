/* Lee el CSS que ha recibido el NAVEGADOR y lo compara con el del disco.
   A馃rote el fichero pedido en el navegador y lo mismo desde fuera, para
   ver si difieren. */
import { chromium } from '@playwright/test';

const [url, href] = process.argv.slice(2);
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' });
const page = await ctx.newPage();
await page.goto(url, { waitUntil: 'load', timeout: 30000 });

const enNavegador = await page.evaluate(async (h) => {
  const r = await fetch(h, { cache: 'no-store' });
  const t = await r.text();
  const m = t.match(/^body\{.*$/m);
  return {
    estado: r.status,
    longitud: t.length,
    reglaBody: m ? m[0].slice(0, 160) : '(no encontrada)',
  };
}, href);

// Y lo que el navegador YA tiene cargado en sus estilosheets.
const enMemoria = await page.evaluate(() => {
  for (const s of document.styleSheets) {
    if (!s.href || !s.href.includes('ludia.css')) continue;
    let rules;
    try { rules = s.cssRules; } catch { continue; }
    for (const r of rules) {
      if (r.selectorText === 'body') {
        return { href: s.href, background: r.style.getPropertyValue('background').slice(0, 160) };
      }
    }
  }
  return { href: '(no encontrada la regla body)' };
});

console.log(JSON.stringify({ enNavegador, enMemoria }, null, 2));
await browser.close();
