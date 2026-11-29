/* Waves of the Brain: the page's own code.
   Contents (in order): shared drawing helpers (grid, signal, scale bars, canvas setup), hero wave, how a wave
   works (sliders), kid mode text (WAVE_KID, BEYOND_KID, METHOD_KID), the five named rhythms, sleep spindles and
   other signals, home devices, the mixing studio, the quiz, and the closing wave. Each part is one block that
   starts with a banner comment; search for the section title to find it. */
/* How to read the numbers in this file:
   - Positions and sizes inside a drawing (x, y, width, r for radius, stroke-width) are in that drawing's own
     units, set by its viewBox (for example viewBox="0 0 800 420" is 800 units wide and 420 tall, with 0, 0 at
     the top left and y growing downward). The drawing scales to the window, so these are not screen pixels.
   - Times are in seconds unless the name ends in Ms or says ms (thousandths of a second).
   - Colors are written as #RRGGBB (red, green, blue) or named from the palette (C.coral, C.slate, and so on;
     see the palette at the top of assets/bc-parts.js and assets/bc-bootstrap.css, section 1).
   - Science numbers (Hz, mV, ms, m/s, cm a second) are real quantities and keep their units in the name or
     in the comment beside them. */


/* ============================================================
   WAVE GENERATORS
   ============================================================ */

/* Trace colors match the videos: recorded signals in trace gold (var(--color-gold-trace), the video engine's C.goldTrace);
   coral marks the part a panel is about. Names say the role, not a color (renamed November 26, 2026). */
const palette = {
    trace: bcColor('--color-gold-trace'),
    inkSoft: bcColor('--color-ink-soft'),
    coral: bcColor('--color-logo-coral'),
    grid: bcColor('--color-ink', 0.06)
};

function drawGrid(ctx, w, hFull, divs = 8) {
  const h = plotH(hFull);
    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 1;
    for (let i = 1; i < divs; i++) {
        const y = (h / divs) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
    }
    for (let i = 1; i < divs * 2; i++) {
        const x = (w / (divs * 2)) * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
    }
}

/* physio.js: physiologically grounded test signals for teaching displays.
   Every function returns a value at time t (seconds) in physical units, deterministic in t,
   so scrolling traces stay continuous and match across frames.
   Units: EEG and EMG in microvolts at the scalp, ECG in millivolts.
   Sources for shapes and sizes: standard clinical EEG and ECG references (typical healthy adult values). */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2;
  // small deterministic PRNG so every page load shows the same signal
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

  /* band-limited rhythm: many sinusoids spread across the band with random phases,
     plus slow amplitude modulation, so it waxes and wanes like real EEG instead of a pure sine */
  function bandSignal(lo, hi, rmsUV, seed, opts = {}) {
    const r = rng(seed), n = opts.n || 14, comps = [];
    const peak = opts.peak, sharp = opts.sharp || 0;   // concentrate energy near a peak frequency
    for (let i = 0; i < n; i++) {
      let f = lo + (hi - lo) * (i + r()) / n;
      if (peak) f = peak + (f - peak) * (1 - sharp);
      comps.push([f, r() * TAU]);
    }
    const am = [[0.15 + 0.35 * r(), r() * TAU], [0.4 + 0.5 * r(), r() * TAU]];
    const amDepth = opts.amDepth === undefined ? 0.45 : opts.amDepth;
    const norm = rmsUV * Math.sqrt(2 / n);
    return t => {
      let v = 0; for (const [f, p] of comps) v += Math.sin(TAU * f * t + p);
      const m = 1 + amDepth * (0.6 * Math.sin(TAU * am[0][0] * t + am[0][1]) + 0.4 * Math.sin(TAU * am[1][0] * t + am[1][1]));
      return v * norm * m;
    };
  }
  /* broadband scalp background with a 1/f spectrum (larger slow activity, smaller fast activity) */
  function pinkEEG(rmsUV, seed, lo = 1, hi = 40) {
    const r = rng(seed), comps = []; let pw = 0;
    for (let f = lo; f <= hi; f += 0.5) { const a = 1 / Math.pow(f, 0.9); comps.push([f + 0.4 * r(), r() * TAU, a]); pw += a * a / 2; }
    const k = rmsUV / Math.sqrt(pw);
    return t => { let v = 0; for (const [f, p, a] of comps) v += a * Math.sin(TAU * f * t + p); return v * k; };
  }

  /* typical healthy adult scalp EEG bands: frequency range and typical amplitude (RMS, microvolts) */
  const BANDS = {
    delta: { lo: 0.5, hi: 4,  peak: 1.5, rms: 40, note: 'deep sleep, frontal' },
    theta: { lo: 4,   hi: 8,  peak: 6,   rms: 15, note: 'drowsy or effortful, frontal' },
    alpha: { lo: 8,   hi: 13, peak: 10,  rms: 18, note: 'eyes closed, back of head' },
    beta:  { lo: 13,  hi: 30, peak: 20,  rms: 5,  note: 'alert, sensorimotor' },
    gamma: { lo: 30,  hi: 45, peak: 40,  rms: 1.5, note: 'scalp, attention' },
  };
  function band(name, seed = 7, scale = 1) {
    const b = BANDS[name];
    return bandSignal(b.lo, b.hi, b.rms * scale, seed + name.length * 31, { peak: b.peak, sharp: name === 'alpha' ? 0.5 : 0.25, n: name === 'gamma' ? 22 : 14 });
  }

  /* ECG, lead II, healthy adult at about 65 beats per minute with respiratory sinus arrhythmia.
     Each wave is a Gaussian placed relative to the R peak (sum of Gaussians, as in standard ECG simulators):
     P 0.15 mV, PR interval ~160 ms, QRS ~90 ms with R ~1.1 mV, ST flat, asymmetric T 0.3 mV, QT ~400 ms. */
  const ECG_WAVES = [ // [time from R (s), amplitude (mV), width before, width after]
    [-0.165, 0.15, 0.024, 0.024],   // P: atria depolarize
    [-0.028, -0.12, 0.009, 0.009],  // Q
    [0.0, 1.1, 0.010, 0.010],       // R: ventricles depolarize
    [0.030, -0.25, 0.010, 0.012],   // S
    [0.285, 0.30, 0.060, 0.036],    // T: ventricles repolarize (slow rise, faster fall)
  ];
  const beatTimes = (() => { const out = []; let t = -1.5, k = 0;
    while (t < 4000) { const rr = 0.92 + 0.045 * Math.sin(TAU * k * 0.92 / 4.2) + 0.012 * Math.sin(k * 2.3); out.push(t); t += rr; k++; }
    return out; })();
  function ecg(t) {
    // locate the beats around t (beat list is ascending)
    let lo = 0, hi = beatTimes.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (beatTimes[mid] <= t) lo = mid; else hi = mid; }
    let v = 0;
    for (let i = Math.max(0, lo - 1); i <= Math.min(beatTimes.length - 1, lo + 2); i++) {
      const dt = t - beatTimes[i];
      for (const [c, a, w1, w2] of ECG_WAVES) { const d = dt - c, w = d < 0 ? w1 : w2; v += a * Math.exp(-(d * d) / (2 * w * w)); }
    }
    return v + 0.02 * Math.sin(TAU * 0.24 * t);   // slight respiratory baseline wander
  }

  /* sleep spindle (stage N2): 12 to 14 Hz burst lasting about 1 s, waxing then waning,
     about 40 microvolts peak on a low-amplitude mixed background, one every few seconds */
  function spindleSignal(seed = 3) {
    const bg = pinkEEG(9, seed, 1, 12), slow = bandSignal(2, 7, 8, seed + 5);
    const events = [0.8, 4.6, 8.1, 12.4, 15.9];   // spindle centers within a 17 s loop
    return t => {
      const tl = ((t % 17) + 17) % 17; let s = 0;
      for (const c of events) { const d = tl - c; if (Math.abs(d) < 0.9) { const env = Math.pow(Math.cos(Math.PI * d / 1.8), 2); s += 38 * env * Math.sin(TAU * (13 - 0.6 * d) * d); } }
      return bg(t) + slow(t) + s;
    };
  }
  /* mu rhythm: about 10 Hz over motor cortex with an arch shape (rounded peaks, sharp troughs);
     it fades when you move or imagine moving and returns at rest */
  function muSignal(seed = 4) {
    const bg = pinkEEG(6, seed, 1, 30), f = 10.2;
    const moving = t => { const c = ((t % 8) + 8) % 8; return c > 4.5 && c < 7 ? 1 : 0; };
    const envAt = t => { // smooth transitions: suppression over ~0.4 s
      const c = ((t % 8) + 8) % 8; const on = x => 1 / (1 + Math.exp(-(x) / 0.12));
      return 1 - 0.85 * (on(c - 4.5) * (1 - on(c - 7)));
    };
    return { v: t => { const ph = TAU * f * t; const arch = (Math.abs(Math.sin(ph / 2)) - 2 / Math.PI) * 2.2; return bg(t) + 22 * envAt(t) * (0.9 * arch + 0.1 * Math.sin(ph)); }, moving };   // rounded positive phase, sharp negative phase
  }
  /* jaw clench: broadband muscle activity (about 20 to 250 Hz) riding on EEG, many times larger than the EEG */
  function emgSignal(seed = 5) {
    const bg = pinkEEG(12, seed, 1, 30), r = rng(seed + 9), comps = [];
    for (let i = 0; i < 60; i++) comps.push([20 + 230 * r(), r() * TAU]);
    const k = Math.sqrt(2 / comps.length);
    const burst = t => { const c = ((t % 6) + 6) % 6; const on = x => 1 / (1 + Math.exp(-x / 0.05)); return on(c - 2) * (1 - on(c - 3.4)); };
    return { v: t => { let m = 0; for (const [f, p] of comps) m += Math.sin(TAU * f * t + p); return bg(t) + 90 * k * m * burst(t); }, burst };
  }
  /* eye blink at a forehead sensor: a large, slow positive swing of about 150 microvolts
     lasting about 300 to 400 ms, rising faster than it falls */
  function blinkShape(dt) { if (dt <= 0) return 0; const tp = 0.11; const x = dt / tp; return 150 * Math.pow(x, 2) * Math.exp(2 * (1 - x)); }

  root.Physio = { rng, bandSignal, pinkEEG, BANDS, band, ecg, ECG_WAVES, spindleSignal, muSignal, emgSignal, blinkShape };
})(typeof window !== 'undefined' ? window : globalThis);


