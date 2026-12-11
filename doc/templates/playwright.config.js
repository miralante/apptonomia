// Playwright is never a runtime dependency (doc/en/crear-app.md, "Playwright in the
// suite"): the app declares @playwright/test in devDependencies only if it needs a
// reproducible runner; otherwise CI installs it with --no-save. The shim below loads it.
'use strict';

const { defineConfig, devices } = require('./tests/playwright.js');

const PORT = 4310;

module.exports = defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    trace: 'retain-on-failure'
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } }
  ],
  webServer: {
    command: `node scripts/dev/serve.js ${PORT}`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI
  }
});
