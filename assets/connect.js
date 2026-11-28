/* =====================================================================
   BrainsConnected: shared Connect features
   ---------------------------------------------------------------------
   What this file does, in page order:
     1. CONFIG      Events, social profiles, and the signup form (its
                    question, topics, messages, and where it sends data).
                    This is the only part anyone should need to edit.
     2. Events      Fills every element with [data-bc-events] with the
                    upcoming events. Past events drop off by themselves,
                    and the whole section (the element marked
                    [data-bc-events-section]) hides when none are left.
     3. Socials     Fills [data-bc-socials] with follow links.
     4. Send and save   Two small helpers the signup thank-you
                    uses: send the question to a friend (the
                    phone's share sheet, or a copied link), and save the
                    site (the right bookmark step for this device).
     5. Signup      Draws the one signup form into every [data-bc-signup]
                    spot (join.html) and sends it.
                    The question "Which would you try first?"
                    is part of this form, so a vote always arrives with
                    an email, and every signup carries the vote.
   Used by: join.html (events, socials, signup, sponsor request).
   Saving goes through assets/collect.js (load it first), which sends each
   signup and each picked answer to api/collect.php on our server.
   connect.html is an old address that forwards to join.html. Depends on nothing else;
   styles live in assets/site.css under "Signup form" and "Connect page".
   ===================================================================== */
