#!/usr/bin/env node
// scripts/suite/sync-suite-test-kit.js
//
// Keeps the test kit of the suite identical in every app. Canonical sources
// live in scripts/suite/:
//
//   serve.js           -> <app>/scripts/dev/serve.js         (whole file, copied as is)
//   tests-playwright.js-> <app>/tests/playwright.js       (whole file, copied as is)
//   smoke.spec.js      -> <app>/tests/smoke.spec.js       (whole file, copied as is)
//   header-problems.js -> <app>/tests/header-problems.js  (the header rule, shared by the two specs)
//   shape-smoke.spec.js -> <app>/tests/shape-smoke.spec.js (the contract of the app's shape)
//   404-page.html      -> <app>/404.html                  (rendered with the app's values)
//   celebration-page.html -> <app>/celebration/index.html (rendered with the app's values)
//   picker-smoke.js    -> <app>/scripts/browser/picker-smoke.js (whole file, copied as is)
//   check-config.js    -> <app>/scripts/checks/check-config.js (whole file, copied as is)
//   check-secrets.js   -> <app>/scripts/checks/check-secrets.js (whole file, copied as is; the one secret scanner of the siblings)
//
// The 404 page is rendered, not copied: every app has its own stylesheets,
// its own scripts and its own name, and those live in the table below.
// The locale picker JS/CSS use doc/templates/ as their canonical source;
// each app keeps only its layout path and locale-picker-config.js locally.
//
//   node scripts/suite/sync-suite-test-kit.js            # --check (default): report drift, change nothing
//   node scripts/suite/sync-suite-test-kit.js --apply    # write the copies that differ
//   node scripts/suite/sync-suite-test-kit.js --only app1,app2
//
// Node only, no dependencies. Exit code 1 when any copy differs (check mode).

'use strict';

const fs = require('fs');
const path = require('path');

const SUITE_ROOT = path.resolve(__dirname, '..', '..', '..');
const SUITE_DIR = path.join(__dirname);
const PORTAL = 'https://apptonomia.uk/';

/* Each app: its name, its own stylesheets and scripts, and the mounts of the
   shared chrome. The paths are root-absolute on purpose (see 404-page.html). */
