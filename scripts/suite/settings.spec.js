// scripts/suite/settings.spec.js — the full test of the settings drawer and its language picker.
//
// The drawer and the picker are the same files in every app, so they are tested in full once, on
// the app that the template builds: scripts/checks/check-template.js --ui copies this file to its
// tests/ folder. It is not copied to the apps: each one proves in tests/config.spec.js that the
// drawer works there (doc/en/technical.md §6.2.1).
'use strict';

const { test, expect } = require('./playwright.js');

/* Fails the test on any console error or uncaught exception of the page. */
function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
  return errors;
}

/* Tells when the page has no request in flight and none started or ended in the last half
   second. The test counts the requests itself because Playwright's 'networkidle' sometimes
   never arrives, although every request has ended, and the test then waited until its timeout.
   Call it before page.goto. */
function watchNetwork(page) {
  const open = new Set();
  let last = Date.now();
  const ended = (request) => { open.delete(request); last = Date.now(); };
  page.on('request', (request) => { open.add(request); last = Date.now(); });
  page.on('requestfinished', ended);
  page.on('requestfailed', ended);
  return () => (Date.now() - last < 500 ? ['settling'] : [...open].map((request) => request.url()));
}

/* The shared configuration as the page sees it. */
async function pickerConfig(page) {
  return page.evaluate(() => {
    const cfg = window.LocalePickerConfig;
    return cfg ? {
      storageKey: cfg.storageKey,
      storagePrefix: cfg.storagePrefix,
      defaultLocale: cfg.defaultLocale,
      languageInDrawer: cfg.languageInDrawer,
    } : null;
  });
}

/* Opens the gear drawer. Returns the drawer locator. */
async function openDrawer(page) {
  await page.locator('.locale-settings-trigger').click();
  const drawer = page.locator('#accessibility-settings');
  await expect(drawer).toHaveClass(/is-open/);
  return drawer;
}

/* The language control: opened from the header, or from the drawer when the app
   keeps the language there (languageInDrawer). Returns the picker button. */
async function openLanguagePanel(page, cfg) {
  const button = page.locator('.locale-picker-btn');
  if (!(await button.isVisible())) await openDrawer(page);
  await button.click();
  await expect(page.locator('.locale-picker-panel.is-open')).toBeVisible();
  return button;
}

