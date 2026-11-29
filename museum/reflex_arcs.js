/* Reflex Arcs: the page's own code.
   What it is for: writes the seven reflex sections into #reflex-list and plays each reflex's signal.
   Contents (in order):
     1. makeScene(): draws one reflex scene from reflex_scenes.js and plays its timeline (signal pulses, the kick)
     2. RX_ICON: the small icon for each reflex (used in the jump links)
     3. K() and RX_KID: kid mode text for each reflex (K pairs an adult and a kid version)
     4. REFLEXES: the adult text and numbers for each reflex, one entry per reflex
     5. renderAll(): builds the jump links and the seven sections, and wires each Trigger Reflex button
   To change a reflex's words: edit its entry in REFLEXES (adult) and RX_KID (kid).
   To change a drawing: edit reflex.py in the build kit and regenerate reflex_scenes.js. */
/* How to read the numbers in this file:
   - Positions and sizes inside a drawing (x, y, width, r for radius, stroke-width) are in that drawing's own
     units, set by its viewBox (for example viewBox="0 0 800 420" is 800 units wide and 420 tall, with 0, 0 at
     the top left and y growing downward). The drawing scales to the window, so these are not screen pixels.
   - Times are in seconds unless the name ends in Ms or says ms (thousandths of a second).
   - Colors are written as #RRGGBB (red, green, blue) or named from the palette (C.coral, C.slate, and so on;
     see the palette at the top of assets/bc-parts.js and assets/bc-bootstrap.css, section 1).
   - Science numbers (Hz, mV, ms, m/s, cm a second) are real quantities and keep their units in the name or
     in the comment beside them. */


// ============================================================
// REFLEX DATA + SVG ILLUSTRATIONS
// ============================================================

/* ===== Reflex scene runtime =====
   What it is for: shows one reflex scene (from reflex_scenes.js) and plays its signal.
   Inputs: RX_SCENES[id] = { svg, key: [{color, text}], end }. Inside each svg, paths with
   data-start / data-dur (seconds) are nerve routes a signal pulse (a glowing stretch of nerve) travels along, and any element
   with data-on="t" gets the class "on" at time t (a leg kicks, pupils shrink, eyelids close).
   Feeds: each .rx-stage and .rx-legend on this page. Called by renderAll() through makeScene(). */
