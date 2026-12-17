/* Apptonomia — pre-paint translation pass.
   Loaded synchronously at the end of <body>, after js/i18n.js and both strings
   files, so it runs while the body is parsed, before the first paint. An
   English-speaking visitor never sees a flash of Spanish copy, even though the
   HTML source carries the Spanish text as its fallback.

   The engine translates at DOMContentLoaded too; this pass exists only to make
   the first paint correct. It is external (not inline) because the CSP is
   script-src 'self'. */
(function () {
  'use strict';

  if (!window.App || !App.i18n) return;
  document.documentElement.lang = App.i18n.locale();
  App.i18n.apply(document);
})();
