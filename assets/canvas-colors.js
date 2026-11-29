/* BrainsConnected light look for canvas drawings.
   What it is for: some exhibit drawings were first written for a dark theme. This wraps the canvas color
   setters so those colors come out right on the light site.
   Colors are read from assets/colors.css through bcColor. No hex values live in this file.
   Where it runs: in the head of each exhibit page, before any drawing code.
   Option: add data-keep-dark to the script tag to leave dark ink as it is. */
(function(){
  var KEEP_DARK = !!(document.currentScript && document.currentScript.hasAttribute("data-keep-dark"));
  function parse(c){ if (typeof c !== "string") return null; c = c.trim();
    var m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (m){ var h = m[1]; if (h.length === 3) h = h.split("").map(function(x){return x+x;}).join(""); return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16), 1]; }
    m = c.match(/^rgba?\(([^)]+)\)$/i); if (m){ var p = m[1].split(",").map(function(x){return parseFloat(x);}); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    return null; }
  function near(c, r, g, b, tol){ return Math.abs(c[0]-r) <= tol && Math.abs(c[1]-g) <= tol && Math.abs(c[2]-b) <= tol; }
  function channels(name){
    var hex = bcColor(name).replace("#", "");
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
  }
  var gold = null;
  function map(v){ var c = parse(v); if (!c) return v;
    var lum = (0.2126*c[0] + 0.7152*c[1] + 0.0722*c[2]) / 255;
    var grey = Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) < 16;
    if (!KEEP_DARK && grey && lum < 0.25 && c[3] > 0.5) return lum < 0.2 ? bcColor("--color-white") : bcColor("--color-page-tan");
    if (lum > 0.8) return bcColor("--color-ink", c[3]);
    if (!gold) gold = channels("--color-logo-gold");
    if (near(c, gold[0], gold[1], gold[2], 14)) return bcColor("--color-gold-trace", c[3]);
    return v; }
  var P = CanvasRenderingContext2D.prototype;
  ["fillStyle", "strokeStyle", "shadowColor"].forEach(function(k){
    var d = Object.getOwnPropertyDescriptor(P, k); if (!d) return;
    Object.defineProperty(P, k, { configurable: true, get: function(){ return d.get.call(this); }, set: function(v){ d.set.call(this, typeof v === "string" ? map(v) : v); } });
  });
  var G = window.CanvasGradient && CanvasGradient.prototype;
  if (G){ var add = G.addColorStop; G.addColorStop = function(o, c){ return add.call(this, o, map(c)); }; }
})();
