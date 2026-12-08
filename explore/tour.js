/* SPII explainer tour: a camera over one SVG canvas, step by step (progressive disclosure).
   Shared by the 2A landscape explainer and the 3A guidelines explainer.
     var t = SPIITour.create({ svg, panel, steps, home: [x, y, w, h], onStep: function (step, i) {} });
     t.start(); t.go(i); t.next(); t.prev(); t.stop();
   A step: { title, text (HTML), say (speaker notes), cam: [x, y, w, h] }.
   Keys while the tour runs: → space PageDown next, ← PageUp back, Home first, End last, N notes, Esc stop.
   The camera animates the SVG viewBox; with prefers-reduced-motion it jumps. No dependencies. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function create(o) {
    var svg = o.svg, steps = o.steps, panel = o.panel, cur = -1, running = false, notes = false, anim = null;
    var vb = o.home.slice();
    function setVB(r) { vb = r; svg.setAttribute("viewBox", r.map(function (x) { return x.toFixed(1); }).join(" ")); }
    function fly(to) {
      if (anim) cancelAnimationFrame(anim);
      if (reduce) { setVB(to); return; }
      var from = vb.slice(), t0 = performance.now(), dur = 900;
      var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
      (function frame(now) {
        var t = Math.min(1, (now - t0) / dur), e = ease(t);
        setVB(from.map(function (a, k) { return a + (to[k] - a) * e; }));
        if (t < 1) anim = requestAnimationFrame(frame);
      })(t0);
    }
    function render() {
      var st = steps[cur];
      panel.innerHTML =
        '<div class="t-head"><span class="t-count">' + (cur + 1) + " / " + steps.length + "</span>" +
        '<button type="button" class="t-x" data-act="stop" aria-label="Stop the tour">Explore freely</button></div>' +
        '<h2 class="t-title">' + st.title + "</h2>" +
        '<div class="t-text">' + st.text + "</div>" +
        (st.say ? '<div class="t-notes"' + (notes ? "" : " hidden") + '><b>Speaker notes</b> ' + st.say + "</div>" : "") +
        '<div class="t-nav"><button type="button" data-act="prev"' + (cur === 0 ? " disabled" : "") + '>← Back</button>' +
        '<span class="t-dots" aria-hidden="true">' + steps.map(function (_, k) { return '<i class="' + (k === cur ? "on" : k < cur ? "past" : "") + '"></i>'; }).join("") + "</span>" +
        '<button type="button" class="t-next" data-act="next">' + (cur === steps.length - 1 ? "Explore freely" : "Next →") + "</button></div>";
      panel.hidden = false;
    }
    function go(i) {
      cur = Math.max(0, Math.min(steps.length - 1, i));
      running = true; document.documentElement.classList.add("touring");
      var st = steps[cur];
      if (o.onStep) o.onStep(st, cur);
      fly(st.cam || o.home);
      render();
      var live = document.getElementById("t-live"); if (live) live.textContent = "Step " + (cur + 1) + ": " + st.title.replace(/<[^>]+>/g, "");
    }
    function stop() {
      running = false; document.documentElement.classList.remove("touring");
      if (o.onStop) o.onStop(); fly(o.home); panel.hidden = true;
    }
    panel.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return;
      var a = b.getAttribute("data-act");
      if (a === "next") { if (cur === steps.length - 1) stop(); else go(cur + 1); }
      else if (a === "prev") go(cur - 1);
      else if (a === "stop") stop();
    });
    document.addEventListener("keydown", function (e) {
      if (!running || e.altKey || e.ctrlKey || e.metaKey) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || "")) return;
      var k = e.key;
      if (k === "ArrowRight" || k === " " || k === "PageDown") { e.preventDefault(); if (cur < steps.length - 1) go(cur + 1); }
      else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); go(cur - 1); }
      else if (k === "Home") { e.preventDefault(); go(0); }
      else if (k === "End") { e.preventDefault(); go(steps.length - 1); }
      else if (k === "Escape") stop();
      else if (k === "n" || k === "N") { notes = !notes; render(); }
    });
    setVB(o.home);
    return { start: function () { go(0); }, go: go, next: function () { go(cur + 1); }, prev: function () { go(cur - 1); }, stop: stop,
      fly: fly, current: function () { return cur; }, running: function () { return running; } };
  }
  window.SPIITour = { create: create };
})();
