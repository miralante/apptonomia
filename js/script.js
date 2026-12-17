/* Apptonomia — landing behaviour that sits next to the shared i18n engine
   (js/i18n.js). The engine owns the locale and the translation. This file
   adds only what the landing needs on top of it:
     - the in-place language change from the shared picker (see onChange);
     - the footer injector used by about/ and legal/;
     - a reload when the page comes back from the back-forward cache, so the
       links and availability match the published version. */
(function () {
  'use strict';

  /* Language change from the shared ⚙️ drawer. The picker calls
     App.i18n.setLocale(), which saves the choice; because this hook is
     registered, the engine does not reload. We then re-apply the page here.

     ?lang= is resolved by the engine before the saved choice, so it is removed
     from the address bar first. Otherwise a page opened as ?lang=es would stay
     Spanish after the reader picks English. */
  window.LocalePicker = window.LocalePicker || {};
  window.LocalePicker.onChange = function (locale) {
    try {
      var url = new URL(window.location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.delete('lang');
        window.history.replaceState(null, '', url.pathname + url.search + url.hash);
      }
    } catch (e) { /* ignore: an odd URL keeps its parameter */ }
    document.documentElement.lang = locale;
    App.i18n.apply(document);
  };

  /* Firefox can restore a page snapshot from its session history without
     revalidating the HTML. On restoration, request the current document so
     the portal's links and availability state match the published version. */
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) window.location.reload();
  });

  /* ---------------------------------------------------------------
    * Shared footer injector (apptonomia is a static landing; the
    * core is intentionally minimal — no assets/js/utils.js — so
    * injectFooter lives here rather than in a separate utils module.
    * Fills any <footer data-footer-app>...</footer> marker with the
    * canonical one-link "back to portal" footer used by about/ and
    * legal/. Idempotent: a footer that already has child elements is
    * skipped.
    * --------------------------------------------------------------- */

  function injectFooter() {
    var footers = document.querySelectorAll('footer[data-footer-app]');
    for (var i = 0; i < footers.length; i++) {
      var footer = footers[i];
      if (footer.childNodes && footer.childNodes.length > 0) continue;
      var i18nKey = footer.getAttribute('data-footer-key') || 'about.footerPortal';
      var extraClass = footer.getAttribute('data-footer-class');
      if (extraClass) footer.className = (footer.className ? footer.className + ' ' : '') + extraClass;
      footer.innerHTML = '<a class="btn btn-secondary-alt" href="../index.html" data-i18n="' + i18nKey + '"></a>';
      /* Re-apply the active locale's text to the freshly inserted node. */
      var a = footer.querySelector('[data-i18n]');
      if (a) {
        var value = App.i18n.t(i18nKey);
        if (value) a.textContent = value;
      }
    }
  }

  /* The engine has already translated the page at DOMContentLoaded (its own
     listener runs first, since js/i18n.js loads before this file). The footer
     is the only part inserted after that, so it is the only part left here. */
  document.addEventListener('DOMContentLoaded', injectFooter);
})();
