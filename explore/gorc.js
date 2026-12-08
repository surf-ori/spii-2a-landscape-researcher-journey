/* GORC minimap: the nine essential elements of a research commons as a small honeycomb that lights up
   the elements a story step is about; a click opens it large, with each element's description.
   Layout and labels after Figure 1 of the GORC International Model v1.1 (RDA, 2024; CC BY 4.0), based on
   the GORC IG Typology (Jones et al., 2023; CC BY 4.0). Drawn by SPII, no icons copied.
     var g = SPIIGorc.mount(el, { relations: { id: "what this element means in this story (HTML)" } });
     g.light(["engagement", "services-tools"], "Why these light up (HTML)");
   Shared by the 2A landscape explainer and the 3A guidelines explainer. No dependencies. */
(function () {
  "use strict";
  var IM = "https://doi.org/10.15497/RDA00119", TYPO = "https://doi.org/10.15497/RDA00087";
  // q, r: position in the honeycomb (flat-top hexagons) as in the figure; kind: core, underpinning (blue) or social (white)
  var E = [
    { id: "interop-standards", label: ["Interoperability", "& Standards"], name: "Interoperability & Standards", kind: "core", x: 0, y: 0,
      quote: "Interoperability is the ability of data or tools from non-cooperating resources to integrate or work together with minimal effort and is arguably the most difficult part of implementing the FAIR principles. … A standard is a repeatable, harmonised, agreed and documented way of doing something." },
    { id: "governance", label: ["Governance", "Structures"], name: "Governance Structures", kind: "social", x: 0, y: -2,
      quote: "Governance is focused on defining the commons purpose and the development of the strategies, objectives, values, and policies that frame how that purpose will be pursued by management and internal personnel of the commons." },
    { id: "engagement", label: ["Engagement"], name: "Engagement", kind: "social", x: 1.5, y: -1,
      quote: "Engagement is one of the social/human elements that is needed to make the commons succeed, and it refers to the interaction between the commons and the commons’ broadly defined community of stakeholders." },
    { id: "sustainability", label: ["Sustainability"], name: "Sustainability", kind: "social", x: 3, y: 0,
      quote: "Sustainability includes models and agreements made on how to ensure the viability and operations of the commons." },
    { id: "services-tools", label: ["Services", "& Tools"], name: "Services & Tools", kind: "underpinning", x: 1.5, y: 1,
      quote: "Service … is any commons element that can be invoked by the user to perform some action on their behalf. … Tools enable researchers to perform one or more operations, typically on data, and often with data as the output." },
    { id: "research-objects", label: ["Research", "Objects"], name: "Research Objects", kind: "underpinning", x: 0, y: 2,
      quote: "Research Objects are the outputs of the research process, but can also be inputs to later processes." },
    { id: "ict", label: ["Compute,", "Storage,", "Network, AAI"], name: "Compute, Storage, Network, AAI (ICT Infrastructure)", kind: "underpinning", x: -1.5, y: 1,
      quote: "By “ICT infrastructure” we mean the hardware and base software components that a computer system requires to function and are necessary to conduct research." },
    { id: "human-capacity", label: ["Human", "Capacity"], name: "Human Capacity", kind: "social", x: -3, y: 0,
      quote: "The ability of the commons to create a human-friendly environment for all stakeholders and community members in all aspects, specifically for users, providers, and intermediaries, …" },
    { id: "rules", label: ["Rules of", "Participation", "and Access"], name: "Rules of Participation and Access", kind: "social", x: -1.5, y: -1,
      quote: "Rules of participation and access refer to the policies that define the rights, obligations, and accountability for commons’ stakeholders." }
  ];
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var S3 = Math.sqrt(3);
  function hex(cx, cy, s) {
    var p = []; for (var k = 0; k < 6; k++) { var a = Math.PI / 3 * k; p.push((cx + s * Math.cos(a)).toFixed(1) + "," + (cy + s * Math.sin(a)).toFixed(1)); }
    return p.join(" ");
  }
  // flat-top hexagons of size s: a unit of x is s, a unit of y is s * sqrt(3) / 2
  function honeycomb(s, big) {
    var out = '<svg viewBox="' + (-4.1 * s) + " " + (-2.65 * s * S3 / 2 - s * .15) + " " + (8.2 * s) + " " + (5.3 * s * S3 / 2 + s * .3) + '" class="gorc-svg' + (big ? " big" : "") + '" role="img" aria-label="GORC essential elements">';
    E.forEach(function (e) {
      var cx = e.x * s, cy = e.y * s * S3 / 2, fs = big ? s * .165 : s * .26;
      out += '<g class="gorc-tile" data-gorc="' + e.id + '" data-kind="' + e.kind + '"' + (big ? ' tabindex="0" role="button" aria-label="' + esc(e.name) + '"' : "") + '><polygon points="' + hex(cx, cy, s * .94) + '"/>';
      if (big) out += e.label.map(function (l, k) { return '<text x="' + cx + '" y="' + (cy + (k - (e.label.length - 1) / 2) * fs * 1.25 + fs * .35).toFixed(1) + '" text-anchor="middle" font-size="' + fs.toFixed(1) + '">' + esc(l) + "</text>"; }).join("");
      out += "<title>" + esc(e.name) + "</title></g>";
    });
    return out + "</svg>";
  }
  var CSS = ".gorc-mini{position:absolute;right:10px;bottom:10px;z-index:3;display:grid;justify-items:center;gap:2px;padding:6px 8px 4px;border:1px solid var(--border,#d9d4c3);border-radius:12px;background:color-mix(in srgb,var(--surface,#fff) 92%,transparent);cursor:pointer;font:600 10px/1.1 var(--font-sans,system-ui,sans-serif);color:var(--muted,#4d5850);box-shadow:0 2px 10px rgba(0,0,0,.08)}" +
    ".gorc-mini:hover,.gorc-mini:focus-visible{border-color:var(--gorc,#1d5aa6)}.gorc-mini .gorc-svg{width:118px;height:auto;display:block}" +
    ".gorc-tile polygon{stroke:var(--gorc,#1d5aa6);stroke-width:2;fill:var(--surface,#fff);transition:fill .4s,opacity .4s}" +
    ".gorc-tile[data-kind=underpinning] polygon{fill:color-mix(in srgb,var(--gorc,#1d5aa6) 22%,var(--surface,#fff))}.gorc-tile[data-kind=core] polygon{fill:color-mix(in srgb,var(--gorc-core,#262a6b) 30%,var(--surface,#fff))}" +
    ".gorc-svg.lit .gorc-tile{opacity:.35}.gorc-dlg .gorc-svg.lit .gorc-tile{opacity:.7}.gorc-dlg .gorc-svg.lit .gorc-tile.on{opacity:1}.gorc-svg.lit .gorc-tile.on{opacity:1}.gorc-svg .gorc-tile.on polygon{fill:var(--gorc-on,#e8702a);stroke:var(--gorc-on,#e8702a)}" +
    ".gorc-svg text{fill:var(--text,#161f18);font-weight:700;font-family:var(--font-sans,system-ui,sans-serif);pointer-events:none}.gorc-svg .gorc-tile.on text{fill:#fff}" +
    ".gorc-dlg{max-width:min(60rem,calc(100vw - 32px));width:100%;border:1px solid var(--border,#d9d4c3);border-radius:1rem;padding:0;background:var(--surface,#fff);color:var(--text,#161f18)}" +
    ".gorc-dlg::backdrop{background:rgba(0,0,0,.45)}.gorc-dlg .gorc-in{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:1.25rem;padding:1.25rem}" +
    "@media (max-width:760px){.gorc-dlg .gorc-in{grid-template-columns:1fr}}.gorc-dlg h2{margin:.1rem 0 .4rem;font-size:1.25rem}.gorc-dlg .gorc-svg.big{width:100%;height:auto}" +
    ".gorc-dlg .gorc-tile{cursor:pointer;outline:none}.gorc-dlg .gorc-tile:focus-visible polygon,.gorc-dlg .gorc-tile.sel polygon{stroke-width:5}" +
    ".gorc-dlg blockquote{margin:.5rem 0;padding:.5rem .75rem;border-left:3px solid var(--gorc,#1d5aa6);background:var(--bg,#f6f4ec);font-size:.9rem}" +
    ".gorc-dlg .gorc-src{font-size:.75rem;color:var(--muted,#4d5850)}.gorc-dlg .gorc-x{float:right;font:600 .875rem/1 var(--font-sans,sans-serif);padding:.5rem .8rem;border-radius:999px;border:1px solid var(--border,#d9d4c3);background:var(--bg,#f6f4ec);color:var(--text,#161f18);cursor:pointer}" +
    ".gorc-dlg .gorc-now{padding:.6rem .75rem;border-radius:.6rem;background:color-mix(in srgb,var(--gorc-on,#e8702a) 12%,var(--surface,#fff));font-size:.9rem}";
  function mount(host, opt) {
    opt = opt || {};
    if (!document.getElementById("gorc-css")) { var st = document.createElement("style"); st.id = "gorc-css"; st.textContent = CSS; document.head.appendChild(st); }
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "gorc-mini"; btn.setAttribute("aria-haspopup", "dialog");
    btn.innerHTML = honeycomb(20, false) + "<span>GORC</span>";
    host.appendChild(btn);
    var dlg = document.createElement("dialog"); dlg.className = "gorc-dlg"; document.body.appendChild(dlg);
    var lit = [], why = "", sel = null;
    function paint(root) { var svg = root.querySelector(".gorc-svg"); svg.classList.toggle("lit", lit.length > 0); root.querySelectorAll(".gorc-tile").forEach(function (t) { t.classList.toggle("on", lit.indexOf(t.dataset.gorc) >= 0); t.classList.toggle("sel", t.dataset.gorc === sel); }); }
    function detail() {
      var e = E.filter(function (x) { return x.id === sel; })[0];
      if (!e) return '<p>Click an element of the honeycomb.</p>';
      var rel = opt.relations && opt.relations[e.id];
      return "<h2>" + esc(e.name) + '</h2><p class="gorc-src">' + (e.kind === "core" ? "Central element" : e.kind === "underpinning" ? "Underpinning element (blue in GORC)" : "Social/human element (white in GORC)") + "</p><blockquote>" + esc(e.quote) + '</blockquote><p class="gorc-src">GORC International Model v1.1</p>' + (rel ? "<p><b>In this story:</b> " + rel + "</p>" : "");
    }
    function render() {
      dlg.innerHTML = '<div class="gorc-in"><div><button type="button" class="gorc-x" data-x>Close</button><h2>GORC: essential elements of a research commons</h2>' +
        (lit.length ? '<p class="gorc-now"><b>Now lit:</b> ' + lit.map(function (id) { return esc(E.filter(function (x) { return x.id === id; })[0].name); }).join(", ") + (why ? ". " + why : "") + "</p>" : "") +
        honeycomb(80, true) + '<p class="gorc-src">After Figure 1 of the <a href="' + IM + '">GORC International Model v1.1</a> (RDA, 2024) and the <a href="' + TYPO + '">GORC IG Typology</a> (2023), both CC BY 4.0. Redrawn by SPII.</p></div><div class="gorc-det">' + detail() + "</div></div>";
      paint(dlg);
    }
    btn.addEventListener("click", function () { sel = sel || lit[0] || "interop-standards"; render(); dlg.showModal(); });
    dlg.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-x]") || ev.target === dlg) { dlg.close(); return; }
      var t = ev.target.closest(".gorc-tile"); if (t) { sel = t.dataset.gorc; render(); }
    });
    dlg.addEventListener("keydown", function (ev) { var t = ev.target.closest && ev.target.closest(".gorc-tile"); if (t && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); sel = t.dataset.gorc; render(); var n = dlg.querySelector('.gorc-tile[data-gorc="' + sel + '"]'); if (n) n.focus(); } });
    function light(ids, reason) {
      lit = (ids || []).slice(); why = reason || ""; if (lit.length) sel = lit[0];
      paint(btn);
      btn.setAttribute("aria-label", "GORC essential elements" + (lit.length ? ", lit: " + lit.map(function (id) { return E.filter(function (x) { return x.id === id; })[0].name; }).join(", ") : "") + ". Open large.");
      if (dlg.open) render();
    }
    light([]);
    return { light: light, open: function () { btn.click(); }, elements: E };
  }
  window.SPIIGorc = { mount: mount, elements: E };
})();