function makeScene(id, box, legendEl, wrapEl) {
  const sc = window.RX_SCENES[id];
  box.innerHTML = sc.svg;
  const svg = box.querySelector('svg');
  svg.querySelectorAll('path[data-start]').forEach(p => p.classList.add('rx-route'));
  // Key under the art: the scene's colors, then every on-art label (shown only on narrow screens).
  const labels = Array.from(svg.querySelectorAll('text.rx-text')).map(t => Array.from(t.querySelectorAll('tspan')).map(s => s.textContent).join(' '));
  legendEl.innerHTML =
    `<li class="legend-item"><span class="legend-dot" style="background:var(--color-signal-red);border-radius:4px;width:18px"></span>Red glow: the electrical signal running along the nerve</li>` +
    sc.key.map(k => `<li class="legend-item"><span class="legend-dot" style="background:${k.color}"></span>${k.text}</li>`).join('') +
    labels.map(l => `<li class="legend-item rx-label-item">${l}</li>`).join('');
  // Labels inside the scene need about 600px of width to stay at 14px or more; narrower, they move into the key.
  new ResizeObserver(() => {
    const narrow = box.getBoundingClientRect().width < 600;
    box.classList.toggle('rx-narrow', narrow); wrapEl.classList.toggle('rx-narrow-wrap', narrow);
  }).observe(box);
  const me = {
    raf: null,
    /* frame(t): places every moving part for time t (seconds); a pure function of t. */
    frame(t) {
      svg.querySelectorAll('[data-on]').forEach(e => e.classList.toggle('on', t >= parseFloat(e.dataset.on)));
      svg.querySelectorAll('.rx-dot').forEach(d => d.remove());
      svg.querySelectorAll('path[data-start]').forEach(p => {
        const s0 = parseFloat(p.dataset.start), d = parseFloat(p.dataset.dur), u = (t - s0) / d;
        p.classList.toggle('lit', u >= 0);
        if (u < 0 || u > 1) return;
        // The signal is an electrical pulse running along the nerve, never a dot: a short glowing stretch of
        // the nerve itself (a soft wide glow under a bright core), drawn by dashing a copy of the route.
        const L = p.getTotalLength(), seg = Math.min(46, L * 0.3), at = L * u;
        [[16, 0.25], [7, 1]].forEach(([w, a]) => {
          const g = p.cloneNode(false);
          ['data-start', 'data-dur', 'id', 'marker-end', 'class'].forEach(k => g.removeAttribute(k));
          Object.entries({ class: 'rx-dot', stroke: bcColor('--color-signal-red'), 'stroke-width': w, 'stroke-opacity': a, fill: 'none', 'stroke-linecap': 'round',
            'stroke-dasharray': `${seg} ${L + seg}`, 'stroke-dashoffset': (seg / 2 - at).toFixed(1) }).forEach(([k, v]) => g.setAttribute(k, v));
          p.parentNode.appendChild(g);
        });
      });
    },
    /* play(onDone): runs the scene's timeline once from the start. */
    play(onDone) {
      cancelAnimationFrame(me.raf);
      const t0 = performance.now(), end = sc.end + 0.6;
      const step = () => {
        const t = (performance.now() - t0) / 1000;
        me.frame(Math.min(t, end));
        if (t < end) me.raf = requestAnimationFrame(step); else onDone && onDone();
      };
      step();
    },
  };
  me.frame(0);
  return me;
}
const RX_ICON = {"patellar": "<span class=\"card-icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 48 48\" width=\"40\" height=\"40\" aria-hidden=\"true\" focusable=\"false\"><g stroke=\"var(--color-ink-soft)\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6.0 24.0 L26.0 23.0 A5 5 0 0 0 26.0 13.0 L6.0 12.0 A6 6 0 0 0 6.0 24.0 Z\" fill=\"var(--color-pale-blue)\" /><path d=\"M21.1 18.9 L26.6 40.6 A3.5 3.5 0 0 0 33.4 39.4 L30.9 17.1 A5 5 0 0 0 21.1 18.9 Z\" fill=\"var(--color-light-orange-3)\" /><path d=\"M29 40 C33 42 38 43 40 41\" fill=\"none\"/><path d=\"M44 6 L34 20\" stroke-width=\"2.4\"/><rect x=\"29\" y=\"18\" width=\"10\" height=\"6\" rx=\"3\" transform=\"rotate(-55 34 21)\" fill=\"var(--color-logo-gold)\"/></g></svg></span>", "withdrawal": "<span class=\"card-icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 48 48\" width=\"40\" height=\"40\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M24 5 c3 8 13 12 13 24 a13 13 0 0 1 -26 0 c0 -6 3 -9 6 -12 c0 5 2 7 4 8 c-2 -9 1 -15 3 -20 z\" fill=\"var(--color-logo-coral)\"/><path d=\"M24 26 c2 4 6 6 6 11 a6 6 0 0 1 -12 0 c0 -4 3 -6 6 -11 z\" fill=\"var(--color-gold-soft)\"/></svg></span>", "crossed": "<span class=\"card-icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 48 48\" width=\"40\" height=\"40\" aria-hidden=\"true\" focusable=\"false\"><g stroke=\"var(--color-ink-soft)\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M11.0 5.7 L11.0 23.8 A4 4 0 0 0 19.0 24.2 L21.0 6.3 A5 5 0 0 0 11.0 5.7 Z\" fill=\"var(--color-light-orange-3)\" /><path d=\"M11.0 23.8 L11.0 41.8 A3 3 0 0 0 17.0 42.2 L19.0 24.2 A4 4 0 0 0 11.0 23.8 Z\" fill=\"var(--color-light-orange-3)\" /><path d=\"M10 43 L19 43\" /><path d=\"M27.0 6.3 L29.0 22.2 A4 4 0 0 0 37.0 21.8 L37.0 5.7 A5 5 0 0 0 27.0 6.3 Z\" fill=\"var(--color-light-orange-3)\" /><path d=\"M29.4 23.7 L35.3 34.2 A3 3 0 0 0 40.7 31.8 L36.6 20.3 A4 4 0 0 0 29.4 23.7 Z\" fill=\"var(--color-light-orange-3)\" /><path d=\"M28 46 L36 46 L32 40 Z\" fill=\"var(--color-silver-line)\"/></g></svg></span>", "pupillary": "<span class=\"card-icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 48 48\" width=\"40\" height=\"40\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 30 q19 -16 38 0 q-19 16 -38 0 z\" fill=\"var(--color-silver-line)\"/><circle cx=\"24\" cy=\"30\" r=\"7\" fill=\"var(--color-logo-silver)\"/><circle cx=\"24\" cy=\"30\" r=\"2.6\" fill=\"var(--color-ink)\"/><path d=\"M24 4 v7 M13 7 l3 6 M35 7 l-3 6\" fill=\"none\" stroke=\"var(--color-logo-gold)\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></span>", "corneal": "<span class=\"card-icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 48 48\" width=\"40\" height=\"40\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M5 24 q8 8 16 0 M27 24 q8 8 16 0\" fill=\"none\" stroke=\"var(--color-logo-silver)\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M7 28 l-2 3 M13 30 v4 M19 28 l2 3 M29 28 l-2 3 M35 30 v4 M41 28 l2 3\" fill=\"none\" stroke=\"var(--color-logo-silver)\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><circle cx=\"13\" cy=\"15\" r=\"4\" fill=\"var(--color-logo-coral)\"/><path d=\"M18 13 l4 -3\" fill=\"none\" stroke=\"var(--color-logo-coral)\" stroke-width=\"2.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></span>", "golgi": "<span class=\"card-icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 48 48\" width=\"40\" height=\"40\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M4 24 h8\" fill=\"none\" stroke=\"var(--color-logo-silver)\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><ellipse cx=\"24\" cy=\"24\" rx=\"13\" ry=\"9\" fill=\"var(--color-coral-soft)\"/><path d=\"M37 24 h7\" fill=\"none\" stroke=\"var(--color-logo-silver)\" stroke-width=\"4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><rect x=\"40\" y=\"14\" width=\"5\" height=\"20\" rx=\"2.5\" fill=\"var(--color-silver-line)\"/><circle cx=\"38\" cy=\"18\" r=\"3.4\" fill=\"var(--color-logo-gold)\"/><path d=\"M16 21 q8 -4 16 0\" fill=\"none\" stroke=\"var(--color-logo-coral)\" stroke-width=\"2.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></span>", "gag": "<span class=\"card-icon\" aria-hidden=\"true\"><svg viewBox=\"0 0 48 48\" width=\"40\" height=\"40\" aria-hidden=\"true\" focusable=\"false\"><g stroke=\"var(--color-ink-soft)\" stroke-width=\"1.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"translate(4.0 2.0) rotate(0.0) scale(0.27)\" fill=\"none\" stroke=\"none\" stroke-width=\"4.444\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><g transform=\"translate(60 68) scale(1.28) translate(-107 -96)\"><path d=\"M92 136 C92 150 90 160 88 170 L122 170 C120 160 118 150 118 140 Z\" fill=\"var(--color-light-orange-3)\"/><path d=\"M58 102 C58 68 84 50 112 52 C138 54 152 74 152 96 L160 108 C161 111 158 112 154 112 C154 118 154 122 152 126 C150 136 138 144 116 146 C84 148 58 132 58 102 Z\" fill=\"var(--color-light-orange-3)\"/><path d=\"M60 104 C54 70 80 46 112 48 C134 50 148 60 152 76 C130 66 108 70 96 84 C88 96 86 112 86 128 C86 150 90 168 94 180 C84 192 64 192 56 180 C50 158 56 128 60 104 Z\" fill=\"var(--color-logo-gold)\"/><circle cx=\"134\" cy=\"95\" r=\"3.6\" fill=\"var(--color-ink-soft)\"/><path d=\"M142 124 C145 126 148 126 150 124\" stroke=\"var(--color-ink-soft)\" stroke-width=\"2.4\" fill=\"none\"/></g></g><path d=\"M44 30 L30 30\" stroke=\"var(--color-mid-orange-3)\" stroke-width=\"2.4\"/></g></svg></span>"};
const K = (a, k) => k ? `<span class="t-a">${a}</span><span class="t-k">${k}</span>` : a;
const RX_KID = {"patellar": {"card": "A tiny tap below your knee makes your leg kick, all by itself.", "tag": "A tap makes your leg kick.", "inputs": "A doctor taps just below your kneecap with a little rubber hammer. That tap gives your thigh muscle a tiny stretch.", "outputs": "Your thigh muscle tightens for a moment and your lower leg kicks forward.", "how": "Your thigh muscle has tiny stretch sensors inside it. When the tap stretches the muscle, the sensors send a message up a nerve to your spinal cord. The spinal cord sends a &ldquo;tighten up&rdquo; message right back to the same muscle. The whole trip takes about two hundredths of a second. The message also travels up to your brain, so you feel the tap, but your leg does not wait for your brain.", "steps": ["The hammer taps below your kneecap.", "Stretch sensors in your thigh muscle notice the stretch.", "A nerve carries the message to your spinal cord.", "The spinal cord passes it straight to a muscle nerve.", "That nerve tells your thigh muscle to tighten.", "Your leg kicks!", "The message also reaches your brain, so you feel the tap. Your leg did not wait for it."], "limits": "This test only checks one small part of your spinal cord and the nerves in your leg.", "why": "It is a fast way for a doctor to check that the nerves in your legs and your spinal cord are talking to each other. Doctors compare your left and right legs to see if they match."}, "withdrawal": {"card": "Touch something hot and your arm pulls away before you even think.", "tag": "Hot! Pull away!", "inputs": "Something hot or sharp touches your skin, like a hot pan or a pin.", "outputs": "Your arm muscles pull your hand away fast. The muscles on the other side relax so your arm can bend.", "how": "Pain sensors in your skin send a warning to your spinal cord. Helper cells in the spinal cord, called interneurons, pass the message along. They tell the muscle that bends your arm to pull, and tell the muscle on the other side to relax. Your hand is already moving before your brain feels the &ldquo;ouch.&rdquo;", "steps": ["Your hand touches something hot.", "Pain sensors in your skin send a warning.", "A nerve carries it to your spinal cord.", "Helper cells pass the message along.", "The arm muscle that bends your elbow pulls.", "Your hand jumps away!"], "limits": "This reflex gets you away fast. Then your brain decides what to do next, like running cool water on the burn.", "why": "Doctors use it to check that pain nerves and the spinal cord are working."}, "crossed": {"card": "Step on something sharp. One leg lifts and the other leg holds you up.", "tag": "One leg lifts, the other leg holds you up.", "inputs": "Your bare foot steps on something sharp, like a tack or a pointy toy.", "outputs": "The hurt leg lifts up, and at the same time your other leg gets stiff and strong so you do not fall over.", "how": "Pain sensors in your foot send a warning to your spinal cord. The message goes two ways. On the same side, it tells your leg to bend and lift. It also crosses to the other side of your spinal cord and tells your other leg to straighten and hold your weight. Two jobs at once, with no thinking needed.", "steps": ["Your foot steps on a tack.", "Pain sensors send a warning to your spinal cord.", "The hurt leg gets the message to lift.", "The message also crosses to the other side of the spinal cord.", "Your other leg gets the message to stiffen.", "You stay standing!"], "limits": "It happens fast, but you can still trip if you are moving quickly or standing on a slippery floor.", "why": "It shows doctors that both sides of the spinal cord can share messages."}, "pupillary": {"card": "Shine a light in one eye and both pupils get smaller.", "tag": "Bright light? Both pupils shrink.", "inputs": "Bright light shines into one of your eyes.", "outputs": "The black circles in the middle of both eyes, called pupils, get smaller to let in less light.", "how": "Your eye sends a message about the light along the optic nerve to a part of your brainstem. The brainstem sends a message back out along another nerve to both eyes. Tiny muscles around each pupil squeeze, and the pupils shrink. Both eyes do it, even if the light only hit one.", "steps": ["Light shines into one eye.", "The eye sends a message along the optic nerve.", "A part of your brainstem gets the message.", "The brainstem sends a message to both eyes.", "Tiny muscles around each pupil squeeze.", "Both pupils shrink!"], "limits": "It tells doctors about the path from your eyes to your brainstem, but not about how well you can see.", "why": "Doctors shine a small flashlight in your eyes to check that this path works. It is a quick check that the brainstem is doing its job."}, "corneal": {"card": "Touch the clear front of one eye and both eyes blink.", "tag": "Something touched your eye? Blink!", "inputs": "Something touches the cornea. The cornea is the clear window on the front of your eye.", "outputs": "Both of your eyelids close at the same time to protect your eyes.", "how": "The cornea is packed with touch sensors. When something touches it, the trigeminal nerve carries the message to your brainstem. The brainstem sends a message along the facial nerves to the eyelids on both sides. Both eyes blink shut.", "steps": ["Something touches the cornea of one eye.", "Touch sensors in the cornea send a message.", "The trigeminal nerve carries it to the brainstem.", "The brainstem sends a message along the facial nerves.", "The eyelid muscles on both sides squeeze.", "Both eyes blink!"], "limits": "Wearing contact lenses for a long time can make the cornea less sensitive, so the blink can be weaker.", "why": "It helps doctors check two important nerves in the face and the brainstem that connects them."}, "golgi": {"card": "When a muscle pulls hard, a sensor tells it to ease up.", "tag": "Pulling too hard? Ease up.", "inputs": "One of your muscles pulls hard, like when you lift something heavy.", "outputs": "The muscle gets a message to ease up a little.", "how": "Your muscles attach to your bones with strong cords called tendons. Tendons have tension sensors inside. When the pull gets strong, the sensors send a message to your spinal cord. There, a helper cell tells the muscle to ease off a bit. This helps keep the muscle from pulling too hard.", "steps": ["A muscle pulls hard.", "Tension sensors in the tendon notice.", "A nerve carries the message to the spinal cord.", "A helper cell in the spinal cord passes on a calm-down message.", "The muscle gets less &ldquo;pull&rdquo; signal.", "The muscle eases up a little."], "limits": "It helps, but it cannot stop every injury. Muscles can still get strained.", "why": "It helps doctors and coaches learn how muscles protect themselves."}, "gag": {"card": "Touch the back of your throat and it squeezes to push things out.", "tag": "Not food? Push it out!", "inputs": "Something touches the back of your throat that your body is not expecting, like a toothbrush or a doctor&rsquo;s stick.", "outputs": "Your throat muscles squeeze to push the object back out.", "how": "Touch sensors at the back of your throat send a message along a nerve to the bottom of your brainstem. The brainstem sends a message back along another nerve, called the vagus nerve, and your throat muscles squeeze. This helps keep you from choking.", "steps": ["Something touches the back of your throat.", "Touch sensors send a message.", "A nerve carries it to the bottom of your brainstem.", "The brainstem sends a message along the vagus nerve.", "Your throat muscles squeeze.", "Your throat pushes the object out!"], "limits": "Some people gag easily and some barely gag at all. Both can be normal.", "why": "It helps doctors check nerves that control swallowing and the bottom part of the brainstem."}};
const REFLEXES = [
  // ==========================================================
  // 1. PATELLAR (KNEE-JERK)
  // ==========================================================
  {
    id: 'patellar',
    num: 'I',
    name: 'Knee-Jerk',
    formal: 'Patellar (myotatic) reflex',
    tagline: 'One connection in the spinal cord turns a tap into a kick in about 20 ms.',
    cardTag: 'A rubber hammer hits your knee. Your leg kicks without waiting for your brain.',
    type: 'Monosynaptic stretch',
    speed: '~20 ms',
    stats: [
      { value: '~20 ms', label: 'Loop time' },
      { value: '1', label: 'Synapse in the cord' },
      { value: 'L2-L4', label: 'Cord level' },
    ],
    inputs: 'A quick stretch of the patellar tendon, usually delivered by a small rubber hammer. The stretch tugs on muscle spindles buried inside the quadriceps.',
    outputs: 'A brief, brisk contraction of the quadriceps that swings the lower leg forward.',
    howItWorks: 'The hammer stretches the muscle a tiny amount. <strong>Muscle spindles</strong>, sensors woven into the quadriceps, detect the stretch and fire a sensory signal up the leg. That signal hits the spinal cord and connects directly to a motor neuron, with no thinking step in between. The motor neuron sends an order back to the same muscle saying "contract now." Whole loop: about twenty milliseconds. A branch of the same stretch signal also climbs the spinal cord to the brain, which is how you feel the tap, but that branch is not part of the reflex: the kick never waits for it.',
    pathway: [
      'Hammer stretches the patellar tendon, which stretches the quadriceps.',
      'Muscle spindles in the quadriceps fire a sensory signal.',
      'Sensory neuron (Ia fiber) carries the signal to the spinal cord at L2-L4.',
      'Inside the cord, the signal jumps directly to a motor neuron. One synapse.',
      'Motor neuron sends an action potential back to the quadriceps.',
      'Quadriceps contracts. Lower leg swings forward.',
      'Meanwhile a branch of the same signal climbs the cord to the brain, so you feel the tap. That branch is not part of the reflex.',
    ],
    limitations: 'This reflex tests only two nerve roots and the muscles they control. It can be exaggerated when descending pathways from the brain are damaged, or absent when peripheral nerves are damaged. The rest of the nervous system stays a black box from this single test.',
    whyMedical: 'Doctors use it as a five-second probe of spinal cord function at the L2-L4 level. Asymmetry between left and right sides matters more than the absolute size of the kick.',
    illustrationCaption: 'Side view: a tap below the knee, the spinal cord, and the kick',
  },

  // ==========================================================
  // 2. WITHDRAWAL REFLEX
  // ==========================================================
  {
    id: 'withdrawal',
    num: 'II',
    name: 'Hand-Off-Stove',
    formal: 'Flexor (withdrawal) reflex',
    tagline: 'Your hand starts to pull away before the pain reaches your awareness.',
    cardTag: 'You touch something hot. Your arm leaves the situation before your face has time to react.',
    type: 'Polysynaptic protective',
    speed: '~100 ms',
    stats: [
      { value: '~100 ms', label: 'Loop time' },
      { value: '3+', label: 'Synapses' },
      { value: 'C5-T1', label: 'Cord level' },
    ],
    inputs: 'Tissue damage signals: heat, sharp pressure, extreme cold, chemical burn. Detected by free nerve endings called <strong>nociceptors</strong> scattered through skin and deeper tissue.',
    outputs: 'Coordinated contraction of flexor muscles to pull the limb away, plus simultaneous relaxation of the opposing extensor muscles so they do not fight the movement.',
    howItWorks: 'Pain receptors fire fast signals up to the spinal cord. Inside the cord, the signal branches into a small network of <strong>interneurons</strong> rather than connecting directly to one motor neuron. One branch tells the flexor muscles to fire (pull the limb in). Another branch tells the opposing extensors to relax. A third branch heads up to the brain, which is how you become aware after the fact that something just hurt.',
    pathway: [
      'Heat or damage activates nociceptors (free nerve endings) in the skin.',
      'A-delta and C fibers carry pain signals to the spinal cord.',
      'Inside the cord, the signal branches through interneurons.',
      'Excitatory interneurons fire motor neurons to flexor muscles. Limb pulls in.',
      'Inhibitory interneurons silence motor neurons to extensor muscles. They release.',
      'A separate branch climbs to the brain. Conscious pain arrives last.',
    ],
    limitations: 'The brain can override or dampen this reflex when the cost of withdrawing is higher than the cost of staying put. Parents holding babies near a stove sometimes do not drop the baby. Soldiers and athletes sometimes finish a movement after a serious injury. Override has a steep cost when the original tissue damage is real.',
    whyMedical: 'Tests integrity of peripheral sensory nerves, spinal cord interneuron circuits, and motor output. Useful in spinal cord injury exams and in babies who cannot follow verbal commands.',
    illustrationCaption: 'Side view: a hand over a hot burner pulls away',
  },

  // ==========================================================
  // 3. CROSSED EXTENSOR
  // ==========================================================
  {
    id: 'crossed',
    num: 'III',
    name: 'Crossed Extensor',
    formal: 'Crossed extensor reflex',
    tagline: 'While the hurt leg lifts, the other leg stiffens to hold you up.',
    cardTag: 'When one leg yanks away from a hazard, the other leg takes over the job of holding you up.',
    type: 'Polysynaptic, bilateral',
    speed: 'just after the lift',
    stats: [
      { value: 'After the lift', label: 'Timing' },
      { value: '4+', label: 'Synapses' },
      { value: 'Both sides', label: 'Coordination' },
    ],
    inputs: 'A sharp pain on the bottom of one foot. A tack, a sharp rock, broken glass, or a too-hot floor tile.',
    outputs: 'The injured leg flexes and lifts. At the same time, the opposite leg stiffens its extensor muscles to take all your weight without buckling.',
    howItWorks: 'A pain signal from the injured foot enters the spinal cord and splits into two coordinated jobs. On the same side as the injury (ipsilateral), motor neurons fire the leg flexors and lift the foot away from the hazard. On the opposite side (contralateral), interneurons cross the cord and excite the extensor muscles, which lock the standing leg straight so you stay upright. The spinal cord coordinates both legs without waiting for the brain.',
    pathway: [
      'Pain receptors on the injured foot fire.',
      'Afferent neuron carries the signal up the leg into the spinal cord.',
      'Inside the cord, the signal splits via interneurons.',
      'Ipsilateral side: excites flexor motor neurons. Injured leg lifts.',
      'Contralateral side: crosses the midline, excites extensor motor neurons.',
      'Standing leg locks straight. You stay upright while the injured leg withdraws.',
    ],
    limitations: 'Its strength depends on posture and task. It is strongest when you stand and need the other leg, and much weaker when your weight is off your feet. Strong stimuli can still knock you off balance.',
    whyMedical: 'In newborns, the crossed extensor response is a standard part of the neurological exam and usually fades within the first months of life. A response that persists, or is missing on one side, prompts a closer look.',
    illustrationCaption: 'Front view: one foot on a tack lifts, the other leg holds you up',
  },

  // ==========================================================
  // 4. PUPILLARY LIGHT
  // ==========================================================
  {
    id: 'pupillary',
    num: 'IV',
    name: 'Pupillary Light',
    formal: 'Pupillary light reflex',
    tagline: 'Light in one eye shrinks both pupils, which is why a doctor checks both.',
    cardTag: 'Shine a light in one eye and both pupils shrink. Your eyes coordinate without your permission.',
    type: 'Cranial autonomic',
    speed: '~250 ms',
    stats: [
      { value: '~250 ms', label: 'Loop time' },
      { value: 'CN II / III', label: 'Nerves' },
      { value: 'Both eyes', label: 'Response' },
    ],
    inputs: 'A bright light shining into the retina of one eye. Brighter light produces stronger constriction.',
    outputs: 'Both pupils constrict. The lit eye is the direct response. The unlit eye is the consensual response. Both happen together because the wiring forces them to.',
    howItWorks: 'Light hits the retina and excites photoreceptors, along with special light-sensing ganglion cells that contain melanopsin. The signal travels along the optic nerve (cranial nerve II) to a small relay station in the midbrain called the <strong>pretectal nucleus</strong>. From there, signals go to the <strong>Edinger-Westphal nucleus</strong> on both sides of the brainstem. Each Edinger-Westphal sends a signal out through the oculomotor nerve (cranial nerve III) to the ciliary ganglion just behind each eye, which orders the iris sphincter muscle to contract. Both pupils shrink. The bilateral wiring is why even a one-eyed light test makes both eyes respond.',
    pathway: [
      'Light enters one eye and stimulates retinal cells.',
      'Optic nerve (CN II) carries the signal to the midbrain pretectal nucleus.',
      'Pretectal nucleus signals BOTH Edinger-Westphal nuclei (left and right).',
      'Each EW nucleus fires its oculomotor nerve (CN III).',
      'Signal reaches the ciliary ganglion behind each eye.',
      'Iris sphincter muscle contracts. Both pupils constrict.',
    ],
    limitations: 'The reflex tests cranial nerves II and III and the midbrain wiring between them. It cannot tell you anything about cortical vision, eye movement coordination, or consciousness on its own. Drugs can also block the response without anything being wrong upstream.',
    whyMedical: 'Clinicians use it constantly. A blown pupil (one fixed and dilated) suggests pressure on cranial nerve III, often from rising intracranial pressure. Asymmetric responses help localize brainstem injury fast.',
    illustrationCaption: 'Front view: light in one eye, both pupils shrink',
  },

  // ==========================================================
  // 5. CORNEAL BLINK
  // ==========================================================
  {
    id: 'corneal',
    num: 'V',
    name: 'Corneal Blink',
    formal: 'Corneal (blink) reflex',
    tagline: 'A touch on one cornea closes both eyelids.',
    cardTag: 'Touch the cornea, even gently, and both eyelids slam shut at the same time. No deliberation.',
    type: 'Cranial protective',
    speed: '~40 ms',
    stats: [
      { value: '~40 ms', label: 'Loop time' },
      { value: 'CN V / VII', label: 'Nerves' },
      { value: 'Both lids', label: 'Response' },
    ],
    inputs: 'Anything that touches the cornea: an eyelash, a wisp of cotton, a particle of dust, an air puff, or a bug. The cornea is one of the most densely innervated tissues in the body.',
    outputs: 'Tight closure of both eyelids via contraction of the orbicularis oculi muscle around each eye. The other eye blinks too, even if only one was touched.',
    howItWorks: 'Sensory endings in the cornea connect to the trigeminal nerve (cranial nerve V), which carries the signal to the brainstem. Inside the brainstem, interneurons connect to the facial nerve nuclei in the <strong>pons</strong> on both sides. The facial nerve (cranial nerve VII) then orders the orbicularis oculi muscles around each eye to contract. Eyelids snap closed to shield the cornea.',
    pathway: [
      'Touch stimulates corneal sensory endings.',
      'Trigeminal nerve (CN V) carries the signal to trigeminal nuclei in the brainstem.',
      'Brainstem interneurons connect to BOTH facial nerve nuclei in the pons.',
      'Facial nerve (CN VII) fires from each side.',
      'Orbicularis oculi muscles contract around both eyes.',
      'Both eyelids close over the corneas.',
    ],
    limitations: 'A reflex this fast cannot discriminate well. It fires for harmless eyelashes the same as for sharp glass. It also fatigues if the same gentle stimulus repeats, and it weakens or disappears under deep sedation, certain neurological conditions, or with damage to CN V or VII.',
    whyMedical: 'Loss of the corneal reflex is a classic brainstem sign. Anesthesiologists test it to gauge depth of sedation. Neurologists use it to localize lesions in the pons or peripheral cranial nerves.',
    illustrationCaption: 'Front view: a touch on one eye, both eyes blink',
  },

  // ==========================================================
  // 6. INVERSE STRETCH (GOLGI TENDON REFLEX)
  // ==========================================================
  {
    id: 'golgi',
    num: 'VI',
    name: 'Inverse Stretch',
    formal: 'Golgi tendon reflex',
    tagline: 'A tension sensor in your tendon tells the cord to ease off.',
    cardTag: 'When a muscle pulls hard, a sensor in its tendon reports the tension, and the spinal cord eases the drive to that muscle.',
    type: 'Inhibitory feedback',
    speed: 'two synapses',
    stats: [
      { value: '2', label: 'Synapses' },
      { value: 'Inhibitory', label: 'Direction' },
      { value: 'GTO', label: 'Sensor' },
    ],
    inputs: 'A high-force contraction in a muscle, sensed by Golgi tendon organs (GTOs) sitting in the tendons where muscle attaches to bone. They detect tension, not stretch.',
    outputs: 'Reduced drive to the muscle that is under high tension. Textbooks often describe this as a safety switch that drops a too heavy weight, though current evidence points to a subtler job.',
    howItWorks: 'A GTO is a tiny stress meter wrapped around tendon fibers. As tension climbs, the GTO fires faster and sends a sensory signal up a <strong>Ib fiber</strong> to the spinal cord. Inside the cord, that signal does not go straight to the muscle. It goes to an <strong>inhibitory interneuron</strong>, which then suppresses the motor neuron driving the muscle. The result is a brake on force. Researchers now think this feedback mostly helps regulate force continuously, and during walking it can even flip from braking to boosting.',
    pathway: [
      'Muscle generates high tension during contraction.',
      'Golgi tendon organ (GTO) at the muscle-tendon junction detects the load.',
      'Sensory neuron (Ib fiber) carries the signal to the spinal cord.',
      'Signal hits an inhibitory interneuron, not a motor neuron directly.',
      'Inhibitory interneuron suppresses the motor neuron driving that muscle.',
      'Drive to the muscle eases, and force stays in check.',
    ],
    limitations: 'Descending signals from the brain can turn this feedback up or down, so its effect changes with the task. It cannot protect against an overload that arrives faster than the loop.',
    whyMedical: 'Clinically, abnormal inhibition patterns appear in spasticity and motor neuron disease, where the balance between excitatory and inhibitory inputs to motor neurons is disrupted.',
    illustrationCaption: 'Side view: a heavy weight, and the biceps eases',
  },

  // ==========================================================
  // 7. GAG
  // ==========================================================
  {
    id: 'gag',
    num: 'VII',
    name: 'Gag',
    formal: 'Pharyngeal (gag) reflex',
    tagline: 'A touch at the back of the throat makes it squeeze to push the object out.',
    cardTag: 'Touch the back of your throat with anything unexpected and the muscles slam shut to expel it.',
    type: 'Cranial protective',
    speed: 'brainstem loop',
    stats: [
      { value: 'Medulla', label: 'Relay' },
      { value: 'CN IX / X', label: 'Nerves' },
      { value: 'Pharynx', label: 'Target' },
    ],
    inputs: 'Touch or pressure on the soft palate, posterior tongue, tonsils, or back of the throat. Strong tastes and smells can also trigger it through related pathways.',
    outputs: 'A coordinated contraction of pharyngeal muscles. The throat constricts, the soft palate elevates, and you may cough or retch. The squeeze pushes the object back out.',
    howItWorks: 'Touch receptors in the back of the mouth and upper throat connect to the glossopharyngeal nerve (cranial nerve IX). That signal travels to the <strong>medulla</strong> in the brainstem, which houses the <strong>nucleus ambiguus</strong> and other centers controlling swallowing and breathing. The medulla then fires the vagus nerve (cranial nerve X), which orders the pharyngeal constrictor muscles to contract. The whole sequence runs as a stereotyped expulsion pattern.',
    pathway: [
      'Foreign object touches the posterior tongue, tonsil pillars, or pharynx.',
      'Sensory endings fire through the glossopharyngeal nerve (CN IX).',
      'Signal arrives at the medulla in the brainstem.',
      'Medullary centers coordinate a stereotyped expulsion motor pattern.',
      'Vagus nerve (CN X) carries motor signals to pharyngeal muscles.',
      'The pharynx constricts and the soft palate rises, pushing the object out.',
    ],
    limitations: 'It varies wildly between people. In one study of 140 healthy adults, about one in three had no gag reflex at all (Lancet, 1995). The reflex also habituates: experienced singers, sword-swallowers, and intubation specialists can suppress it through training.',
    whyMedical: 'Loss of the gag reflex in a previously normal person is a brainstem warning sign. On its own it predicts aspiration poorly, so clinicians weigh it alongside swallow and cough testing.',
    illustrationCaption: 'Side view, cut away: a touch at the back of the throat',
  },
];

