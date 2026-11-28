/* Shared exhibit behavior: kid mode and scroll reveals.
   What it is for:
   - Kid mode: every switch with class "kswitch" turns <body class="kid"> on or off. The page's CSS then shows
     the .t-k (kid) text and hides the .t-a (adult) text. Each switch reports its state with aria-checked.
   - Scroll reveals: elements with class "reveal" get class "in" when they scroll into view (at once when the
     visitor prefers reduced motion), and the CSS fades them in.
   Where it runs: at the end of each exhibit page's <body>. */
(function(){
  var switches = document.querySelectorAll('.kswitch');
  function setKid(on){
    document.body.classList.toggle('kid', on);
    for (var i = 0; i < switches.length; i++){
      switches[i].setAttribute('aria-checked', on ? 'true' : 'false');
    }
  }
  for (var i = 0; i < switches.length; i++){
    switches[i].addEventListener('click', function(){
      setKid(document.body.classList.contains('kid') === false);
    });
  }
})();

/* Scroll reveals */
(function(){
  var targets = document.querySelectorAll('.reveal');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!('IntersectionObserver' in window) || reduced){
    for (var i = 0; i < targets.length; i++){ targets[i].classList.add('in'); }
    return;
  }
  var io = new IntersectionObserver(function(entries){
    for (var e = 0; e < entries.length; e++){
      if (entries[e].isIntersecting){
        entries[e].target.classList.add('in');
        io.unobserve(entries[e].target);
      }
    }
  }, { threshold: .12 });
  for (var t = 0; t < targets.length; t++){ io.observe(targets[t]); }
})();
