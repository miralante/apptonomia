// scripts/suite/page-parts.spec.js — the full test of the header, the footer, the 404 and the celebration page.
//
// These parts are the same in every app, so they are tested in full once, on the app that the
// template builds: scripts/checks/check-template.js --ui copies this file to its tests/ folder. It is
// not copied to the apps: each one proves in tests/smoke.spec.js that the parts are there and work
// (doc/en/technical.md §6.2.1).
'use strict';

const { test, expect } = require('./playwright.js');

/* Fails the test on any console error or uncaught exception of the page. */
function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  return errors;
}

/* The browser logs the 404 of the page itself as a console error. On the 404
   page that answer is the expected one, not a defect. */
function without404(errors) {
  return errors.filter((text) => !/Failed to load resource.*404/.test(text));
}

/* The kind of the page, declared on its <body>: home, info, hub, activity, error or celebration. */
async function expectKind(page, kind) {
  await expect(page.locator('body')).toHaveAttribute('data-suite-kind', kind);
}

/* 1. The three components of the page exist, and they come in order: the header,
   then the body (<main class="suite-main">), then the footer. */
async function expectPageComponents(page) {
  await expect(page.locator('.suite-chrome-header')).toBeVisible();
  await expect(page.locator('main.suite-main')).toBeVisible();
  await expect(page.locator('.suite-chrome-footer')).toBeVisible();

  const order = await page.evaluate(() => {
    const header = document.querySelector('.suite-chrome-header');
    const body = document.querySelector('main.suite-main');
    const footer = document.querySelector('.suite-chrome-footer');
    const follows = (a, b) => Boolean(a && b && (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING));
    return { bodyAfterHeader: follows(header, body), footerAfterBody: follows(body, footer) };
  });
  expect(order).toEqual({ bodyAfterHeader: true, footerAfterBody: true });
}

/* 2. The parts of the header: the brand (a logo or a mark, and the app's name, and
   the byline when the header declares one), and the controls row with the settings
   gear. */
async function expectHeaderParts(page) {
  const header = page.locator('.suite-chrome-header');

  const brand = header.locator('.suite-chrome-brand');
  await expect(brand).toBeVisible();
  await expect(brand.locator('img.suite-chrome-logo, .suite-chrome-mark')).toHaveCount(1);
  await expect(header.locator('.suite-chrome-appname')).not.toBeEmpty();
  if ((await header.getAttribute('data-suite-byline')) !== null) {
    await expect(header.locator('.suite-chrome-byline')).toBeVisible();
  }

  const gear = header.locator('.suite-chrome-controls .locale-settings-trigger');
  await expect(gear).toBeVisible();
  await expect(gear).toHaveAttribute('aria-expanded', 'false');
}

/* 3. The parts of the footer: the links to about/ and legal/, and the contact when
   the footer declares one (data-suite-contact). */
async function expectFooterParts(page) {
  const footer = page.locator('.suite-chrome-footer');
  const links = footer.locator('.suite-chrome-links');
  await expect(links).toBeVisible();
  await expect(links.locator('a[href$="about/"]')).toHaveCount(1);
  await expect(links.locator('a[href$="legal/"]')).toHaveCount(1);

  const contact = await footer.getAttribute('data-suite-contact');
  if (contact) await expect(links.locator(`a[href="mailto:${contact}"]`)).toHaveCount(1);
}

test('the home is a home page, with the header, the body and the footer components', async ({ page }) => {
  await page.goto('./');
  await expectKind(page, 'home');
  await expectPageComponents(page);
});

test('the header carries the brand, the name and the settings gear', async ({ page }) => {
  await page.goto('./');
  await expectHeaderParts(page);
});

test('the footer carries the links to about and legal, and the contact when declared', async ({ page }) => {
  await page.goto('./');
  await expectFooterParts(page);
});

/* The skip link, drawn by the shared header or written by the page: one per page, it leads
   to an element of the page and it comes into view when the keyboard focuses it. */
test('the home and the pages the footer links to have one working skip link', async ({ page }) => {
  await page.goto('./');
  const hrefs = await page.locator('.suite-chrome-footer a[href$="/"]').evaluateAll((as) => as.map((a) => a.href));
  for (const url of [page.url(), ...hrefs.filter((href) => href.startsWith(new URL(page.url()).origin + '/'))]) {
    await page.goto(url);
    const link = page.locator('.skip-link, .suite-chrome-skip');
    await expect(link, url).toHaveCount(1);
    expect(await link.evaluate((a) => Boolean(document.getElementById(a.hash.slice(1)))), url).toBe(true);
    await link.focus();
    await expect(link, url).toBeInViewport();
  }
});

