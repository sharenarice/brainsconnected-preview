/* =====================================================================
   BrainsConnected: answer collector (browser side)
   ---------------------------------------------------------------------
   What it does: gives every page one call,
       BC_COLLECT.send(kind, fields)
   that sends one answer to api/collect.php on our server, where it is
   saved for the team (see api/report.php). kind is one of the kinds
   listed in api/config.php: signup, pick, quiz, truefalse.
   Each record also carries the page it came from and an anonymous
   visit code: a random code kept in this browser so one person's quiz
   and signup can be read together. No name or email is attached unless
   the person typed it into the signup form.
   On a copy opened from a laptop (a file:// address) nothing is sent,
   since there is no server to receive it.
   Used by: join.html (through assets/connect.js) and quiz.html.
   Load it before those pages' own scripts.
   ===================================================================== */
(function () {
  'use strict';

  var CONFIG = {
    /* address of the collector. Prefixed for the GitHub Pages preview
       under /brainsconnected-preview/; the live site uses /api/collect.php. */
    endpoint: '/brainsconnected-preview/api/collect.php'
  };

  /* visitCode(): the browser's anonymous code, made once and reused */
  function visitCode() {
    try {
      var code = localStorage.getItem('bc_visit');
      if (!code) { code = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem('bc_visit', code); }
      return code;
    } catch (e) { return ''; }   // private browsing can block storage; the answer still sends
  }

  /* send(kind, fields): posts one record; resolves true when the server saved it */
  function send(kind, fields) {
    if (location.protocol === 'file:') return Promise.resolve(false);
    var record = { kind: kind, page: location.pathname, visit: visitCode() };
    Object.keys(fields || {}).forEach(function (k) { record[k] = fields[k]; });
    return fetch(CONFIG.endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record), keepalive: true   // keepalive lets it finish even if the visitor leaves the page
    }).then(function (r) { return r.ok; }, function () { return false; });
  }

  window.BC_COLLECT = { send: send, live: location.protocol !== 'file:' };
})();
