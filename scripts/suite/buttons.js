  /* suite:buttons:begin
     Suite buttons made by script. ONE definition for every suite app.
     Canonical source: apptonomia/scripts/suite/buttons.js. The block between the begin/end
     markers is copied byte-for-byte into assets/js/feedback.js of each app by
     apptonomia/scripts/suite/sync-suite-blocks.js. Never edit a copy by hand.

     Rule: a script that needs a button calls App.buttons.create(classes). It never calls
     document.createElement('button') itself, so every button is made the same way: type
     "button", the classes the caller gives, and nothing else.
       - create()                  -> class "btn": an action. Its look is the app's branding
                                      (--accent, --color-on-accent), from its branding stylesheet.
       - create('btn btn-secondary') or create('option-btn') -> the caller's own look (a variant
                                      that is not a branded action, such as a keypad key or an answer option).
     The caller sets the text and the listeners, as it always did. */

  window.App = window.App || {};

  function create(classes) {
    var button = document.createElement('button');
    button.type = 'button';
    button.className = classes || 'btn';
    return button;
  }

  window.App.buttons = { create: create };
  /* suite:buttons:end */
