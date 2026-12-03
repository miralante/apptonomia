  /* suite:answer-round:begin
     Apptonomia answer round. ONE definition for every suite app.
     Canonical source: apptonomia/scripts/suite/answer-round.js. The block between
     the begin/end markers is copied byte-for-byte into assets/js/feedback.js of
     each app by apptonomia/scripts/suite/sync-suite-blocks.js. Never edit a copy by hand.

     Rules (the same in every app):
       - Right answer: the chosen answer stays, the other answers are hidden, and
         the app says it is correct (markCorrect + the app's own success message).
       - Wrong answer: the answers are hidden while the socratic hint is shown;
         the acknowledgement button ("Entendido") brings the answers back. The wrong
         answer stays disabled.
       - Mistakes are never punished and retries are unlimited. */

  /* The label of the acknowledgement button, in the active language. The fallback is the
     Spanish default, used only when the app has no such string. */
  function understoodLabel() {
    var value = window.App.i18n ? App.i18n.t('core.understood') : '';
    return value && value !== 'core.understood' ? value : 'Entendido';
  }

  /* Keeps the reading pause in a stable place, before the option group.
     Activities wrap their options differently, so find the nearest ancestor
     that shares a parent with the zone and put the zone in front of it. */
  function placeZoneBeforeOptions(buttons, zone) {
    var first = buttons && buttons.length ? buttons[0] : null;
    if (!first || !zone || !zone.parentNode) return;

    var optionGroup = first;
    while (optionGroup.parentNode && optionGroup.parentNode !== zone.parentNode) {
      optionGroup = optionGroup.parentNode;
    }
    if (optionGroup.parentNode === zone.parentNode) {
      zone.parentNode.insertBefore(zone, optionGroup);
    }
  }

  /**
   * Pauses the round after a wrong answer. While the hint shows, the round's
   * answers are hidden. Buttons already disabled from an earlier wrong try in
   * this round stay disabled. Shows or reuses the acknowledgement button inside `zone`
   * and focuses it; tapping it shows the answers again, hides the hint and
   * re-enables the buttons this call locked.
   * @param {Element|Element[]|NodeList} buttons - answers of the current round
   * @param {Element} zone - wrap holding the hint (or explanation) text
   * @param {function} [onConfirm] - called after the person taps the acknowledgement button
   * @param {Element} [response] - the response block (the message of the try). It is
   *   emptied when the acknowledgement button is tapped, before onConfirm runs, so the
   *   message of the try never outlives the pause that closes it.
   */
  function lockUntilAck(buttons, zone, onConfirm, response) {
    /* Without a zone there is no acknowledgement button to bring the answers back, so nothing
       is locked: locking here would leave the round with no answer to press. */
    if (!zone) return;
    /* A pause already waiting in this zone (two wrong answers before the acknowledgement) is
       released first, so its buttons and listeners are not lost; the new pause then
       locks them again. */
    if (typeof zone.__suiteRelease === 'function') zone.__suiteRelease();
    var options = buttons && typeof buttons.length === 'number' ? buttons : (buttons ? [buttons] : []);
    var pending = Array.prototype.filter.call(options, function (b) {
      return b && !b.disabled && b.getAttribute('aria-disabled') !== 'true';
    });
    /* `disabled` is enough for native buttons, but some activities use custom
       interactive elements whose click handlers can still run. Capture the
       events as well so no answer can be picked while the pause waits. */
    function blockEvent(event) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    pending.forEach(function (b) {
      b.disabled = true;
      b.setAttribute('aria-disabled', 'true');
      b.classList.add('blocked');
      b.addEventListener('click', blockEvent, true);
      b.addEventListener('keydown', blockEvent, true);
    });
    placeZoneBeforeOptions(options, zone);
    /* The zone holds the hint: it must show, also after an earlier acknowledgement hid it. */
    zone.classList.remove('hidden');
    /* The answers are hidden while the hint shows, not only disabled. */
    var hiddenItems = Array.prototype.filter.call(options, function (b) {
      return b && !b.classList.contains('hidden');
    });
    hiddenItems.forEach(function (b) { b.classList.add('hidden'); });
    var button = zone.querySelector('.btn-got-it');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn btn-got-it';
      zone.appendChild(button);
    }
    button.textContent = understoodLabel();
    button.classList.remove('hidden');
    function release() {
      zone.__suiteRelease = null;
      pending.forEach(function (b) {
        b.removeEventListener('click', blockEvent, true);
        b.removeEventListener('keydown', blockEvent, true);
        b.disabled = false;
        b.removeAttribute('aria-disabled');
        b.classList.remove('blocked');
      });
      hiddenItems.forEach(function (b) { b.classList.remove('hidden'); });
    }
    zone.__suiteRelease = release;
    button.onclick = function () {
      release();
      button.classList.add('hidden');
      zone.classList.add('hidden');
      if (response) {
        response.textContent = '';
        response.className = 'feedback';
      }
      if (onConfirm) onConfirm();
    };
    button.focus();
  }

  /**
   * A right answer is final: the chosen answer stays as it is, the other answers
   * are hidden and none of them can be pressed. The caller marks the answer
   * and says it is correct.
   * @param {Element} control - the answer the person chose
   * @param {Element|Element[]|NodeList} buttons - all the answers of the round
   */
  function markCorrect(control, buttons) {
    var options = buttons && typeof buttons.length === 'number' ? buttons : (buttons ? [buttons] : []);
    Array.prototype.forEach.call(options, function (b) {
      if (!b || b === control) return;
      b.classList.add('hidden');
      b.disabled = true;
      b.setAttribute('aria-disabled', 'true');
    });
    if (control) {
      control.disabled = true;
      control.setAttribute('aria-disabled', 'true');
    }
  }

  window.App.feedback.lockUntilAck = lockUntilAck;
  window.App.feedback.markCorrect = markCorrect;
  /* suite:answer-round:end */