test.describe('shared configuration', () => {
  test('the picker config is loaded, and its storage key lives under its prefix', async ({ page }) => {
    await page.goto('./');
    const cfg = await pickerConfig(page);
    expect(cfg, 'window.LocalePickerConfig is not set').not.toBeNull();
    expect(typeof cfg.storageKey).toBe('string');
    expect(cfg.storageKey.startsWith(cfg.storagePrefix)).toBe(true);
    expect(typeof cfg.defaultLocale).toBe('string');
  });

  test('there is exactly one language control on the page', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('.locale-picker-btn')).toHaveCount(1);
  });

  test('the language control lists the configured default locale', async ({ page }) => {
    await page.goto('./');
    const cfg = await pickerConfig(page);
    await openLanguagePanel(page, cfg);
    const options = await page.locator('.locale-picker-panel li[data-locale]').evaluateAll((items) =>
      items.map((li) => li.getAttribute('data-locale')));
    expect(options.length).toBeGreaterThanOrEqual(2);
    expect(options).toContain(cfg.defaultLocale);
  });

  test('choosing a language stores it under the storage key and survives a reload', async ({ page }) => {
    await page.goto('./');
    const cfg = await pickerConfig(page);
    await openLanguagePanel(page, cfg);
    const current = await page.evaluate(() => document.documentElement.lang);
    const target = await page.locator('.locale-picker-panel li[data-locale]').evaluateAll(
      (items, current) => {
        const other = items.map((li) => li.getAttribute('data-locale')).find((loc) => loc !== current);
        return other || null;
      }, current);
    test.skip(!target, 'the app offers only one language');

    await page.locator(`.locale-picker-panel li[data-locale="${target}"]`).click();
    await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), cfg.storageKey)).toBe(target);

    await page.reload();
    await expect.poll(() => page.evaluate(() => document.documentElement.lang)).toBe(target);
  });

  test('the gear opens the settings drawer and its close button shuts it', async ({ page }) => {
    await page.goto('./');
    const drawer = await openDrawer(page);
    await drawer.locator('[data-settings-close]').click();
    await expect(drawer).not.toHaveClass(/is-open/);
  });

  test('the drawer has no leftover "more settings" entry', async ({ page }) => {
    await page.goto('./');
    await openDrawer(page);
    for (const leftover of ['[data-settings-more]', '[data-settings-href]', '.locale-picker-drawer']) {
      await expect(page.locator(leftover), `${leftover} survived the drawer change`).toHaveCount(0);
    }
  });

  test('the home page loads without console errors', async ({ page }) => {
    const errors = watchErrors(page);
    const pendingRequests = watchNetwork(page);
    await page.goto('./');
    await expect.poll(pendingRequests, { message: 'the home page still has requests in flight', timeout: 30000 }).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test('the settings gear opens and closes the drawer, with no errors', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('./');

  const gear = page.locator('.suite-chrome-controls .locale-settings-trigger');
  const drawer = page.locator('#accessibility-settings');
  await expect(drawer).toBeHidden();

  await gear.click();
  await expect(drawer).toBeVisible();
  await expect(drawer).toHaveAttribute('role', 'dialog');
  await expect(drawer).toHaveAttribute('aria-modal', 'true');
  // The language picker lives inside the drawer, as the first row.
  await expect(drawer.locator('.locale-picker-btn')).toHaveCount(1);

  await drawer.locator('[data-settings-close]').click();
  await expect(drawer).toBeHidden();
  expect(errors).toEqual([]);
});

test('the language picker selects and remembers English', async ({ page }) => {
  await page.goto('./');

  const config = await page.evaluate(() => window.LocalePickerConfig || {});
  if (config.languageInDrawer) await page.locator('.locale-settings-trigger').click();

  const picker = page.locator('.locale-picker-btn');
  await expect(picker).toBeVisible();
  await picker.click();

  const english = page.locator('.locale-picker-panel [data-locale="en"]');
  await expect(english).toBeVisible();
  await english.click();
  await expect(english).toHaveAttribute('aria-selected', 'true');
  await expect(picker.locator('.locale-picker-current')).toHaveText('EN');
  expect(await page.evaluate((key) => localStorage.getItem(key), config.storageKey)).toBe('en');
});

/* ---------- drawer structure and keyboard ---------- */

test('opening the drawer again drops a confirmation left pending', async ({ page }) => {
  await page.goto('./');
  const drawer = await openDrawer(page);
  await drawer.locator('[data-settings-reset]').click();
  await expect(drawer.locator('[data-settings-reset-yes]')).toBeVisible();
  await drawer.locator('[data-settings-close]').click();
  await expect(drawer).toBeHidden();
  await openDrawer(page);
  await expect(drawer.locator('[data-settings-reset-yes]')).toBeHidden();
  await expect(drawer.locator('[data-settings-reset]')).toBeVisible();
});

test('Tab stays inside the open drawer', async ({ page }) => {
  await page.goto('./');
  const drawer = await openDrawer(page);
  await expect(drawer.locator('[data-settings-close]')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(drawer.locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Tab');
  await expect(drawer.locator('[data-settings-close]')).toBeFocused();
});

/* An app with its own rows (extraRowsId, standardRows: false), built on the fly. */
test('the app\'s own rows go before the data rows, with no shared leftovers', async ({ page }) => {
  await page.route('**/locale-picker-config.js', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()) + `
      Object.assign(window.LocalePickerConfig, { standardRows: false, soundSettings: false, extraRowsId: 'testExtra' });
      (function add() {
        if (document.readyState === 'loading') { document.addEventListener('readystatechange', add, { once: true }); return; }
        document.body.insertAdjacentHTML('beforeend',
          '<div id="testExtra"><div class="locale-settings-row" data-test-own>Own row</div></div>');
      })();`;
    await route.fulfill({ response, body });
  });
  await page.goto('./');
  const drawer = await openDrawer(page);
  await expect(drawer.locator('input[type="checkbox"]')).toHaveCount(0);
  const order = await drawer.locator('.locale-settings-drawer-body > *').evaluateAll((rows) =>
    rows.map((row) => ['data-test-own', 'data-settings-reset-row'].find((name) => row.hasAttribute(name)) || ''));
  expect(order.filter(Boolean)).toEqual(['data-test-own', 'data-settings-reset-row']);
});

test('the language can be chosen with the keyboard alone', async ({ page }) => {
  await page.goto('./');
  await openDrawer(page);
  const button = page.locator('.locale-picker-btn');
  await button.focus();
  await page.keyboard.press('Enter');
  const selected = page.locator('.locale-picker-panel li[aria-selected="true"]');
  await expect(selected).toBeFocused();
  const current = await selected.getAttribute('data-locale');

  /* Escape closes the list and leaves the drawer open. */
  await page.keyboard.press('Escape');
  await expect(button).toBeFocused();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#accessibility-settings')).toHaveClass(/is-open/);

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  const other = await page.locator('.locale-picker-panel li:focus').getAttribute('data-locale');
  expect(other).not.toBe(current);
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('lang', other);
});

test('the drawer is a modal dialog: Escape and a click outside close it', async ({ page }) => {
  await page.goto('./');
  const drawer = await openDrawer(page);
  expect(await drawer.evaluate((el) => el.tagName === 'DIALOG' && el.matches(':modal'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(page.locator('.locale-settings-trigger')).toBeFocused();
  await openDrawer(page);
  await page.mouse.click(10, 300);
  await expect(drawer).toBeHidden();
  await expect(page.locator('.locale-settings-trigger')).toHaveAttribute('aria-expanded', 'false');
});

test('a saved theme is on the page before the drawer is built', async ({ page }) => {
  await page.goto('./');
  const drawer = await openDrawer(page);
  await drawer.locator('[data-settings-theme="dark"]').click();
  /* Without the picker, only prepaint.js can set the theme. The template's home has no
     prepaint.js tag (the apps' homes do): its celebration page has it. */
  await page.route('**/locale-picker.js', (route) => route.abort());
  await page.goto('./celebration/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('every dictionary of the component has the same texts', async ({ page }) => {
  await page.goto('./');
  await openDrawer(page);
  const keys = await page.evaluate(() => Object.values(window.LocalePickerStrings).map((dict) => Object.keys(dict).sort().join()));
  expect(keys.length).toBeGreaterThanOrEqual(2);
  expect(new Set(keys).size).toBe(1);
});

/* Rows declared in the config (cfg.rows), built on the fly. */
test('the rows declared in the config are drawn in the drawer, in order', async ({ page }) => {
  await page.route('**/locale-picker-config.js', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()) + `
      document.body.insertAdjacentHTML('beforeend', '<div id="testExtra"><div id="testSlot">Slot</div></div>');
      Object.assign(window.LocalePickerConfig, { extraRowsId: 'testExtra', rows: [
        { type: 'choice', label: 'pickOne', buttonClass: 'btn-test', data: 'data-test', options: [{ value: 'a', text: 'A' }] },
        { type: 'slot', id: 'testSlot' },
        { type: 'toggle', id: 'testToggle', label: 'switchIt', help: 'switchHelp' }
      ] });`;
    await route.fulfill({ response, body });
  });
  await page.goto('./');
  const drawer = await openDrawer(page);
  await expect(drawer.locator('.btn-test[data-test="a"]')).toHaveText('A');
  await expect(drawer.locator('#testToggle')).toHaveCount(1);
  const order = await drawer.locator('.btn-test, #testSlot, #testToggle').evaluateAll((els) =>
    els.map((el) => el.id || el.className));
  expect(order).toEqual(['btn-icon btn-test', 'testSlot', 'testToggle']);
});

test('closing frees the page at once, and reopening at once shows the drawer', async ({ page }) => {
  await page.goto('./');
  const drawer = await openDrawer(page);
  /* In one task: nothing may wait for a timer or for the dialog's close event. */
  const inert = await page.evaluate(() => {
    const gear = document.querySelector('.locale-settings-trigger');
    document.querySelector('[data-settings-close]').click();
    const blocked = !!document.querySelector('dialog:modal');
    gear.click();
    return blocked;
  });
  expect(inert).toBe(false);
  await page.waitForTimeout(400);
  await expect(drawer).toHaveClass(/is-open/);
  await expect(drawer.locator('[data-settings-close]')).toBeInViewport();
  await expect(page.locator('.locale-settings-trigger')).toHaveAttribute('aria-expanded', 'true');
});
