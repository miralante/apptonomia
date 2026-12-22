/* ==========================================================================
   Apptonomia — Deck institucional (deck/app.js)
   Navegación por teclado (←/→, Inicio/Fin, Espacio), buttons, contador
   de slide y selector de idioma (es/en) sobre los strings declarados en
   strings.es.js / strings.en.js. Sin dependencias, accesible por diseño.

   Idioma: el motor compartido (assets/js/i18n.js, window.App.i18n) resuelve el
   idioma y traduce data-i18n / data-i18n-aria / data-i18n-meta. Este
   script solo repinta el deck cuando se cambia el idioma desde el cajón.
   - Sin frameworks, sin librerías.
   ========================================================================== */

(function () {
  'use strict';

  // ---------------------------------------------------------------------
  // i18n: the shared engine (assets/js/i18n.js) resolves the locale and translates
  // the page. This script only repaints in place when the reader changes it
  // from the drawer (see LocalePicker.onChange below).
  // ---------------------------------------------------------------------
  function repaint(locale) {
    document.documentElement.lang = locale;
    window.App.i18n.apply(document);
  }

  // ---------------------------------------------------------------------
  // Navegación por slides
  // ---------------------------------------------------------------------
  var slides = [];
  var current = 0;

  function collectSlides() {
    slides = Array.prototype.slice.call(
      document.querySelectorAll('.deck-stage > .slide')
    );
  }

  function updateCounter() {
    var n = current + 1;
    var total = slides.length;
    var n1 = document.getElementById('slideNum');
    var n2 = document.getElementById('slideNumFoot');
    var t1 = document.getElementById('slideTotal');
    var t2 = document.getElementById('slideTotalFoot');
    if (n1) n1.textContent = String(n);
    if (n2) n2.textContent = String(n);
    if (t1) t1.textContent = String(total);
    if (t2) t2.textContent = String(total);
  }

  function goTo(idx) {
    if (!slides.length) return;
    if (idx < 0) idx = 0;
    if (idx > slides.length - 1) idx = slides.length - 1;
    current = idx;
    var target = slides[current];
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    // marca visual del slide activo
    for (var i = 0; i < slides.length; i++) {
      slides[i].classList.toggle('is-active', i === current);
    }
    updateCounter();
  }

  function next() { goTo(current + 1); }
  function prev() { goTo(current - 1); }

  // ---------------------------------------------------------------------
  // Atajos de teclado
  // ---------------------------------------------------------------------
  function onKey(e) {
    // No interceptar si el foco está en un campo editable (no hay, pero
    // por si en el futuro se añade un campo de búsqueda, por ejemplo).
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable)) {
      return;
    }
    switch (e.key) {
      case 'ArrowRight':
      case 'PageDown':
      case ' ': // Space
        e.preventDefault();
        next();
        break;
      case 'ArrowLeft':
      case 'PageUp':
        e.preventDefault();
        prev();
        break;
      case 'Home':
        e.preventDefault();
        goTo(0);
        break;
      case 'End':
        e.preventDefault();
        goTo(slides.length - 1);
        break;
      case 'Escape':
        // Lleva al inicio si se ha done scroll fuera del scenario.
        if (window.scrollY > 100) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        break;
      default:
        break;
    }
  }

  // ---------------------------------------------------------------------
  // Selector de idioma
  // ---------------------------------------------------------------------
  /* The drawer's picker saves the choice (App.i18n.setLocale) and then calls
     this hook. The engine does not reload the page when the hook exists, so the
     deck is repainted here and keeps its slide position. */
  document.addEventListener('DOMContentLoaded', function () {
    if (!window.LocalePicker || typeof window.LocalePicker.repaint !== 'function') return;
    window.LocalePicker.repaint(repaint);
  });

  // ---------------------------------------------------------------------
  // Botones prev / next / print
  // ---------------------------------------------------------------------
  function bindNavButtons() {
    var prevBtn = document.getElementById('btnPrev');
    var nextBtn = document.getElementById('btnNext');
    var printBtn = document.getElementById('btnPrint');
    if (prevBtn) prevBtn.addEventListener('click', prev);
    if (nextBtn) nextBtn.addEventListener('click', next);
    if (printBtn) {
      printBtn.addEventListener('click', function () {
        // Pequeño truco: hacer scroll al inicio antes de imprimir para
        // que el paginado refleje el orden natural de los slides.
        window.scrollTo(0, 0);
        // Pequeño delay para que el navegador aplique el scroll antes del
        // diálogo de impresión (algunos navegadores lo necesitan).
        setTimeout(function () {
          try { window.print(); } catch (e) { /* ignore */ }
        }, 50);
      });
    }
  }

  // ---------------------------------------------------------------------
  // Scroll-spy: actualiza el contador según la slide visible
  // ---------------------------------------------------------------------
  var scrollRaf = null;
  function onScroll() {
    if (scrollRaf) return;
    scrollRaf = window.requestAnimationFrame(function () {
      scrollRaf = null;
      if (!slides.length) return;
      var stageTop = 0;
      var stageEl = document.querySelector('.deck-stage');
      if (stageEl) {
        var rect = stageEl.getBoundingClientRect();
        stageTop = rect.top + window.scrollY;
      }
      // Centro de la viewport como referencia.
      var pivot = window.scrollY + window.innerHeight * 0.35;
      var bestIdx = 0;
      var bestDist = Infinity;
      for (var i = 0; i < slides.length; i++) {
        var sRect = slides[i].getBoundingClientRect();
        var sTop = sRect.top + window.scrollY;
        var dist = Math.abs(sTop - pivot);
        if (dist < bestDist) { bestDist = dist; bestIdx = i; }
      }
      if (bestIdx !== current) {
        current = bestIdx;
        for (var j = 0; j < slides.length; j++) {
          slides[j].classList.toggle('is-active', j === current);
        }
        updateCounter();
      }
    });
  }

  // ---------------------------------------------------------------------
  // Init
  // ---------------------------------------------------------------------
  function init() {
    collectSlides();
    repaint(window.App.i18n.locale());
    bindNavButtons();
    updateCounter();
    // Marcar la primera slide como activa.
    if (slides[0]) slides[0].classList.add('is-active');
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
