/* GORC minimap: the essential elements of a research commons as a small honeycomb that lights up
   the elements a story step is about; a click opens it large, with each element's description.
   The elements, icons and honeycomb come from the SPII design system (SPII.gorc, SPII.gorcHoneycomb), so
   spii-nav.js must be loaded first: after the GORC IG Typology figure (2023) and the GORC International
   Model v1.1 (RDA, 2024), icons from the DURF GORC profile; all CC BY 4.0.
     var g = SPIIGorc.mount(el, { relations: { id: "what this element means in this story (HTML)" } });
     g.light(["engagement", "services-tools"], "Why these light up (HTML)");
   Shared by the 2A landscape explainer and the 3A guidelines explainer. No dependencies. */
(function () {
  "use strict";
  var IM = "https://doi.org/10.15497/RDA00119", TYPO = "https://doi.org/10.15497/RDA00087", ICONS = "https://durf-project.github.io/gorc-profile/";
  // The ten essential elements come from the SPII design system (SPII.gorc). Pages may still use the two
  // combined ids of the GORC figure: "interop-standards" (Interoperability and Standards) and "services-tools".
  var ALIAS = { "interop-standards": ["interoperability", "standards"], "services-tools": ["services"] };
  var expand = function (ids) { return (ids || []).reduce(function (a, id) { return a.concat(ALIAS[id] || [id]); }, []); };
  var els = function () { return (window.SPII && SPII.gorc) || []; };
  var byId = function (id) { return els().filter(function (e) { return e.id === id; })[0]; };
  var GROUP = { social: "Social/human element (white in GORC)", underpinning: "Underpinning element (blue in GORC)", core: "Central element (dark blue in GORC)" };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function honeycomb(big, lit, half) { return window.SPII && SPII.gorcHoneycomb ? SPII.gorcHoneycomb({ lit: lit, half: half || [], labels: big, icons: true, focusable: big, credit: false }) : ""; }
  var CSS = ".gorc-mini{position:absolute;right:10px;bottom:10px;z-index:3;display:grid;justify-items:center;gap:2px;padding:6px 8px 4px;border:1px solid var(--border,#d9d4c3);border-radius:12px;background:color-mix(in srgb,var(--surface,#fff) 92%,transparent);cursor:pointer;font:600 10px/1.1 var(--font-sans,system-ui,sans-serif);color:var(--muted,#4d5850);box-shadow:0 2px 10px rgba(0,0,0,.08)}" +
    ".gorc-mini:hover,.gorc-mini:focus-visible{border-color:var(--spii-gorc-navy,#2a2462)}.gorc-mini .spii-gorc{width:130px;height:auto;display:block}" +
    ".gorc-tile polygon{stroke:var(--gorc,#1d5aa6);stroke-width:2;fill:var(--surface,#fff);transition:fill .4s,opacity .4s}" +
    ".gorc-tile[data-kind=underpinning] polygon{fill:color-mix(in srgb,var(--gorc,#1d5aa6) 22%,var(--surface,#fff))}.gorc-tile[data-kind=core] polygon{fill:color-mix(in srgb,var(--gorc-core,#262a6b) 30%,var(--surface,#fff))}" +
    ".gorc-svg.lit .gorc-tile{opacity:.35}.gorc-dlg .gorc-svg.lit .gorc-tile{opacity:.7}.gorc-dlg .gorc-svg.lit .gorc-tile.on{opacity:1}.gorc-svg.lit .gorc-tile.on{opacity:1}.gorc-svg .gorc-tile.on polygon{fill:var(--gorc-on,#e8702a);stroke:var(--gorc-on,#e8702a)}" +
    ".gorc-svg text{fill:var(--text,#161f18);font-weight:700;font-family:var(--font-sans,system-ui,sans-serif);pointer-events:none}.gorc-svg .gorc-tile.on text{fill:#fff}" +
    ".gorc-dlg{max-width:min(60rem,calc(100vw - 32px));width:100%;border:1px solid var(--border,#d9d4c3);border-radius:1rem;padding:0;background:var(--surface,#fff);color:var(--text,#161f18)}" +
    ".gorc-dlg::backdrop{background:rgba(0,0,0,.45)}.gorc-dlg .gorc-in{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:1.25rem;padding:1.25rem}" +
    "@media (max-width:760px){.gorc-dlg .gorc-in{grid-template-columns:1fr}}.gorc-dlg h2{margin:.1rem 0 .4rem;font-size:1.25rem}" +
    ".gorc-dlg .spii-gorc-cell{outline:none}.gorc-dlg .spii-gorc-cell.sel polygon{stroke:var(--text,#161f18);stroke-width:6}.gorc-dlg .gorc-head{display:flex;gap:.6rem;align-items:center}" +
    ".gorc-dlg blockquote{margin:.5rem 0;padding:.5rem .75rem;border-left:3px solid var(--spii-gorc-blue,#1b74b9);background:var(--bg,#f6f4ec);font-size:.9rem}" +
    ".gorc-dlg .gorc-src{font-size:.75rem;color:var(--muted,#4d5850)}.gorc-dlg .gorc-x{float:right;font:600 .875rem/1 var(--font-sans,sans-serif);padding:.5rem .8rem;border-radius:999px;border:1px solid var(--border,#d9d4c3);background:var(--bg,#f6f4ec);color:var(--text,#161f18);cursor:pointer}" +
    ".gorc-dlg .gorc-now{padding:.6rem .75rem;border-radius:.6rem;background:color-mix(in srgb,var(--spii-gorc-lit,#e8702a) 14%,var(--surface,#fff));font-size:.9rem}";
  function mount(host, opt) {
    opt = opt || {};
    if (!document.getElementById("gorc-css")) { var st = document.createElement("style"); st.id = "gorc-css"; st.textContent = CSS; document.head.appendChild(st); }
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "gorc-mini"; btn.setAttribute("aria-haspopup", "dialog");
    btn.innerHTML = honeycomb(false, []) + "<span>GORC</span>";
    host.appendChild(btn);
    var dlg = document.createElement("dialog"); dlg.className = "gorc-dlg"; document.body.appendChild(dlg);
    var lit = [], why = "", sel = null, rel = {};
    // opt.home: the deliverable of the page ("2a", "3a"); when nothing is lit, its primary GORC elements show lit and its secondary ones light
    var home = opt.home && window.SPII && SPII.deliverableGorc ? SPII.deliverableGorc(opt.home) : null;
    if (home && !home.primary.length) home = null;
    var homeLabel = opt.home ? String(opt.home).toUpperCase() : "";
    function shown() { return lit.length || !home ? { lit: lit, half: [] } : { lit: home.primary, half: home.secondary }; }
    Object.keys(opt.relations || {}).forEach(function (k) { expand([k]).forEach(function (id) { rel[id] = opt.relations[k]; }); });
    function detail() {
      var e = byId(sel);
      if (!e) return "<p>Click an element of the honeycomb.</p>";
      var icon = window.SPII && SPII.gorcIcon ? SPII.gorcIcon(e.id, 32) : "";
      return '<div class="gorc-head">' + icon + "<h2>" + esc(e.title) + '</h2></div><p class="gorc-src">' + (GROUP[e.group] || "") + "</p><blockquote>" + esc(e.quote) + '</blockquote><p class="gorc-src">GORC International Model v1.1</p>' + (rel[e.id] ? "<p><b>In this story:</b> " + rel[e.id] + "</p>" : "");
    }
    function render() {
      dlg.innerHTML = '<div class="gorc-in"><div><button type="button" class="gorc-x" data-x>Close</button><h2>GORC: essential elements of a research commons</h2>' +
        (lit.length ? '<p class="gorc-now"><b>Now lit:</b> ' + lit.map(function (id) { return esc(byId(id) ? byId(id).title : id); }).join(", ") + (why ? ". " + why : "") + "</p>" : home ? '<p class="gorc-now"><b>SPII ' + esc(homeLabel) + " is about:</b> " + home.primary.map(function (id) { return esc(byId(id) ? byId(id).title : id); }).join(", ") + (home.secondary.length ? "; also " + home.secondary.map(function (id) { return esc(byId(id) ? byId(id).title : id); }).join(", ") : "") + ". " + esc(home.note || "") + "</p>" : "") +
        honeycomb(true, shown().lit, shown().half) + '<p class="gorc-src">After the essential elements figure of the <a href="' + TYPO + '">GORC IG Typology</a> (2023), as used in the <a href="' + IM + '">GORC International Model v1.1</a> (RDA, 2024); icons from the <a href="' + ICONS + '">DURF GORC profile</a>. All CC BY 4.0. From the SPII design system.</p></div><div class="gorc-det">' + detail() + "</div></div>";
      var c = dlg.querySelector('.spii-gorc-cell[data-gorc="' + sel + '"]'); if (c) c.classList.add("sel");
    }
    btn.addEventListener("click", function () { sel = sel || lit[0] || (home && home.primary[0]) || "interoperability"; render(); dlg.showModal(); });
    dlg.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-x]") || ev.target === dlg) { dlg.close(); return; }
      var t = ev.target.closest(".spii-gorc-cell"); if (t) { sel = t.getAttribute("data-gorc"); render(); }
    });
    dlg.addEventListener("keydown", function (ev) { var t = ev.target.closest && ev.target.closest(".spii-gorc-cell"); if (t && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); sel = t.getAttribute("data-gorc"); render(); var n = dlg.querySelector('.spii-gorc-cell[data-gorc="' + sel + '"]'); if (n) n.focus(); } });
    function light(ids, reason) {
      lit = expand(ids); why = reason || ""; if (lit.length) sel = lit[0];
      var sh = shown();
      btn.innerHTML = honeycomb(false, sh.lit, sh.half) + "<span>GORC</span>";
      btn.setAttribute("aria-label", "GORC essential elements" + (sh.lit.length ? ", lit: " + sh.lit.map(function (id) { return byId(id) ? byId(id).title : id; }).join(", ") : "") + ". Open large.");
      if (dlg.open) render();
    }
    light([]);
    return { light: light, open: function () { btn.click(); }, elements: els };
  }
  window.SPIIGorc = { mount: mount, elements: els, expand: expand };
})();