/* ---------- trace drawing on a real time axis ---------- */
const NOW = () => performance.now() / 1000;
// Height in px kept free at the bottom of every trace panel for the scale bars,
// so a trace never runs across the scale bar words.
const SCALE_STRIP = 36;
const plotH = h => h - SCALE_STRIP;
function niceBar(v) { const c = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500]; let best = c[0]; c.forEach(x => { if (x <= v) best = x; }); return best; }
// draws fn(t) for t in [tEnd - win, tEnd], newest at the right; gain = pixels per unit
function drawSignal(ctx, w, h, fn, tEnd, win, gain, opts = {}) {
  const yMid = opts.yMid === undefined ? plotH(h) / 2 : opts.yMid, step = opts.step || 1;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, w, plotH(h) - 2); ctx.clip();
  ctx.strokeStyle = opts.color || palette.trace; ctx.lineWidth = opts.width || 1.8; ctx.lineJoin = 'round';
  ctx.beginPath();
  // Four samples per step, so a narrow peak (an ECG R wave is about 10 ms wide, close to one pixel here)
  // keeps its true height instead of being clipped when the sampling grid misses its top.
  const SUB = 4;
  for (let x = 0; x <= w; x += step / SUB) {
    const t = tEnd - win + win * x / w; const y = yMid - fn(t) * gain;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}
