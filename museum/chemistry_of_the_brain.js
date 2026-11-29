/* The Chemistry of the Brain: the page's own code.
   Contents (in order):
     1. Hero background animation
     2. Reading progress bar
     3. Action potential animation (fireAP)
     4. Synapse: spike, release, binding, gate, sodium inflow, voltage (SYN, synFrame, releaseNT, toggleBlocker)
     5. Excite and inhibit: inputs adding up on a neuron (voteInput, addExcite, addInhibit, resetVote)
     6. Chemical cards and their detail window (NT data, openNT, closeModal)
     7. showStage(): keeps a drawing and its buttons on screen together after a button press
   Buttons in the page call these functions by name (onclick), so keep the names when you edit. */
/* How to read the numbers in this file:
   - Positions and sizes inside a drawing (x, y, width, r for radius, stroke-width) are in that drawing's own
     units, set by its viewBox (for example viewBox="0 0 800 420" is 800 units wide and 420 tall, with 0, 0 at
     the top left and y growing downward). The drawing scales to the window, so these are not screen pixels.
   - Times are in seconds unless the name ends in Ms or says ms (thousandths of a second).
   - Colors are written as #RRGGBB (red, green, blue) or named from the palette (C.coral, C.slate, and so on;
     see the palette at the top of assets/bc-parts.js and assets/bc-bootstrap.css, section 1).
   - Science numbers (Hz, mV, ms, m/s, cm a second) are real quantities and keep their units in the name or
     in the comment beside them. */


// ==================================================================
// HERO BACKGROUND ANIMATION
// ==================================================================
(function() {
  const net = document.getElementById('hero-net');
  const dots = document.getElementById('hero-dots');
  if (!net) return;

  // Generate random "neuron net" lines
  const points = [];
  // Points sit only in the outer side bands, so no wave or dot ever passes behind the title and text.
  for (let i = 0; i < 40; i++) {
    const left = i % 2 === 0;
    points.push({
      x: left ? Math.random() * 230 : 970 + Math.random() * 230,
      y: Math.random() * 800
    });
  }

  // Connect nearby points with joyful waves (1.5 tall rounded crests), never straight lines.
  const wavePath = (x1, y1, x2, y2, cycles = 1.5, amp = 12) => {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), px = -dy / L, py = dx / L, n = cycles * 4;
    const P = []; for (let i = 0; i <= n; i++) { const t = i / n, w = amp * Math.sin(t * cycles * 2 * Math.PI); P.push([x1 + dx * t + px * w, y1 + dy * t + py * w]); }
    let d = `M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`;
    for (let i = 1; i + 1 < P.length; i += 2) d += ` Q${P[i][0].toFixed(1)} ${P[i][1].toFixed(1)} ${P[i+1][0].toFixed(1)} ${P[i+1][1].toFixed(1)}`;
    return d;
  };
  for (let i = 0; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const d = Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
      if (d > 70 && d < 170) {
        const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        p.setAttribute('d', wavePath(points[i].x, points[i].y, points[j].x, points[j].y, 1.5, d * 0.08));
        p.setAttribute('stroke', bcColor('--color-silver-line')); p.setAttribute('stroke-width', '1.4'); p.setAttribute('stroke-linecap', 'round');
        net.appendChild(p);
      }
    }
  }


  // Pulsing dots
  points.forEach((p, i) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', p.x);
    c.setAttribute('cy', p.y);
    c.setAttribute('r', 2);
    c.setAttribute('fill', i % 7 === 0 ? bcColor('--color-gold-trace') : bcColor('--color-ink-soft'));
    c.setAttribute('opacity', 0.6);

    const anim = document.createElementNS('http://www.w3.org/2000/svg', 'animate');
    anim.setAttribute('attributeName', 'opacity');
    anim.setAttribute('values', '0.2;0.9;0.2');
    anim.setAttribute('dur', (2 + Math.random() * 4) + 's');
    anim.setAttribute('begin', (Math.random() * 3) + 's');
    anim.setAttribute('repeatCount', 'indefinite');
    c.appendChild(anim);

    dots.appendChild(c);
  });
})();

// ==================================================================
// PROGRESS BAR
// ==================================================================
window.addEventListener('scroll', () => {
  const total = document.documentElement.scrollHeight - window.innerHeight;
  const pct = (window.scrollY / total) * 100;
  document.getElementById('progress').style.width = pct + '%';
});

// ==================================================================
// ACTION POTENTIAL ANIMATION
// ==================================================================
function fireAP() {
  const path = document.getElementById('ap-curve');
  if (!path) return;
  if (path.animate && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    path.animate([{ strokeDashoffset: 1000 }, { strokeDashoffset: 0 }], { duration: 3200, easing: 'linear' });
  }
}

// Auto-play once when scrolled into view
const apObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      setTimeout(fireAP, 400);
      apObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });
apObserver.observe(document.getElementById('ap-svg'));

// ==================================================================
// SYNAPSE: spike, release, binding, gate, Na+ inflow, voltage.
// What it is for: shows a ligand gated channel physically opening, ions moving,
// and the voltage changing only after they move. Inputs: the buttons (send,
// reset, blocker). Feeds: #synapse-svg. All timings and positions live in SYN.
// Sources: AMPA receptor gating (glutamate opens a Na+/K+ pore within about 1 ms;
// EPSP of a few mV lasting about 10 to 20 ms). On screen time is slowed for viewing.
// ==================================================================
const SYN = {
  ns: 'http://www.w3.org/2000/svg',
  channelsX: [170, 320, 470],          // channel centers (SVG units)
  membrane: { x0: 40, x1: 880, outer: 304, inner: 354 },  // lipid head rows
  cleftY: 268,
  pore: 15,                            // half width of the open pore                         // where glutamate waits before binding
  timeline: {                          // ms on screen, slowed for viewing
    spike: [0, 600], fuse: [600, 1000], drift: [1000, 1700], open: [1700, 1900],
    ions: [1900, 2900], voltage: [2000, 3600], end: 4200,
  },
  ink: bcColor('--color-ink-soft'), gold: bcColor('--color-logo-gold'), coralSoft: bcColor('--color-pale-orange-2'), coralText: bcColor('--color-coral-text'),
  coral: bcColor('--color-logo-coral'), slate: bcColor('--color-slate'), signal: bcColor('--color-signal-red'),
};
let synBlocked = false, synRun = null;

