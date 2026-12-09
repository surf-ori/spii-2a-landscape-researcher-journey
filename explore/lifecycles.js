/* SPII 2A: lifecycles and vocabularies on the research landscape wheel.
   Lifecycles are the axes: MaLDReTH (the default main circle), the Scholarly Communication Lifecycle (Bosman&Kramer),
   the research software lifecycle and the research phases. Each has its own base colour. Every lifecycle maps onto the
   MaLDReTH stages; two other lifecycles are related through the stages they share.
   Vocabularies are subclasses under the lifecycles: PRISM tool categories, the survey activities and the tool functions
   of Bosman & Kramer, the SPII research activities, the EOSC service classes and the open science practices. Each has an
   icon; the wheel can show per segment how many items of a vocabulary fall in it.
     var LC = SPIILifecycles.create({ model, doc, practices })
     LC.lifecycles, LC.vocabs, LC.segmentsOf(item, lcId), LC.badges(lcId, vocabIds), LC.compose(mainId), LC.shellIds(mainId)
     LC.alluvial(svg, vocabId, columnIds), LC.rows(vocabId) */
(function () {
  "use strict";
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var val = function (x) { return x && typeof x === "object" ? x["@value"] : x; };
  var arr = function (x) { return Array.isArray(x) ? x : x ? [x] : []; };
  var short = function (u) { return String(u).split("#").pop(); };

  // base colours (CSS custom properties, defined by the page for light and dark)
  var LIFECYCLES = [
    { id: "maldreth", cw: "maldreth", label: "MaLDReTH stages", colour: "var(--lc-maldreth)" },
    { id: "kb", cw: "kramer-bosman-workflow", label: "Scholarly Communication Lifecycle (Bosman&Kramer)", short: "Scholarly Communication", colour: "var(--lc-kb)" },
    { id: "rsq", cw: "research-software-lifecycle", label: "Research software lifecycle", short: "Software", colour: "var(--lc-rsq)" },
    { id: "phases", cw: "research-phases", label: "Research phases", short: "Research phases", colour: "var(--lc-phases)", style: "chevron" }
  ];
  // icons on a 24 x 24 grid, stroke in currentColor
  var VOCABS = [
    { id: "open-science-practices", label: "Open science practices (Bosman et al., 2026)", short: "Open science practices",
      icon: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.6-1.7"/><circle cx="12" cy="16" r="1.4"/>' },
    { id: "prism", label: "PRISM tool categories (MaLDReTH II)", short: "PRISM tool categories",
      icon: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>' },
    { id: "kramer-bosman-tool-functions", label: "Tool functions (Bosman&Kramer, database of 400+ tools)", short: "Tool functions",
      icon: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>' },
    { id: "kramer-bosman-workflow", label: "Survey activities (Bosman&Kramer, 2015-2016)", short: "Survey activities",
      icon: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 12.5l2 2 4-4.5"/>' },
    { id: "spii-activities", label: "SPII research activities", short: "SPII activities",
      icon: '<path d="M12 2.5l8.2 4.75v9.5L12 21.5l-8.2-4.75v-9.5z"/><path d="M12 8v8M8.5 10l7 4M15.5 10l-7 4"/>' },
    { id: "eosc-service-classification", label: "EOSC service classes", short: "EOSC service classes",
      icon: '<path d="M7 18a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.4 1.6A3.8 3.8 0 0 1 17.5 18z"/><path d="M9 14h6"/>' }
  ];

  // the icons come from the SPII design system when it is loaded (SPII.vocabulary), else from the copies above
  var DS_SLUG = { "open-science-practices": "open-science-practices", "prism": "prism", "kramer-bosman-tool-functions": "tool-functions", "kramer-bosman-workflow": "survey-activities", "spii-activities": "spii-activities", "eosc-service-classification": "eosc-service-classes" };
  VOCABS.forEach(function (v) { var d = window.SPII && SPII.vocabulary ? SPII.vocabulary(DS_SLUG[v.id]) : null; if (d && d.svg) v.icon = d.svg; });
  function create(cfg) {
    var M = cfg.model, DOC = cfg.doc, OSP = cfg.practices, g = DOC ? DOC["@graph"] : [], byUri = {};
    g.forEach(function (n) { byUri[n["@id"]] = n; });
    var KB = M.base + "/kramer-bosman-workflow#";

    // ---- the lifecycles, each item with the MaLDReTH stages it covers
    var lcs = LIFECYCLES.map(function (l) {
      var items;
      if (l.id === "maldreth") items = M.slices.map(function (s) { return { id: s.id, label: s.label, notation: s.notation, kind: s.kind, stages: [s.id] }; });
      else if (l.id === "phases") items = M.phases.map(function (p, k) { return { id: p.id, label: p.label, notation: String(k + 1), stages: p.items.slice() }; });
      else items = M.crosswalks[l.cw].items.map(function (it, k) { return { id: it.id, label: it.label, notation: String(k + 1), stages: it.strong.slice(), weak: it.weak.slice(), shell: it.shell, quality: it.quality, why: it.why, def: it.def, examples: it.examples }; });
      return Object.assign({}, l, { items: items });
    });
    var LC = {}; lcs.forEach(function (l) { LC[l.id] = l; });

    // ---- the vocabularies, each item with its stages (and, where the source says so, its phase in the Scholarly Communication Lifecycle)
    var vocabs = VOCABS.map(function (v) {
      var items = {}, order = [];
      M.slices.forEach(function (s) {
        s.classes.filter(function (c) { return c.vocab === v.id; }).forEach(function (c) {
          c.items.forEach(function (it) { if (!it) return; if (!items[it.id]) { items[it.id] = { id: it.id, uri: it.uri || "", label: it.label, stages: [] }; order.push(it.id); } if (items[it.id].stages.indexOf(s.id) < 0) items[it.id].stages.push(s.id); });
        });
      });
      // the vocabularies with a scheme of their own: read every item from the document, also those without a stage (such as open education)
      var sid = M.base + "/" + v.id, stageIds = M.slices.map(function (s) { return s.id; });
      if (v.id !== "prism" && DOC && byUri[sid]) {
        items = {}; order = [];
        g.filter(function (n) { return (n["skos:inScheme"] || {})["@id"] === sid && (v.id === "spii-activities" || v.id === "eosc-service-classification" || n["spii:role"] === "practice" || n["spii:role"] === "tool-class"); }).forEach(function (n) {
          var id = short(n["@id"]); items[id] = { id: id, uri: n["@id"], label: val(n["skos:prefLabel"]), stages: arr(n["skos:broadMatch"]).map(function (x) { return short(x["@id"]); }).filter(function (x) { return stageIds.indexOf(x) >= 0; }) }; order.push(id);
        });
      }
      var list = order.map(function (id) { return items[id]; });
      list.forEach(function (it) {
        var n = byUri[it.uri] || byUri[M.base + "/" + v.id + "#" + it.id] || byUri[M.base + "#" + it.id];
        if (n) {
          it.notation = val(n["skos:notation"]) || "";
          it.audience = arr(n["dct:audience"]).map(function (x) { return short(x["@id"]); }); it.oriT = n["spii:oriTraceability"] || ""; it.oriNote = val(n["spii:oriNote"]) || "";
          // native phase in the Scholarly Communication Lifecycle
          var kb = [];
          if (v.id === "kramer-bosman-workflow" && n["skos:broader"]) kb = [short(n["skos:broader"]["@id"])];
          if (v.id === "kramer-bosman-tool-functions") kb = arr(n["skos:relatedMatch"]).filter(function (x) { return x["@id"].indexOf(KB) === 0; }).map(function (x) { return short(x["@id"]); });
          if (v.id === "open-science-practices" && n["skos:broader"]) { var grp = byUri[n["skos:broader"]["@id"]]; if (grp && grp["skos:exactMatch"]) kb = [short(grp["skos:exactMatch"]["@id"])]; it.group = grp ? val(grp["skos:prefLabel"]) : ""; it.ori = n["spii:observableInORI"] === true || n["spii:observableInORI"] === "true"; }
          if (kb.length) it.kb = kb;
        }
      });
      if (v.id === "open-science-practices") list.sort(function (a, b) { return (a.notation || "") < (b.notation || "") ? -1 : 1; });
      return Object.assign({}, v, { items: list });
    });
    var VC = {}; vocabs.forEach(function (v) { VC[v.id] = v; });

    // the segments of lifecycle lcId an item falls in: its own phase where the source gives one, else through the stages
    function segmentsOf(item, lcId) {
      if (lcId === "kb" && item.kb) return item.kb.filter(function (x) { return LC.kb.items.some(function (k) { return k.id === x; }); });
      var st = item.stages || [];
      return LC[lcId].items.filter(function (s) { return s.stages.some(function (x) { return st.indexOf(x) >= 0; }); }).map(function (s) { return s.id; });
    }
    function badges(lcId, vocabIds) {
      var out = {};
      vocabIds.forEach(function (vid) {
        var v = VC[vid]; if (!v) return;
        LC[lcId].items.forEach(function (seg) {
          var n = v.items.filter(function (it) { return segmentsOf(it, lcId).indexOf(seg.id) >= 0; }).length;
          if (n) (out[seg.id] = out[seg.id] || []).push({ id: vid, svg: v.icon, viewBox: "0 0 24 24", count: n, label: v.short });
        });
      });
      return out;
    }
    // other lifecycles, in the fixed order, without the main one
    function shellIds(mainId) { return lcs.filter(function (l) { return l.id !== mainId; }).map(function (l) { return l.id; }); }
    // a wheel model with lifecycle mainId as the main circle and the others as shells round it, related through shared stages
    function compose(mainId) {
      var main = LC[mainId];
      var model = SPIIWheel.fromSegments(main.items.map(function (it) { return { id: it.id, label: it.label, notation: it.notation, colour: main.colour, kind: it.kind || "m" }; }), { objects: M.objects, crosswalks: {} });
      shellIds(mainId).forEach(function (lid) {
        var l = LC[lid];
        model.crosswalks[l.cw] = { id: l.cw, label: l.label, style: l.style || "", items: l.items.map(function (x) {
          return { id: x.id, label: x.label, shell: x.shell || "", quality: "", strong: main.items.filter(function (m) { return m.stages.some(function (s) { return x.stages.indexOf(s) >= 0; }); }).map(function (m) { return m.id; }), weak: [] };
        }) };
      });
      return model;
    }

    // ---- alluvial diagram: the items of a vocabulary flowing through the segments of the lifecycles, in the order given
    function alluvial(svg, vocabId, cols) {
      var v = VC[vocabId]; if (!v) return;
      var W = Math.max(svg.clientWidth, 640), H = svg.clientHeight, top = 30, bot = 8, gap = 4, nodeW = 10;
      var lw = 150, rw = 150, x0 = lw, x1 = W - rw, dx = cols.length > 1 ? (x1 - x0) / (cols.length - 1) : 0;
      var NONE = "__none";
      var path = v.items.map(function (it) { return cols.map(function (c) { return segmentsOf(it, c)[0] || NONE; }); });
      var total = v.items.length, out = "";
      var cnode = cols.map(function (c, ci) {
        var ids = LC[c].items.map(function (s) { return s.id; }).concat([NONE]);
        var counts = {}; path.forEach(function (p) { counts[p[ci]] = (counts[p[ci]] || 0) + 1; });
        var used = ids.filter(function (id) { return counts[id]; }), unit = (H - top - bot - gap * (used.length - 1)) / total, y = top, nodes = {};
        used.forEach(function (id) { var h = Math.max(counts[id] * unit, 2); nodes[id] = { y: y, h: h, n: counts[id], u: h / counts[id], outOff: 0, inOff: 0 }; y += h + gap; });
        return { id: c, nodes: nodes, order: used, x: x0 + ci * dx };
      });
      // links between neighbouring columns, sorted so bands do not cross needlessly
      for (var ci = 0; ci < cols.length - 1; ci++) {
        var A = cnode[ci], B = cnode[ci + 1], flows = {};
        path.forEach(function (p) { var k = p[ci] + "|" + p[ci + 1]; flows[k] = (flows[k] || 0) + 1; });
        var keys = Object.keys(flows).sort(function (a, b) { var pa = a.split("|"), pb = b.split("|"); return A.order.indexOf(pa[0]) - A.order.indexOf(pb[0]) || B.order.indexOf(pa[1]) - B.order.indexOf(pb[1]); });
        keys.forEach(function (k) {
          var pr = k.split("|"), na = A.nodes[pr[0]], nb = B.nodes[pr[1]], n = flows[k], ha = n * na.u, hb = n * nb.u;
          var ya = na.y + na.outOff, yb = nb.y + nb.inOff; na.outOff += ha; nb.inOff += hb;
          var xa = A.x + nodeW, xb = B.x, mx = (xa + xb) / 2, col = pr[0] === NONE ? "var(--muted)" : LC[A.id].colour;
          out += '<path class="al-link" d="M' + xa + "," + ya + "C" + mx + "," + ya + " " + mx + "," + yb + " " + xb + "," + yb + "L" + xb + "," + (yb + hb) + "C" + mx + "," + (yb + hb) + " " + mx + "," + (ya + ha) + " " + xa + "," + (ya + ha) + 'Z" fill="' + col + '" fill-opacity=".28"><title>' + esc(lab(A.id, pr[0]) + " → " + lab(B.id, pr[1]) + ": " + n) + "</title></path>";
        });
      }
      cnode.forEach(function (C, ci) {
        var anchor = ci === cols.length - 1 ? "start" : "end", tx = ci === cols.length - 1 ? C.x + nodeW + 6 : C.x - 6;
        if (ci > 0 && ci < cols.length - 1) { anchor = "start"; tx = C.x + nodeW + 4; }
        out += '<text class="al-head" x="' + (C.x + nodeW / 2) + '" y="16" text-anchor="middle" fill="' + LC[C.id].colour + '">' + esc(LC[C.id].short || LC[C.id].label) + "</text>";
        C.order.forEach(function (id) {
          var nd = C.nodes[id], fill = id === NONE ? "var(--muted)" : LC[C.id].colour;
          out += '<rect x="' + C.x + '" y="' + nd.y.toFixed(1) + '" width="' + nodeW + '" height="' + nd.h.toFixed(1) + '" fill="' + fill + '"><title>' + esc(lab(C.id, id) + ": " + nd.n) + "</title></rect>";
          if (nd.h >= 9) out += '<text class="al-label" x="' + tx + '" y="' + (nd.y + nd.h / 2 + 4).toFixed(1) + '" text-anchor="' + anchor + '">' + esc(lab(C.id, id)) + " · " + nd.n + "</text>";
        });
      });
      svg.setAttribute("viewBox", "0 0 " + W + " " + H); svg.style.minWidth = W + "px";
      svg.innerHTML = out;
    }
    function lab(lcId, segId) { if (segId === "__none") return "no match"; var s = LC[lcId].items.filter(function (x) { return x.id === segId; })[0]; return s ? s.label : segId; }
    // table rows: the items of a vocabulary with their segments in every lifecycle
    function rows(vocabId) {
      var v = VC[vocabId]; if (!v) return [];
      return v.items.map(function (it) { var r = { item: it, seg: {} }; lcs.forEach(function (l) { r.seg[l.id] = segmentsOf(it, l.id).map(function (s) { return lab(l.id, s); }); }); return r; });
    }
    return { lifecycles: lcs, byId: LC, vocabs: vocabs, vocab: VC, segmentsOf: segmentsOf, badges: badges, shellIds: shellIds, compose: compose, alluvial: alluvial, rows: rows, label: lab };
  }
  window.SPIILifecycles = { create: create, LIFECYCLES: LIFECYCLES, VOCABS: VOCABS, esc: esc };
})();
