/* A Brief History of Inner Space: the interactive figures (rebuilt November 26, 2026).

   What it is for: the six interactives on museum/A_Brief_History_of_Inner_Space.html, drawn to match the
   Inner Space videos: closed rooms, heat maps that fill in only where the walker has been, a slate arrow
   for the way someone faces, dashed coral markers for where a cell fires, node people, and dark animals
   with a white halo so they stand apart from every ground they cross.
   Sections, in page order:
     1. Ant: desert ants count steps (#antSvg)
     2. Touch map: the sensory homunculus body (#bodyMap)
     3. Place cell: one cell's heat map builds as a rat forages (#placeSvg)
     4. Grid cell: one cell's heat map shows patches at the corners of triangles (#gridSvg)
     5. Head direction cell: a ring heat map around a woman who turns (#hdSvg)
     6. Speed cell: spikes come closer together as a rat runs faster (#speedSvg)
   Depends on: assets/bc-parts.js (window.BCParts: colors, heat ramp, room, people, animals, labels).
   Motion: every loop uses requestAnimationFrame, which the page's Pause motion control holds.
   Accuracy ledger:
     Ants: stilts made desert ants overshoot and trimmed legs made them stop short (Science, 2006); the
       feeder to nest distance is drawn to scale (10 m); the ant is enlarged.
     Touch map: shares of sensory cortex are rough relative sizes for teaching, not measured percentages.
     Place cells: one firing field per cell in a small arena (Brain Research, 1971; Nature, 2003); the map
       fills in only where the animal has been, as a real rate map does.
     Grid cells: broad patches about a third of the spacing across, at the corners of triangles (Nature,
       2005); spacing grows in steps along the entorhinal cortex (Nature, 2012); arena drawn as 1.5 m across.
     Head direction cells: tuning about 90 degrees wide here (rodent cells range about 60 to 150), anchored
       to a visual landmark (Journal of Neuroscience, 1990); peak rates of tens of spikes a second in rats.
     Speed cells: firing rate rises roughly in step with running speed (Nature, 2015) [CHECK: the 6 plus
       0.25 per cm/s rule is illustrative]; spikes widened to be seen (a real spike lasts about 1 ms). */
/* How to read the numbers in this file:
   - Positions and sizes inside a drawing (x, y, width, r for radius, stroke-width) are in that drawing's own
     units, set by its viewBox (for example viewBox="0 0 800 420" is 800 units wide and 420 tall, with 0, 0 at
     the top left and y growing downward). The drawing scales to the window, so these are not screen pixels.
   - Times are in seconds unless the name ends in Ms or says ms (thousandths of a second).
   - Colors are written as #RRGGBB (red, green, blue) or named from the palette (C.coral, C.slate, and so on;
     see the palette at the top of assets/bc-parts.js and assets/bc-bootstrap.css, section 1).
   - Science numbers (Hz, mV, ms, m/s, cm a second) are real quantities and keep their units in the name or
     in the comment beside them. */