(function () {
  'use strict';

  /* ===== 1. CONFIG ===== */
  var CONFIG = {
    /* Upcoming events. Each needs a start and end in local San Francisco time
       (ISO format with the -08:00 offset in winter). rsvpUrl may stay empty
       until a registration page exists; the card then points to the newsletter. */
    events: [
      {
        title: 'BrainsConnected Launch',
        start: '2026-12-09T18:00:00-08:00',
        end: '2026-12-09T21:00:00-08:00',
        when: 'Wednesday, December 9, 2026 · 6 to 9 PM',
        place: 'Frontier Tower, Floor 2 · 995 Market Street, San Francisco',
        blurb: 'Meet the people who buy, build, and study consumer neurotech, all in one room.',
        rsvpUrl: 'https://luma.com/brains-connected-launch-event'   /* the event's public Luma page (Nov 27, 2026), without the personal ?pk= key from the shared invite link */
      }
    ],
    /* Social profiles. A profile shows only when its url is filled in.
       [CHECK: confirm each url before launch; leave a url empty to hide it.] */
    socials: [
      /* Jim's accounts, the same two as the footer on every page (November 27, 2026). */
      { name: 'X',         handle: '@neurotechwriter',   url: 'https://twitter.com/neurotechwriter' },
      { name: 'LinkedIn',  handle: 'Neurotech Reports',  url: 'https://www.linkedin.com/company/neurotechreports/' },
      { name: 'Instagram', handle: '@brainsconnected', url: '' },
      { name: 'Bluesky',   handle: '@brainsconnected', url: '' },
      { name: 'Threads',   handle: '@brainsconnected', url: '' },
      { name: 'TikTok',    handle: '@brainsconnected', url: '' },
      { name: 'Mastodon',  handle: '@brainsconnected', url: '' }
    ],
    /* The signup form, drawn the same way on every page that has a
       [data-bc-signup] spot. Each signup is saved on our server (through
       assets/collect.js and api/collect.php) with: email, first_name,
       first_try (the question below), interest (every topic ticked), and
       source (which page it came from, such as "join"). Picking an answer
       is also saved on its own, as a "pick", so answers count even before
       an email. The team reads them at brainsconnected.com/api/report.php. */
    signup: {
      /* The question everyone answers. reaction is what shows the moment
         someone picks that answer. */
      question: {
        name: 'first_try',
        legend: 'Which would you try first?',
        options: [
          { value: 'language', label: 'Learn a new language in days', reaction: 'Language learning is one of the ideas our founder flagged from the start.' },
          { value: 'dreams',   label: 'Record my dreams and replay them', reaction: 'Dream recording keeps coming up. You are in good company.' },
          { value: 'focus',    label: 'Train focus like a muscle', reaction: 'Focus training is where many of today\'s devices already shine.' },
          { value: 'other',    label: 'Something else entirely', reaction: 'The best answer might be the one nobody has said out loud yet.' }
        ],
        /* added after every reaction, so a vote leads to the email field */
        countIt: 'Add your email below so your answer counts. People on the list see the results first.'
      },
      /* Topics and interest groups, tucked behind "Choose your topics". */
      topics: {
        name: 'interest',
        summary: 'Choose your topics (optional)',
        options: [
          { value: 'sleep', label: 'Sleep' }, { value: 'focus', label: 'Focus' },
          { value: 'meditation', label: 'Meditation' }, { value: 'gaming', label: 'Gaming' },
          { value: 'dreams', label: 'Dreams' }, { value: 'creativity', label: 'Creativity' },
          { value: 'buying', label: 'Buying a device' }, { value: 'events', label: 'Events' },
          { value: 'sponsor', label: 'Sponsor information' }
        ]
      },
      button: 'Sign up for our free newsletter',
      privacy: 'We send email only about BrainsConnected, and you can leave the list at any time.',
      messages: {
        /* shown on a copy opened from a laptop, where there is no server to save to */
        preview: 'This is a preview copy of the site, so nothing was saved. On brainsconnected.com this signs you up.',
        success: 'You are on the list. Watch your inbox for a welcome note.',
        failure: 'That did not go through. Please try again in a minute.'
      },
      /* What the "Send the question" button passes along: the question
         itself and a link straight to the signup form on join.html. */
      send: {
        button: 'Send the question to a friend',
        title: 'Which would you try first?',
        text: 'Which would you try first: learn a new language in days, record your dreams and replay them, or train focus like a muscle?',
        path: 'join.html#signup'
      }
    }
  };
  window.BC_CONNECT = CONFIG;

  /* small helper: build an element with a class and text */
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }

  /* ===== 2. Events ===== */
  /* upcomingEvents(): events whose end time is still ahead, soonest first */
  function upcomingEvents() {
    var now = Date.now();
    return CONFIG.events.filter(function (ev) { return new Date(ev.end).getTime() > now; })
      .sort(function (a, b) { return new Date(a.start) - new Date(b.start); });
  }
  /* renderEvents(): one card per upcoming event; hides the section when there are none */
  function renderEvents() {
    var list = upcomingEvents();
    document.querySelectorAll('[data-bc-events-section]').forEach(function (sec) { sec.hidden = list.length === 0; });
    document.querySelectorAll('[data-bc-events]').forEach(function (box) {
      box.textContent = '';
      list.forEach(function (ev) {
        var card = el('article', 'event-card');
        card.appendChild(calendarIcon(ev.start));
        var body = el('div', 'event-card__body');
        body.appendChild(el('h3', 'event-card__title', ev.title));
        body.appendChild(el('p', 'event-card__when', ev.when));
        body.appendChild(el('p', 'event-card__place', ev.place));
        body.appendChild(el('p', 'event-card__blurb', ev.blurb));
        var a = el('a', 'btn btn-primary event-card__cta', ev.rsvpUrl ? 'RSVP on Luma' : 'Get the RSVP link by email');
        a.href = ev.rsvpUrl || signupHref();
        body.appendChild(a);
        card.appendChild(body);
        box.appendChild(card);
      });
    });
  }
  /* signupHref(): the signup form on this page if there is one, otherwise the one on join.html */
  function signupHref() {
    var spot = document.querySelector('[data-bc-signup]');
    return spot && spot.id ? '#' + spot.id : 'join.html#signup';
  }
  /* calendarIcon(): a small month and day tile, so the card is never all words */
  function calendarIcon(iso) {
    var d = new Date(iso);
    var month = d.toLocaleString('en-US', { month: 'short', timeZone: 'America/Los_Angeles' }).toUpperCase();
    var day = d.toLocaleString('en-US', { day: 'numeric', timeZone: 'America/Los_Angeles' });
    var tile = el('div', 'event-card__date'); tile.setAttribute('aria-hidden', 'true');
    tile.appendChild(el('span', 'event-card__month', month));
    tile.appendChild(el('span', 'event-card__day', day));
    return tile;
  }

  /* ===== 3. Socials ===== */
  /* renderSocials(): one link per profile that has a url */
  function renderSocials() {
    document.querySelectorAll('[data-bc-socials]').forEach(function (box) {
      box.textContent = '';
      CONFIG.socials.filter(function (s) { return s.url; }).forEach(function (s) {
        var a = el('a', 'social-link');
        a.href = s.url; a.rel = 'me noopener'; a.target = '_blank';
        a.appendChild(el('span', 'social-link__dot')).setAttribute('aria-hidden', 'true');
        a.appendChild(el('span', 'social-link__name', s.name));
        a.appendChild(el('span', 'social-link__handle', s.handle));
        box.appendChild(a);
      });
    });
  }

  /* ===== 4. Send and save ===== */
  /* siteUrl(path): the full address of a page on this site, from wherever the visitor is now. */
  function siteUrl(path) { return location.href.replace(/[#?].*$/, '').replace(/[^/]*$/, '') + path; }

  /* sendQuestion(out): passes the question and its link along: the phone's share sheet where there is
     one, otherwise the link goes on the clipboard. out is the line that says what happened. */
  function sendQuestion(out) {
    var s = CONFIG.signup.send, url = siteUrl(s.path);
    var say = function (t) { if (out) { out.textContent = t; out.hidden = false; } };
    if (navigator.share) {
      navigator.share({ title: s.title, text: s.text, url: url }).catch(function () {});
      return;
    }
    var copy = navigator.clipboard ? navigator.clipboard.writeText(s.text + ' ' + url) : Promise.reject();
    copy.then(function () { say('Link copied. Paste it into a message to a friend.'); },
              function () { say('Copy this link to send it: ' + url); });
  }

  /* bookmarkHint(): browsers do not let a page bookmark itself, so this is the one step that works
     on this visitor's device. */
  function bookmarkHint() {
    var ua = navigator.userAgent, mac = /Mac|iPhone|iPad/.test(navigator.platform || ua);
    var phone = /Android|iPhone|iPad|Mobile/.test(ua);
    if (phone && /iPhone|iPad/.test(ua)) return 'Tap the Share button, then Add Bookmark or Add to Home Screen.';
    if (phone) return 'Open your browser menu (three dots), then tap the star or Add to Home screen.';
    return 'Press ' + (mac ? 'Command (⌘) + D' : 'Ctrl + D') + ' now to bookmark BrainsConnected.';
  }

  /* wireSend(): every [data-bc-send] button sends the question; its note is the element named in
     aria-controls. Used by the signup thank-you. */
  function wireSend(root) {
    (root || document).querySelectorAll('[data-bc-send]').forEach(function (btn) {
      btn.addEventListener('click', function () { sendQuestion(document.getElementById(btn.getAttribute('aria-controls'))); });
    });
    (root || document).querySelectorAll('[data-bc-bookmark]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var out = document.getElementById(btn.getAttribute('aria-controls'));
        if (out) { out.textContent = bookmarkHint(); out.hidden = false; }
      });
    });
  }

  /* ===== 5. Signup ===== */
  /* esc(text): makes config text safe to place inside the form's HTML. */
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* formHtml(id): the form's markup, built from CONFIG.signup so every page shows the same fields.
     Order: the question (the hook), email, first name, then the topics tucked behind a toggle. */
  function formHtml(id) {
    var c = CONFIG.signup, q = c.question, t = c.topics;
    return '<form class="signup-form" novalidate>' +
      '<fieldset class="field signup-question"><legend class="signup-question__legend">' + esc(q.legend) + '</legend>' +
        '<div class="choice-list">' + q.options.map(function (o) {
          return '<label class="choice"><input type="radio" name="' + esc(q.name) + '" value="' + esc(o.value) + '"><span>' + esc(o.label) + '</span></label>';
        }).join('') + '</div>' +
        '<p class="signup-reaction" role="status" aria-live="polite"></p></fieldset>' +
      '<div class="field"><label for="' + id + '-email">Email</label>' +
        '<input id="' + id + '-email" name="email" type="email" autocomplete="email" required></div>' +
      '<div class="field"><label for="' + id + '-name">First name <span class="optional">(optional)</span></label>' +
        '<input id="' + id + '-name" name="first_name" type="text" autocomplete="given-name"></div>' +
      '<details class="signup-topics"><summary>' + esc(t.summary) + '</summary><div class="check-grid">' +
        t.options.map(function (o) {
          return '<label><input type="checkbox" name="' + esc(t.name) + '" value="' + esc(o.value) + '"> ' + esc(o.label) + '</label>';
        }).join('') + '</div></details>' +
      '<div class="hp" aria-hidden="true"><label>Leave this box empty <input name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<button class="btn btn-primary" type="submit">' + esc(c.button) + '</button>' +
      '<p class="signup-msg" role="status" aria-live="polite"></p>' +
      '<p class="fine-print">' + esc(c.privacy) + '</p>' +
    '</form>';
  }

  /* thanksHtml(id, text): what replaces the form after a signup: the message, then the two easy next
     steps (send the question to a friend, save the site), each with a line that says what happened. */
  function thanksHtml(id, text) {
    return '<div class="signup-thanks" tabindex="-1"><p class="signup-thanks__msg">' + esc(text) + '</p>' +
      '<div class="signup-thanks__actions">' +
        '<button type="button" class="btn btn-primary" data-bc-send aria-controls="' + id + '-note">' + esc(CONFIG.signup.send.button) + '</button>' +
        '<button type="button" class="btn btn-outline-primary" data-bc-bookmark aria-controls="' + id + '-note">Save this site</button>' +
      '</div><p class="signup-thanks__note" id="' + id + '-note" role="status" aria-live="polite" hidden></p></div>';
  }

  /* renderSignup(spot): draws the form into one [data-bc-signup] spot and wires it. The attribute's
     value (join, ...) is sent as "source", so the list shows where each signup came from. */
  function renderSignup(spot) {
    var c = CONFIG.signup, id = 'su-' + (spot.getAttribute('data-bc-signup') || 'form');
    spot.innerHTML = formHtml(id);
    var form = spot.querySelector('form'), msg = spot.querySelector('.signup-msg'), react = spot.querySelector('.signup-reaction');
    // Picking an answer shows its reaction right away, then points to the email field.
    form.querySelectorAll('input[name="' + c.question.name + '"]').forEach(function (r) {
      r.addEventListener('change', function () {
        var o = c.question.options.filter(function (x) { return x.value === r.value; })[0];
        react.textContent = 'Noted. ' + o.reaction + ' ' + c.question.countIt;
        // Save the pick on its own, so the answer counts even if no email follows
        if (window.BC_COLLECT) BC_COLLECT.send('pick', { source: spot.getAttribute('data-bc-signup') || '', first_try: r.value });
      });
    });
    // Sending: the form's own fields plus the source page; then the thank-you replaces the form.
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var done = function (text) { spot.innerHTML = thanksHtml(id, text); wireSend(spot); spot.querySelector('.signup-thanks').focus(); };
      if (!window.BC_COLLECT || !BC_COLLECT.live) { done(c.messages.preview); return; }
      var f = form.elements, picked = form.querySelector('input[name="' + c.question.name + '"]:checked');
      BC_COLLECT.send('signup', {
        source: spot.getAttribute('data-bc-signup') || '',
        email: f.email.value.trim(), first_name: f.first_name.value.trim(),
        first_try: picked ? picked.value : '',
        interest: [].map.call(form.querySelectorAll('input[name="' + c.topics.name + '"]:checked'), function (x) { return x.value; }),
        website: f.website.value                     // the hidden spam trap; people leave it empty
      }).then(function (ok) { if (ok) done(c.messages.success); else msg.textContent = c.messages.failure; });
    });
  }

  /* wireTopicLinks(): a link with data-bc-topic opens the topics and ticks that one, such as "Request sponsor
     information" (join.html uses data-bc-topic="sponsor"). */
  function wireTopicLinks() {
    document.querySelectorAll('[data-bc-topic]').forEach(function (link) {
      link.addEventListener('click', function () {
        var box = document.querySelector('[data-bc-signup] input[value="' + link.getAttribute('data-bc-topic') + '"]');
        if (box) { box.checked = true; box.closest('details').open = true; }
      });
    });
  }

  function init() {
    renderEvents(); renderSocials();
    document.querySelectorAll('[data-bc-signup]').forEach(renderSignup);
    wireSend(); wireTopicLinks();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
