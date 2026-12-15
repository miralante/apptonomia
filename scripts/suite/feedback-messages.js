/* suite:feedback-messages:begin
   Apptonomia feedback messages. ONE definition for every suite app.
   Canonical source: apptonomia/scripts/suite/feedback-messages.js. The block between the
   markers is copied byte for byte into assets/js/feedback.js of each app by
   apptonomia/scripts/suite/sync-suite-blocks.js. Never edit a copy by hand.

   The standard (calculia is the model):
     - a right try: the phrase of feedback.success («¡Muy bien!») and the 👍 thumb. The
       explanation of the answer, when the activity gives one, is written on the line below;
     - a wrong try: the phrase of feedback.encourage («Casi. ¡Inténtalo otra vez!») and the 👀
       eyes. The hint of the activity, when there is one, is written on the line below;
     - never a red message and never the word «incorrecto»; the same icons in every app.

   The app supplies, OUTSIDE this block, in its own feedback.js:
     successSound()   plays the soft right-answer sound
     encourageSound() plays the soft, neutral encouragement sound (never harsh)
     noteMistake()    (optional) tells the app that the round had a mistake
   The phrases and icons are not in the app's strings: they are the same in every app. */

  /* The hint icon the strings carry is left out of the hint: the phrase and the hint are two
     different things, and an icon in the middle of the message would blur them. */
  var HINT_ICON = '🤔';
  function withoutHintIcon(texto) {
    var t = String(texto || '');
    if (t.indexOf(HINT_ICON) === 0) t = t.slice(HINT_ICON.length);
    return t.replace(/^\s+/, '');
  }

  /**
   * Positive reinforcement in a feedback zone (element with aria-live).
   * @param {Element} [zona] - element to write the message into
   * @param {string} [detail] - the explanation of the answer, when the activity gives one
   * @returns {string} the phrase used
   */
  function success(zona, detail) {
    var msg = window.App.i18n ? App.i18n.t('feedback.success') : '';
    if (zona) {
      zona.textContent = '';
      var span = document.createElement('span');
      /* The praise and the explanation of the answer are two different things: the praise is
         the greeting and the explanation is what to take from the answer, so they are written
         on two lines and the explanation is the one that stands out. Without an explanation the
         praise alone keeps the big line, so a right answer is never a small line. */
      var explanation = String(detail || '').trim();
      if (explanation) {
        var praise = document.createElement('span');
        praise.className = 'feedback-praise';
        praise.textContent = msg + ' 👍';
        span.appendChild(praise);
        var detailSpan = document.createElement('span');
        detailSpan.className = 'feedback-detail';
        detailSpan.textContent = explanation;
        span.appendChild(detailSpan);
      } else {
        span.className = 'feedback-main';
        span.textContent = msg + ' 👍';
      }
      zona.appendChild(span);
      zona.classList.remove('encourage');
      zona.classList.add('success');
    }
    successSound();
    return msg;
  }

  /**
   * Encouragement message after a mistake. Never punitive.
   * @param {Element} [zona]
   * @param {string} [hint] - the hint of the activity, written on the line below the phrase
   * @returns {string} the phrase used
   */
  function encourage(zona, hint) {
    if (typeof noteMistake === 'function') noteMistake();
    /* One phrase for the whole suite: the same gentle nudge every time. */
    var msg = window.App.i18n ? App.i18n.t('feedback.encourage') : '';
    if (zona) {
      zona.textContent = '';
      var span = document.createElement('span');
      /* The phrase and the hint of the activity are two different things: the phrase is the
         gentle nudge and the hint is what to do next, so they are written on two lines and the
         hint is the one that stands out. */
      var hintText = withoutHintIcon(hint);
      if (hintText) {
        var phrase = document.createElement('span');
        phrase.className = 'feedback-phrase';
        phrase.textContent = msg + ' 👀';
        span.appendChild(phrase);
        var hintSpan = document.createElement('span');
        hintSpan.className = 'feedback-hint';
        hintSpan.textContent = hintText;
        span.appendChild(hintSpan);
      } else {
        /* Without a hint the phrase is the whole message: it takes the big line (.feedback-main,
           the same class as the praise of a right try). */
        span.className = 'feedback-main';
        span.textContent = msg + ' 👀';
      }
      zona.appendChild(span);
      zona.classList.remove('success');
      zona.classList.add('encourage');
    }
    encourageSound();
    return msg;
  }
  /* suite:feedback-messages:end */
