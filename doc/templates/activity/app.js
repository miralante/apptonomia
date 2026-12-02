/* {{DISPLAY_EN}} — example activity: a round of questions with three answers.

   This is the scaffold of an activity page. It shows the three blocks of the
   answer round, in the order of the suite:
     right try   the chosen answer stays, the others hide, the app says it is right,
                 a star is kept, and «Siguiente →» shows at once (no pause)
     wrong try   the answer is disabled and the hint shows; the other answers wait
                 for «Entendido» (App.feedback.lockUntilAck, feedback.js)
     second miss the explanation of the item replaces the hint, in the same block
   A wrong try is never punished. The round ends with the achievement screen
   (App.feedback.celebrate); «A por más» starts a new round.

   The content is in data.js (ACTIVITY_DATA). Stars are kept under STORAGE_PREFIX,
   so the gear drawer's reset clears them with the rest of the app's data. */
(function () {
  'use strict';

  var STORAGE_PREFIX = '{{SLUG}}:';
  var ROUND_SIZE = 3;
  var SECOND_MISS_AT = 2;

  function byId(id) { return document.getElementById(id); }

  var el = {
    question: byId('question'),
    options: byId('options'),
    helpBlock: byId('helpBlock'),
    hint: byId('hint'),
    feedback: byId('feedback'),
    btnNext: byId('btnNext'),
    progressFill: byId('progressFill'),
    progressText: byId('progressText'),
    stars: byId('stars')
  };

  var items = [];
  var idx = 0;
  var current = null;
  var attempts = 0;
  var solved = false;
  var controls = [];

  function locale() { return App.i18n.locale(); }
  function bank() { return (window.ACTIVITY_DATA && ACTIVITY_DATA[locale()]) || ACTIVITY_DATA.es; }

  function shuffle(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i -= 1) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    return copy;
  }

  /* ---- stars: kept on this device, under the app's prefix ---- */
  function readStars() {
    try { return Number(localStorage.getItem(STORAGE_PREFIX + 'stars')) || 0; } catch (e) { return 0; }
  }
  function addStar() {
    try { localStorage.setItem(STORAGE_PREFIX + 'stars', String(readStars() + 1)); } catch (e) { /* no storage: the star is still shown */ }
  }
  function paintStars() {
    if (el.stars && window.App.chrome) App.chrome.paintStars(readStars(), el.stars);
  }

  function paintProgress() {
    if (el.progressFill) el.progressFill.style.width = ((idx / items.length) * 100) + '%';
    if (el.progressText) el.progressText.textContent = (idx + 1) + ' / ' + items.length;
  }

  /* A new round: the items are drawn again, the first one is shown. */
  function start() {
    items = shuffle(bank()).slice(0, ROUND_SIZE);
    idx = 0;
    render();
  }

  /* Draws the item at idx and resets the state of the try. */
  function render() {
    current = items[idx];
    solved = false;
    attempts = 0;
    controls = [];
    el.question.textContent = current.text;
    el.options.innerHTML = '';
    el.feedback.textContent = '';
    el.feedback.className = 'feedback';
    el.helpBlock.classList.add('hidden');
    el.hint.textContent = '';
    el.btnNext.classList.add('hidden');

    shuffle(current.options.map(function (text, index) {
      return { text: text, index: index };
    })).forEach(function (op) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-option';
      btn.textContent = op.text;
      btn.addEventListener('click', function () { choose(btn, op.index); });
      el.options.appendChild(btn);
      controls.push(btn);
    });
    paintProgress();
    paintStars();
  }

  function choose(btn, index) {
    if (solved || btn.disabled) return;
    if (index === current.correct) right(btn);
    else wrong(btn, index);
  }

  function right(btn) {
    solved = true;
    App.feedback.markCorrect(btn, controls);
    btn.classList.add('correct');
    el.helpBlock.classList.add('hidden');
    App.feedback.success(el.feedback);
    addStar();
    paintStars();
    el.btnNext.classList.remove('hidden');
    el.btnNext.focus();
  }

  function wrong(btn, index) {
    attempts += 1;
    btn.classList.add('encourage');
    btn.disabled = true;
    App.feedback.encourage(el.feedback);
    var hint = current.hints[index];
    el.hint.textContent = (hint ? App.i18n.t('activity.hintLabel') + ' ' + hint : '');
    /* The other answers wait for «Entendido»; it also clears the message of the try. */
    App.feedback.lockUntilAck(controls, el.helpBlock, function () {
      if (attempts >= SECOND_MISS_AT) showExplanation();
    }, el.feedback);
  }

  /* After the second wrong try, the explanation of the item replaces the hint. */
  function showExplanation() {
    el.hint.textContent = current.explanation;
    el.helpBlock.classList.remove('hidden');
  }

  el.btnNext.addEventListener('click', function () {
    idx += 1;
    if (idx < items.length) render();
    else finish();
  });

  /* The progress line of the achievement screen: "Ya tienes X estrellas · A por las Y
     estrellas" (the stars engine, as in the other apps of the suite). The activity gives
     a star for every right answer, so the line goes with the star the screen
     congratulates. */
  function starLine() {
    if (!window.ApptonomiaStars) return '';
    return window.ApptonomiaStars.line(readStars(), {
      reached: App.i18n.t('stars.reached'),
      goal: App.i18n.t('stars.goal')
    });
  }

  function finish() {
    if (el.progressFill) el.progressFill.style.width = '100%';
    if (el.progressText) el.progressText.textContent = items.length + ' / ' + items.length;
    App.feedback.celebrate(App.i18n.t('core.roundComplete'), start, starLine());
  }

  start();
})();
