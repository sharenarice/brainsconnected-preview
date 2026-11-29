/* BrainsConnected page parts: the shared drawings that site exhibits use, matched to the videos.

   What it is for: one place for the pieces that must look the same on every page and in every video:
   the heat map ramp (pale for rarely, through gold and coral, to deep red for often), its color bar,
   a closed room seen from above, a node person seen from above, a rat seen from above, an ant seen from
   the side, a pointer arrow, and the layout switch that moves labels out of a drawing on narrow screens.
   Source of truth: the kit's video/assets/parts.js (heat, heatLegend, room, personTop, arrow). Line
   widths here are those of the videos scaled to a page drawing about 800 units wide (room wall 4,
   path 2.4, arrow 3.2, dashed marker 2.6 with 9 6 dashes).
   Contrast rule for animals (November 26, 2026): the rat and the ant are dark (charcoal and ink) with a
   white halo, so they stand apart from every ground they cross: white floor, tan sand, the gold feeder,
   the coral nest, and every heat color from pale to deep red.
   Used by: museum/A_Brief_History_of_Inner_Space.html (through museum/inner_space.js).
   Feeds: window.BCParts. */
/* How to read the numbers in this file:
   - Positions and sizes inside a drawing (x, y, width, r for radius, stroke-width) are in that drawing's own
     units, set by its viewBox (for example viewBox="0 0 800 420" is 800 units wide and 420 tall, with 0, 0 at
     the top left and y growing downward). The drawing scales to the window, so these are not screen pixels.
   - Times are in seconds unless the name ends in Ms or says ms (thousandths of a second).
   - Colors are named in assets/colors.css. Drawings read them with bcColor.
   - Science numbers (Hz, mV, ms, m/s, cm a second) are real quantities and keep their units in the name or
     in the comment beside them. */