const APPS = [
  {
    app: 'apptonomia',
    name: 'Apptonomia',
    css: ['/assets/css/suite-base.css', '/assets/css/brand.css', '/css/styles.css', '/assets/css/locale-picker.css'],
    scripts: ['/assets/js/suite-chrome.js', '/assets/js/locale-picker-config.js', '/assets/js/locale-picker.js'],
    header: ' data-suite-mark="🌱" data-suite-name="Apptonomia"',
    footer: ` data-suite-base="/" data-suite-portal="${PORTAL}" data-suite-contact="hello@apptonomia.uk"`,
    back: { es: 'Volver al portal', en: 'Back to the portal' }
  },
  {
    app: 'calculia',
    name: 'Calculia',
    // tokens.css is not optional here: it carries the app's palette (surface,
    // ink) that the shared drawer and the header button read. Without it the
    // 404 page fell back to the neutral defaults and the settings drawer in
    // the dark theme was unreadable.
    css: ['/assets/css/suite-base.css', '/assets/css/brand.css', '/assets/css/tokens.css', '/assets/css/base.css', '/assets/css/components.css', '/assets/css/locale-picker.css'],
    scripts: ['/assets/js/sw-register.js', '/assets/js/suite-chrome.js', '/assets/js/locale-picker-config.js', '/assets/js/locale-picker.js'],
    header: ' data-suite-logo="/assets/img/logo.svg" data-suite-byline',
    footer: ` data-suite-base="/" data-suite-portal="${PORTAL}"`,
    back: { es: 'Volver a Calculia', en: 'Back to Calculia' }
  },
  {
    app: 'ludia',
    name: 'Ludia',
    css: ['/assets/css/suite-base.css', '/assets/css/brand.css', '/assets/css/styles.css', '/assets/css/locale-picker.css'],
    scripts: ['/assets/js/sw-register.js', '/assets/js/suite-chrome.js', '/assets/js/locale-picker-config.js', '/assets/js/locale-picker.js'],
    header: ' data-suite-logo="/assets/img/logo.svg" data-suite-byline',
    footer: ` data-suite-base="/" data-suite-portal="${PORTAL}"`,
    back: { es: 'Volver a Ludia', en: 'Back to Ludia' }
  },
  {
    app: 'memofun',
    name: 'Memofun',
    css: ['/assets/css/suite-base.css', '/assets/css/brand.css', '/assets/css/tokens.css',
      '/assets/css/base.css', '/assets/css/components.css', '/assets/css/locale-picker.css'],
    scripts: ['/assets/js/suite-chrome.js', '/assets/js/locale-picker-config.js', '/assets/js/locale-picker.js'],
    header: ' data-suite-logo="/assets/img/logo.svg" data-suite-byline',
    footer: ` data-suite-base="/" data-suite-portal="${PORTAL}"`,
    back: { es: 'Volver a Memofun', en: 'Back to Memofun' }
  },
  {
    app: 'okeymoney',
    name: 'Okeymoney',
    // tokens.css carries the app's brand colour and its ink (--accent, --color-on-accent): the
    // menu button of the flow block is the app's .btn, and it needs them on every page.
    css: ['/assets/css/suite-base.css', '/assets/css/brand.css', '/assets/css/tokens.css', '/assets/css/base.css', '/assets/css/components.css', '/assets/css/locale-picker.css'],
    scripts: ['/assets/js/sw-register.js', '/assets/js/suite-chrome.js', '/assets/js/locale-picker-config.js', '/assets/js/locale-picker.js'],
    header: ' data-suite-logo="/assets/img/logo.svg" data-suite-byline',
    footer: ` data-suite-base="/" data-suite-portal="${PORTAL}"`,
    back: { es: 'Volver a Okeymoney', en: 'Back to Okeymoney' }
  },
  {
    app: 'routime',
    name: 'Routime',
    // tokens.css is not optional here: it carries the app's palette (surface,
    // ink) that the shared drawer and the header button read. Without it the
    // 404 page fell back to the neutral defaults and the settings drawer in
    // the dark theme was unreadable.
    css: ['/assets/css/suite-base.css', '/assets/css/brand.css', '/assets/css/tokens.css', '/assets/css/base.css', '/assets/css/components.css', '/assets/css/locale-picker.css'],
    scripts: ['/assets/js/sw-update.js', '/assets/js/suite-chrome.js', '/assets/js/locale-picker-config.js', '/assets/js/locale-picker.js'],
    header: ' data-suite-logo="/assets/img/logo.svg" data-suite-byline',
    footer: ` data-suite-base="/" data-suite-portal="${PORTAL}"`,
    back: { es: 'Volver a Routime', en: 'Back to Routime' }
  },
  {
    app: 'sinonimia',
    name: 'Sinonimia',
    css: ['/assets/css/suite-base.css', '/assets/css/brand.css', '/assets/css/styles.css', '/assets/css/locale-picker.css'],
    scripts: ['/assets/js/sw-register.js', '/assets/js/suite-chrome.js', '/assets/js/locale-picker-config.js', '/assets/js/locale-picker.js'],
    header: ` data-suite-logo="/assets/img/logo.svg" data-suite-name="Sinonimia" data-suite-byline data-suite-portal="${PORTAL}"`,
    footer: ` data-suite-base="/" data-suite-portal="${PORTAL}" data-suite-contact="hello@apptonomia.uk"`,
    back: { es: 'Volver a Sinonimia', en: 'Back to Sinonimia' }
  },
  {
    app: 'teclatlon',
    name: 'Teclatlon',
    // components.css is the file the app ships (and the one that defines
    // the shared components). The 404 used to name componentes.css, which does not
    // exist in teclatlon, so the page came out without the app's styles.
    // tokens.css carries the app's brand colour and its ink (--accent, --color-on-accent): the
    // menu button of the flow block is the app's .btn, and it needs them on every page.
    css: ['/assets/css/suite-base.css', '/assets/css/brand.css', '/assets/css/tokens.css', '/assets/css/base.css', '/assets/css/components.css', '/assets/css/locale-picker.css'],
    scripts: ['/assets/js/register-sw.js', '/assets/js/suite-chrome.js', '/assets/js/locale-picker-config.js', '/assets/js/locale-picker.js'],
    header: ' data-suite-logo="/assets/img/logo.svg" data-suite-byline',
    footer: ` data-suite-base="/" data-suite-portal="${PORTAL}"`,
    back: { es: 'Volver a Teclatlon', en: 'Back to Teclatlon' }
  },
  {
    /* The scaffold of every new app. The placeholders that new-app.js knows
       ({{DISPLAY_ES}}) stay in the rendered file: it fills them when the app
       is created, and fails if one is left empty. */
    app: 'apptonomia/doc/templates',
    /* These two pages load the i18n engine, so their titles have a key in the scaffold's dictionary. */
    titleKeys: { notFound: 'notFound.title', celebration: 'celebration.title' },
    name: '{{DISPLAY_ES}}',
    css: ['/assets/css/suite-base.css', '/assets/css/brand.css', '/assets/css/components.css', '/assets/css/styles.css', '/assets/css/locale-picker.css'],
    scripts: ['/assets/js/i18n.js', '/strings.es.js', '/strings.en.js', '/assets/js/suite-chrome.js',
      '/assets/js/locale-picker-config.js', '/assets/js/locale-picker.js'],
    header: ' data-suite-logo="/assets/img/logo.svg" data-suite-byline data-suite-name="{{DISPLAY_ES}}"',
    footer: ' data-suite-base="/"',
    back: { es: 'Ir a la página principal', en: 'Go to the home page' }
  }
];