/* el(tag, attrs, parent): make an SVG element. */
function synEl(tag, attrs, parent) {
  const e = document.createElementNS(SYN.ns, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

/* drawMembrane(): lipid bilayer as two rows of heads (beads) with paired tails between. */
function synDrawMembrane() {
  const g = document.getElementById('syn-membrane'); g.innerHTML = '';
  const M = SYN.membrane;
  for (let x = M.x0; x <= M.x1; x += 14) {
    if (SYN.channelsX.some(c => Math.abs(x - c) < 40)) continue;   // leave room for channels
    synEl('path', { d: `M${x-2} ${M.outer+6} L${x-2} ${M.outer+20} M${x+2} ${M.outer+6} L${x+2} ${M.outer+20}`, stroke: bcColor('--color-silver-line') }, g);
    synEl('path', { d: `M${x-2} ${M.inner-6} L${x-2} ${M.inner-20} M${x+2} ${M.inner-6} L${x+2} ${M.inner-20}`, stroke: bcColor('--color-silver-line') }, g);
    synEl('circle', { cx: x, cy: M.outer, r: 5, fill: bcColor('--color-white') }, g);
    synEl('circle', { cx: x, cy: M.inner, r: 5, fill: bcColor('--color-white') }, g);
  }
}

/* drawChannels(open): each channel is two coral halves with a pore; a notch on top is the
   binding spot; the gate is a bar across the pore (closed) or swung against the wall (open). */
function synDrawChannels(open) {
  const g = document.getElementById('syn-channels'); g.innerHTML = '';
  const top = SYN.membrane.outer - 14, bot = SYN.membrane.inner + 14, P = SYN.pore;
  SYN.channelsX.forEach(cx => {
    [-1, 1].forEach(side => {   // left half (-1) and right half (+1), mirror images
      const o = cx + side * 42, n0 = cx + side * (P + 6), n1 = cx + side * (P + 16), i = cx + side * P;
      synEl('path', { d: `M${o} ${top+8} Q${o} ${top} ${o - side*8} ${top} L${n1} ${top} C${n1} ${top+10} ${n0} ${top+10} ${n0} ${top} L${i} ${top} L${i} ${bot} L${o - side*8} ${bot} Q${o} ${bot} ${o} ${bot-8} Z`, fill: bcColor('--color-pale-orange-2') }, g);
    });
    const gy = (top + bot) / 2;
    if (open) synEl('path', { d: `M${cx+P} ${gy-16} L${cx+P} ${gy+8}`, stroke: SYN.coralText, 'stroke-width': 4 }, g);
    else synEl('path', { d: `M${cx-P} ${gy} L${cx+P} ${gy}`, stroke: SYN.coralText, 'stroke-width': 4 }, g);
  });
}

/* setStatic(t): places every moving part for time t (ms) on the timeline. Pure function of t,
   so the animation and any still frame agree. */
function synFrame(t) {
  const T = SYN.timeline, mv = document.getElementById('syn-movers'); mv.innerHTML = '';
  const k = (a) => Math.max(0, Math.min(1, (t - a[0]) / (a[1] - a[0])));
  const ease = (u) => u * u * (3 - 2 * u);
  // spike: an electrical pulse, never a dot. A red glowing stretch of the axon (the voltage flip) runs down
  // into the tip, with a short slate stretch behind it (the dip below rest); the tip glows as it arrives.
  if (t < T.fuse[1]) {
    const y = 18 + 70 * ease(k(T.spike)), fade = t < T.spike[1] ? 1 : 1 - k(T.fuse);
    if (t < T.spike[1]) synEl('rect', { x: 323, y: Math.max(18, y - 34), width: 50, height: Math.max(0, Math.min(16, y - 18)), fill: SYN.slate, opacity: 0.35 }, mv);
    synEl('rect', { x: 316, y: y - 14, width: 64, height: 28, rx: 12, fill: SYN.signal, opacity: (0.22 * fade).toFixed(2) }, mv);
    synEl('rect', { x: 324, y: y - 9, width: 48, height: 18, rx: 8, fill: SYN.signal, opacity: (0.85 * fade).toFixed(2) }, mv);
  }
  // vesicles move to the membrane and open
  const f = ease(k(T.fuse));
  document.querySelectorAll('.syn-ves').forEach(v => {
    const y0 = +v.dataset.y0 || (v.dataset.y0 = v.getAttribute('cy'));
    v.setAttribute('cy', (+v.dataset.y0) + (170 - (+v.dataset.y0)) * f);
    v.setAttribute('opacity', f >= 1 ? 0.25 : 1);
  });
  // glutamate: two per vesicle, each drifting into one binding notch (blocked: they stop short)
  const d = ease(k(T.drift));
  SYN.channelsX.forEach((cx, i) => {
    const vy = [146, 128, 146][i];
    [-1, 1].forEach((side, m) => {
      const sx = [190, 330, 470][i] - 7 + m * 14, sy = vy + 20 * f;                        // inside the vesicle, riding it down
      const tx = cx + side * (SYN.pore + 11), ty = synBlocked ? SYN.cleftY - 34 : SYN.membrane.outer - 18;
      const x = t < T.fuse[1] ? sx : sx + (tx - sx) * d, y = t < T.fuse[1] ? sy : (vy + 20) + (ty - vy - 20) * d;
      synEl('circle', { cx: x, cy: y, r: 6, fill: SYN.gold, stroke: SYN.ink, 'stroke-width': 1.5 }, mv);
      if (synBlocked) synEl('rect', { x: tx - 6, y: SYN.membrane.outer - 23, width: 12, height: 10, rx: 2, fill: SYN.slate, stroke: SYN.ink, 'stroke-width': 1.5 }, mv);
    });
  });
  // gates: open only after glutamate has bound and no blocker is present
  const open = !synBlocked && t >= T.open[0] && t < T.end;
  synDrawChannels(open);
  // Na+ ions: wait beside the pore mouth; once open, step over the mouth, then travel down the pore
  const io = k(T.ions);
  SYN.channelsX.forEach(cx => {
    for (let n = 0; n < 2; n++) {
      const wx = cx + 50 + n * 34, wy = SYN.cleftY - 6;          // waiting spot, clear of the glutamate
      let x = wx, y = wy;
      if (open) {
        const u = Math.max(0, Math.min(1, io * 1.5 - n * 0.5));
        if (u < 0.3) { const a = u / 0.3; x = wx + (cx - wx) * a; y = wy + (SYN.membrane.outer - 34 - wy) * a; }
        else { const a = (u - 0.3) / 0.7; x = cx; y = (SYN.membrane.outer - 34) + (SYN.membrane.inner + 60 - (SYN.membrane.outer - 34)) * a; }
      }
      const g = synEl('g', {}, mv);
      synEl('circle', { cx: x, cy: y, r: 16, fill: SYN.coralSoft, stroke: SYN.coralText, 'stroke-width': 1.5 }, g);
      const tx = synEl('text', { x: x, y: y + 5, 'text-anchor': 'middle', 'font-family': 'Atkinson Hyperlegible Next, sans-serif', 'font-size': 16, 'font-weight': 700, fill: SYN.coralText }, g);
      tx.textContent = 'Na⁺';
    }
  });
  // voltage: a few mV rise that starts after the ions move, then fades (EPSP shape)
  const pts = [];
  for (let x = 450; x <= 850; x += 4) {
    const tt = T.voltage[0] + (x - 450) / 400 * (T.voltage[1] - T.voltage[0]) * 1.2;
    let v = 0;
    if (tt > Math.max(t, T.voltage[0]) && x > 450) break;   // the trace grows with time
    if (!synBlocked && tt > T.voltage[0]) { const s = (tt - T.voltage[0]) / 1000; v = 22 * (Math.exp(-s / 0.45) - Math.exp(-s / 0.08)) / 0.72; }
    pts.push(`${x} ${(540 - v).toFixed(1)}`);
  }
  document.getElementById('syn-v').setAttribute('d', 'M' + pts.join(' L'));
  document.getElementById('syn-block-label').setAttribute('opacity', synBlocked ? 1 : 0);
}

/* releaseNT(): plays the timeline once from the start (Send a signal button). */
function releaseNT() {
  if (synRun) cancelAnimationFrame(synRun);
  const t0 = performance.now();
  const step = () => {
    const t = performance.now() - t0;
    synFrame(Math.min(t, SYN.timeline.end));
    if (t < SYN.timeline.end) synRun = requestAnimationFrame(step); else synRun = null;
  };
  step();
}
/* resetSynapse(): back to resting, nothing bound, gates shut. */
function resetSynapse() { if (synRun) cancelAnimationFrame(synRun); synRun = null; synFrame(0); }
/* toggleBlocker(btn): puts a blocker in every binding spot (or removes it) and replays. */
function toggleBlocker(btn) {
  synBlocked = !synBlocked;
  btn.setAttribute('aria-pressed', synBlocked);
  btn.textContent = synBlocked ? 'Remove the blocker' : 'Add a blocker';
  releaseNT();
}
synDrawMembrane(); resetSynapse();
// Play once when the figure scrolls into view.
new IntersectionObserver((entries, obs) => entries.forEach(e => { if (e.isIntersecting) { setTimeout(releaseNT, 600); obs.disconnect(); } }), { threshold: 0.4 })
  .observe(document.getElementById('synapse-svg'));


// ==================================================================
// VOTING / EXCITE-INHIBIT
// ==================================================================
/* Live summation: EPSPs and IPSPs are difference-of-exponentials bumps on a -70 mV rest.
   Crossing threshold plays a spike computed from the sodium and potassium channel model. */
const AP_TEMPLATE = [-59.7, -59.1, -58.5, -57.9, -57.1, -56.2, -55.1, -53.7, -52.0, -49.8, -46.7, -42.2, -35.6, -25.1, -9.4, 9.6, 23.4, 27.8, 26.6, 23.0, 18.4, 13.3, 8.0, 2.7, -2.6, -7.7, -12.7, -17.6, -22.2, -26.7, -31.1, -35.4, -39.7, -44.1, -48.6, -53.5, -58.6, -63.9, -68.8, -73.0, -75.9, -77.9, -79.1, -79.8, -80.2, -80.4, -80.6, -80.7, -80.7, -80.7, -80.7, -80.7, -80.7, -80.6, -80.6, -80.5, -80.5, -80.4, -80.4, -80.3, -80.3, -80.2, -80.2, -80.1, -80.0, -80.0, -79.9, -79.9, -79.8, -79.7, -79.6, -79.6, -79.5, -79.4, -79.4, -79.3, -79.2, -79.1, -79.0, -79.0, -78.9, -78.8, -78.7, -78.6, -78.5, -78.5, -78.4, -78.3, -78.2, -78.1, -78.0, -77.9, -77.8, -77.7, -77.6, -77.6, -77.5, -77.4, -77.3, -77.2, -77.1, -77.0, -76.9, -76.8, -76.7, -76.6, -76.5, -76.4, -76.3, -76.2, -76.1, -76.0, -75.9, -75.8, -75.7, -75.6, -75.5, -75.4, -75.4, -75.3, -75.2, -75.1, -75.0, -74.9, -74.8, -74.7, -74.6, -74.5, -74.4, -74.3, -74.2, -74.2, -74.1, -74.0, -73.9, -73.8, -73.7, -73.6, -73.5, -73.5, -73.4, -73.3, -73.2, -73.1, -73.1, -73.0, -72.9, -72.8, -72.7, -72.7, -72.6, -72.5, -72.4, -72.4, -72.3, -72.2, -72.1, -72.1, -72.0, -71.9, -71.9, -71.8, -71.7, -71.7, -71.6, -71.5, -71.5, -71.4, -71.4, -71.3, -71.2, -71.2, -71.1, -71.1, -71.0, -70.9, -70.9, -70.8, -70.8, -70.7, -70.7, -70.6, -70.6, -70.5, -70.5, -70.4, -70.4, -70.3, -70.3, -70.3, -70.2, -70.2, -70.1, -70.1, -70.1, -70.0, -70.0, -70.0, -69.9, -69.9, -69.9, -69.8, -69.8, -69.8, -69.7, -69.7, -69.7, -69.6, -69.6, -69.6, -69.6, -69.6, -69.5, -69.5, -69.5, -69.5, -69.5, -69.4, -69.4, -69.4, -69.4, -69.4, -69.4, -69.4, -69.3, -69.3, -69.3, -69.3, -69.3, -69.3, -69.3, -69.3, -69.3, -69.3, -69.3, -69.3, -69.3, -69.3, -69.3, -69.3, -69.3];   // 0.05 ms steps from threshold crossing
const V_REST = -70, V_TH = -59.7, WIN = 60, MS_PER_TICK = 0.5, TICK = 25;   // 20 ms of neuron time per second on screen
const PSP = { excite: { amp: 5.5, tr: 1.0, td: 10 }, inhibit: { amp: -4.5, tr: 1.5, td: 15 } };
function pspShape(p, dt) { if (dt <= 0) return 0; const tp = p.tr * p.td / (p.td - p.tr) * Math.log(p.td / p.tr);
  const norm = Math.exp(-tp / p.td) - Math.exp(-tp / p.tr); return p.amp * (Math.exp(-dt / p.td) - Math.exp(-dt / p.tr)) / norm; }
const vx = t => 80 + 680 * t / WIN, vy = v => 30 + (40 - v) * 1.8462;
let voteState, voteTimer = null;
function voteBlank() { return { t: 0, events: [], spikeAt: null, spikeEnd: null, resid: 0, pts: [], fired: 0, live: false }; }
function voltageAt(st, t) {
  if (st.spikeAt !== null && t >= st.spikeAt) { const i = Math.round((t - st.spikeAt) / 0.05); if (i < AP_TEMPLATE.length) return AP_TEMPLATE[i]; }
  let v = V_REST;
  if (st.spikeEnd !== null) v += st.resid * Math.exp(-(t - st.spikeEnd) / 5);   // the undershoot keeps recovering smoothly
  st.events.forEach(e => { v += pspShape(PSP[e.kind], t - e.t); });
  return v;
}
function voteStep(st, dt) {
  const end = Math.min(WIN, st.t + dt), SPIKE_MS = (AP_TEMPLATE.length - 1) * 0.05;
  for (let t = st.t; t <= end + 1e-9; t += 0.1) {
    if (st.spikeAt !== null && t - st.spikeAt > SPIKE_MS) {
      // spike finished: inputs that arrived during it were lost to the refractory period
      st.spikeEnd = st.spikeAt + SPIKE_MS; st.resid = AP_TEMPLATE[AP_TEMPLATE.length - 1] - V_REST;
      st.events = st.events.filter(e => e.t > st.spikeEnd); st.spikeAt = null;
    }
    const inSpike = st.spikeAt !== null;
    const v = voltageAt(st, t);
    if (!inSpike && v >= V_TH) { st.spikeAt = t; st.fired++;
      if (st.live) { const msg = document.getElementById('vote-status'); if (msg) msg.textContent = 'The neuron fired an action potential.'; flashFiring(vx(t)); } }
    st.pts.push([t, voltageAt(st, t)]);
  }
  st.t = end;
}
function drawVote() {
  const st = voteState, path = document.getElementById('vote-trace'); if (!path) return;
  path.setAttribute('d', st.pts.length ? 'M' + st.pts.map(p => vx(p[0]).toFixed(1) + ',' + vy(p[1]).toFixed(1)).join(' L') : '');
  const cur = document.getElementById('vote-cursor'); cur.setAttribute('x1', vx(st.t)); cur.setAttribute('x2', vx(st.t));
  const ev = document.getElementById('vote-events'); ev.innerHTML = '';
  st.allEvents.forEach(e => { const x = vx(e.t), ex = e.kind === 'excite';
    const tri = document.createElementNS('http://www.w3.org/2000/svg', 'polygon');
    tri.setAttribute('points', ex ? `${x-5},16 ${x+5},16 ${x},26` : `${x-5},268 ${x+5},268 ${x},258`);
    tri.setAttribute('fill', ex ? bcColor('--color-logo-coral') : bcColor('--color-slate')); tri.setAttribute('stroke', bcColor('--color-ink-soft')); tri.setAttribute('stroke-width', '1'); ev.appendChild(tri); });
}
function voteTick() {
  voteStep(voteState, MS_PER_TICK); drawVote();
  if (voteState.t < WIN) voteTimer = setTimeout(voteTick, TICK); else { voteTimer = null; voteState.live = false; }
}
function voteInput(kind) {
  if (!voteState.live) { voteState = voteBlank(); voteState.allEvents = []; voteState.live = true; }
  const e = { t: voteState.t + 0.01, kind }; voteState.events.push(e); voteState.allEvents.push(e);
  if (!voteTimer) voteTick();
}
function addExcite() { voteInput('excite'); }
function addInhibit() { voteInput('inhibit'); }
function resetVote() { if (voteTimer) { clearTimeout(voteTimer); voteTimer = null; } voteDemo(); }
/* resting state shows a worked example: one EPSP fades, an IPSP cancels one, then three quick EPSPs fire the cell */
function voteDemo() {
  const st = voteBlank(); st.allEvents = [];
  [[4, 'excite'], [20, 'excite'], [23, 'inhibit'], [36, 'excite'], [38, 'excite'], [40, 'excite']].forEach(([t, kind]) => {
    voteStep(st, t - st.t); const e = { t: t + 0.01, kind }; st.events.push(e); st.allEvents.push(e); });
  voteStep(st, WIN - st.t); st.live = false; voteState = st; drawVote();
}
voteDemo();

function flashFiring(fx) {
  // Brief yellow glow on threshold line
  const svg = document.getElementById('vote-svg');
  if (!svg) return;
  const flash = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  flash.setAttribute('x', 80);
  flash.setAttribute('y', 20);
  flash.setAttribute('width', 680);
  flash.setAttribute('height', 260);
  flash.setAttribute('fill', bcColor('--color-gold-trace'));
  flash.setAttribute('opacity', 0);
  flash.style.pointerEvents = 'none';
  svg.appendChild(flash);
  flash.animate([
    { opacity: 0.3 }, { opacity: 0 }
  ], { duration: 600, easing: 'ease-out' });
  setTimeout(() => flash.remove(), 700);

  // Add "FIRED!" text briefly
  const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  txt.setAttribute('x', fx - 15);
  txt.setAttribute('y', 40);
  txt.setAttribute('font-family', 'Fraunces, serif');
  txt.setAttribute('font-style', 'italic');
  txt.setAttribute('font-size', '16');
  txt.setAttribute('fill', bcColor('--color-gold-trace'));
  txt.setAttribute('font-weight', '600');
  txt.textContent = 'FIRED!';
  svg.appendChild(txt);
  txt.animate([
    { opacity: 1, transform: 'translateY(0)' },
    { opacity: 0, transform: 'translateY(-15px)' }
  ], { duration: 1400, easing: 'ease-out' });
  setTimeout(() => txt.remove(), 1500);
}

resetVote();

// ==================================================================
// NEUROTRANSMITTER MODAL
// ==================================================================
const K = (a, k) => k ? `<span class="t-a">${a}</span><span class="t-k">${k}</span>` : a;
const NT_KID = {"glutamate": {"summary": "Glutamate is the brain&rsquo;s main go messenger. Most go messages in your brain use it. You need it to learn and remember.", "fact": "Glutamate is also what makes some foods taste savory, like cheese, tomatoes, and soup broth."}, "gaba": {"summary": "GABA is the brain&rsquo;s main stop messenger. It tells busy cells to calm down, so your brain stays balanced.", "fact": "About one out of every three connections in your brain uses GABA. That is a lot of stop signs."}, "glycine": {"summary": "Glycine is a stop messenger that works mostly in your spinal cord. It helps your muscles move smoothly instead of all tightening at once.", "fact": "Glycine is one of the simplest building blocks in your body, and it still has an important job."}, "acetylcholine": {"summary": "Acetylcholine has two jobs. It tells your muscles when to move, and in your brain it helps you pay attention.", "fact": "Every time you wiggle your fingers, acetylcholine carries the message from your nerves to your muscles."}, "dopamine": {"summary": "Dopamine is about wanting things and going after them. It helps you feel that something is worth working for. It also helps your body move.", "fact": "Dopamine often goes up before you get a treat, while you are looking forward to it."}, "serotonin": {"summary": "Serotonin helps with lots of things at once: your mood, your sleep, and how hungry you feel.", "fact": "Most of your serotonin is in your belly, where it helps move food along."}, "norepinephrine": {"summary": "Norepinephrine is the brain&rsquo;s alarm bell. When something new or important happens, it helps you wake up and pay attention.", "fact": "Norepinephrine is part of why your heart beats fast when something surprises you."}, "histamine": {"summary": "Histamine helps keep you awake. It is the same chemical that makes your nose run when you have allergies.", "fact": "Some allergy medicines block histamine in the brain too, and that is why they can make people sleepy."}, "endorphins": {"summary": "Endorphins are your body&rsquo;s own painkillers. They help you feel better when you get hurt.", "fact": "Running, dancing, and laughing with friends can help your body release endorphins."}, "oxytocin": {"summary": "Oxytocin helps you feel close to the people you care about, like family and friends.", "fact": "A warm hug can help your body release oxytocin."}, "substancep": {"summary": "Substance P carries &ldquo;ouch&rdquo; messages, like the throbbing feeling after you stub your toe.", "fact": "The P stands for powder, because scientists first found it as a powder."}, "orexin": {"summary": "Orexin works like a switch that helps you stay awake during the day.", "fact": "Orexin also links being awake with being hungry. That helps animals stay alert while they look for food."}, "anandamide": {"summary": "Anandamide helps tune many things in your brain, like hunger, mood, and memory.", "fact": "Its name comes from an old word, ananda, that means bliss, which is a big kind of happiness."}, "adenosine": {"summary": "Every time your brain cells work, they make a little adenosine. It builds up all day and makes you sleepy. Sleep clears it away.", "fact": "Caffeine in coffee and soda keeps people awake by blocking adenosine from doing its job."}, "nitricoxide": {"summary": "Nitric oxide is a messenger that is a gas! It floats right through cells instead of using the usual locks.", "fact": "Nitric oxide also helps your blood vessels relax so blood can flow more easily."}};
const neurotransmitters = {
  glutamate: {
    name: 'Glutamate',
    vibe: 'the gas pedal of the brain',
    accent: bcColor('--color-logo-coral'),
    role: 'Main excitatory neurotransmitter',
    summary: 'Glutamate is the workhorse. Roughly 80 percent of every excitatory message in your brain is carried by this one molecule. Without it, no learning, no memory, no thought.',
    functions: [
      'Forms new connections when you learn (this is how memories are stored)',
      'Drives the basic activity of nearly every cortical neuron',
      'Allows fast, precise communication between brain regions',
      'Necessary for the way sensory information builds into perception'
    ],
    fact: 'The same glutamate that signals in your brain also makes savory foods taste savory. Monosodium glutamate (MSG) is the sodium salt of this neurotransmitter, which is why it amplifies umami flavor.',
    location: 'Found in nearly every brain region; especially the cortex and hippocampus.'
  },
  gaba: {
    name: 'GABA',
    vibe: 'the brake pedal',
    accent: bcColor('--color-slate'),
    role: 'Main inhibitory neurotransmitter',
    summary: 'GABA stands for gamma-aminobutyric acid. About a third of your synapses use it, and it does one main thing: it tells the receiving neuron to calm down.',
    functions: [
      'Prevents runaway firing (which is what a seizure is)',
      'Reduces anxiety by quieting overactive circuits',
      'Plays a role in muscle tone and motor control',
      'Helps you fall asleep'
    ],
    fact: 'Almost every drug that calms you down boosts GABA. Alcohol, benzodiazepines like Valium and Xanax, sleeping pills, and even general anesthesia all work by enhancing GABA signaling. Anti-seizure medications also lean heavily on this system.',
    location: 'Throughout the brain, especially in inhibitory interneurons that regulate other circuits.'
  },
  glycine: {
    name: 'Glycine',
    vibe: 'the muscle calmer',
    accent: bcColor('--color-slate'),
    role: 'Inhibitory in the spinal cord and brainstem',
    summary: 'Glycine is the simplest amino acid in your body and also serves as a neurotransmitter. It is the main inhibitory signal below the brain, where GABA does less of the work.',
    functions: [
      'Coordinates reflexes by inhibiting opposing muscle groups',
      'Helps modulate pain signals at the spinal level',
      'Acts as a co-signal at certain glutamate receptors in the brain'
    ],
    fact: 'The poison strychnine works by blocking glycine receptors, leaving the body unable to inhibit motor neurons. Every muscle contracts at once, including the breathing muscles. This is why historical accounts of strychnine poisoning describe extreme arching of the back.',
    location: 'Spinal cord, brainstem, and retina.'
  },
  acetylcholine: {
    name: 'Acetylcholine',
    vibe: 'the focus dial',
    accent: bcColor('--color-logo-coral'),
    role: 'Muscle activation and cortical attention',
    summary: 'Acetylcholine has two distinct day jobs. At the neuromuscular junction, it tells your muscles to contract. In the brain, it sharpens attention and helps form memories.',
    functions: [
      'Activates skeletal muscle (every voluntary movement uses it)',
      'Boosts attention to specific stimuli',
      'Strengthens memory encoding, especially during waking',
      'Slows your heart rate via the vagus nerve'
    ],
    fact: 'In Alzheimer\'s disease, the brain loses many of its acetylcholine-producing neurons. The first generation of Alzheimer\'s drugs (donepezil, rivastigmine) work by blocking the enzyme that breaks acetylcholine down, leaving more of it active in synapses.',
    location: 'Neuromuscular junctions, autonomic ganglia, basal forebrain (memory), and brainstem (arousal).'
  },
  dopamine: {
    name: 'Dopamine',
    vibe: 'chase the thing',
    accent: bcColor('--color-logo-coral'),
    role: 'Reward learning, motivation, and movement',
    summary: 'Dopamine is the most misunderstood neurotransmitter in pop culture. It is not the "pleasure chemical." It is closer to the "this is worth pursuing" chemical, and it has a separate, equally important job in motor control.',
    functions: [
      'Signals when something is better than expected (this drives learning)',
      'Generates motivation to pursue rewards',
      'Coordinates voluntary movement (loss of dopamine neurons causes Parkinson\'s)',
      'Shapes attention toward salient stimuli'
    ],
    fact: 'Dopamine is the chemical that addictive drugs hijack. Cocaine and amphetamines flood the brain with dopamine, but the result is mostly craving rather than satisfaction. The "wanting" system gets stuck on a hair trigger while the "liking" system fades. This is part of why addiction feels like a cage.',
    location: 'Substantia nigra (movement), ventral tegmental area (reward and motivation), prefrontal cortex (executive function).'
  },
  serotonin: {
    name: 'Serotonin',
    vibe: 'the steadier',
    accent: bcColor('--color-ink-soft'),
    role: 'Mood, sleep, appetite, body regulation',
    summary: 'Serotonin is involved in too many things to summarize neatly: mood, sleep cycles, appetite, body temperature, sexual behavior, gut motility, blood clotting. It is less a single signal and more a system-wide background tone.',
    functions: [
      'Modulates mood, especially the felt sense of stability',
      'Regulates sleep onset and cycle structure',
      'Controls gut motility (most of your serotonin lives in the intestines)',
      'Influences appetite and satiety',
      'Plays a role in social behavior and impulse control'
    ],
    fact: 'About 90 percent of the serotonin in your body is in your gut, made by cells lining your intestines. This is partly why nausea and digestive issues are common side effects of antidepressants that boost serotonin: the gut feels them too.',
    location: 'Raphe nuclei in the brainstem (which project everywhere), enteric nervous system in the gut.'
  },
  norepinephrine: {
    name: 'Norepinephrine',
    vibe: 'wake up, look up',
    accent: bcColor('--color-gold-trace'),
    role: 'Alertness, attention, and stress response',
    summary: 'Norepinephrine, also called noradrenaline, is the brain\'s alarm system. When something matters, when something is new, when something has changed, this is the chemical that flags it.',
    functions: [
      'Boosts alertness and the ability to focus on relevant stimuli',
      'Drives the body\'s fight-or-flight response',
      'Increases heart rate, blood pressure, and pupil dilation',
      'Helps consolidate emotional memories'
    ],
    fact: 'Beta-blockers, the heart medication, work by blocking the receptors norepinephrine binds to. This is why some musicians and public speakers take them: with the body\'s alarm signal partially turned down, the hands stop shaking.',
    location: 'Locus coeruleus in the brainstem (a small cluster that projects throughout the brain), sympathetic nerves in the body.'
  },
  histamine: {
    name: 'Histamine',
    vibe: 'the day shift manager',
    accent: bcColor('--color-charcoal'),
    role: 'Wakefulness in the brain, inflammation in the body',
    summary: 'Yes, the same histamine that makes your nose run during allergy season is also a neurotransmitter in your brain, where it helps keep you awake.',
    functions: [
      'Promotes wakefulness and arousal',
      'Modulates appetite (low histamine in the brain links to overeating)',
      'Sharpens cognition during waking hours',
      'In the body: triggers inflammation and the allergic response'
    ],
    fact: 'First-generation antihistamines like Benadryl cross into the brain and block histamine signaling, which is why they cause drowsiness. Newer antihistamines were specifically designed to stay in the bloodstream and not cross the blood-brain barrier, so they treat allergies without making you sleepy.',
    location: 'Tuberomammillary nucleus in the hypothalamus, mast cells throughout the body.'
  },
  endorphins: {
    name: 'Endorphins',
    vibe: 'the body\'s morphine',
    accent: bcColor('--color-gold-trace'),
    role: 'Pain reduction and pleasure',
    summary: 'Endorphins are your built-in painkillers. The name is short for "endogenous morphine," meaning morphine made inside the body. They bind to the same receptors that opioid drugs target.',
    functions: [
      'Dampen pain signals before they reach conscious awareness',
      'Produce a sense of well-being or euphoria after exertion',
      'Released during exercise, eating, laughing, sex, and stress',
      'Help regulate breathing and gut motility'
    ],
    fact: 'The "runner\'s high" is real but not entirely an endorphin story. Recent research suggests anandamide (your brain\'s endocannabinoid) may matter more, since endorphins do not easily cross the blood-brain barrier. The two systems likely work together to produce that floaty post-exercise calm.',
    location: 'Released by neurons in the hypothalamus, pituitary, and throughout the central nervous system.'
  },
  oxytocin: {
    name: 'Oxytocin',
    vibe: 'the social glue',
    accent: bcColor('--color-logo-coral'),
    role: 'Bonding, trust, and birth physiology',
    summary: 'Oxytocin gets called the "love hormone," but the real story is more specific: it strengthens bonds with people inside your social circle, sometimes at the cost of trust toward people outside it.',
    functions: [
      'Triggers contractions during childbirth and the milk-letdown reflex',
      'Increases trust and emotional attunement with familiar people',
      'Reduces fear responses in safe social contexts',
      'Plays a role in pair bonding and parental behavior'
    ],
    fact: 'Studies that gave people oxytocin via nasal spray found it increased generosity and trust toward in-group members but increased suspicion of out-group members. Oxytocin is less about universal love and more about defining who counts as "us."',
    location: 'Made in the hypothalamus, released into the brain and from the pituitary gland into the bloodstream.'
  },
  substancep: {
    name: 'Substance P',
    vibe: 'that hurts',
    accent: bcColor('--color-ink-soft'),
    role: 'Pain signaling and inflammation',
    summary: 'Substance P (the P stands for "powder," because it was first isolated as a powder) is the brain and body\'s main carrier of slow, throbbing, burning pain signals. It also triggers inflammation in the tissue around an injury.',
    functions: [
      'Carries pain signals from peripheral tissue to the spinal cord',
      'Triggers nausea and vomiting in certain brainstem regions',
      'Promotes local inflammation at injury sites',
      'Plays a role in stress response and anxiety'
    ],
    fact: 'Capsaicin, the chemical that makes chili peppers hot, depletes substance P from sensory nerves with repeated exposure. This is why capsaicin creams, paradoxically, are used to treat chronic pain conditions: they exhaust the pain signaling pathway.',
    location: 'Sensory neurons throughout the body, especially those carrying nociceptive (pain) signals.'
  },
  orexin: {
    name: 'Orexin',
    vibe: 'awake and hungry',
    accent: bcColor('--color-ink-soft'),
    role: 'Wakefulness and arousal',
    summary: 'Orexin (also called hypocretin) is a relatively recent discovery from 1998. It functions as a switch between wakefulness and sleep, and also links wakefulness to hunger.',
    functions: [
      'Stabilizes the awake state and prevents unwanted sleep transitions',
      'Increases appetite and motivates food-seeking behavior',
      'Heightens arousal in response to environmental cues',
      'Modulates the reward system'
    ],
    fact: 'People with type 1 narcolepsy have lost roughly 90 percent of their orexin neurons, almost certainly due to an autoimmune attack. Without enough orexin, they cannot stay reliably awake during the day, and may collapse into sleep mid-conversation. The newest narcolepsy drugs target the orexin system directly.',
    location: 'Lateral hypothalamus, projecting widely throughout the brain.'
  },
  anandamide: {
    name: 'Anandamide',
    vibe: 'the bliss molecule',
    accent: bcColor('--color-gold-trace'),
    role: 'Endocannabinoid signaling',
    summary: 'Anandamide is named after the Sanskrit word for bliss, ananda. Your brain makes its own version of cannabis, on demand, and uses it to fine-tune almost everything: mood, appetite, memory, pain, motivation.',
    functions: [
      'Modulates mood and the felt sense of well-being',
      'Helps the brain forget non-essential information (a feature, not a bug)',
      'Regulates appetite and metabolism',
      'Reduces pain perception',
      'Likely contributes to the "runner\'s high"'
    ],
    fact: 'Unlike most neurotransmitters, anandamide travels backwards across the synapse, from the receiving neuron to the sending one. It is the receiving neuron\'s way of telling the sender to ease up. THC, the active ingredient in cannabis, mimics anandamide but lasts much longer in the system.',
    location: 'Made on demand throughout the brain; receptors are especially dense in the hippocampus, cerebellum, and basal ganglia.'
  },
  adenosine: {
    name: 'Adenosine',
    vibe: 'the tired stuff',
    accent: bcColor('--color-logo-coral'),
    role: 'Sleep pressure and cellular signaling',
    summary: 'Adenosine is a byproduct of your brain cells using energy. Every time a neuron fires, it makes a little adenosine. The longer you stay awake, the more accumulates. By bedtime, the levels are high enough to make you sleepy. Sleep clears it out.',
    functions: [
      'Builds up during waking hours to create sleep pressure',
      'Slows neuronal firing as it accumulates',
      'Triggers sleep onset when concentrations are high enough',
      'Dilates blood vessels and modulates heart rate'
    ],
    fact: 'Caffeine works by blocking adenosine receptors. The adenosine is still there, still binding clumsily to other things, but it cannot deliver its "you are tired" message. This is why caffeine does not give you energy, exactly. It just hides the fatigue. When it wears off, all the accumulated adenosine hits at once.',
    location: 'Throughout the brain and body; receptors are especially important in the basal forebrain.'
  },
  nitricoxide: {
    name: 'Nitric oxide',
    vibe: 'the rule breaker',
    accent: bcColor('--color-ink-soft'),
    role: 'Diffusible gas messenger',
    summary: 'Nitric oxide breaks every rule in the neurotransmitter handbook. It is a gas. It is not packaged in vesicles. It does not need a receptor on the cell surface, because it diffuses straight through the cell membrane.',
    functions: [
      'Strengthens connections between neurons during learning',
      'Dilates blood vessels (the basis of how erection drugs like Viagra work)',
      'Modulates immune responses',
      'Travels backwards across synapses to fine-tune signaling'
    ],
    fact: 'Nitric oxide was named "Molecule of the Year" by the journal Science in 1992. The discovery that a gas could function as a signaling molecule in the body was so unexpected it transformed pharmacology. It diffuses straight through cell membranes, so it needs no receptor on the surface and no vesicle to carry it.',
    location: 'Made on demand by neurons, blood vessel cells, and immune cells throughout the body.'
  }
};

function openNT(key) {
  const data = neurotransmitters[key];
  if (!data) return;

  const content = document.getElementById('modal-content');
  content.innerHTML = `
    <div style="border-bottom: 3px solid ${data.accent}; padding-bottom: 1rem; margin-bottom: 1.5rem;">
      <div style="font-size: 0.7rem; letter-spacing: 0.3em; text-transform: uppercase; color: var(--muted); font-weight: 600; margin-bottom: 0.5rem;">${data.role}</div>
      <h3 id="modal-title">${data.name}</h3>
      <div class="nt-vibe" style="--accent: ${data.accent}; color: ${data.accent};">"${data.vibe}"</div>
    </div>

    <p style="font-size: 1.1rem; line-height: 1.6;">${K(data.summary, (NT_KID[key] || {}).summary)}</p>

    <div class="modal-section t-a-block">
      <div class="modal-label">What it does</div>
      <ul>
        ${data.functions.map(f => `<li>${f}</li>`).join('')}
      </ul>
    </div>

    <div class="modal-section t-a-block">
      <div class="modal-label">Where it lives</div>
      <p style="margin-bottom: 0;">${data.location}</p>
    </div>

    <div class="fun-fact">
      <div class="modal-label">Fun fact</div>
      ${K(data.fact, (NT_KID[key] || {}).fact)}
    </div>
  `;

  window.__ntOpener = document.activeElement;
  document.getElementById('modal').classList.add('open');
  document.body.style.overflow = 'hidden';
  const cb = document.querySelector('#modal .modal-close'); if (cb) cb.focus();
}

function closeModal() {
  const m = document.getElementById('modal'); if (!m.classList.contains('open')) return;
  m.classList.remove('open');
  document.body.style.overflow = '';
  if (window.__ntOpener && window.__ntOpener.focus) window.__ntOpener.focus();
}
document.addEventListener('keydown', (e) => {
  const c = e.target.closest && e.target.closest('.nt-card');
  if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c.click(); }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeModal();
});

/* showStage(btn): after a button press, scrolls just enough that the drawing above the button and the button
   itself are both on screen, so the animation that button starts is never out of view. */
function showStage(btn) {
  const stage = btn.closest('.stage'); if (!stage) return;
  const art = stage.querySelector('svg'), ctl = btn.closest('.controls');
  const top = art.getBoundingClientRect().top, bottom = ctl.getBoundingClientRect().bottom;
  const head = 84, room = window.innerHeight - head - 12;
  let dy = 0;
  if (bottom - top <= room) { if (top < head) dy = top - head; else if (bottom > window.innerHeight - 12) dy = bottom - (window.innerHeight - 12); }
  else dy = top - head;
  if (Math.abs(dy) > 2) window.scrollBy({ top: dy, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
