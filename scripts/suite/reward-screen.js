  /* suite:reward-screen:begin
     Apptonomia closing screen of an activity. ONE definition for every suite app.
     Canonical source: apptonomia/scripts/suite/reward-screen.js. The block between
     the begin/end markers is copied byte for byte into assets/js/feedback.js of each
     app by apptonomia/scripts/suite/sync-suite-blocks.js. Never edit a copy by hand.

     The reward is the stars won, with a short summary. Nothing else is shown here
     (no money, no points, no ranking). */

  /**
   * Writes the closing reward into `container`, replacing what it held.
   * @param {Element} container - element that holds the summary of the round
   * @param {number} stars - stars the person has
   * @param {string} summary - the summary sentence of the round
   */
  function paintReward(container, stars, summary) {
    if (!container) return;
    container.textContent = '';
    /* The element names cannot be `stars` and `text`: they would shadow the
       parameters of the same name and the stars count would be lost. */
    var starsEl = document.createElement('span');
    starsEl.className = 'reward-stars';
    starsEl.textContent = stars + ' ⭐';
    var summaryEl = document.createElement('span');
    summaryEl.className = 'reward-summary';
    summaryEl.textContent = summary || '';
    container.appendChild(starsEl);
    container.appendChild(summaryEl);
  }

  window.App.feedback.paintReward = paintReward;
  /* suite:reward-screen:end */