window.BCParts = (function () {
  'use strict';

  /* ===== Colors (the brand tokens, as the videos use them) ===== */
  const C = {
    ink: bcColor('--color-ink'), inkSoft: bcColor('--color-ink-soft'), coral: bcColor('--color-logo-coral'), coralText: bcColor('--color-coral-text'), gold: bcColor('--color-logo-gold'),
    goldText: bcColor('--color-gold-text'), silver: bcColor('--color-logo-silver'), silverLight: bcColor('--color-silver-line'), slate: bcColor('--color-slate'), slateText: bcColor('--color-slate-text'),
    slateSoft: bcColor('--color-slate-soft'), signal: bcColor('--color-signal-red'), floor: bcColor('--color-floor-cream'), white: bcColor('--color-white'), tan: bcColor('--color-page-tan'),
    goldTrace: bcColor('--color-gold-trace'),                          // recorded signals, as the videos draw them
    animal: bcColor('--color-animal-charcoal')                              // rat fur: charcoal highlight tone, never brown
  };
  // Guard: every color the drawings use must be defined, so a typo fails loudly instead of painting black.
  ['ink', 'inkSoft', 'coral', 'coralText', 'gold', 'silver', 'silverLight', 'slate', 'signal', 'floor', 'white', 'tan', 'goldTrace', 'animal']
    .forEach(k => { if (!C[k]) throw new Error('BCParts: color ' + k + ' is not defined'); });
  const NS = 'http://www.w3.org/2000/svg';

  /* el(tag, attrs, parent): makes an SVG element with attributes and appends it to parent. Returns it. */
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  /* ===== Heat map ramp: how often a cell fires, 0 (rarely) to 1 (often) ===== */
  const HEAT_STOPS = [[0, "--color-heat-pale"], [0.3, "--color-heat-gold"], [0.62, "--color-heat-coral"], [1, "--color-heat-deep"]];
  function heatChannels(name) {
    const hex = bcColor(name).replace("#", "");
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
  }
  const HEAT = HEAT_STOPS.map(([stop, name]) => [stop, heatChannels(name)]);
  /* heat(v): the ramp color for v in 0..1. Stops are named in assets/colors.css. */
  function heat(v) {
    v = Math.max(0, Math.min(1, v));
    for (let i = 1; i < HEAT.length; i++) if (v <= HEAT[i][0]) {
      const a = HEAT[i - 1], b = HEAT[i], u = (v - a[0]) / (b[0] - a[0]);
      return "rgb(" + a[1].map((c, j) => Math.round(c + (b[1][j] - c) * u)).join(",") + ")";
    }
    return bcColor("--color-heat-deep");
  }
  /* heatBar(g, x, y, w, h): the color bar under a heat map key, outlined in ink soft. */
  function heatBar(g, x, y, w, h) {
    const n = 24;
    for (let i = 0; i < n; i++) el('rect', { x: x + i * w / n, y, width: w / n + 0.6, height: h, fill: heat(i / (n - 1)) }, g);
    el('rect', { x, y, width: w, height: h, rx: 3, fill: 'none', stroke: C.inkSoft, 'stroke-width': 1.4 }, g);
  }
  /* heatBarCSS(): the same ramp as a CSS gradient, for color bars in HTML keys. */
  function heatBarCSS() {
    return 'linear-gradient(90deg,' + [0, 0.3, 0.62, 1].map(v => heat(v) + ' ' + Math.round(v * 100) + '%').join(',') + ')';
  }

  /* ===== Places ===== */
  /* room(g, x, y, w, h): a closed room or arena seen from above: continuous walls with no gaps. */
  function room(g, x, y, w, h) {
    return el('rect', { x, y, width: w, height: h, rx: 14, fill: C.floor, stroke: C.inkSoft, 'stroke-width': 4 }, g);
  }

  /* ===== People and animals ===== */
  /* personTop(g, who): a node person seen from above, drawn around (0, 0) facing +x (rotate the group to
     turn them): shoulders in her coral or his slate shirt, a round head of hair (her gold hair falling down
     her back), and a small skin nose showing which way they face. No outlines (node people). */
  function personTop(g, who) {
    const w = who === 'woman';
    const hair = w ? C.gold : bcColor('--color-deep-orange'), shirt = w ? C.coral : C.slate, skin = w ? bcColor('--color-light-orange-3') : bcColor('--color-light-orange');
    el('path', { d: 'M-6 -28 C2 -30 8 -24 8 -16 L8 16 C8 24 2 30 -6 28 C-14 26 -16 18 -15 0 C-16 -18 -14 -26 -6 -28 Z', fill: shirt }, g);
    if (w) el('path', { d: 'M-4 -12 C-14 -12 -22 -6 -22 0 C-22 6 -14 12 -4 12 Z', fill: hair }, g);
    el('path', { d: 'M8 -5 C18 -4 18 4 8 5', fill: skin }, g);
    el('circle', { cx: 0, cy: 0, r: 11, fill: hair }, g);
    return g;
  }

  /* ratTop(g): a rat seen from above around (0, 0), nose toward +x, about 46 units nose to rump plus its
     tail. Charcoal fur, coral soft ears and nose, under a white halo so it reads on any ground. */
  function ratTop(g) {
    const shapes = [
      ['path', { d: 'M-34 0 C-44 2 -52 8 -62 6', fill: 'none', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, 'tail'],
      ['path', { d: 'M-24 0 C-24 -10 -12 -13 0 -12 C10 -11 16 -7 22 -3 C25 -1 25 1 22 3 C16 7 10 11 0 12 C-12 13 -24 10 -24 0 Z' }, 'body'],
      ['circle', { cx: 8, cy: -8, r: 4.2 }, 'ear'], ['circle', { cx: 8, cy: 8, r: 4.2 }, 'ear'],
      ['circle', { cx: 24.5, cy: 0, r: 2 }, 'nose']
    ];
    // Halo first: every shape in white, drawn wider, so the dark rat never touches a ground of its own value.
    const halo = el('g', { fill: C.white, stroke: C.white, 'stroke-width': 6, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
    shapes.forEach(([t, a]) => el(t, Object.assign({}, a, { 'stroke-width': (a['stroke-width'] || 0) + 6, fill: a.fill === 'none' ? 'none' : C.white }), halo));
    shapes.forEach(([t, a, part]) => {
      const fill = part === 'ear' || part === 'nose' ? bcColor('--color-coral-soft') : part === 'tail' ? 'none' : C.animal;
      el(t, Object.assign({}, a, { fill, stroke: part === 'tail' ? C.animal : 'none' }), g);
    });
    el('circle', { cx: 15, cy: -4.2, r: 1.5, fill: C.white }, g);       // eyes as tiny light dots on dark fur
    el('circle', { cx: 15, cy: 4.2, r: 1.5, fill: C.white }, g);
    return g;
  }

  /* antSide(g, legScale, phase): a desert ant seen from the side, walking toward +x, standing on y = 0.
     Head with antennae, thorax, waist, and the round rear (gaster) in ink, six legs (three on the near side
     drawn fully, three on the far side behind them) whose length is legScale times normal; phase (0..1)
     swings the legs through one stride. A white halo keeps it apart from sand, feeder, and nest. */
  function antSide(g, legScale, phase) {
    while (g.firstChild) g.removeChild(g.firstChild);
    const L = 10 * legScale;                          // femur and tibia length, each
    const bodyY = -(L * 0.95 + 5);                     // body height above the ground follows leg length
    // Three leg pairs leave the thorax; each reaches forward (front pair), out (middle), or back (hind).
    const pairs = [{ hx: 7, dir: 1 }, { hx: 3, dir: 0.35 }, { hx: -1, dir: -1 }];
    const legs = [];
    pairs.forEach((p, i) => {
      [0, 1].forEach(side => {                          // 0: far side (behind), 1: near side
        const sw = Math.sin((phase + i / 3 + side / 2) * Math.PI * 2) * L * 0.45;
        const knee = [p.hx + p.dir * L * 0.75 + sw * 0.4, bodyY - 4 - L * 0.3];   // knee above the back, as in a real ant
        const foot = [p.hx + p.dir * L * 1.5 + sw, 0];
        legs.push({ side, d: `M${p.hx} ${(bodyY + 2).toFixed(1)} L${knee[0].toFixed(1)} ${knee[1].toFixed(1)} L${foot[0].toFixed(1)} 0` });
      });
    });
    const body = [
      ['ellipse', { cx: -15, cy: bodyY + 1, rx: 9, ry: 6.5 }],      // gaster (the round rear)
      ['circle', { cx: -6.5, cy: bodyY - 0.5, r: 2.6 }],             // waist node (petiole)
      ['ellipse', { cx: 3, cy: bodyY, rx: 8, ry: 4 }],               // thorax, where all six legs attach
      ['ellipse', { cx: 15, cy: bodyY - 1.5, rx: 5, ry: 4.4 }]       // head
    ];
    // Two elbowed antennae from the front of the head: a long base segment up, then the bent tip forward.
    const antennae = [`M18 ${bodyY - 4} L22 ${bodyY - 14} L30 ${bodyY - 11}`, `M17 ${bodyY - 4} L19.5 ${bodyY - 13} L27 ${bodyY - 7}`];
    const W = 1.9;                                     // one stroke weight for legs and antennae (monoline)
    const halo = el('g', { stroke: C.white, fill: C.white, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    legs.forEach(l => el('path', { d: l.d, fill: 'none', 'stroke-width': W + 4 }, halo));
    antennae.forEach(d => el('path', { d, fill: 'none', 'stroke-width': W + 3.6 }, halo));
    body.forEach(([t, a]) => el(t, Object.assign({}, a, { 'stroke-width': 4.4 }), halo));
    const line = (d, color) => el('path', { d, fill: 'none', stroke: color, 'stroke-width': W, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    legs.filter(l => !l.side).forEach(l => line(l.d, C.inkSoft));            // far legs, a shade lighter so they read as behind
    antennae.slice(1).forEach(d => line(d, C.inkSoft));
    body.forEach(([t, a]) => el(t, Object.assign({}, a, { fill: C.ink }), g));
    legs.filter(l => l.side).forEach(l => line(l.d, C.ink));
    line(antennae[0], C.ink);
    return g;
  }

  /* ===== Marks ===== */
  /* arrow(g, x1, y1, x2, y2, color): a pointer arrow whose open head matches its line's color and weight. */
  function arrow(g, x1, y1, x2, y2, color) {
    const a = Math.atan2(y2 - y1, x2 - x1), h = 11;
    return el('path', { d: `M${x1} ${y1} L${x2} ${y2} M${x2 - h * Math.cos(a - 0.5)} ${y2 - h * Math.sin(a - 0.5)} L${x2} ${y2} L${x2 - h * Math.cos(a + 0.5)} ${y2 - h * Math.sin(a + 0.5)}`,
      stroke: color, 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  }
  /* label(g, x, y, text, color, opts): one label line in Atkinson Hyperlegible Next semibold (18 units by default). */
  function label(g, x, y, text, color, opts) {
    opts = opts || {};
    const t = el('text', { x, y, fill: color || C.ink, 'font-family': "'Atkinson Hyperlegible Next', sans-serif", 'font-weight': 600,
      'font-size': opts.size || 18, 'text-anchor': opts.anchor || 'start', class: 'svg-label' }, g);
    t.textContent = text;
    return t;
  }
  /* keyDot(g, x, y, color): the small dot in a part's color that sits beside its label (ink soft rim). */
  function keyDot(g, x, y, color) {
    return el('circle', { cx: x, cy: y, r: 6, fill: color, stroke: C.inkSoft, 'stroke-width': 1.4, class: 'svg-label' }, g);
  }

  /* ===== Layout switch for narrow screens ===== */
  /* fitLabels(svg, wide, narrow, key, minPx): labels live inside the drawing while it is wide enough for
     them to stay at least minPx tall on screen; below that the drawing crops to its art (viewBox narrow)
     and the HTML key under it (key element, color matched) takes over. Runs on every resize. */
  function fitLabels(svg, wide, narrow, key, minPx) {
    const vbW = +wide.split(' ')[2];
    const apply = () => {
      const scale = svg.getBoundingClientRect().width / vbW;
      const compact = scale * 18 < (minPx || 14);
      svg.setAttribute('viewBox', compact ? narrow : wide);
      svg.classList.toggle('is-compact', compact);
      if (key) key.hidden = !compact;
    };
    if (window.ResizeObserver) new ResizeObserver(apply).observe(svg.parentElement);
    window.addEventListener('resize', apply);
    apply();
  }

  return { C, el, heat, heatBar, heatBarCSS, room, personTop, ratTop, antSide, arrow, label, keyDot, fitLabels };
})();
