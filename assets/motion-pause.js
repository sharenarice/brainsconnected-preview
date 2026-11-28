/* Pause motion button (WCAG 2.2.2: anything that moves for more than 5 seconds can be paused).
   What it is for: every exhibit header has a "Pause motion" button (class motion-toggle). Pressing it holds every
   requestAnimationFrame loop and CSS animation on the page; pressing "Play motion" releases them.
   Where it runs: in the <head>, before any drawing code, because it wraps window.requestAnimationFrame.
   Also: visitors whose system asks for reduced motion start paused. */
(function () {
  var raf = window.requestAnimationFrame.bind(window), queue = [], paused = false;
  window.requestAnimationFrame = function (cb) { if (paused) { queue.push(cb); return 0; } return raf(cb); };
  function set(p) {
    paused = p;
    document.documentElement.classList.toggle('motion-paused', p);
    document.querySelectorAll('.motion-toggle').forEach(function (b) { b.textContent = p ? 'Play motion' : 'Pause motion'; });
    if (!p) { var q = queue; queue = []; q.forEach(function (f) { raf(f); }); }
  }
  window.bcSetMotion = set;
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.motion-toggle').forEach(function (b) { b.addEventListener('click', function () { set(!paused); }); });
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) setTimeout(function () { set(true); }, 700);
  });
})();