/* 3b. The shell of the home, read from the rendered page: the portal link sits in the byline
   of the header (when the header declares a byline), the details row (the greeting) is visible
   when the home has one, and the stars counter, when the home has one, sits in the controls
   row beside the gear, not in the body. */
test('the home shows the portal link in the byline, the details row and the stars in the controls row', async ({ page }) => {
  await page.goto('./');
  const header = page.locator('.suite-chrome-header');
  const portal = await header.getAttribute('data-suite-portal');
  if ((await header.getAttribute('data-suite-byline')) !== null) {
    await expect(header.locator(`.suite-chrome-byline a[href="${portal || 'https://apptonomia.uk/'}"]`)).toHaveCount(1);
  }
  if ((await page.locator('[data-suite-details]').count()) > 0) {
    await expect(page.locator('.suite-chrome-tagline')).toBeVisible();
  }
  if ((await page.locator('[data-suite-stars]').count()) > 0) {
    await expect(page.locator('.suite-chrome-controls [data-suite-stars]')).toHaveCount(1);
  }
});

test('every info page has the header, the body and the footer components', async ({ page }) => {
  for (const url of ['./about/', './legal/']) {
    await page.goto(url);
    await expectKind(page, 'info');
    await expectPageComponents(page);
    await expectHeaderParts(page);
    await expectFooterParts(page);
  }
});

/* The celebration page: the achievement screen as a page of its own, at celebration/ in every
   app (as the 404 is at its URL). It has the three components, the parts of the header and the
   footer, the achievement screen (#app-celebration) with its message, and the button that
   leads on to the app's home. */
test('the celebration page is a celebration page, with the components and the achievement screen', async ({ page }) => {
  const errors = watchErrors(page);
  const response = await page.goto('./celebration/');
  expect(response.status()).toBe(200);

  await expectKind(page, 'celebration');
  await expectPageComponents(page);
  await expectHeaderParts(page);
  await expectFooterParts(page);
  const screen = page.locator('main.suite-main #app-celebration');
  await expect(screen).toBeVisible();
  await expect(screen.locator('.message')).not.toBeEmpty();
  /* The achievement screen has NEITHER a flow block NOR a progress bar: no row above the footer,
     and no bar under the header. Its "A por más" button is a plain button inside the screen. */
  await expect(page.locator('[data-suite-flow-block], .suite-chrome-actions')).toHaveCount(0);
  await expect(page.locator('[data-suite-progress], .suite-chrome-progress')).toHaveCount(0);
  await expect(screen.locator('.celebration-more')).toHaveCount(1);
  /* Like the 404, the page has no dictionary: it carries each text in both languages and shows
     one, and the title of the tab goes with it. */
  for (const [locale, message, more] of [
    ['es', '¡Ronda completada!', 'A por más'],
    ['en', 'Round complete!', 'Go for more'],
  ]) {
    await page.goto(`./celebration/?lang=${locale}`);
    await expect(screen.locator('.message')).toHaveText(message, { useInnerText: true });
    await expect(screen.locator('.celebration-more')).toHaveText(more, { useInnerText: true });
    await expect(page).toHaveTitle(new RegExp('^' + message));
  }
  expect(errors).toEqual([]);
});

test('the 404 page is an error page, with the components, the error and the way back', async ({ page }) => {
  const errors = watchErrors(page);
  /* A path that does not exist, the way a reader reaches the 404 page: the
     server answers with the 404 page and the 404 status. */
  const response = await page.goto('/esta-pagina-no-existe/');
  expect(response.status()).toBe(404);

  await expectKind(page, 'error');
  await expectPageComponents(page);
  await expectHeaderParts(page);
  await expectFooterParts(page);
  /* The page has no dictionary: it carries each text in both languages and shows one. */
  for (const [locale, heading] of [['es', 'Página no encontrada'], ['en', 'Page not found']]) {
    await page.goto(`/esta-pagina-no-existe/?lang=${locale}`);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.locator('main h1')).toHaveText(heading, { useInnerText: true });
    const hidden = page.locator(`main [data-suite-lang]:not([lang="${locale}"])`);
    await expect(hidden).toHaveCount(3);
    for (const text of await hidden.all()) await expect(text).toBeHidden();
  }
  /* The picker changes the language here too, with no engine on the page. */
  await page.locator('.locale-settings-trigger').click();
  await page.locator('.locale-picker-btn').click();
  await page.locator('.locale-picker-panel li[data-locale="es"]').click();
  await expect(page.locator('main h1')).toHaveText('Página no encontrada', { useInnerText: true });
  // The way back is root-absolute: Cloudflare serves this page at the URL
  // that was asked for, so a relative link would resolve to another 404.
  await expect(page.locator('main a')).toHaveAttribute('href', '/');
  expect(without404(errors)).toEqual([]);
});
