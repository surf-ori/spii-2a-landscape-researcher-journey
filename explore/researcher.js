/* The researcher who walks the journey: a small figure on the wheel with a speech bubble.
     var r = SPIIResearcher.create(svgGroup, { cx: 0, cy: 0, r: 420 });
     r.walk(0.25, "I need a plan.");      // walk round the wheel to a position (0..1, 0 = top, clockwise)
     r.goTo(x, y, "Over to storage.");   // walk straight to a point (for tools off the wheel)
     r.route([[x1, y1], [x2, y2]], "…");  // walk through several points
     r.through([f1, f2], "…");           // walk round the wheel through several positions
     r.hide(); r.show();
   Shared by the 2A landscape explainer and the 3A guidelines explainer. Colours: --researcher (figure),
   --surface and --text (bubble). With prefers-reduced-motion it jumps instead of walking. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function create(parent, o) {
    o = Object.assign({ cx: 0, cy: 0, r: 420, size: 1 }, o || {});
    var g = document.createElementNS(NS, "g");
    g.setAttribute("class", "researcher");
    g.innerHTML =
      '<g class="rs-bubble"><rect rx="14" ry="14"/><path class="rs-tail"/><text text-anchor="middle"></text></g>' +
      '<g class="rs-body" transform="scale(' + o.size + ')">' +
      '<circle class="rs-halo" r="30"/>' +
      '<circle class="rs-head" cx="0" cy="-15" r="7.5"/>' +
      '<path class="rs-torso" d="M-9,8 C-9,-3 9,-3 9,8 L9,10 L-9,10 Z"/>' +
      '<path class="rs-leg l" d="M-4,9 L-6,22"/><path class="rs-leg r" d="M4,9 L6,22"/>' +
      '<rect class="rs-laptop" x="3" y="-1" width="12" height="8" rx="1.5"/>' +
      "</g><title>The researcher</title>";
    parent.appendChild(g);
    var st = document.getElementById("rs-css");
    if (!st) {
      st = document.createElement("style"); st.id = "rs-css";
      st.textContent = ".researcher{transition:opacity .4s;pointer-events:none}.researcher.hidden{opacity:0}" +
        ".rs-halo{fill:var(--surface,#fff);stroke:var(--researcher,#e8702a);stroke-width:3}" +
        ".rs-head,.rs-torso{fill:var(--researcher,#e8702a)}.rs-leg{stroke:var(--researcher,#e8702a);stroke-width:4;stroke-linecap:round}" +
        ".rs-laptop{fill:var(--surface,#fff);stroke:var(--text,#161f18);stroke-width:1.5}" +
        ".researcher.walking .rs-leg.l{animation:rs-step .36s ease-in-out infinite alternate}.researcher.walking .rs-leg.r{animation:rs-step .36s ease-in-out infinite alternate-reverse}" +
        "@keyframes rs-step{from{transform:rotate(-14deg)}to{transform:rotate(14deg)}}.rs-leg{transform-box:fill-box;transform-origin:top center}" +
        ".rs-bubble rect{fill:var(--surface,#fff);stroke:var(--researcher,#e8702a);stroke-width:2.5}.rs-bubble .rs-tail{fill:var(--surface,#fff);stroke:var(--researcher,#e8702a);stroke-width:2.5;stroke-linejoin:round}" +
        ".rs-bubble text{font:700 17px var(--font-sans,system-ui,sans-serif);fill:var(--text,#161f18)}.rs-bubble{transition:opacity .3s}.rs-bubble.empty{opacity:0}" +
        "@media (prefers-reduced-motion:reduce){.researcher.walking .rs-leg{animation:none}}";
      document.head.appendChild(st);
    }
    var pos = [o.cx, o.cy - o.r], ang = 0, anim = null;
    var place = function (p) { pos = p; g.setAttribute("transform", "translate(" + p[0].toFixed(1) + " " + p[1].toFixed(1) + ")"); };
    var at = function (frac) { var a = frac * 2 * Math.PI - Math.PI / 2; return [o.cx + o.r * Math.cos(a), o.cy + o.r * Math.sin(a)]; };
    function bubble(text) {
      var b = g.querySelector(".rs-bubble"), t = b.querySelector("text");
      if (!text) { b.classList.add("empty"); return; }
      b.classList.remove("empty");
      // wrap at about 26 characters a line
      var words = String(text).split(" "), lines = [""];
      words.forEach(function (w) { if ((lines[lines.length - 1] + " " + w).trim().length > 26) lines.push(w); else lines[lines.length - 1] = (lines[lines.length - 1] + " " + w).trim(); });
      var w = Math.max.apply(0, lines.map(function (l) { return l.length; })) * 9 + 28, h = lines.length * 21 + 16;
      // bubble above the figure, or below when the figure is in the top part of the wheel
      var below = pos[1] < o.cy - o.r * .55, y0 = below ? 40 : -40 - h;
      b.querySelector("rect").setAttribute("x", -w / 2); b.querySelector("rect").setAttribute("y", y0);
      b.querySelector("rect").setAttribute("width", w); b.querySelector("rect").setAttribute("height", h);
      b.querySelector(".rs-tail").setAttribute("d", below ? "M-9," + (y0 + 1) + " L0," + (y0 - 11) + " L9," + (y0 + 1) : "M-9," + (y0 + h - 1) + " L0," + (y0 + h + 11) + " L9," + (y0 + h - 1));
      t.innerHTML = lines.map(function (l, k) { return '<tspan x="0" y="' + (y0 + 26 + k * 21) + '">' + esc(l) + "</tspan>"; }).join("");
    }
    function run(path, dur, text) {
      if (anim) cancelAnimationFrame(anim);
      bubble("");
      if (reduce || dur < 30) { place(path(1)); bubble(text); return; }
      g.classList.add("walking");
      var t0 = performance.now();
      (function frame(now) {
        var t = Math.min(1, (now - t0) / dur), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        place(path(e));
        if (t < 1) anim = requestAnimationFrame(frame); else { g.classList.remove("walking"); bubble(text); }
      })(t0);
    }
    function walk(frac, text) {
      var d = ((frac - ang) % 1 + 1) % 1; if (d > .55) d -= 1;   // forward round the wheel, unless going back is much shorter
      var a0 = ang; ang = ((frac % 1) + 1) % 1;
      run(function (e) { return at(a0 + d * e); }, 350 + Math.abs(d) * 3200, text);
    }
    // walk forward round the wheel through several positions in one go
    function through(fracs, text) {
      var a0 = ang, legs = [], tot = 0, prev = ang;
      fracs.forEach(function (f) { var d = ((f - prev) % 1 + 1) % 1; legs.push(d); tot += d; prev = f; });
      ang = ((fracs[fracs.length - 1] % 1) + 1) % 1;
      run(function (e) { return at(a0 + tot * e); }, 350 + tot * 3200, text);
    }
    // walk straight lines through several points in one go
    function route(points, text) {
      var pts = [pos.slice()].concat(points), lens = [], tot = 0;
      for (var k = 1; k < pts.length; k++) { var l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); lens.push(l); tot += l; }
      run(function (e) {
        var d = e * tot, k = 0; while (k < lens.length - 1 && d > lens[k]) { d -= lens[k]; k++; }
        var f = lens[k] ? Math.min(1, d / lens[k]) : 1;
        return [pts[k][0] + (pts[k + 1][0] - pts[k][0]) * f, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * f];
      }, 300 + tot * 1.6, text);
    }
    function goTo(x, y, text) {
      var p0 = pos.slice(), dist = Math.hypot(x - p0[0], y - p0[1]);
      run(function (e) { return [p0[0] + (x - p0[0]) * e, p0[1] + (y - p0[1]) * e]; }, 300 + dist * 2.2, text);
    }
    place(at(0)); bubble("");
    return { walk: walk, through: through, route: route, goTo: goTo, say: bubble, hide: function () { g.classList.add("hidden"); }, show: function () { g.classList.remove("hidden"); }, el: g, position: function () { return pos.slice(); } };
  }
  window.SPIIResearcher = { create: create };
})();