function readOr(file) {
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

/* The pre-paint tag of one app, as its index.html carries it, for the 404 and celebration pages.
   The home page's title and description are dropped, so the page keeps its own title. The
   path is root-absolute, like the other scripts of those pages. The home page of the template
   (doc/templates) has no tag, so its tag is written here; new-app.js fills in the slug. appDir is the app's folder when it is not beside apptonomia: the
   apps' CI checks apptonomia out inside the app. */
function prepaintTag(spec, appDir = path.join(SUITE_ROOT, spec.app)) {
  if (spec.app.startsWith('apptonomia/doc/templates')) {
    return '<script src="/assets/js/prepaint.js" data-storage-key="{{SLUG}}:locale" data-locales="es,en" data-default="en"></script>';
  }
  const index = readOr(path.join(appDir, 'index.html'));
  const m = index && index.match(/<script src="[^"]*prepaint\.js"[\s\S]*?><\/script>/);
  if (!m) throw new Error(spec.app + ': index.html has no prepaint.js tag');
  return m[0]
    .replace(/\s+data-(title|description)-[^\s=>]+="[^"]*"/g, '')
    .replace(/src="[^"]*prepaint\.js"/, 'src="/assets/js/prepaint.js"');
}

/* One text in every locale, each in its own span. locale-picker.css shows the span of the page's
   language (<html lang>). */
function inEveryLocale(texts) {
  return Object.keys(texts).map((locale) =>
    `<span data-suite-lang lang="${locale}">${texts[locale]}</span>`).join('');
}

/* The <html> tag of a page: with the key of its title when the page loads the i18n engine. */
function htmlTag(spec, page) {
  return spec.titleKeys ? `<html lang="es" data-i18n-title="${spec.titleKeys[page]}">` : '<html lang="es">';
}

/* The 404 page of one app, rendered from the canonical page. The canonical's
   own comment (the explanation of the rules) is dropped: only what comes
   after the doctype reaches the reader. */
function render404(spec, appDir) {
  const canonical = readOr(path.join(SUITE_DIR, '404-page.html'));
  const body = withStars(canonical.slice(canonical.indexOf('<!doctype html>')), spec);
  const css = spec.css.map((href) => `  <link rel="stylesheet" href="${href}">`).join('\n');
  const scripts = spec.scripts.map((src) => {
    const defer = /suite-chrome\.js$|locale-picker\.js$/.test(src) ? ' defer' : '';
    return `  <script src="${src}"${defer}></script>`;
  }).join('\n');
  const shell = shellAttrs(spec);
  return body
    .replace('<html lang="es">', htmlTag(spec, 'notFound'))
    .replace('{{APP_NAME}}', spec.name)
    .replace('{{PREPAINT}}', prepaintTag(spec, appDir))
    .replace('{{CSS_LINKS}}', css)
    .replace('{{HEADER_ATTRS}}', shell.header)
    .replace('{{FOOTER_ATTRS}}', shell.footer)
    .replace('{{HEADING}}', inEveryLocale({ es: 'Página no encontrada', en: 'Page not found' }))
    .replace('{{MESSAGE}}', inEveryLocale({
      es: 'La dirección que has abierto no existe o ya no está disponible.',
      en: 'The address you opened does not exist or is no longer available.'
    }))
    .replace('{{HOME}}', '/')
    .replace('{{BACK_LABEL}}', inEveryLocale(spec.back))
    .replace('{{SCRIPTS}}', scripts);
}

/* The apps with no star counter (the same list as the markup check's STARS_EXEMPT_APPS). Their
   404 and celebration pages drop the counter line; every other app keeps it. */
const STARS_EXEMPT = ['apptonomia', 'ludia', 'sinonimia'];

/* The canonical pages carry the counter as the line "{{STARS}}" inside <header>. An app that has
   a counter gets the span there; an exempt app loses the whole line. */
function withStars(body, spec) {
  if (STARS_EXEMPT.includes(spec.app)) return body.replace(/^[ \t]*\{\{STARS\}\}\r?\n/m, '');
  return body.replace('{{STARS}}', '<span class="stars" data-suite-stars id="stars">0 ⭐</span>');
}

/* The attribute set on a mount tag: added when the tag does not carry it yet. */
function withAttr(attrs, name, value) {
  return new RegExp('\\b' + name + '\\b').test(attrs) ? attrs : `${attrs} ${name}="${value}"`;
}

/* The attributes the shared shell asks of every non-home page (404 and celebration): the app'+String.fromCharCode(39)+'s name (these
   pages load no strings, so the header has no other source for it) and the portal on the header and the contact on the footer. The template writes its placeholder, the apps
   the suite address. */
function shellAttrs(spec) {
  const contact = spec.app.startsWith('apptonomia/doc/templates') ? '{{SUPPORT_EMAIL}}' : 'hello@apptonomia.uk';
  return {
    header: withAttr(withAttr(spec.header, 'data-suite-name', spec.name), 'data-suite-portal', PORTAL),
    footer: withAttr(spec.footer, 'data-suite-contact', contact),
  };
}

/* The celebration page of one app (celebration/index.html), rendered from the canonical page
   the same way as the 404. Its footer sits one folder down, so its base is "../". */
function renderCelebration(spec) {
  const canonical = readOr(path.join(SUITE_DIR, 'celebration-page.html'));
  const body = withStars(canonical.slice(canonical.indexOf('<!doctype html>')), spec);
  const css = spec.css.map((href) => `  <link rel="stylesheet" href="${href}">`).join('\n');
  const scripts = spec.scripts.map((src) => {
    const defer = /suite-chrome\.js$|locale-picker\.js$/.test(src) ? ' defer' : '';
    return `  <script src="${src}"${defer}></script>`;
  }).join('\n');
  const message = { es: '¡Ronda completada!', en: 'Round complete!' };
  const title = (locale) => `${message[locale]} — ${spec.name}`;
  /* prepaint.js puts the title of the page's language in the tab. */
  const titles = Object.keys(message).map((locale) => ` data-title-${locale}="${title(locale)}"`).join('');
  const shell = shellAttrs(spec);
  const header = shell.header;
  const footer = shell.footer.split('data-suite-base="/"').join('data-suite-base="../"');
  return body
    .split('{{APP_NAME}}').join(spec.name)
    .replace('<html lang="es">', htmlTag(spec, 'celebration'))
    .split('{{PREPAINT}}').join(prepaintTag(spec).replace('></script>', `${titles}></script>`))
    .split('{{TITLE}}').join(title('es'))
    .split('{{MESSAGE}}').join(inEveryLocale(message))
    .split('{{MORE}}').join(inEveryLocale({ es: 'A por más', en: 'Go for more' }))
    .split('{{CSS_LINKS}}').join(css)
    .split('{{HEADER_ATTRS}}').join(header)
    .split('{{FOOTER_ATTRS}}').join(footer)
    .split('{{HOME}}').join('/')
    .split('{{SCRIPTS}}').join(scripts);
}

/* The files this script owns in every app: the copied ones and the rendered one. */
function targetsOf(app) {
  const targets = [
    { rel: path.join(app, 'scripts', 'dev', 'serve.js'), canonical: 'serve.js' },
    { rel: path.join(app, 'tests', 'playwright.js'), canonical: 'tests-playwright.js' },
    { rel: path.join(app, 'tests', 'smoke.spec.js'), canonical: 'smoke.spec.js' },
    { rel: path.join(app, 'tests', 'header-problems.js'), canonical: 'header-problems.js' },
    { rel: path.join(app, 'tests', 'shape-smoke.spec.js'), canonical: 'shape-smoke.spec.js' },
    { rel: path.join(app, 'tests', 'config.spec.js'), canonical: 'config.spec.js' }
  ];
  /* The locale picker smoke (drawer, Escape, theme buttons, language dropdown), run with
     `npm run test:picker`. The scaffold (doc/templates) is not an npm app: it is left out. */
  if (app !== 'apptonomia/doc/templates') {
    targets.push({ rel: path.join(app, 'scripts', 'browser', 'picker-smoke.js'), canonical: 'picker-smoke.js' });
  }
  /* The portal has no scripts/checks/check-common.js of its own, so its checker
     (which requires it) stays out of the portal; it is checked by scripts/checks/check.js. */
  if (app !== 'apptonomia') {
    targets.push({ rel: path.join(app, 'scripts', 'checks', 'check-config.js'), canonical: 'check-config.js' });
    targets.push({ rel: path.join(app, 'scripts', 'checks', 'check-secrets.js'), canonical: 'check-secrets.js' });
  }
  const spec = APPS.find((entry) => entry.app === app);
  if (spec) {
    const pickerScript = spec.scripts.find((src) => /locale-picker\.js$/.test(src));
    const pickerCss = spec.css.find((href) => /locale-picker\.css$/.test(href));
    if (pickerScript && pickerCss) {
      targets.push({
        rel: path.join(app, pickerScript.replace(/^\//, '')),
        canonical: path.join('doc', 'templates', 'assets', 'js', 'locale-picker.js'),
        source: path.join(SUITE_ROOT, 'apptonomia', 'doc', 'templates', 'assets', 'js', 'locale-picker.js')
      });
      targets.push({
        rel: path.join(app, pickerCss.replace(/^\//, '')),
        canonical: path.join('doc', 'templates', 'assets', 'css', 'locale-picker.css'),
        source: path.join(SUITE_ROOT, 'apptonomia', 'doc', 'templates', 'assets', 'css', 'locale-picker.css')
      });
    }
      targets.push({
        rel: path.join(app, 'assets', 'js', 'locale-settings.js'),
        canonical: path.join('doc', 'templates', 'assets', 'js', 'locale-settings.js'),
        source: path.join(SUITE_ROOT, 'apptonomia', 'doc', 'templates', 'assets', 'js', 'locale-settings.js')
      });
  }
  return targets;
}

function onlyFilter() {
  const at = process.argv.indexOf('--only');
  if (at === -1) return () => true;
  const names = String(process.argv[at + 1] || '').split(',').filter(Boolean);
  return (app) => names.includes(app);
}

function main() {
  const doApply = process.argv.includes('--apply');
  const wanted = onlyFilter();
  let drift = 0;

  for (const spec of APPS) {
    if (!wanted(spec.app)) continue;

    for (const target of targetsOf(spec.app)) {
      const dest = path.join(SUITE_ROOT, target.rel);
      const expected = readOr(target.source || path.join(SUITE_DIR, target.canonical));
      const current = readOr(dest);
      if (current === expected) {
        console.log(`ok       ${target.rel}`);
        continue;
      }
      drift += 1;
      if (doApply) {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, expected, 'utf8');
        console.log(`${current === null ? 'created ' : 'updated '} ${target.rel}`);
      } else {
        console.log(`${current === null ? 'missing ' : 'drift   '} ${target.rel}`);
      }
    }

    /* The celebration page: rendered with this app's values, as the 404 is. */
    const celebrationRel = path.join(spec.app, 'celebration', 'index.html');
    const celebrationDest = path.join(SUITE_ROOT, celebrationRel);
    const celebrationExpected = renderCelebration(spec);
    const celebrationCurrent = readOr(celebrationDest);
    if (celebrationCurrent === celebrationExpected) {
      console.log(`ok       ${celebrationRel}  [celebration]`);
    } else {
      drift += 1;
      if (doApply) {
        fs.mkdirSync(path.dirname(celebrationDest), { recursive: true });
        fs.writeFileSync(celebrationDest, celebrationExpected, 'utf8');
        console.log(`${celebrationCurrent === null ? 'created ' : 'updated '} ${celebrationRel}  [celebration]`);
      } else {
        console.log(`${celebrationCurrent === null ? 'missing ' : 'drift   '} ${celebrationRel}  [celebration]`);
      }
    }

    /* The 404 page: rendered with this app's values. */
    const rel = path.join(spec.app, '404.html');
    const dest = path.join(SUITE_ROOT, rel);
    const expected = render404(spec);
    const current = readOr(dest);
    if (current === expected) {
      console.log(`ok       ${rel}  [404]`);
      continue;
    }
    drift += 1;
    if (doApply) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, expected, 'utf8');
      console.log(`${current === null ? 'created ' : 'updated '} ${rel}  [404]`);
    } else {
      console.log(`${current === null ? 'missing ' : 'drift   '} ${rel}  [404]`);
    }
  }

  // The locks follow the copies: record them after an apply, so no sync leaves one behind.
  if (doApply && require('./suite-lock.js').refreshCopies() > 0) process.exitCode = 1;
  if (!doApply && drift > 0) {
    console.log(`\n${drift} file(s) differ from scripts/suite/. Run with --apply.`);
    process.exitCode = 1;
  }
}

// The exports come first: suite-lock-files.js reads them while main() runs.
module.exports = { APPS, render404, renderCelebration, targetsOf };

if (require.main === module) main();
