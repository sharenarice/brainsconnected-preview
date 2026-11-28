/* =====================================================================
   BrainsConnected: watch and share, for every museum exhibit
   ---------------------------------------------------------------------
   What this file does, in order:
     1. CONFIG   The live site address. Every shared link points there, so
                 a link shared from any copy of the site (even one opened
                 from a laptop) opens for the friend who receives it.
     2. Share    The "Share" dialog: LinkedIn, Facebook, X, Bluesky, email,
                 copy link, and the phone's own share sheet. A video's link
                 is its watch page (museum/watch/<video>.html), which gives
                 social sites the title and picture for the preview card,
                 then sends people to the exhibit with that video playing.
                 Sharing never sends the video file itself.
     3. Watch    The player dialog. Videos play on the page and cannot be
                 saved from the player (no download button, no right click
                 menu, no picture in picture).
     4. Arrive   A link ending in #<video name> (what the watch pages send
                 people to) opens that video as soon as the exhibit loads.
   Markup it expects, in each exhibit's "Share it" section:
     <li class="share-item" id="<video name>">       one card per video or image
       <button class="share-watch" data-media="videos/<video name>.mp4"
               data-media-kind="video" data-media-title="..." data-media-poster="...">
       <button data-watch>                            opens the player too
       <button data-share-url="watch/<video name>.html" data-share-title="..."
               data-share-kind="video">               opens the share dialog
   plus the two dialogs #share-dialog and #media-dialog.
   Used by: the four exhibits in museum/. Styles live in each exhibit.
   ===================================================================== */