(function () {
  'use strict';
  const P = window.BCParts, C = P.C, el = P.el;
  document.documentElement.style.setProperty('--heat-bar', P.heatBarCSS());

  /* svgPoint(svg, evt): pointer position in the svg's own units. Used by the drag handlers. */
  function svgPoint(svg, evt) {
    const pt = svg.createSVGPoint(); pt.x = evt.clientX; pt.y = evt.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  /* clear(g): removes every child of a group, so it can be redrawn. */
  function clear(g) { while (g.firstChild) g.removeChild(g.firstChild); }

  /* ===== 1. Ant: desert ants count steps ===== */
  (function ant() {
    const svg = document.getElementById('antSvg'); if (!svg) return;
    const ANT = { feederX: 70, nestX: 490, groundY: 236, steps: 60, metres: 10, scale: 1.35, walkSeconds: 1 };   // the whole walk home lasts 1 s at any leg length
    const unitsPerMetre = (ANT.nestX - ANT.feederX) / ANT.metres;
    const baseStride = (ANT.nestX - ANT.feederX) / ANT.steps;          // a normal leg's step, in drawing units
    const slider = document.getElementById('legLength'), value = document.getElementById('legLengthValue');
    const btn = document.getElementById('releaseAnt'), readout = document.getElementById('antReadout');

    // Scene: sand, feeder, nest, and their labels (fixed); the ant (redrawn every frame).
    el('rect', { x: 0, y: ANT.groundY, width: 800, height: 300 - ANT.groundY, fill: C.tan }, svg);
    el('path', { d: `M0 ${ANT.groundY} L800 ${ANT.groundY}`, stroke: C.silverLight, 'stroke-width': 2 }, svg);
    const feeder = el('g', { transform: `translate(${ANT.feederX} ${ANT.groundY})` }, svg);
    el('rect', { x: -26, y: -26, width: 52, height: 26, rx: 4, fill: C.gold, stroke: C.inkSoft, 'stroke-width': 1.6 }, feeder);
    el('path', { d: 'M-13 -26 L-13 0 M0 -26 L0 0 M13 -26 L13 0 M-26 -13 L26 -13', stroke: C.inkSoft, 'stroke-width': 1.2 }, feeder);
    const nest = el('g', { transform: `translate(${ANT.nestX} ${ANT.groundY})` }, svg);
    el('path', { d: 'M-46 0 C-34 -26 -14 -34 0 -34 C14 -34 34 -26 46 0 Z', fill: bcColor('--color-coral-soft'), stroke: C.inkSoft, 'stroke-width': 1.6 }, nest);
    el('ellipse', { cx: 0, cy: -10, rx: 8, ry: 6, fill: C.ink }, nest);
    P.label(svg, ANT.feederX, 272, 'Feeder: where it found food', C.ink, { anchor: 'start' }).setAttribute('x', ANT.feederX - 26);
    P.label(svg, ANT.nestX, 272, 'Nest: home', C.ink, { anchor: 'middle' });
    const antG = el('g', {}, svg), antBody = el('g', {}, antG);
    let lastX = ANT.feederX;
    let running = false;

    /* drawAnt(x, phase): places the ant at x (drawing units) with its legs at stride phase 0..1. */
    function drawAnt(x, phase) {
      // On narrow screens the 10 m course shrinks, so the (already enlarged) ant is drawn larger again.
      const k = svg.classList.contains('is-compact') ? ANT.scale * 1.9 : ANT.scale;
      lastX = x;
      antG.setAttribute('transform', `translate(${x.toFixed(1)} ${ANT.groundY}) scale(${k})`);
      P.antSide(antBody, slider.value / 100, phase);
    }
    slider.addEventListener('input', () => { value.textContent = slider.value + ' percent'; if (!running) drawAnt(ANT.feederX, 0); });
    drawAnt(ANT.feederX, 0);
    P.fitLabels(svg, '0 150 800 150', '0 150 800 150', document.getElementById('antKey'));
    window.addEventListener('resize', () => { if (!running) drawAnt(lastX, 0); });
    drawAnt(ANT.feederX, 0);

    btn.addEventListener('click', () => {
      if (running) return;
      running = true; btn.disabled = true;
      const legScale = slider.value / 100, stride = baseStride * legScale;
      const t0 = performance.now();
      readout.textContent = 'Walking home, counting steps.';
      (function frame(now) {
        const stepsDone = Math.min(ANT.steps, (now - t0) / 1000 / ANT.walkSeconds * ANT.steps);
        // One drawn leg cycle stands for 6 steps, so the legs stay readable at 60 steps a second.
        drawAnt(ANT.feederX + stepsDone * stride, (stepsDone / 6) % 1);
        if (stepsDone < ANT.steps) { requestAnimationFrame(frame); return; }
        running = false; btn.disabled = false;
        const off = (ANT.feederX + ANT.steps * stride - ANT.nestX) / unitsPerMetre;
        readout.textContent = Math.abs(off) < 0.25
          ? `${ANT.steps} steps, and it stopped right at the nest.`
          : `${ANT.steps} steps, the same count as always, and it stopped about ${Math.abs(off).toFixed(1)} m ${off > 0 ? 'past' : 'short of'} the nest.`;
      })(t0);
    });
  })();

  /* ===== 2. Touch map: the sensory homunculus body ===== */
  (function touchMap() {
    const bodyMap = document.getElementById('bodyMap'); if (!bodyMap) return;
    // name: what the panel calls the part; info: one plain sentence; size: rough share of the touch map (0..100).
    const PARTS = {
      face:  { name: 'Face', info: 'Apart from the lips, which have their own part, the face claims a large swath of touch cortex. Small touches on the cheek or nose register in detail.', size: 80 },
      lips:  { name: 'Lips', info: 'Lips alone get a remarkable share of brain space, which is part of why speech and kissing are so precise.', size: 92 },
      torso: { name: 'Torso, abdomen, upper legs', info: 'The chest, belly, hips, and thighs cover a lot of skin and get little brain space, so touch there is mapped coarsely.', size: 22 },
      arm:   { name: 'Arm', info: 'A modest slice of cortex: bigger than the leg, smaller than the hand.', size: 35 },
      hand:  { name: 'Hand', info: 'Hands command a generous share of touch cortex. This is why you read braille with your fingers and not your toes.', size: 88 },
      leg:   { name: 'Leg', info: 'Leg skin has fewer touch receptors per square centimeter than the hand, so its map is small.', size: 28 },
      foot:  { name: 'Foot', info: 'Feet get a decent slice, far smaller than the hands. They feel pressure better than fine edges.', size: 30 }
    };
    const name = document.getElementById('partName'), info = document.getElementById('partInfo');
    const bar = document.getElementById('partBar'), rank = document.getElementById('partRank');
    const groups = bodyMap.querySelectorAll('.bm-part');
    /* choose(k): shows part k's share of the touch map and marks every group of that part as chosen. */
    function choose(k) {
      const p = PARTS[k]; if (!p) return;
      name.textContent = p.name; info.textContent = p.info; bar.style.width = p.size + '%';
      rank.textContent = p.size > 70 ? 'A big share of the touch map' : (p.size > 40 ? 'A middle share' : 'A small share');
      groups.forEach(g => { const on = g.getAttribute('data-part') === k; g.classList.toggle('is-chosen', on); g.setAttribute('aria-pressed', on); });
    }
    groups.forEach(g => {
      g.setAttribute('aria-pressed', 'false');
      g.addEventListener('click', () => choose(g.getAttribute('data-part')));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(g.getAttribute('data-part')); } });
    });
  })();

  /* ===== Shared by 3 and 4: an arena seen from above where a rat builds one cell's heat map ===== */
  /* makeArena(svg, opts): draws the room, the heat map layer, the path, and the rat, and returns the
     controls the place and grid widgets use. opts: n (heat squares per side), rate(x, y) 0..1. */
  function makeArena(svg, opts) {
    const A = { x: 20, y: 20, side: 380 };
    const n = opts.n, cell = A.side / n;
    P.room(svg, A.x, A.y, A.side, A.side);
    const clip = el('clipPath', { id: svg.id + 'Clip' }, el('defs', {}, svg));
    el('rect', { x: A.x + 2, y: A.y + 2, width: A.side - 4, height: A.side - 4, rx: 12 }, clip);
    const heatG = el('g', { 'clip-path': `url(#${svg.id}Clip)` }, svg);
    const overG = el('g', { 'clip-path': `url(#${svg.id}Clip)` }, svg);       // markers drawn over the heat map
    const path = el('polyline', { points: '', fill: 'none', stroke: C.silver, 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.8 }, svg);
    const ratG = el('g', {}, svg); P.ratTop(el('g', { transform: 'scale(0.9)' }, ratG));
    const rects = {}, seen = new Set(), pts = [];
    const st = { x: A.x + A.side / 2, y: A.y + A.side / 2, h: 0 };
    /* paint(key): colors one floor square by the current cell's rate at its center. */
    function paint(key) {
      const [i, j] = key.split(',').map(Number);
      if (!rects[key]) rects[key] = el('rect', { x: (A.x + i * cell).toFixed(1), y: (A.y + j * cell).toFixed(1), width: (cell + 0.6).toFixed(1), height: (cell + 0.6).toFixed(1) }, heatG);
      rects[key].setAttribute('fill', P.heat(opts.rate(A.x + (i + 0.5) * cell, A.y + (j + 0.5) * cell)));
    }
    /* visit(x, y): the rat passes (x, y): extend the path and light the squares within one square of it. */
    function visit(x, y) {
      st.x = x; st.y = y;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(x - last[0], y - last[1]) > 3) { pts.push([x, y]); if (pts.length > 1600) pts.shift(); }
      path.setAttribute('points', pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' '));
      const ci = Math.floor((x - A.x) / cell), cj = Math.floor((y - A.y) / cell);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const i = ci + a, j = cj + b; if (i < 0 || j < 0 || i >= n || j >= n) continue;
        const key = i + ',' + j; if (!seen.has(key)) { seen.add(key); paint(key); }
      }
      ratG.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(st.h * 180 / Math.PI).toFixed(1)})`);
    }
    /* wander(dt, speed, first): one step of a random forage. The rat heads for a random spot anywhere in the
       room, picks a new one when it gets close (or now and then at random), and swerves a little on the way,
       so its path has no repeating loops or squares. first(), if given, supplies the first target. */
    let target = null;
    const pick = () => [A.x + 30 + Math.random() * (A.side - 60), A.y + 30 + Math.random() * (A.side - 60)];
    function wander(dt, speed, first) {
      if (!target) target = first ? first() : pick();
      if (Math.hypot(target[0] - st.x, target[1] - st.y) < 24 || Math.random() < 0.6 * dt) target = pick();
      let d = Math.atan2(target[1] - st.y, target[0] - st.x) - st.h;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      st.h += d * Math.min(1, 7 * dt) + (Math.random() - 0.5) * 6 * dt;
      const nx = Math.min(A.x + A.side - 18, Math.max(A.x + 18, st.x + Math.cos(st.h) * speed * dt));
      const ny = Math.min(A.y + A.side - 18, Math.max(A.y + 18, st.y + Math.sin(st.h) * speed * dt));
      visit(nx, ny);
    }
    /* repaint(): recolors every visited square (after the recorded cell or the spacing changes). */
    function repaint() { seen.forEach(paint); }
    /* reset(): clears the map and the path and puts the rat back in the middle. */
    function reset() {
      seen.clear(); pts.length = 0; clear(heatG); for (const k in rects) delete rects[k]; target = null;
      st.h = Math.random() * Math.PI * 2; visit(A.x + A.side / 2, A.y + A.side / 2);
    }
    /* coverage(fn): share (0..1) of squares whose centers pass fn(x, y) that have been visited. */
    function coverage(fn) {
      let tot = 0, got = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (!fn(A.x + (i + 0.5) * cell, A.y + (j + 0.5) * cell)) continue;
        tot++; if (seen.has(i + ',' + j)) got++;
      }
      return tot ? got / tot : 0;
    }
    reset();
    return { A, overG, visit, wander, repaint, reset, coverage, st, seen, cell };
  }

  /* arenaLabels(svg, rows): the labels column beside an arena (x from 430). rows: [{kind, text, color}];
     kind is 'title', 'line', 'dash', 'ring', or 'heat'. Returns {row(i)} so rows can appear later. */
  function arenaLabels(svg, rows) {
    const x = 432, g = el('g', {}, svg), out = [];
    let y = 52;
    rows.forEach(r => {
      const rg = el('g', { class: 'svg-label' }, g);
      if (r.kind === 'title') { P.label(rg, x, y, r.text, C.inkSoft); y += 50; out.push(rg); return; }
      const sx = x, sy = y - 6;
      if (r.kind === 'line') el('path', { d: `M${sx} ${sy} L${sx + 28} ${sy}`, stroke: r.color, 'stroke-width': 3, 'stroke-linecap': 'round' }, rg);
      if (r.kind === 'dash') el('path', { d: `M${sx} ${sy} L${sx + 28} ${sy}`, stroke: r.color, 'stroke-width': 2.6, 'stroke-dasharray': '7 5' }, rg);
      if (r.kind === 'floor') el('rect', { x: sx + 2, y: sy - 10, width: 20, height: 20, rx: 4, fill: C.floor, stroke: C.inkSoft, 'stroke-width': 1.4 }, rg);
      if (r.kind === 'ring') el('circle', { cx: sx + 12, cy: sy, r: 10, fill: 'none', stroke: r.color, 'stroke-width': 2.6, 'stroke-dasharray': '6 4' }, rg);
      const lines = [].concat(r.text);
      lines.forEach((t, i) => P.label(rg, sx + 40, y + i * 24, t, r.textColor || C.ink));
      y += lines.length * 24;
      if (r.kind === 'heat') {
        P.heatBar(rg, sx + 40, y - 6, 200, 14);
        P.label(rg, sx + 40, y + 30, 'Rarely', C.inkSoft);
        P.label(rg, sx + 240, y + 30, 'Often', C.coralText, { anchor: 'end' });
        y += 62;                                    // keep the next row clearly apart from the bar's end labels
      }
      y += 26; out.push(rg);
    });
    return out;
  }

  /* ===== 3. Place cell ===== */
  (function placeCell() {
    const svg = document.getElementById('placeSvg'); if (!svg) return;
    // Three recorded cells, each with its own firing field (center as a share of the arena, and a plain name).
    const CELLS = [
      { fx: 0.68, fy: 0.32, where: 'upper right' },
      { fx: 0.28, fy: 0.72, where: 'lower left' },
      { fx: 0.30, fy: 0.27, where: 'upper left' }
    ];
    const FIELD_R = 0.13;                       // field radius, as a share of the arena side (video: side * 0.13)
    let current = 0;
    const ARENA = { x: 20, y: 20, side: 380 };   // must match makeArena's room
    const field = () => { const c = CELLS[current], A = ARENA; return [A.x + A.side * c.fx, A.y + A.side * c.fy, A.side * FIELD_R]; };
    const rate = (x, y) => { const [fx, fy, r] = field(), s = r * 0.55; return Math.exp(-((x - fx) ** 2 + (y - fy) ** 2) / (2 * s * s)); };
    const arena = makeArena(svg, { n: 22, rate });
    const labels = arenaLabels(svg, [
      { kind: 'title', text: 'A closed arena, 1 m across, from above' },
      { kind: 'line', color: C.silver, text: 'Grey line: the path the rat ran' },
      { kind: 'floor', text: 'Plain floor: not visited yet' },
      { kind: 'heat', text: ['Heat map: how often this cell’s', 'voltage spikes there'] },
      { kind: 'ring', color: C.coral, textColor: C.coralText, text: 'It fires in this one spot' }
    ]);
    const ring = el('circle', { fill: 'none', stroke: C.coral, 'stroke-width': 2.6, 'stroke-dasharray': '9 6', visibility: 'hidden' }, arena.overG);
    const readout = document.getElementById('placeReadout'), startBtn = document.getElementById('placeStart');
    const speed = document.getElementById('placeSpeed');
    let running = false, last = 0;
    /* update(): shows the field ring and its label once most of the field has been walked. */
    function update() {
      const [fx, fy, r] = field();
      const found = arena.coverage((x, y) => Math.hypot(x - fx, y - fy) < r) > 0.7;
      ring.setAttribute('cx', fx); ring.setAttribute('cy', fy); ring.setAttribute('r', r + 12);
      ring.setAttribute('visibility', found ? 'visible' : 'hidden');
      labels[4].setAttribute('visibility', found ? 'visible' : 'hidden');
      if (found) readout.textContent = `Cell ${'ABC'[current]} fires mostly in one spot, in the ${CELLS[current].where} of the arena.`;
    }
    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      arena.wander(dt, 110 * speed.value, () => field().slice(0, 2));   // about 330 units (0.9 m) a second at the middle speed
      update(); requestAnimationFrame(frame);
    }
    startBtn.addEventListener('click', () => {
      running = !running; startBtn.textContent = running ? 'Pause' : 'Keep foraging';
      if (running) { readout.textContent = 'Foraging. The map fills in only where the rat has been.'; last = performance.now(); requestAnimationFrame(frame); }
    });
    document.getElementById('placeReset').addEventListener('click', () => {
      arena.reset(); update(); readout.textContent = 'Press Start foraging. The map fills in only where the rat has been.';
    });
    svg.parentElement.parentElement.querySelectorAll('.seg__btn').forEach(b => b.addEventListener('click', () => {
      current = +b.dataset.cell;
      b.parentElement.querySelectorAll('.seg__btn').forEach(o => o.setAttribute('aria-pressed', o === b));
      arena.repaint(); update();
      if (ring.getAttribute('visibility') === 'hidden') readout.textContent = `Recording cell ${'ABC'[current]}. Same path, new map: keep foraging to find its spot.`;
    }));
    update();
    P.fitLabels(svg, '0 0 800 420', '0 0 420 420', document.getElementById('placeKey'));
  })();

  /* ===== 4. Grid cell ===== */
  (function gridCell() {
    const svg = document.getElementById('gridSvg'); if (!svg) return;
    const ARENA_M = 1.5;                         // the arena is drawn as 1.5 m across
    const scaleIn = document.getElementById('gridScale');
    const OFF = [70, 78];                         // where one corner of the lattice sits (drawing units)
    /* lattice(): the cell's firing spots inside (and just around) the arena, for the current spacing. */
    function lattice() {
      const s = +scaleIn.value, h = s * Math.sqrt(3) / 2, out = [];
      for (let j = -2; j < 12; j++) for (let i = -3; i < 12; i++) {
        const x = OFF[0] + i * s + (j % 2 ? s / 2 : 0), y = OFF[1] + j * h;
        if (x > -s && x < 420 + s && y > -s && y < 420 + s) out.push([x, y]);
      }
      return out;
    }
    let spots = lattice();
    const rate = (x, y) => {
      const sg = +scaleIn.value * 0.14; let best = 0;
      for (const [px, py] of spots) { const d2 = (x - px) ** 2 + (y - py) ** 2; if (d2 < 9 * sg * sg) best = Math.max(best, Math.exp(-d2 / (2 * sg * sg))); }
      return best;
    };
    const arena = makeArena(svg, { n: 30, rate });
    const labels = arenaLabels(svg, [
      { kind: 'title', text: 'A closed arena, 1.5 m across' },
      { kind: 'line', color: C.silver, text: 'Grey line: the path the rat ran' },
      { kind: 'floor', text: 'Plain floor: not visited yet' },
      { kind: 'heat', text: ['Heat map: how often this cell’s', 'voltage spikes there'] },
      { kind: 'dash', color: C.coral, textColor: C.coralText, text: ['Dashed lines: the triangle pattern', 'its hot spots follow (predicted)'] }
    ]);
    const triG = el('g', {}, arena.overG);
    const readout = document.getElementById('gridReadout'), triBtn = document.getElementById('gridTri');
    let tri = false, running = false, last = 0, dragging = false;
    /* drawTriangles(): dashed coral lines joining neighboring firing spots, when shown. */
    function drawTriangles() {
      clear(triG); labels[4].setAttribute('visibility', tri ? 'visible' : 'hidden');
      if (!tri) return;
      const s = +scaleIn.value, d = [];
      spots.forEach(([x, y]) => [[s, 0], [s / 2, s * Math.sqrt(3) / 2], [-s / 2, s * Math.sqrt(3) / 2]].forEach(([dx, dy]) =>
        d.push(`M${x.toFixed(1)} ${y.toFixed(1)} L${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}`)));
      el('path', { d: d.join(' '), fill: 'none', stroke: C.coral, 'stroke-width': 2.6, 'stroke-dasharray': '9 6', 'stroke-linecap': 'round' }, triG);
    }
    /* report(): counts the firing spots the rat has found, and states the spacing in meters. */
    function report() {
      const A = arena.A, c = arena.cell;
      const found = spots.filter(([x, y]) => x > A.x && y > A.y && x < A.x + A.side && y < A.y + A.side &&
        arena.seen.has(Math.floor((x - A.x) / c) + ',' + Math.floor((y - A.y) / c))).length;
      const m = (+scaleIn.value * ARENA_M / A.side).toFixed(2);
      readout.textContent = found ? `Hot spots found: ${found}. Each sits about ${m} m from its neighbors.` : 'Drag the rat or press Auto walk.';
    }
    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      arena.wander(dt, 340); report(); requestAnimationFrame(frame);
    }
    document.getElementById('gridStart').addEventListener('click', e => {
      running = !running; e.target.textContent = running ? 'Pause' : 'Auto walk';
      if (running) { last = performance.now(); requestAnimationFrame(frame); }
    });
    document.getElementById('gridReset').addEventListener('click', () => { arena.reset(); report(); });
    triBtn.addEventListener('click', () => { tri = !tri; triBtn.setAttribute('aria-pressed', tri); triBtn.textContent = tri ? 'Hide the triangles' : 'Show the triangles'; drawTriangles(); });
    scaleIn.addEventListener('input', () => { spots = lattice(); arena.repaint(); drawTriangles(); report(); });
    // Drag: the rat follows the pointer inside the arena, lighting the floor as it goes.
    function moveTo(evt) {
      const p = svgPoint(svg, evt), A = arena.A;
      const x = Math.min(A.x + A.side - 18, Math.max(A.x + 18, p.x)), y = Math.min(A.y + A.side - 18, Math.max(A.y + 18, p.y));
      arena.st.h = Math.atan2(y - arena.st.y, x - arena.st.x) || arena.st.h;
      arena.visit(x, y); report();
    }
    svg.addEventListener('pointerdown', e => { const p = svgPoint(svg, e); if (p.x > 420) return; dragging = true; svg.setPointerCapture(e.pointerId); moveTo(e); });
    svg.addEventListener('pointermove', e => { if (dragging) moveTo(e); });
    svg.addEventListener('pointerup', () => { dragging = false; });
    drawTriangles(); report();
    P.fitLabels(svg, '0 0 800 420', '0 0 420 420', document.getElementById('gridKey'));
  })();

  /* ===== 5. Head direction cell ===== */
  (function headDirection() {
    const svg = document.getElementById('hdSvg'); if (!svg) return;
    const HD = { cx: 170, cy: 186, r0: 80, r1: 110, slices: 36, pref: -90, kappa: 2.37 };   // pref: toward the window (up)
    const deg = a => a * Math.PI / 180;
    const rate = a => Math.exp(HD.kappa * (Math.cos(deg(a - HD.pref)) - 1));   // half the peak about 45 degrees away
    P.room(svg, 14, 14, 312, 312);
    el('rect', { x: 120, y: 8, width: 100, height: 12, rx: 3, fill: bcColor('--color-pale-blue-3'), stroke: C.inkSoft, 'stroke-width': 2 }, svg);   // window in the wall
    el('path', { d: 'M170 8 L170 20', stroke: C.inkSoft, 'stroke-width': 1.6 }, svg);
    const ringG = el('g', {}, svg), wedgeG = el('g', {}, svg), arrowG = el('g', {}, svg), personG = el('g', {}, svg);
    const personInner = P.personTop(el('g', { transform: 'scale(1.55)' }, personG), 'woman');
    // Hint: a curved two-headed arrow beside the slate arrow and the words "Drag the arrow to turn her".
    // It hides as soon as someone presses on the drawing or turns her with the keys or the button.
    const hintG = el('g', { class: 'hd-hint', 'aria-hidden': 'true' }, svg);
    const ha = a => [HD.cx + 64 * Math.cos(deg(a)), HD.cy + 64 * Math.sin(deg(a))];
    const [h0x, h0y] = ha(-140), [h1x, h1y] = ha(-40);
    el('path', { d: `M${h0x} ${h0y} A64 64 0 0 1 ${h1x} ${h1y}`, fill: 'none', stroke: C.coralText, 'stroke-width': 3, 'stroke-linecap': 'round' }, hintG);
    const head = (x, y, a) => el('path', { d: `M${x + 9 * Math.cos(deg(a + 150))} ${y + 9 * Math.sin(deg(a + 150))} L${x} ${y} L${x + 9 * Math.cos(deg(a - 150))} ${y + 9 * Math.sin(deg(a - 150))}`, fill: 'none', stroke: C.coralText, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, hintG);
    head(h0x, h0y, -140 - 90); head(h1x, h1y, -40 + 90);
    el('rect', { x: 216, y: 104, width: 108, height: 48, rx: 14, fill: C.white, stroke: C.coralText, 'stroke-width': 2 }, hintG);   // beside the arrow's right arc end
    P.label(hintG, 270, 124, 'Drag the', C.coralText, { anchor: 'middle', size: 15 }).setAttribute('class', 'hd-hint__text');   // class kept off svg-label so it shows on narrow screens too
    P.label(hintG, 270, 143, 'arrow to turn', C.coralText, { anchor: 'middle', size: 15 }).setAttribute('class', 'hd-hint__text');
    let hinted = true;
    const hideHint = () => { if (!hinted) return; hinted = false; hintG.remove(); };
    const seen = new Set(), sliceEls = {};
    const readout = document.getElementById('hdReadout');
    let face = HD.pref, turning = false;
    /* slicePath(i): the ring slice for directions i*10 to i*10+10 degrees (0 = right, clockwise). */
    function slicePath(i) {
      const a0 = deg(i * 10), a1 = deg(i * 10 + 10), { cx, cy, r0, r1 } = HD;
      return `M${cx + r0 * Math.cos(a0)} ${cy + r0 * Math.sin(a0)} L${cx + r1 * Math.cos(a0)} ${cy + r1 * Math.sin(a0)} A${r1} ${r1} 0 0 1 ${cx + r1 * Math.cos(a1)} ${cy + r1 * Math.sin(a1)} L${cx + r0 * Math.cos(a1)} ${cy + r0 * Math.sin(a1)} A${r0} ${r0} 0 0 0 ${cx + r0 * Math.cos(a0)} ${cy + r0 * Math.sin(a0)} Z`;
    }
    /* setFace(a): turns her to face a (degrees), lights the slice she faces, and updates the readout. */
    function setFace(a) {
      face = ((a % 360) + 360) % 360;
      personG.setAttribute('transform', `translate(${HD.cx} ${HD.cy}) rotate(${face.toFixed(1)})`);
      clear(arrowG);
      P.arrow(arrowG, HD.cx + 30 * Math.cos(deg(face)), HD.cy + 30 * Math.sin(deg(face)), HD.cx + (HD.r0 - 14) * Math.cos(deg(face)), HD.cy + (HD.r0 - 14) * Math.sin(deg(face)), C.slate);
      const i = Math.floor(face / 10) % HD.slices;
      if (!seen.has(i)) { seen.add(i); sliceEls[i] = el('path', { d: slicePath(i), fill: P.heat(rate(i * 10 + 5)), stroke: C.white, 'stroke-width': 1 }, ringG); }
      if (seen.size >= 30 && !wedgeG.firstChild) {
        const w0 = deg(HD.pref - 45), w1 = deg(HD.pref + 45), R0 = HD.r0 - 4, R = HD.r1 + 8, { cx, cy } = HD;
        el('path', { d: `M${cx + R0 * Math.cos(w0)} ${cy + R0 * Math.sin(w0)} L${cx + R * Math.cos(w0)} ${cy + R * Math.sin(w0)} A${R} ${R} 0 0 1 ${cx + R * Math.cos(w1)} ${cy + R * Math.sin(w1)} L${cx + R0 * Math.cos(w1)} ${cy + R0 * Math.sin(w1)} A${R0} ${R0} 0 0 0 ${cx + R0 * Math.cos(w0)} ${cy + R0 * Math.sin(w0)} Z`,
          fill: 'none', stroke: C.coral, 'stroke-width': 2.6, 'stroke-dasharray': '9 6', 'stroke-linejoin': 'round' }, wedgeG);
      }
      let off = Math.abs(((face - (HD.pref + 360)) % 360 + 540) % 360 - 180);
      off = Math.round(off / 5) * 5;
      readout.textContent = off <= 15 ? 'Facing the window. This cell fires near its peak: tens of spikes a second in rats, where these cells were first found.'
        : off <= 60 ? `Facing ${off} degrees from the window. This cell fires less often.`
        : `Facing ${off} degrees from the window. This cell is nearly silent.`;
    }
    let dragging = false;
    const aim = e => { const p = svgPoint(svg, e); setFace(Math.atan2(p.y - HD.cy, p.x - HD.cx) * 180 / Math.PI); };
    svg.addEventListener('pointerdown', e => { hideHint(); dragging = true; svg.setPointerCapture(e.pointerId); aim(e); });
    svg.addEventListener('pointermove', e => { if (dragging) aim(e); });
    svg.addEventListener('pointerup', () => { dragging = false; });
    svg.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') hideHint();
      if (e.key === 'ArrowLeft') { e.preventDefault(); setFace(face - 10); }
      if (e.key === 'ArrowRight') { e.preventDefault(); setFace(face + 10); }
    });
    document.getElementById('hdTurn').addEventListener('click', () => {
      if (turning) return; turning = true; hideHint();
      const start = face, t0 = performance.now(), DUR = 4000;   // one full turn in 4 s
      (function frame(now) {
        const u = Math.min(1, (now - t0) / DUR); setFace(start + 360 * u);
        if (u < 1) requestAnimationFrame(frame); else turning = false;
      })(t0);
    });
    document.getElementById('hdReset').addEventListener('click', () => { seen.clear(); clear(ringG); clear(wedgeG); setFace(HD.pref); });
    setFace(HD.pref);
  })();

  /* ===== 6. Speed cell ===== */
  (function speedCell() {
    const svg = document.getElementById('speedSvg'); if (!svg) return;
    const TR = { x: 14, y: 20, w: 312, h: 58, cmPerUnit: 100 / 312 };         // the track is 1 m long
    const TRACE = { x0: 20, x1: 320, base: 166, window: 2, spikeUp: 22, spikeDown: 52 };   // 2 s of recording; a spike near the cell dips down first
    /* noiseAt(px, t): small random recording noise that scrolls with the trace (a fixed random table, so it is not a rhythm). */
    const NOISE = Array.from({ length: 512 }, () => (Math.random() - 0.5) * 3.2);
    const noiseAt = (px, t) => NOISE[Math.floor(px / 3 + t * 50) & 511];
    const rateOf = v => 6 + 0.25 * v;                                         // spikes a second at v cm/s [CHECK: illustrative]
    const slider = document.getElementById('speedSlider'), value = document.getElementById('speedValue');
    const readout = document.getElementById('speedReadout');
    P.room(svg, TR.x, TR.y, TR.w, TR.h);
    const ratG = el('g', {}, svg); P.ratTop(el('g', { transform: 'scale(0.8)' }, ratG));
    el('rect', { x: 14, y: 104, width: 312, height: 142, rx: 12, fill: C.white, stroke: C.silverLight, 'stroke-width': 1.4 }, svg);
    // The recording is one trace in trace gold, as every recorded signal is in the videos (C.goldTrace).
    const baseG = el('path', { fill: 'none', stroke: C.goldTrace, 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
    const spikeG = el('path', { fill: 'none', stroke: C.goldTrace, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    const pxPerS = (TRACE.x1 - TRACE.x0) / TRACE.window;
    el('path', { d: `M30 236 L${30 + pxPerS * 0.2} 236`, stroke: C.inkSoft, 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
    P.label(svg, 30 + pxPerS * 0.2 + 10, 241, '200 ms', C.inkSoft, { size: 19 });
    const spikes = []; let x = TR.x + 30, last = performance.now(), simT = 0, nextSpike = 0;
    /* describe(): the readout and value for the current speed, with real numbers. */
    function describe() {
      const v = +slider.value, r = rateOf(v);
      value.textContent = v + ' cm a second';
      readout.textContent = (v === 0 ? 'Sitting still.' : v < 20 ? `Walking about ${v} cm a second.` : `Running about ${v} cm a second.`) +
        ` This cell fires about ${Math.round(r)} spikes a second.`;
    }
    slider.addEventListener('input', describe); describe();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; simT += dt;
      const v = +slider.value;
      x += v / TR.cmPerUnit * dt; if (x > TR.x + TR.w - 24) x = TR.x + 30;
      ratG.setAttribute('transform', `translate(${x.toFixed(1)} ${TR.y + TR.h / 2})`);
      while (nextSpike < simT) { spikes.push(nextSpike); nextSpike += -Math.log(1 - Math.random()) / rateOf(v); }
      while (spikes.length && spikes[0] < simT - TRACE.window) spikes.shift();
      // Baseline: a little recording noise; spikes: brief biphasic deflections (widened to be seen).
      const d = []; for (let px = TRACE.x0; px <= TRACE.x1; px += 3) d.push(`${px} ${(TRACE.base + noiseAt(px, simT)).toFixed(1)}`);
      baseG.setAttribute('d', 'M' + d.join(' L'));
      spikeG.setAttribute('d', spikes.map(s => { const sx = TRACE.x1 - (simT - s) * pxPerS;
        return `M${sx.toFixed(1)} ${TRACE.base} L${(sx + 1).toFixed(1)} ${TRACE.base + TRACE.spikeDown} L${(sx + 2.2).toFixed(1)} ${TRACE.base - TRACE.spikeUp} L${(sx + 3.2).toFixed(1)} ${TRACE.base}`; }).join(' '));
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();
})();