// ============================================================
// RENDERING ENGINE
// ============================================================

const listEl = document.getElementById('reflex-list');
/* renderAll(): writes the jump list and one section per reflex (scene, button, key, and notes), then wires each button. */
function renderAll() {
  document.getElementById('rx-jump').innerHTML = REFLEXES.map(r =>
    `<li><a href="#rx-${r.id}">${RX_ICON[r.id] || ''}<span>${r.name}</span></a></li>`).join('');
  listEl.innerHTML = REFLEXES.map(r => { const k = RX_KID[r.id]; return `
  <section class="rx-section" id="rx-${r.id}" aria-labelledby="rx-${r.id}-name">
    <div class="rx-head">
      <p class="rx-num">Reflex ${r.num} of VII</p>
      <h3 class="info-name" id="rx-${r.id}-name">${r.name}</h3>
      <p class="info-formal">${r.formal}</p>
      <p class="info-tag">${K(r.tagline, k.tag)}</p>
    </div>
    <div class="rx-body">
      <figure class="illustration rx-illus">
        <figcaption class="illustration-tag">${r.illustrationCaption}</figcaption>
        <div class="rx-stage"></div>
        <div class="illustration-controls"><button class="trigger-btn" type="button" aria-describedby="rx-${r.id}-name">Trigger Reflex</button>
          <span class="sr-only" role="status" aria-live="polite"></span></div>
        <ul class="rx-legend"></ul>
      </figure>
      <div class="info-panel">
        <div class="info-stats">${r.stats.map(st => `<div class="stat"><div class="stat-value">${st.value}</div><div class="stat-label">${st.label}</div></div>`).join('')}</div>
        <div class="info-section"><h4 class="info-label">Inputs</h4><div class="info-content">${K(r.inputs, k.inputs)}</div></div>
        <div class="info-section"><h4 class="info-label">Outputs</h4><div class="info-content">${K(r.outputs, k.outputs)}</div></div>
        <div class="info-section"><h4 class="info-label">Step by Step</h4>
          <ol class="pathway-list t-a-block">${r.pathway.map(x => `<li>${x}</li>`).join('')}</ol>
          <ol class="pathway-list t-k-block">${k.steps.map(x => `<li>${x}</li>`).join('')}</ol></div>
      </div>
    </div>
    <div class="rx-more">
      <div class="info-section"><h4 class="info-label">How It Works</h4><div class="info-content">${K(r.howItWorks, k.how)}</div></div>
      <div class="info-section"><h4 class="info-label">Limitations</h4><div class="info-content">${K(r.limitations, k.limits)}</div></div>
      <div class="info-section"><h4 class="info-label">Why Doctors Care</h4><div class="info-content">${K(r.whyMedical, k.why)}</div></div>
    </div>
  </section>`; }).join('');
  listEl.querySelectorAll('.rx-section').forEach(sec => {
    const id = sec.id.slice(3), illus = sec.querySelector('.rx-illus');
    const scene = makeScene(id, sec.querySelector('.rx-stage'), sec.querySelector('.rx-legend'), illus);
    const btn = sec.querySelector('.trigger-btn'), status = sec.querySelector('[role="status"]');
    /* Plays this reflex's signal once; the button shows progress and a screen reader hears when it is done. */
    btn.addEventListener('click', () => {
      btn.classList.add('firing'); btn.disabled = true; btn.textContent = 'Firing...'; status.textContent = '';
      scene.play(() => {
        btn.classList.remove('firing'); btn.disabled = false; btn.textContent = 'Trigger Reflex';
        status.textContent = 'Signal finished. ' + (REFLEXES.find(r => r.id === id).outputs.replace(/<[^>]+>/g, ''));
      });
    });
  });
}
renderAll();