(function () {
  'use strict';

  /* ===== 1. CONFIG ===== */
  var CONFIG = {
    siteUrl: 'https://brainsconnected.com/',   // the live site, with the slash at the end
    folder: 'museum/'                          // where the exhibits live on that site
  };
  var e = encodeURIComponent;

  /* live(path): the live address of a path inside the museum folder */
  function live(path) { return CONFIG.siteUrl + CONFIG.folder + path; }
  /* thisExhibit(): this page's own live address, such as .../museum/waves_of_the_brain.html */
  function thisExhibit() { return live(location.pathname.split('/').pop() || ''); }

  /* ===== 2. Share ===== */
  var sd = document.getElementById('share-dialog');
  if (sd) {
    var sTitle = sd.querySelector('#share-dialog-title'), sDesc = sd.querySelector('#share-dialog-desc'),
        sStatus = sd.querySelector('.share-status'), cur = null, sOpener = null;

    /* setLinks(): points every network button at this item's live link */
    var setLinks = function () {
      var name = cur.title + ' (BrainsConnected)';
      var links = {
        linkedin: 'https://www.linkedin.com/sharing/share-offsite/?url=' + e(cur.link),
        facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + e(cur.link),
        x: 'https://twitter.com/intent/tweet?text=' + e(name) + '&url=' + e(cur.link),
        bluesky: 'https://bsky.app/intent/compose?text=' + e(name + ' ' + cur.link),
        email: 'mailto:?subject=' + e(name) + '&body=' + e(cur.title + '\n\nWatch it here: ' + cur.link)
      };
      sd.querySelectorAll('[data-net]').forEach(function (a) { a.href = links[a.getAttribute('data-net')]; });
    };
    var openShare = function (btn) {
      sOpener = btn;
      var kind = btn.getAttribute('data-share-kind');
      cur = { title: btn.getAttribute('data-share-title'), link: live(btn.getAttribute('data-share-url')) };
      sTitle.textContent = 'Share: ' + cur.title;
      sDesc.textContent = kind === 'video' ? 'A short video from this exhibit. The link opens it right here.' : 'The whole exhibit, with this card as its preview.';
      sStatus.textContent = '';
      sd.querySelector('[data-native]').hidden = !navigator.share;
      setLinks();
      if (sd.showModal) sd.showModal(); else sd.setAttribute('open', '');
    };
    var closeShare = function () { if (sd.close) sd.close(); else sd.removeAttribute('open'); };
    sd.addEventListener('close', function () { if (sOpener) sOpener.focus(); });
    sd.querySelector('.share-close').addEventListener('click', closeShare);
    sd.addEventListener('click', function (ev) { if (ev.target === sd) closeShare(); });
    document.querySelectorAll('[data-share-url]').forEach(function (b) { b.addEventListener('click', function () { openShare(b); }); });

    // Copy link: the clipboard where allowed, otherwise the link is shown to copy by hand.
    sd.querySelector('[data-act="copy"]').addEventListener('click', function () {
      var done = function () { sStatus.textContent = 'Link copied.'; };
      var byHand = function () { sStatus.textContent = 'Copy this link: ' + cur.link; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(cur.link).then(done, byHand); else byHand();
    });
    // The phone's share sheet gets the link only, never the file.
    sd.querySelector('[data-act="native"]').addEventListener('click', function () {
      navigator.share({ title: cur.title, text: cur.title + ' (BrainsConnected)', url: cur.link }).catch(function () {});
    });
  }

  /* ===== 3. Watch ===== */
  var md = document.getElementById('media-dialog');
  var openMedia = function () {};
  if (md) {
    var frame = md.querySelector('.media-frame'), mTitle = md.querySelector('#media-dialog-title'),
        note = md.querySelector('.media-note'), mOpener = null;
    var motionOff = function () {
      return document.documentElement.classList.contains('motion-paused') ||
        (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    };
    openMedia = function (btn, from) {
      var src = btn.getAttribute('data-media'), kind = btn.getAttribute('data-media-kind'), t = btn.getAttribute('data-media-title');
      mOpener = from || btn; mTitle.textContent = t; frame.innerHTML = '';
      if (kind === 'video') {
        var v = document.createElement('video');
        v.src = src; v.poster = btn.getAttribute('data-media-poster') || '';
        v.controls = true; v.muted = true; v.playsInline = true; v.preload = 'auto';
        v.setAttribute('playsinline', '');
        v.setAttribute('controlsList', 'nodownload noremoteplayback noplaybackrate');   // no download button in the player
        v.disablePictureInPicture = true;
        v.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });      // no "Save video as" menu
        v.setAttribute('aria-label', t + ', short silent video');
        frame.appendChild(v);
        note.textContent = 'Silent short. The idea is written in the title above.';
        if (md.showModal) md.showModal(); else md.setAttribute('open', '');
        if (!motionOff()) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
      } else {
        var im = document.createElement('img'); im.src = src; im.alt = t; frame.appendChild(im);
        note.textContent = '';
        if (md.showModal) md.showModal(); else md.setAttribute('open', '');
      }
    };
    var closeMedia = function () { if (md.close) md.close(); else md.removeAttribute('open'); };
    md.addEventListener('close', function () {
      var v = frame.querySelector('video'); if (v) v.pause();
      frame.innerHTML = '';
      if (mOpener) mOpener.focus();
    });
    md.querySelector('.share-close').addEventListener('click', closeMedia);
    md.addEventListener('click', function (ev) { if (ev.target === md) closeMedia(); });
    document.querySelectorAll('.share-item').forEach(function (li) {
      var b = li.querySelector('.share-watch'); if (!b) return;
      b.addEventListener('click', function () { openMedia(b); });
      var w = li.querySelector('[data-watch]'); if (w) w.addEventListener('click', function () { openMedia(b, w); });
    });
  }

  /* ===== 4. Arrive ===== */
  // A shared link lands on the exhibit with #<video name>: scroll to that card and play it.
  var arrive = function () {
    var id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    var li = document.getElementById(id);
    if (!li || !li.classList.contains('share-item')) return;
    li.scrollIntoView({ block: 'center' });
    var b = li.querySelector('.share-watch'); if (b) openMedia(b);
  };
  arrive();
  window.addEventListener('hashchange', arrive);

  window.BC_SHARE = { config: CONFIG, live: live, thisExhibit: thisExhibit };
})();
