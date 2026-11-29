/* Read a named color from assets/colors.css.
   Drawings call bcColor("--color-ink") and get the hex value at run time,
   so the hex itself stays in the one variables file. */
(function () {
  "use strict";
  var cache = Object.create(null);

  window.bcColor = function (name, alpha) {
    var key = name + (alpha == null ? "" : "/" + alpha);
    if (cache[key]) return cache[key];
    var hex = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    if (!hex) return name;
    var out = hex;
    if (alpha != null && Number(alpha) !== 1) {
      var h = hex.replace("#", "");
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var r = parseInt(h.slice(0, 2), 16);
      var g = parseInt(h.slice(2, 4), 16);
      var b = parseInt(h.slice(4, 6), 16);
      out = "rgba(" + r + "," + g + "," + b + "," + alpha + ")";
    }
    cache[key] = out;
    return out;
  };
})();