// scale bars in the lower left: amplitude bar (vertical) and time bar (horizontal)
function scaleBars(ctx, w, h, gain, unit, win, opts = {}) {
  const maxPx = Math.min(opts.maxPx || 26, SCALE_STRIP - 8), val = niceBar(maxPx / gain), px = val * gain;
  const tVal = opts.tBar || niceBar(win / 4), tpx = tVal / win * w;
  const x0 = opts.x0 || 10, y0 = h - 6;
  ctx.strokeStyle = bcColor('--color-ink', 0.75); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x0, y0 - px); ctx.lineTo(x0, y0); ctx.lineTo(x0 + tpx, y0); ctx.stroke();
  ctx.fillStyle = bcColor('--color-ink', 0.85); ctx.font = '600 14px "Atkinson Hyperlegible Next", sans-serif';
  // words sit to the right of both bars, on clear ground inside the strip
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
  ctx.fillText(`bars: ${val} ${unit} tall, ${tVal >= 1 ? tVal + ' s' : Math.round(tVal * 1000) + ' ms'} wide`, x0 + tpx + 12, y0 - 2);
}
function label(ctx, text, x, y, align = 'right', color = bcColor('--color-ink', 0.85), size = 11) {
  ctx.fillStyle = color; ctx.font = `600 ${size}px "Atkinson Hyperlegible Next", sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'top'; ctx.fillText(text, x, y);
}

function setupCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { ctx, w: rect.width, h: rect.height };
}

/* ============================================================
   HERO BACKGROUND
   ============================================================ */
(function heroWave() {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;
    let ctx, w, h;
    function resize() {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        w = rect.width; h = rect.height;
    }
    resize();
    window.addEventListener('resize', resize);

    const layers = [
        { freq: 0.6, amp: 50, speed: 0.6, color: bcColor('--color-logo-gold', 0.55), width: 1.2 },
        { freq: 1.4, amp: 32, speed: 0.9, color: bcColor('--color-ink', 0.35), width: 1 },
        { freq: 2.6, amp: 18, speed: 1.4, color: bcColor('--color-logo-coral', 0.45), width: 0.8 },
        { freq: 4.0, amp: 12, speed: 2.0, color: bcColor('--color-logo-gold', 0.3), width: 0.6 }
    ];

    let t = 0;
    function frame() {
        ctx.clearRect(0, 0, w, h);
        layers.forEach((layer, idx) => {
            ctx.beginPath();
            ctx.strokeStyle = layer.color;
            ctx.lineWidth = layer.width;
            const yMid = h / 2 + (idx - 1.5) * 30;
            for (let x = 0; x <= w; x += 2) {
                const phase = (x / w) * Math.PI * 2 * layer.freq + t * layer.speed;
                const env = Math.sin((x / w) * Math.PI);
                const y = yMid + Math.sin(phase) * layer.amp * env;
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        });
        t += 0.02;
        requestAnimationFrame(frame);
    }
    frame();
})();

/* ============================================================
   ANATOMY: live frequency/amplitude waveform
   ============================================================ */
(function anatomy() {
    const canvas = document.getElementById('anatomy-canvas');
    const freqSlider = document.getElementById('freq-slider');
    const ampSlider = document.getElementById('amp-slider');
    const freqVal = document.getElementById('freq-val');
    const ampVal = document.getElementById('amp-val');

    let ctx, w, h;
    function resize() {
        const r = setupCanvas(canvas);
        ctx = r.ctx; w = r.w; h = r.h;
    }
    resize();
    window.addEventListener('resize', resize);

    let frequency = 8;
    let amplitude = 0.6;
    let t = 0;

    freqSlider.addEventListener('input', e => {
        frequency = parseFloat(e.target.value);
        freqVal.textContent = frequency.toFixed(1) + ' Hz';
    });
    ampSlider.addEventListener('input', e => {
        amplitude = parseFloat(e.target.value) / 100;
        ampVal.textContent = e.target.value + '%';
    });

    function frame() {
        ctx.clearRect(0, 0, w, h);
        drawGrid(ctx, w, h, 6);
        ctx.strokeStyle = bcColor('--color-ink', 0.15); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, plotH(h) / 2); ctx.lineTo(w, plotH(h) / 2); ctx.stroke();
        // one second of a pure rhythm: the number of cycles on screen equals the frequency in Hz
        const tNow = NOW();
        drawSignal(ctx, w, h, tt => Math.sin(2 * Math.PI * frequency * tt), tNow, 1, (plotH(h) / 2 - 14) * amplitude, { width: 2.5 });
        // one second ruler across the strip; its words live in #anatomy-note below the canvas
        ctx.strokeStyle = bcColor('--color-ink', 0.75); ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, h - 14); ctx.lineTo(w, h - 14); ctx.moveTo(1, h - 22); ctx.lineTo(1, h - 6); ctx.moveTo(w - 1, h - 22); ctx.lineTo(w - 1, h - 6); ctx.stroke();
        const note = document.getElementById('anatomy-note');
        const txt = `Ruler under the wave = 1 second. You see ${frequency % 1 ? frequency.toFixed(1) : frequency} cycles, so this wave runs at ${frequency % 1 ? frequency.toFixed(1) : frequency} Hz.`;
        if (note.textContent !== txt) note.textContent = txt;
        requestAnimationFrame(frame);
    }
    frame();
})();

/* ============================================================
   BIG FIVE: animated rhythm explorer
   ============================================================ */
const K = (a, k) => k ? `<span class="t-a">${a}</span><span class="t-k">${k}</span>` : a;
const WAVE_KID = {"delta": {"tagline": "The big, slow waves of deep sleep.", "where": "All over your brain when you are in your deepest sleep. Babies make lots of them.", "does": "Deep sleep helps your body grow and helps you keep what you learned that day.", "measure": "Sleep headbands spot these big, slow waves easily. That is how they know you are in deep sleep.", "fun": "A sleeping brain makes bigger waves than a thinking one!"}, "theta": {"tagline": "The hum of getting sleepy, or thinking hard.", "where": "Near your forehead when you work on something hard, and all over when you start to feel sleepy.", "does": "It shows up when you get drowsy and when you concentrate on a tough puzzle.", "measure": "A headband on your forehead can see it. Theta from deep inside your brain reaches it only faintly, so most of what it hears comes from the outer brain.", "fun": "Some apps say theta means super relaxed. Scientists find it shows up just as much when you are sleepy or working hard."}, "alpha": {"tagline": "The calm hum of a brain at rest.", "where": "The back of your head, where your brain handles what you see.", "does": "When your eyes are closed and you are calm, this part of your brain takes a little break.", "measure": "Close your eyes and alpha gets bigger, even on a forehead headband. It is the easiest brain wave to see.", "fun": "Try it with a headband: close your eyes and alpha grows in a second or two. Open them and it shrinks."}, "beta": {"tagline": "The busy buzz of an alert brain.", "where": "All over your brain when you are wide awake, especially the strip that controls movement.", "does": "It is linked to keeping your body steady. It drops when you start to move.", "measure": "Headbands can see beta, but tight face or jaw muscles make noise that looks a lot like it.", "fun": "Squeeze your hand and beta over the movement strip drops. Let go and it bounces back up."}, "gamma": {"tagline": "The tiny, fast flicker of paying close attention.", "where": "All over your brain when you focus hard on something.", "does": "It shows up when nearby brain cells work together quickly.", "measure": "Gamma is tiny and fast. Face muscles make a similar buzz. That makes gamma the hardest wave for a headband to read.", "fun": "Lights and sounds that flicker 40 times a second can make gamma bigger. Scientists are testing whether that helps memory."}};
const BEYOND_KID = {"spindle": ["A short burst of fast waves during light sleep. It gets bigger, then smaller, like a spinning top.", "Make more spindles after you learn something, and you may remember it better the next day."], "mu": ["A rhythm over the part of your brain that moves your body. It gets quiet when you move, or even when you just imagine moving.", "Some brain games use this! Imagine squeezing your hand, and the game can tell."], "ecg": ["The electrical beat of your heart. It is much stronger than any brain wave, so a headband can hear it too.", "Your heart&rsquo;s signal is so strong that some smartwatches can record it from your wrist."], "emg": ["Muscles make electricity when they work. Clench your jaw or lift your eyebrows and that buzz covers up the brain waves.", "Some headbands use a jaw clench on purpose, like clicking a mouse."]};
const METHOD_KID = {"EEG headband": "Sensors on your forehead and behind your ears listen to millions of brain cells buzzing together. It is like hearing a stadium cheer from outside the stadium.", "Ear EEG": "Sensors in earbuds listen from inside your ears. The signal is smaller, but they can still tell when you are asleep.", "fNIRS headband": "A headband shines light you cannot see into your head. It measures blood flow, which goes up a few seconds after brain cells get busy."};
const waveData = {
    delta: {
        name: 'Delta', greek: 'δ', freqLabel: '0.5 to 4 Hz', renderFreq: 0.4, amp: 0.85, jitter: 0.04, channel: 'Forehead sensor, deep sleep',
        tagline: 'The big, slow wave of deep sleep.',
        where: 'Throughout the cortex during deep, dreamless sleep. Babies make a lot of it. So does anyone in stage three sleep.',
        does: 'Linked to memory consolidation and to the nightly pulse of growth hormone. Animal studies suggest deep sleep may also help clear waste from the brain.',
        measure: 'Sleep headbands pick delta up easily. The waves are big and slow, hard to miss, and they are how a device scores deep sleep.',
        fun: 'A sleeping brain makes bigger waves than a thinking one.'
    },
    theta: {
        name: 'Theta', greek: 'θ', freqLabel: '4 to 8 Hz', renderFreq: 1.4, amp: 0.6, jitter: 0.08, channel: 'Forehead sensor, drowsy or working hard',
        tagline: 'The rhythm of drowsiness and hard mental work.',
        where: 'Over the forehead during demanding mental work, and across the head as you get drowsy or drift into light sleep.',
        does: 'Linked to concentration on hard tasks and to the slide toward sleep. Deeper in the brain it also organizes memory, out of any headband\'s reach.',
        measure: 'Forehead sensors can see frontal theta. Theta deep in the brain stays out of reach of any scalp device.',
        fun: 'Apps often call theta the deep relaxation band. The evidence ties it at least as much to drowsiness and mental effort.'
    },
    alpha: {
        name: 'Alpha', greek: 'α', freqLabel: '8 to 13 Hz', renderFreq: 2.6, amp: 0.55, jitter: 0.05, channel: 'Back of the head, eyes closed',
        tagline: 'The resting rhythm of a calm, awake brain.',
        where: 'The back of the head, especially the visual cortex, when you are awake but resting.',
        does: 'Quiets visual processing when you are not using it. A kind of standby mode that tunes out distractions.',
        measure: 'Close your eyes and alpha jumps, even on a forehead headband, though it is strongest at the back of the head. The classic demo of brain rhythms.',
        fun: 'Alpha is the easiest rhythm to see on a scalp EEG. Close your eyes and it grows within a second or two; open them and it shrinks.'
    },
    beta: {
        name: 'Beta', greek: 'β', freqLabel: '13 to 30 Hz', renderFreq: 5.5, amp: 0.4, jitter: 0.18, channel: 'Top of the head, awake and still',
        tagline: 'The fast rhythm of an alert brain.',
        where: 'Across the cortex during alert wakefulness, especially the sensorimotor strip when you plan or execute movement.',
        does: 'Linked to motor control and to holding the current state steady. It dips when you start a movement and rebounds after.',
        measure: 'Headbands see beta, but a tense forehead or jaw adds muscle noise that looks like it.',
        fun: 'Squeeze your hand and beta over the motor cortex drops. Let go and it rebounds above where it started.'
    },
    gamma: {
        name: 'Gamma', greek: 'γ', freqLabel: '30 Hz and up', renderFreq: 10, amp: 0.3, jitter: 0.3, channel: 'Any scalp sensor, close attention',
        tagline: 'The smallest, fastest rhythm, tied to close attention.',
        where: 'Across the cortex when you are paying close attention or solving something hard.',
        does: 'Tied to active local processing. A long debated idea proposes that gamma helps bind sight, sound and touch into one experience.',
        measure: 'Scalp gamma overlaps the electrical buzz of face and jaw muscles, so treat any headband gamma score with caution.',
        fun: 'Light and sound flickering 40 times a second drive gamma, and studies are testing whether that helps memory.'
    }
};

(function bigFive() {
    const canvas = document.getElementById('big-five-canvas');
    const tabs = document.querySelectorAll('#bf-tabs .tab');
    const greek = document.getElementById('bf-greek');
    const name = document.getElementById('bf-name');
    const tagline = document.getElementById('bf-tagline');
    const where = document.getElementById('bf-where');
    const does = document.getElementById('bf-does');
    const measure = document.getElementById('bf-measure');
    const fun = document.getElementById('bf-fun');
    const channel = document.getElementById('bf-channel');
    const freqMarker = document.getElementById('bf-freq');

    let ctx, w, h;
    function resize() {
        const r = setupCanvas(canvas);
        ctx = r.ctx; w = r.w; h = r.h;
    }
    resize();
    window.addEventListener('resize', resize);

    let current = 'delta';
    let t = 0;

    /* Behavior for each rhythm: which figure state it tracks (women and men in turn) and that state's tone
       (slate for the calmer or sleepier end, coral for the more alert end). */
    const RHYTHM_STATE = {
        delta: { fig: 'deepSleep_w',  tone: 'var(--slate)' },
        theta: { fig: 'drowsy_m',     tone: 'var(--slate)' },
        alpha: { fig: 'eyesClosed_w', tone: 'var(--slate)' },
        beta:  { fig: 'alert_m',      tone: 'var(--coral)' },
        gamma: { fig: 'focused_w',    tone: 'var(--coral)' },
    };
    /* showBehavior(key): draws the person for rhythm `key` above the trace, writes the
       state in words, and marks the matching step on the deep sleep to focused scale. */
    function showBehavior(key) {
        const st = RHYTHM_STATE[key], F = window.BC_FIGURES && BC_FIGURES[st.fig];
        if (!F) return;
        document.getElementById('bf-behavior').innerHTML = F.svg;
        document.getElementById('bf-behavior-label').textContent = F.label;
        document.getElementById('bf-behavior-dot').style.background = st.tone;
        document.querySelectorAll('#bf-scale li').forEach(li =>
            li.classList.toggle('is-current', li.dataset.wave === key));
    }

    function applyWave(key) {
        const d = waveData[key];
        greek.textContent = d.greek;
        name.textContent = d.name;
        tagline.innerHTML = K(d.tagline, WAVE_KID[key].tagline);
        where.innerHTML = K(d.where, WAVE_KID[key].where);
        does.innerHTML = K(d.does, WAVE_KID[key].does);
        measure.innerHTML = K(d.measure, WAVE_KID[key].measure);
        fun.innerHTML = K(d.fun, WAVE_KID[key].fun);
        channel.textContent = d.channel;
        freqMarker.textContent = d.freqLabel;
        showBehavior(key);
        current = key;
    }

    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            tabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            tabs.forEach(o => o.setAttribute('aria-pressed', o === tab ? 'true' : 'false'));   // screen readers hear which rhythm is chosen
            applyWave(tab.dataset.wave);
        });
    });

    const sigs = {}; ['delta', 'theta', 'alpha', 'beta', 'gamma'].forEach(k => sigs[k] = Physio.band(k, 11));
    function frame() {
        ctx.clearRect(0, 0, w, h);
        drawGrid(ctx, w, h, 8);
        ctx.strokeStyle = bcColor('--color-ink', 0.15); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, plotH(h) / 2); ctx.lineTo(w, plotH(h) / 2); ctx.stroke();
        const B = Physio.BANDS[current], win = 2;
        const gain = (plotH(h) * 0.4) / (3 * B.rms);   // each band scaled to fill the panel; the scale bar shows its true size
        drawSignal(ctx, w, h, sigs[current], NOW(), win, gain, { width: current === 'gamma' ? 1.2 : 2 });
        scaleBars(ctx, w, h, gain, 'µV', win, { tBar: 0.5 });
        // the size note lives under the canvas, in the page flow
        const note = document.getElementById('bf-note');
        const txt = `Two seconds shown. Typical size at the scalp: about ${(v => v > 20 ? Math.round(v / 10) * 10 : Math.round(v))(B.rms * 2.8)} µV (millionths of a volt) peak to peak. Each rhythm is enlarged to fill the panel; the bars show its true size.`;
        if (note.textContent !== txt) note.textContent = txt;
        requestAnimationFrame(frame);
    }
    frame();
    applyWave('delta');
})();

/* ============================================================
   SPLINES: anti-phase 110-160 Hz across hemispheres,
   locked to the peak of theta. Speed sharpens the coupling.
   ============================================================ */
(function splines() {
    const canvas = document.getElementById('splines-canvas');
    if (!canvas) return;
    const speedSlider = document.getElementById('sp-speed');
    const speedVal = document.getElementById('sp-speed-val');
    let ctx, w, h;
    function resize() {
        const r = setupCanvas(canvas);
        ctx = r.ctx; w = r.w; h = r.h;
    }
    resize();
    window.addEventListener('resize', resize);

    // map slider 0-100 to running speed 0 - 38 cm/s, matching the paper's range
    let speedNorm = 0.20;
    function updateSpeed() {
        const cms = (speedNorm * 38).toFixed(1);
        speedVal.textContent = cms + ' cm/s';
    }
    speedSlider.addEventListener('input', e => {
        speedNorm = parseFloat(e.target.value) / 100;
        updateSpeed();
    });
    updateSpeed();

    const COL_LEFT = bcColor('--color-gold-soft');   // green, left RSG
    const COL_RIGHT = bcColor('--color-coral-soft');  // red, right RSG
    const COL_THETA = bcColor('--color-logo-gold', 0.55);

    let t = 0;
    function frame() {
        ctx.clearRect(0, 0, w, h);
        drawGrid(ctx, w, h, 8);

        // Three vertical zones: theta envelope (top quarter as guide),
        // left hemisphere trace (upper middle), right hemisphere trace (lower middle).
        const yLeft = h * 0.32;
        const yRight = h * 0.68;
        const yTheta = h * 0.92;

        // baselines
        ctx.strokeStyle = bcColor('--color-ink', 0.10);
        ctx.lineWidth = 1;
        [yLeft, yRight].forEach(yb => {
            ctx.beginPath(); ctx.moveTo(0, yb); ctx.lineTo(w, yb); ctx.stroke();
        });

        // shared theta phase across the canvas
        // theta frequency rises slightly with running speed (paper finding)
        const thetaCycles = 2 + speedNorm * 1.2;
        const thetaAmp = h * 0.06;
        // amplitude envelope of splines: gated by theta peak. Sharper gating with speed.
        // sharpness exponent: low speed -> low n -> broad gate. high speed -> high n -> tight burst.
        const sharpness = 2 + speedNorm * 14;
        // spline carrier frequency, scaled cycles across width
        const splineCycles = 28;
        // overall amplitude of splines grows with speed
        const splineAmp = (h * 0.18) * (0.35 + 0.85 * speedNorm);

        // helper: theta phase 0..2pi at canvas position px, scrolling left
        function thetaPhase(px) {
            return (px * Math.PI * 2 * thetaCycles) - t * 0.6;
        }
        // gate: peaks at theta peak (sin == 1)
        function thetaGate(px) {
            const s = Math.sin(thetaPhase(px));
            const positive = Math.max(0, s);
            return Math.pow(positive, sharpness);
        }

        // draw theta reference at the bottom
        ctx.strokeStyle = COL_THETA;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 1) {
            const px = x / w;
            const y = yTheta - Math.sin(thetaPhase(px)) * thetaAmp;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // small theta label
        ctx.fillStyle = bcColor('--color-logo-gold', 0.55);
        ctx.font = '10px "Atkinson Hyperlegible Next", sans-serif';
        ctx.fillText('θ', 6, yTheta - thetaAmp - 4);

        // helper to draw one hemisphere trace
        function drawHemisphere(yBase, color, phaseOffset) {
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (let x = 0; x <= w; x += 1) {
                const px = x / w;
                const gate = thetaGate(px);
                // small low-amplitude gamma always present, slightly noisy
                const gamma = Math.sin(px * Math.PI * 2 * 12 - t * 0.35) * (h * 0.025);
                // splines: high-frequency carrier, gated by theta peak,
                // anti-phase between hemispheres via phaseOffset (0 vs PI)
                const carrier = Math.sin(px * Math.PI * 2 * splineCycles - t * 1.1 + phaseOffset);
                const spline = carrier * splineAmp * gate;
                // tiny noise for realism
                const noise = (Math.random() - 0.5) * (h * 0.012);
                const y = yBase + gamma + spline + noise;
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }

        // LEFT hemisphere, phase 0
        drawHemisphere(yLeft, COL_LEFT, 0);
        // RIGHT hemisphere, phase pi (180 deg) - the whole point
        drawHemisphere(yRight, COL_RIGHT, Math.PI);

        // labels for each trace
        ctx.fillStyle = COL_LEFT;
        ctx.font = '10px "Atkinson Hyperlegible Next", sans-serif';
        ctx.fillText('L RSG', 6, yLeft - h * 0.18);
        ctx.fillStyle = COL_RIGHT;
        ctx.fillText('R RSG', 6, yRight - h * 0.18);

        // sweep cursor
        const cursorX = ((t * 30) % (w + 60)) - 30;
        ctx.strokeStyle = bcColor('--color-logo-gold', 0.22);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cursorX, 0);
        ctx.lineTo(cursorX, h);
        ctx.stroke();

        t += 0.04;
        requestAnimationFrame(frame);
    }
    frame();
})();

/* ============================================================
   BEYOND THE BIG FIVE
   ============================================================ */
const beyondData = [
    {
        title: 'Sleep Spindle',
        meta: '11 – 16 Hz / light sleep',
        body: 'A short waxing-and-waning burst during light sleep. Sleep wearables count spindles to tell light sleep from deep sleep.',
        fun: 'More spindles after learning a new task are linked to better recall the next day.',
        renderer: 'spindle'
    },
    {
        title: 'Mu Rhythm',
        meta: '8 – 13 Hz / over movement areas',
        body: 'An alpha-like rhythm over the strip of cortex that controls movement. It quiets when you move, or when you only imagine moving.',
        fun: 'Some brain-computer interface games use that quieting as a control: imagine a squeeze, and the game responds.',
        renderer: 'mu'
    },
    {
        title: 'Heartbeat',
        meta: 'P – QRS – T / 60 to 100 beats a minute at rest',
        body: 'Your heart\'s electrical beat, many times stronger than any brain wave. It can leak into a headband\'s sensors as a steady tick.',
        fun: 'The signal is strong enough that a smartwatch can record one lead of it from your wrist.',
        renderer: 'ecg'
    },
    {
        title: 'Muscle Burst',
        meta: 'broadband / face and jaw',
        body: 'Each muscle fiber that fires adds a tiny spike. Clench your jaw or raise your eyebrows and the crackle swamps the brain signal.',
        fun: 'Many headbands flag a jaw clench as noise, and some use it on purpose as a click.',
        renderer: 'emg'
    }
];

/* Behavior drawn for each Other signals card. Two entries mean the state changes
   over time (moving or still, clenched or relaxed); the loop below picks one. */
const BEYOND_STATE = {
    spindle: ['lightSleep_m'],
    mu:      ['handStill', 'handClick'],
    ecg:     ['calm_w'],
    emg:     ['jawRelaxed_m', 'jawClench_m'],
};
/* setFigure(fig, name): puts one figure state into a card's behavior panel, only when it changes. */
function setFigure(fig, name) {
    if (!fig || fig.dataset.state === name || !window.BC_FIGURES) return;
    fig.dataset.state = name;
    fig.querySelector('.behavior-art').innerHTML = BC_FIGURES[name].svg;
    fig.querySelector('.behavior-label').textContent = BC_FIGURES[name].label;
}

/* Light sleep shows its small movements on the body: every figure part marked mv-arm (forearm on the
   blanket) or mv-knee (knee under the blanket) shifts briefly every few seconds, turning on the pivot
   stored in data-pivot. Deep sleep figures have no such parts, so they lie still. Honors reduced motion. */
(function lightSleepMoves() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tick = () => {
        const c = (performance.now() / 1000) % 3.2, k = c < 0.8 ? Math.sin(Math.PI * c / 0.8) : 0;
        document.querySelectorAll('.mv-arm, .mv-knee').forEach(e => {
            const [px, py] = (e.getAttribute('data-pivot') || '0 0').split(' ').map(Number);
            e.setAttribute('transform', e.classList.contains('mv-arm') ? `rotate(${(-12 * k).toFixed(2)} ${px} ${py})`
                : `translate(${px} ${py}) scale(1 ${(1 + 1.3 * k).toFixed(3)}) translate(${-px} ${-py})`);
        });
        requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
})();

(function beyond() {
    const grid = document.getElementById('beyond-grid');
    beyondData.forEach((card, idx) => {
        const el = document.createElement('div');
        el.className = 'beyond-card';
        el.innerHTML = `
            <figure class="behavior behavior--card"><div class="behavior-art"></div><figcaption class="behavior-label"></figcaption></figure>
            <canvas role="img" aria-label="${card.title} signal trace"></canvas>
            <p class="trace-note trace-state"></p>
            <h3>${card.title}</h3>
            <div class="meta">${card.meta}</div>
            <p>${K(card.body, (BEYOND_KID[card.renderer] || [])[0])}</p>
            <div class="fun">${K(card.fun, (BEYOND_KID[card.renderer] || [])[1])}</div>
        `;
        grid.appendChild(el);
        const canvas = el.querySelector('canvas');
        startBeyondAnimation(canvas, card.renderer, idx, el.querySelector('.trace-state'), el.querySelector('.behavior'));
    });
})();

function startBeyondAnimation(canvas, type, seed, stateEl, figEl) {
    let ctx, w, h;
    function resize() { const r = setupCanvas(canvas); ctx = r.ctx; w = r.w; h = r.h; }
    resize();
    window.addEventListener('resize', resize);
    const spindle = Physio.spindleSignal(3), mu = Physio.muSignal(4), emg = Physio.emgSignal(5);
    const cfg = {
        ecg:     { fn: Physio.ecg, win: 3, unit: 'mV', gain: () => (plotH(h) * 0.62) / 1.35, yMid: () => plotH(h) * 0.7, tBar: 0.5 },
        spindle: { fn: spindle, win: 4, unit: 'µV', gain: () => (plotH(h) * 0.42) / 60, yMid: () => plotH(h) * 0.5, tBar: 1 },
        mu:      { fn: mu.v, win: 3, unit: 'µV', gain: () => (plotH(h) * 0.42) / 40, yMid: () => plotH(h) * 0.5, tBar: 0.5 },
        emg:     { fn: emg.v, win: 4, unit: 'µV', gain: () => (plotH(h) * 0.44) / 170, yMid: () => plotH(h) * 0.5, tBar: 1, step: 0.5 },
    }[type];
    function frame() {
        const bw = canvas.getBoundingClientRect(); if (Math.abs(bw.width - w) > 1 || Math.abs(bw.height - h) > 1) resize();
        ctx.clearRect(0, 0, w, h);
        const tNow = NOW() + seed * 0.7;
        // Highlight behind the signal that rides on top of the brain waves (each spindle burst, each jaw
        // clench), so an ordinary viewer sees at once where the riding wave starts and stops.
        const riding = type === 'spindle' ? (t) => { const tl = ((t % 17) + 17) % 17; return [0.8, 4.6, 8.1, 12.4, 15.9].some(c => Math.abs(tl - c) < 0.6); }
                     : type === 'emg' ? (t) => emg.burst(t) > 0.5 : null;
        if (riding) {
            ctx.fillStyle = bcColor('--color-gold-wash', 0.55);   // gold soft, kept just under the light look remap (which turns near white fills to ink)
            let x0 = null; const n = Math.round(w);
            for (let i = 0; i <= n; i++) {
                const on = i < n && riding(tNow - cfg.win + cfg.win * i / n);
                if (on && x0 === null) x0 = i;
                if (!on && x0 !== null) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x0, 4, i - x0, plotH(h) - 8, 8) : ctx.rect(x0, 4, i - x0, plotH(h) - 8); ctx.fill(); x0 = null; }
            }
        }
        drawSignal(ctx, w, h, cfg.fn, tNow, cfg.win, cfg.gain(), { yMid: cfg.yMid(), width: type === 'emg' ? 1 : 1.6, step: cfg.step || 1 });
        scaleBars(ctx, w, h, cfg.gain(), cfg.unit, cfg.win, { tBar: cfg.tBar, x0: 8 });
        // what the trace shows right now, written under it rather than on it
        const state = type === 'mu' ? (mu.moving(tNow - 0.3) ? 'Now: hand moving, so mu fades.' : 'Now: hand at rest, mu is back.')
                    : type === 'emg' ? (emg.burst(tNow - 0.4) > 0.5 ? 'Now: jaw clenched; the highlighted muscle buzz swamps the brain signal.' : 'Now: jaw relaxed, brain signal only.')
                    : type === 'ecg' ? 'Heart signal, about 65 beats a minute.'
                    : 'Light sleep: each highlighted fast burst is one spindle, riding on the slower waves.';
        if (stateEl && stateEl.textContent !== state) stateEl.textContent = state;
        const opts = BEYOND_STATE[type];
        const active = type === 'mu' ? mu.moving(tNow - 0.3) : type === 'emg' ? emg.burst(tNow - 0.4) > 0.5 : false;
        setFigure(figEl, opts[active && opts[1] ? 1 : 0]);
        requestAnimationFrame(frame);
    }
    frame();
}

/* ============================================================
   LISTENING IN: measurement methods
   ============================================================ */
/* Method icons: monoline drawings in rounded tiles (headband on a head, earbud in an ear,
   near-infrared light path dashed in coral). */
const BC_METHOD_ICON = {"EEG headband": "<svg viewBox=\"0 0 64 64\" width=\"64\" height=\"64\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"2\" y=\"2\" width=\"60\" height=\"60\" rx=\"12\" fill=\"var(--color-pale-amber-3)\" stroke=\"var(--color-border-tan)\" stroke-width=\"1.5\"/><g transform=\"translate(11.0 8.0) rotate(0.0) scale(0.33)\" fill=\"none\" stroke=\"none\" stroke-width=\"3.636\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"translate(60 68) scale(1.28) translate(-107 -96)\"><path d=\"M92 136 C92 150 90 160 88 170 L122 170 C120 160 118 150 118 140 Z\" fill=\"var(--color-light-orange-3)\"/><path d=\"M58 102 C58 68 84 50 112 52 C138 54 152 74 152 96 L160 108 C161 111 158 112 154 112 C154 118 154 122 152 126 C150 136 138 144 116 146 C84 148 58 132 58 102 Z\" fill=\"var(--color-light-orange-3)\"/><path d=\"M60 104 C54 70 80 46 112 48 C134 50 148 60 152 76 C130 66 108 70 96 84 C88 96 86 112 86 128 C86 150 90 168 94 180 C84 192 64 192 56 180 C50 158 56 128 60 104 Z\" fill=\"var(--color-logo-gold)\"/><circle cx=\"134\" cy=\"95\" r=\"3.6\" fill=\"var(--color-ink-soft)\"/><path d=\"M142 124 C145 126 148 126 150 124\" stroke=\"var(--color-ink-soft)\" stroke-width=\"2.4\" fill=\"none\"/><path d=\"M64 84 C84 66 120 60 150 70\" stroke=\"var(--color-silver-line)\" stroke-width=\"7\" fill=\"none\"/><rect x=\"138\" y=\"58\" width=\"16\" height=\"16\" rx=\"6\" fill=\"var(--color-mid-orange)\"/></g></g></svg>", "Ear EEG": "<svg viewBox=\"0 0 64 64\" width=\"64\" height=\"64\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"2\" y=\"2\" width=\"60\" height=\"60\" rx=\"12\" fill=\"var(--color-pale-amber-3)\" stroke=\"var(--color-border-tan)\" stroke-width=\"1.5\"/><g fill=\"none\" stroke=\"var(--color-ink-soft)\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n<path d=\"M24 48 C19 41 17 32 19 23 C21 13 32 8 41 11 C50 14 52 24 48 32 C45 38 39 39 38 45 C37 51 31 54 27 51\" fill=\"var(--color-light-orange-3)\"/>\n<path d=\"M30 22 C34 18 41 19 43 24\"/><circle cx=\"34\" cy=\"32\" r=\"5.5\" fill=\"var(--color-mid-orange)\"/><path d=\"M34 37.5 L34 50\"/></g></svg>", "fNIRS headband": "<svg viewBox=\"0 0 64 64\" width=\"64\" height=\"64\" aria-hidden=\"true\" focusable=\"false\"><rect x=\"2\" y=\"2\" width=\"60\" height=\"60\" rx=\"12\" fill=\"var(--color-pale-amber-3)\" stroke=\"var(--color-border-tan)\" stroke-width=\"1.5\"/><g transform=\"translate(11.0 8.0) rotate(0.0) scale(0.33)\" fill=\"none\" stroke=\"none\" stroke-width=\"3.636\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"translate(60 68) scale(1.28) translate(-107 -96)\"><path d=\"M92 136 C92 150 90 160 88 170 L122 170 C120 160 118 150 118 140 Z\" fill=\"var(--color-light-orange)\"/><path d=\"M58 102 C58 68 84 50 112 52 C138 54 152 74 152 96 L160 108 C161 111 158 112 154 112 C154 118 154 122 152 126 C150 136 138 144 116 146 C84 148 58 132 58 102 Z\" fill=\"var(--color-light-orange)\"/><path d=\"M94 100 C88 98 86 106 88 112 C90 118 96 118 98 114 Z\" fill=\"var(--color-mid-orange-2)\"/><path d=\"M58 104 C56 70 82 46 112 48 C134 50 148 60 152 78 C140 70 126 68 114 72 C104 76 98 84 94 94 C90 104 86 112 80 118 C68 120 58 114 58 104 Z\" fill=\"var(--color-deep-orange)\"/><circle cx=\"134\" cy=\"95\" r=\"3.6\" fill=\"var(--color-ink-soft)\"/><path d=\"M142 124 C145 126 148 126 150 124\" stroke=\"var(--color-ink-soft)\" stroke-width=\"2.4\" fill=\"none\"/><circle cx=\"134\" cy=\"112\" r=\"6\" fill=\"var(--color-coral-soft)\" opacity=\"0.6\"/><path d=\"M64 84 C84 66 120 60 150 70\" stroke=\"var(--color-silver-line)\" stroke-width=\"7\" fill=\"none\"/><rect x=\"138\" y=\"58\" width=\"16\" height=\"16\" rx=\"6\" fill=\"var(--color-mid-orange)\"/></g></g><path d=\"M40 19 C41 29 46 29 47 19\" fill=\"none\" stroke=\"var(--color-coral-text)\" stroke-width=\"2\" stroke-dasharray=\"2.5 3\" stroke-linecap=\"round\"/></svg>"};
const methods = [
    {
        name: 'EEG headband', abbrev: 'Scalp electroencephalography',
        body: 'Dry sensors on the forehead and behind the ears pick up summed activity from millions of neurons firing in sync. Like hearing a stadium roar from outside the stadium.',
        specs: ['Noninvasive', 'Affordable', 'Fuzzy location'],
        icon: 'eeg'
    },
    {
        name: 'Ear EEG', abbrev: 'Sensors in earbuds',
        body: 'Electrodes in or around the ear canal record the same rhythms from a spot where you already wear tech. The signal is smaller, but sleep stages and alpha come through.',
        specs: ['Discreet', 'Smaller signal', 'All night'],
        icon: 'eeg'
    },
    {
        name: 'fNIRS headband', abbrev: 'Functional near-infrared',
        body: 'Near-infrared light passes through the skull and bounces off oxygenated blood in the outer brain. It tracks blood flow, which follows activity by a few seconds.',
        specs: ['Wearable', 'Indirect', 'Slow'],
        icon: 'nirs'
    }
];

(function listening() {
    const grid = document.getElementById('method-grid');
    methods.forEach(m => {
        const el = document.createElement('div');
        el.className = 'method';
        el.innerHTML = `
            <div class="icon-area">${(BC_METHOD_ICON[m.name] || methodIcon(m.icon))}</div>
            <h3>${m.name}</h3>
            <div class="abbrev">${m.abbrev}</div>
            <p>${K(m.body, METHOD_KID[m.name])}</p>
            <div class="specs">${m.specs.map(s => `<span class="spec">${s}</span>`).join('')}</div>
        `;
        grid.appendChild(el);
    });
})();

function methodIcon(type) {
    const stroke = bcColor('--color-gold-trace');        // trace gold, the signal color these icons show
    const soft = bcColor('--color-ink-soft');
    switch (type) {
        case 'eeg':
            return `<svg aria-hidden="true" focusable="false" viewBox="0 0 120 90" fill="none" stroke="${stroke}" stroke-width="2">
                <ellipse cx="60" cy="50" rx="38" ry="32" fill=bcColor('--color-logo-silver', 0.12)/>
                <circle cx="44" cy="40" r="3" fill="${stroke}"/>
                <circle cx="60" cy="32" r="3" fill="${stroke}"/>
                <circle cx="76" cy="40" r="3" fill="${stroke}"/>
                <circle cx="40" cy="58" r="3" fill="${stroke}"/>
                <circle cx="60" cy="62" r="3" fill="${stroke}"/>
                <circle cx="80" cy="58" r="3" fill="${stroke}"/>
                <path d="M44 40 L20 25 M60 32 L60 12 M76 40 L100 25" stroke="${soft}" stroke-width="1" opacity="0.6"/>
            </svg>`;
        case 'meg':
            return `<svg aria-hidden="true" focusable="false" viewBox="0 0 120 90" fill="none" stroke="${stroke}" stroke-width="2">
                <path d="M30 70 Q60 20 90 70" />
                <path d="M22 70 Q60 8 98 70" opacity="0.6"/>
                <path d="M14 70 Q60 -4 106 70" opacity="0.3"/>
                <circle cx="60" cy="55" r="6" fill="${stroke}" opacity="0.3"/>
                <circle cx="60" cy="55" r="3" fill="${stroke}"/>
            </svg>`;
        case 'ecog':
            return `<svg aria-hidden="true" focusable="false" viewBox="0 0 120 90" fill="none" stroke="${stroke}" stroke-width="2">
                <path d="M20 60 Q60 30 100 60" fill=bcColor('--color-logo-silver', 0.12)/>
                <path d="M20 60 Q60 30 100 60"/>
                <g fill="${stroke}">
                    <circle cx="35" cy="52" r="2.5"/><circle cx="48" cy="44" r="2.5"/>
                    <circle cx="60" cy="40" r="2.5"/><circle cx="72" cy="44" r="2.5"/>
                    <circle cx="85" cy="52" r="2.5"/>
                    <circle cx="40" cy="58" r="2.5"/><circle cx="54" cy="50" r="2.5"/>
                    <circle cx="66" cy="50" r="2.5"/><circle cx="80" cy="58" r="2.5"/>
                </g>
            </svg>`;
        case 'depth':
            return `<svg aria-hidden="true" focusable="false" viewBox="0 0 120 90" fill="none" stroke="${stroke}" stroke-width="2">
                <ellipse cx="60" cy="50" rx="38" ry="30" fill=bcColor('--color-logo-silver', 0.12)/>
                <line x1="40" y1="20" x2="50" y2="65" stroke-width="2"/>
                <line x1="60" y1="14" x2="60" y2="70" stroke-width="2"/>
                <line x1="80" y1="20" x2="72" y2="68" stroke-width="2"/>
                <circle cx="50" cy="65" r="2" fill="${stroke}"/>
                <circle cx="60" cy="70" r="2" fill="${stroke}"/>
                <circle cx="72" cy="68" r="2" fill="${stroke}"/>
            </svg>`;
        case 'unit':
            return `<svg aria-hidden="true" focusable="false" viewBox="0 0 120 90" fill="none" stroke="${stroke}" stroke-width="2">
                <path d="M10 20 L60 50 L70 48" stroke-width="1.5"/>
                <circle cx="75" cy="50" r="14" fill=bcColor('--color-logo-gold', 0.1)/>
                <circle cx="75" cy="50" r="5" fill="${stroke}"/>
                <path d="M75 50 L88 38 M75 50 L92 60 M75 50 L88 68" stroke="${soft}" opacity="0.6"/>
                <path d="M30 75 L40 75 L42 65 L46 80 L50 70 L54 78 L58 75 L70 75" stroke-width="1.5"/>
            </svg>`;
        case 'nirs':
            return `<svg aria-hidden="true" focusable="false" viewBox="0 0 120 90" fill="none" stroke="${stroke}" stroke-width="2">
                <ellipse cx="60" cy="50" rx="36" ry="28" fill=bcColor('--color-logo-silver', 0.12)/>
                <circle cx="40" cy="32" r="4" fill="${stroke}"/>
                <circle cx="80" cy="32" r="4" fill=bcColor('--color-logo-gold', 0.4)/>
                <path d="M40 32 Q60 60 80 32" stroke-dasharray="2 3" opacity="0.7"/>
                <path d="M40 32 Q55 50 70 38" opacity="0.5"/>
            </svg>`;
    }
}

/* ============================================================
   MIXING STUDIO
   ============================================================ */
/* Rhythm mixer config: each band's real frequency range (Hz), its default peak,
   and an everyday moment when it is strong. Power is a multiple of the band's typical
   scalp size from Physio.BANDS (0 = off, 1 = typical, 2 = twice typical). */
const studioBands = [
    { key: 'delta', name: 'Delta', lo: 0.5, hi: 4,  step: 0.1, use: 'deep sleep' },
    { key: 'theta', name: 'Theta', lo: 4,   hi: 8,  step: 0.1, use: 'drowsy, or working hard' },
    { key: 'alpha', name: 'Alpha', lo: 8,   hi: 13, step: 0.1, use: 'eyes closed, calm' },
    { key: 'beta',  name: 'Beta',  lo: 13,  hi: 30, step: 0.5, use: 'awake and alert' },
    { key: 'gamma', name: 'Gamma', lo: 30,  hi: 45, step: 0.5, use: 'close attention' }
];
/* Presets: power multiples per band for familiar moments (frequencies return to each band's peak). */
const mixerPresets = {
    eyesClosed: { delta: 0.3, theta: 0.6, alpha: 1.6, beta: 0.6, gamma: 0.3 },
    alert:      { delta: 0.3, theta: 0.6, alpha: 0.4, beta: 1.5, gamma: 0.8 },
    deepSleep:  { delta: 1.8, theta: 0.8, alpha: 0.2, beta: 0.2, gamma: 0 },
    clear:      { delta: 0, theta: 0, alpha: 0, beta: 0, gamma: 0 }
};
/* Readout lines keyed by the strongest band (by size at the scalp), tied to everyday life. */
const dominantText = {
    delta: 'Big, slow waves lead. A sleep headband would score this as deep sleep.',
    theta: 'Theta leads. You might be drifting off on the couch, or deep in a hard problem.',
    alpha: 'Alpha leads. This is the pattern of closing your eyes and settling down.',
    beta:  'Beta leads. Awake and alert, like answering email with your full attention.',
    gamma: 'Gamma leads, which a real brain never shows alone. On a headband, this much fast activity usually means a tense jaw or forehead.'
};

(function studio() {
    const channelsEl = document.getElementById('channels');
    const canvas = document.getElementById('studio-canvas');
    const readout = document.getElementById('studio-readout');
    // live settings: power multiple and frequency (Hz) per band
    const power = {}, freq = {}, sigs = {};
    // rebuild one band's signal around a chosen center frequency, keeping it inside the band
    function buildSignal(b) {
        const B = Physio.BANDS[b.key], f = freq[b.key];
        const half = Math.min(f - b.lo, b.hi - f, (b.hi - b.lo) / 4) || 0.3;
        sigs[b.key] = Physio.bandSignal(Math.max(b.lo, f - half), Math.min(b.hi, f + half), B.rms, 23 + b.key.length * 31,
            { peak: f, sharp: 0.4, n: b.key === 'gamma' ? 22 : 14 });
    }
    const fmtHz = (b, f) => (b.step < 0.5 ? f.toFixed(1) : f.toFixed(1).replace(/\.0$/, '')) + ' Hz';
    studioBands.forEach(b => {
        power[b.key] = 0; freq[b.key] = Physio.BANDS[b.key].peak; buildSignal(b);
        const row = document.createElement('div');
        row.className = 'channel'; row.id = 'ch-' + b.key;
        row.innerHTML = `
            <div class="channel-top"><span class="name">${b.name}</span><span class="use">${b.lo} to ${b.hi} Hz · ${b.use}</span></div>
            <div class="slider-row">
                <label for="pw-${b.key}">Power</label>
                <input type="range" id="pw-${b.key}" min="0" max="2" step="0.1" value="0">
                <output for="pw-${b.key}" id="pwv-${b.key}">off</output>
            </div>
            <div class="slider-row">
                <label for="fq-${b.key}">Frequency</label>
                <input type="range" id="fq-${b.key}" min="${b.lo}" max="${b.hi}" step="${b.step}" value="${freq[b.key]}">
                <output for="fq-${b.key}" id="fqv-${b.key}">${fmtHz(b, freq[b.key])}</output>
            </div>`;
        channelsEl.appendChild(row);
        const pw = row.querySelector('#pw-' + b.key), fq = row.querySelector('#fq-' + b.key);
        pw.addEventListener('input', () => { power[b.key] = parseFloat(pw.value); syncRow(b); updateReadout(b, 'power'); });
        fq.addEventListener('input', () => { freq[b.key] = parseFloat(fq.value); buildSignal(b); syncRow(b); updateReadout(b, 'freq'); });
    });
    // show a band's current values beside its sliders
    function syncRow(b) {
        const p = power[b.key];
        document.getElementById('pwv-' + b.key).textContent = p === 0 ? 'off' : (p === 1 ? 'typical' : p.toFixed(1) + '×');
        document.getElementById('fqv-' + b.key).textContent = fmtHz(b, freq[b.key]);
        document.getElementById('ch-' + b.key).classList.toggle('is-on', p > 0);
    }
    // presets set every power slider and return frequencies to each band's peak
    document.querySelectorAll('.mixer-presets button').forEach(btn => btn.addEventListener('click', () => {
        const P = mixerPresets[btn.dataset.preset];
        studioBands.forEach(b => {
            power[b.key] = P[b.key]; freq[b.key] = Physio.BANDS[b.key].peak; buildSignal(b);
            document.getElementById('pw-' + b.key).value = P[b.key];
            document.getElementById('fq-' + b.key).value = freq[b.key];
            syncRow(b);
        });
        updateReadout(null, 'preset');
    }));
    // one plain line: what the last change did, and which rhythm now leads the mix
    function updateReadout(b, what) {
        const on = studioBands.filter(x => power[x.key] > 0);
        if (!on.length) { readout.textContent = "Slide a rhythm's power up to add it to the signal."; return; }
        const size = x => power[x.key] * Physio.BANDS[x.key].rms;
        const lead = on.reduce((a, c) => size(c) > size(a) ? c : a);
        let first = '';
        if (b && what === 'freq') first = `${b.name} now cycles ${fmtHz(b, freq[b.key]).replace(' Hz', '')} times a second. `;
        if (b && what === 'power') first = power[b.key] === 0 ? `${b.name} is off. ` : `${b.name} is at ${power[b.key] === 1 ? 'its typical size' : power[b.key].toFixed(1) + ' times its typical size'}. `;
        readout.textContent = first + dominantText[lead.key];
    }

    let ctx, w, h;
    function resize() { const r = setupCanvas(canvas); ctx = r.ctx; w = r.w; h = r.h; }
    resize();
    window.addEventListener('resize', resize);
    function frame() {
        ctx.clearRect(0, 0, w, h);
        drawGrid(ctx, w, h, 8);
        ctx.strokeStyle = bcColor('--color-ink', 0.15); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(0, plotH(h) / 2); ctx.lineTo(w, plotH(h) / 2); ctx.stroke();
        const on = studioBands.filter(b => power[b.key] > 0);
        const gain = (plotH(h) * 0.45) / 200;   // one fixed scale for every band: 200 µV spans most of the panel
        if (on.length) drawSignal(ctx, w, h, tt => on.reduce((acc, b) => acc + power[b.key] * sigs[b.key](tt), 0), NOW(), 2, gain, { width: 1.8 });
        scaleBars(ctx, w, h, gain, 'µV', 2, { tBar: 0.5 });
        requestAnimationFrame(frame);
    }
    frame();
})();

/* ============================================================
   QUIZ
   ============================================================ */
const quizQuestions = [
    {
        scenario: 'Someone is in stage three sleep, deeply unconscious.',
        question: 'Which wave dominates?',
        options: ['Delta', 'Alpha', 'Beta', 'Gamma'],
        correct: 0,
        feedback: 'Delta. The slowest, biggest waves of all show up during deep sleep. The brain is loud and the thinker is gone.'
    },
    {
        scenario: 'A rat exploring an unfamiliar maze, mapping turns and dead ends.',
        question: 'What is its hippocampus producing?',
        options: ['Delta', 'Theta', 'Beta', 'Gamma'],
        correct: 1,
        feedback: 'Theta. The hippocampus runs steady theta the whole time the animal is moving and learning the layout.'
    },
    {
        scenario: 'You close your eyes and breathe slowly. Your visual cortex has nothing to process.',
        question: 'What rhythm picks up?',
        options: ['Beta', 'Delta', 'Alpha', 'Gamma'],
        correct: 2,
        feedback: 'Alpha. Close your eyes during an EEG and alpha jumps in the back of your head. Open them and it goes quiet.'
    },
    {
        scenario: 'You are debugging code under a tight deadline, three coffees deep.',
        question: 'Which band is loudest?',
        options: ['Delta', 'Theta', 'Beta', 'Mu'],
        correct: 2,
        feedback: 'Beta. Active thinking, alert problem-solving, mild anxiety, all live in beta. Coffee pushes you up the spectrum.'
    },
    {
        scenario: 'A musician hears a chord, sees their hands, feels the keys, and experiences it as one moment.',
        question: 'What rhythm binds the experience together?',
        options: ['Alpha', 'Theta', 'Mu', 'Gamma'],
        correct: 3,
        feedback: 'Gamma. Forty-Hertz gamma is linked to the moment senses click together as a unified experience.'
    },
    {
        scenario: 'Surface electrodes catch a P, then a sharp QRS, then a T, every second.',
        question: 'What signal are you reading?',
        options: ['ECG', 'Sleep spindle', 'Mu rhythm', 'Action potential'],
        correct: 0,
        feedback: 'ECG. The P wave is the electrical signal that sets off the atria, the QRS is the signal that sets off the ventricles, and the T wave is the ventricles electrically resetting. One heartbeat, full cycle.'
    },
    {
        scenario: 'A mouse runs faster on a ball. Bilateral electrodes show a 140 Hz rhythm in the retrosplenial cortex that is precisely 180 degrees out of phase between left and right hemispheres.',
        question: 'What is locked across the hemispheres?',
        options: ['Alpha', 'Splines', 'Sleep spindles', 'Sharp wave ripples'],
        correct: 1,
        feedback: 'Splines. They lock the two hemispheres anti-phase at the peak of theta, and the coupling tightens as running speed increases. Named for the interlocking teeth of mechanical gears.'
    }
];

(function quiz() {
    const card = document.getElementById('quiz-card');
    if (!card) return;
    let idx = 0;
    let score = 0;
    let locked = false;

    function render() {
        if (idx >= quizQuestions.length) {
            renderFinal();
            return;
        }
        const q = quizQuestions[idx];
        locked = false;
        card.innerHTML = `
            <div class="quiz-progress">Q ${String(idx + 1).padStart(2, '0')} / ${String(quizQuestions.length).padStart(2, '0')}</div>
            <div class="quiz-score">Score ${score}</div>
            <div class="quiz-scenario">${q.scenario}</div>
            <div class="quiz-question">${q.question}</div>
            <div class="quiz-options">
                ${q.options.map((o, i) => `<button class="quiz-option" data-i="${i}">${o}</button>`).join('')}
            </div>
            <div class="quiz-feedback" id="quiz-feedback"></div>
        `;
        card.querySelectorAll('.quiz-option').forEach(btn => {
            btn.addEventListener('click', () => {
                if (locked) return;
                locked = true;
                const choice = parseInt(btn.dataset.i);
                const correct = q.correct;
                const feedback = document.getElementById('quiz-feedback');
                card.querySelectorAll('.quiz-option').forEach((b, i) => {
                    if (i === correct) b.classList.add('correct');
                    else if (i === choice) b.classList.add('wrong');
                });
                if (choice === correct) score++;
                feedback.innerHTML = q.feedback + `<br><button class="quiz-next" id="quiz-next">${idx + 1 === quizQuestions.length ? 'See your score' : 'Next →'}</button>`;
                document.getElementById('quiz-next').addEventListener('click', () => {
                    idx++;
                    render();
                });
            });
        });
    }

    function renderFinal() {
        const messages = {
            7: 'You belong in a lab. Or you already are in one.',
            6: 'The brain trusts you. Sit with it any time.',
            5: 'Solid attention. Whichever beta band you were in, it worked.',
            4: 'A respectable showing. The waves know you now.',
            3: 'A good first pass. Re-read the cards above and try again.',
            2: 'The signal is in there somewhere. Scroll back up and listen again.',
            1: 'Curious how that happened. Worth another spin.',
            0: 'Curious how that happened. Worth another spin.'
        };
        card.innerHTML = `
            <div class="quiz-final">
                <div class="quiz-progress">Final / ${quizQuestions.length}</div>
                <div style="font-family: 'Atkinson Hyperlegible Next',sans-serif; font-size: 11px; letter-spacing: 3px; color:var(--color-gold-text); text-transform: uppercase;">Your score</div>
                <h3>${score} / ${quizQuestions.length}</h3>
                <p>${messages[score]}</p>
                <button class="quiz-next" id="quiz-restart">Try again</button>
            </div>
        `;
        document.getElementById('quiz-restart').addEventListener('click', () => {
            idx = 0; score = 0; render();
        });
    }
    render();
})();

/* ============================================================
   CLOSING WAVE
   ============================================================ */
(function closing() {
    const canvas = document.getElementById('close-canvas');
    let ctx, w, h;
    function resize() {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        w = rect.width; h = rect.height;
    }
    resize();
    window.addEventListener('resize', resize);

    let t = 0;
    const chans = [0, 1, 2, 3, 4, 5].map(i => { const bg = Physio.pinkEEG(14, 40 + i, 1, 30), al = Physio.band('alpha', 60 + i, i > 3 ? 1.2 : 0.5); return tt => bg(tt) + al(tt); });
    function frame() {
        ctx.clearRect(0, 0, w, h);
        const tNow = NOW();
        chans.forEach((fn, i) => {
            const yMid = h * (0.15 + i * 0.14);
            drawSignal(ctx, w, h, fn, tNow, 4, 0.55, { yMid, width: 1, step: 2, color: bcColor('--color-bright-gold', 0.16 - i * 0.015) });
        });
        requestAnimationFrame(frame);
    }
    frame();
})();
