/* SPII research landscape wheel.
   Reads the SPII 2A taxonomy (SKOS JSON-LD) and draws it as a wheel in SVG.
   Shared by the 2A landscape explainer and the 3A guidelines explainer:
     SPIIWheel.load(url)                -> Promise of a model
     SPIIWheel.draw(model, opts)        -> SVG markup (a <g>) of the wheel
     SPIIWheel.geometry(model, opts)    -> { angle(id), point(id, r), polar(frac, r), slice(id) }
   Colours come from CSS custom properties on the page: --land-m, --land-cycle, --land-spii.
   No dependencies. */
(function () {
  "use strict";
  var TAX = "https://surf-ori.github.io/spii-2a-landscape-researcher-journey/taxonomy/research-landscape.jsonld";
  var val = function (x) { return x && typeof x === "object" ? x["@value"] : x; };
  var arr = function (x) { return Array.isArray(x) ? x : x ? [x] : []; };
  var short = function (id) { return String(id).split("#").pop(); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  function parse(doc) {
    var g = doc["@graph"], byId = {};
    g.forEach(function (n) { byId[n["@id"]] = n; });
    var scheme = g.filter(function (n) { return n["@type"] === "skos:ConceptScheme" && /\/research-landscape$/.test(n["@id"]); })[0];
    var base = scheme["@id"];
    var list = function (s) { var c = byId[base + "/" + s]; return c && c["skos:memberList"] ? c["skos:memberList"]["@list"].map(function (m) { return short(m["@id"]); }) : []; };
    var colLabel = function (s) { var c = byId[base + "/" + s]; return c ? val(c["skos:prefLabel"]) : s; };
    var m = list("maldreth-lifecycle"), beyond = list("beyond-the-data-lifecycle"), cycle = list("repeating-cycle");
    var concepts = {};
    g.filter(function (n) { return n["@type"] === "skos:Concept" && (n["skos:inScheme"] || {})["@id"] === base; }).forEach(function (n) {
      var id = short(n["@id"]);
      concepts[id] = { id: id, label: val(n["skos:prefLabel"]), notation: n["skos:notation"] || "", def: val(n["skos:definition"]) || "",
        original: val(n["spii:maldrethDefinition"]) || "", scope: val(n["skos:scopeNote"]) || "", icon: n["spii:iconSvg"] || "",
        audience: arr(n["dct:audience"]).map(function (a) { return short(a["@id"]); }),
        role: n["spii:role"] || (n["dct:identifier"] ? "prism" : ""), examples: arr(n["skos:example"]).map(val),
        broader: arr(n["skos:broader"]).map(function (x) { return short(x["@id"]); }),
        narrower: arr(n["skos:narrower"]).map(function (x) { return short(x["@id"]); }),
        replacedBy: arr(n["dct:isReplacedBy"]).map(function (x) { return short(x["@id"]); }),
        deprecated: !!n["owl:deprecated"] };
    });
    var order = m.concat(beyond);
    var up = function (id, d) { d = d || 0; if (order.indexOf(id) >= 0) return [id]; var c = concepts[id]; if (!c || d > 4) return []; return (c.replacedBy.length ? c.replacedBy : c.broader).reduce(function (a, x) { return a.concat(up(x, d + 1)); }, []); };
    var slices = order.map(function (id) {
      var c = concepts[id];
      return Object.assign({}, c, { kind: cycle.indexOf(id) >= 0 ? "cycle" : m.indexOf(id) >= 0 ? "m" : "spii",
        subs: c.narrower.map(function (x) { return concepts[x]; }).filter(function (k) { return k && k.role === "sub-activity"; }),
        cats: c.narrower.map(function (x) { return concepts[x]; }).filter(function (k) { return k && k.role === "prism"; }) });
    });
    // research object types
    var otId = base + "/research-object-type", ot = byId[otId];
    var objects = g.filter(function (n) { return (n["skos:inScheme"] || {})["@id"] === otId; }).map(function (n) {
      return { id: short(n["@id"]), uri: n["@id"], label: val(n["skos:prefLabel"]), def: val(n["skos:definition"]), note: val(n["skos:note"]) || "",
        lifecycle: n["spii:lifecycleModel"] ? n["spii:lifecycleModel"]["@id"].replace(base + "/", "") : null, icon: n["spii:iconSvg"] || "" };
    });
    // crosswalks: every other concept scheme under the base whose concepts have skos mappings to the landscape
    var REL = ["exactMatch", "closeMatch", "broadMatch", "narrowMatch", "relatedMatch"];
    var crosswalks = {};
    ["kramer-bosman-workflow", "research-software-lifecycle", "eosc-service-classification"].forEach(function (k) {
      var sid = base + "/" + k, s = byId[sid]; if (!s) return;
      var col = byId[sid + "/order"];
      var items = g.filter(function (n) { return n["@type"] === "skos:Concept" && (n["skos:inScheme"] || {})["@id"] === sid; });
      if (col) { var ord = col["skos:memberList"]["@list"].map(function (x) { return x["@id"]; }); items.sort(function (a, b) { return ord.indexOf(a["@id"]) - ord.indexOf(b["@id"]); }); }
      crosswalks[k] = { id: k, label: val(s["skos:prefLabel"]), description: val(s["dct:description"]), note: val(s["skos:editorialNote"]),
        sources: arr(s["dct:source"]).map(function (x) { return x["@id"]; }),
        items: items.map(function (n) {
          var rel = {}; REL.forEach(function (r) { rel[r] = arr(n["skos:" + r]).map(function (x) { return short(x["@id"]); }).filter(function (x) { return concepts[x]; }); });
          var main = rel.exactMatch.concat(rel.closeMatch, rel.broadMatch, rel.narrowMatch);
          return { id: short(n["@id"]), label: val(n["skos:prefLabel"]), def: val(n["skos:definition"]) || "", note: val(n["skos:note"]) || "",
            scope: val(n["skos:scopeNote"]) || "", examples: arr(n["skos:example"]).map(val), group: n["spii:lifecycleCycle"] || "", rel: rel,
            // the slices it lands on: main matches strongly, related ones weakly (narrower activities fold into their stage)
            strong: uniq(main.reduce(function (a, x) { return a.concat(up(x)); }, [])),
            weak: uniq(rel.relatedMatch.reduce(function (a, x) { return a.concat(up(x)); }, [])) };
        }) };
    });
    var persp = {};
    g.filter(function (n) { return /\/gorc-perspective#/.test(n["@id"]); }).forEach(function (n) { persp[short(n["@id"])] = val(n["skos:prefLabel"]); });
    return { base: base, version: scheme["owl:versionInfo"], groups: [{ id: "m", label: colLabel("maldreth-lifecycle"), items: m }, { id: "spii", label: colLabel("beyond-the-data-lifecycle"), items: beyond }],
      cycle: cycle, slices: slices, byId: concepts, objects: objects, objectScheme: ot ? { label: val(ot["skos:prefLabel"]), description: val(ot["dct:description"]), note: val(ot["skos:editorialNote"]) } : null,
      crosswalks: crosswalks, perspectives: persp, up: up };
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }

  function load(url) {
    return fetch(url || TAX).then(function (r) { if (!r.ok) throw new Error("taxonomy " + r.status); return r.json(); }).then(parse);
  }

  // ---------- geometry ----------
  function geometry(model, o) {
    o = Object.assign({ cx: 0, cy: 0, r0: 120, r1: 330 }, o || {});
    var n = model.slices.length, idx = {};
    model.slices.forEach(function (s, i) { idx[s.id] = i; });
    var polar = function (frac, r) { var a = frac * 2 * Math.PI - Math.PI / 2; return [o.cx + r * Math.cos(a), o.cy + r * Math.sin(a)]; };
    return {
      o: o, n: n, polar: polar,
      angle: function (id) { return (idx[id] + 0.5) / n; },
      point: function (id, r) { return polar((idx[id] + 0.5) / n, r); },
      arc: function (i, r0, r1, pad) {
        pad = pad == null ? 0.0035 : pad;
        var a0 = i / n + pad, a1 = (i + 1) / n - pad, p = [polar(a0, r1), polar(a1, r1), polar(a1, r0), polar(a0, r0)];
        return "M" + f(p[0]) + "A" + r1 + "," + r1 + " 0 0 1 " + f(p[1]) + "L" + f(p[2]) + "A" + r0 + "," + r0 + " 0 0 0 " + f(p[3]) + "Z";
      },
      index: function (id) { return idx[id]; }
    };
  }
  function f(p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }
  function icon(svg, x, y, size, colour) {
    return '<svg x="' + (x - size / 2).toFixed(1) + '" y="' + (y - size / 2).toFixed(1) + '" width="' + size + '" height="' + size + '" viewBox="0 0 20 20" fill="none" stroke="' + colour + '" stroke-width="1.6" aria-hidden="true">' + svg + "</svg>";
  }
  var COLOUR = { m: "var(--land-m)", cycle: "var(--land-cycle)", spii: "var(--land-spii)" };

  /* The wheel. Layers (each a <g> with a class, so a page can show, hide or dim them with CSS):
     .w-slices   one <g class="w-slice" data-id data-kind> per activity: band, outline, icon and label
     .w-persp    a thin outer band per slice: solid for researcher-facing, dashed for enabling
     .w-subs     small tags on Plan, Publish and Preserve for the SPII activities they now include
     .w-centre   the hub, with the research object types around its centre
     .w-chips    empty: pages put crosswalk tags here with SPIIWheel.chips() */
  function draw(model, opts) {
    var G = geometry(model, opts), o = G.o, s = '<g class="w-wheel">';
    s += '<g class="w-slices">';
    model.slices.forEach(function (sl, i) {
      var c = COLOUR[sl.kind], mid = (i + 0.5) / G.n;
      var lp = G.polar(mid, o.r1 + 40);
      var words = sl.label.split(" & ");
      s += '<g class="w-slice" data-id="' + sl.id + '" data-kind="' + sl.kind + '" tabindex="0" role="button" aria-label="' + esc(sl.label) + '">';
      s += '<path class="w-band" d="' + G.arc(i, o.r0, o.r1) + '" fill="' + c + '"/>';
      s += '<path class="w-hit" d="' + G.arc(i, o.r0, o.r1 + 78, 0) + '" fill="transparent"/>';
      s += icon(sl.icon, G.polar(mid, o.r1 - 34)[0], G.polar(mid, o.r1 - 34)[1], 30, "var(--w-on-band, #fff)");
      s += '<text class="w-label" x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 5 - (words.length - 1) * 9).toFixed(1) + '" text-anchor="middle" fill="' + c + '">' +
        words.map(function (w, k) { return '<tspan x="' + lp[0].toFixed(1) + '" dy="' + (k ? 19 : 0) + '">' + esc(w + (k < words.length - 1 ? " &" : "")) + "</tspan>"; }).join("") + "</text>";
      var cp = G.polar(mid, o.r1 - 66);
      s += '<text class="w-code" x="' + cp[0].toFixed(1) + '" y="' + (cp[1] + 4).toFixed(1) + '" text-anchor="middle">' + esc(sl.notation) + "</text>";
      s += "</g>";
    });
    s += "</g>";
    // GORC perspective: a band just inside the wheel's outer edge
    s += '<g class="w-persp">';
    model.slices.forEach(function (sl, i) {
      var en = sl.audience.indexOf("enabling") >= 0, rf = sl.audience.indexOf("researcher-facing") >= 0;
      if (rf) s += '<path d="' + G.arc(i, o.r0 - 12, o.r0 - 4) + '" class="p-rf"/>';
      if (en) s += '<path d="' + G.arc(i, o.r0 - 22, o.r0 - 14) + '" class="p-en"/>';
    });
    s += "</g>";
    // SPII activities folded into a stage
    s += '<g class="w-subs">';
    model.slices.forEach(function (sl) {
      sl.subs.forEach(function (sub, k) {
        var p = G.point(sl.id, o.r0 + 46 + k * 34);
        s += '<g class="w-sub" data-parent="' + sl.id + '"><rect x="' + (p[0] - 54).toFixed(1) + '" y="' + (p[1] - 13).toFixed(1) + '" width="108" height="26" rx="13"/><text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 5).toFixed(1) + '" text-anchor="middle">' + esc(sub.label) + "</text></g>";
      });
    });
    s += "</g>";
    // the hub with the research object types
    s += '<g class="w-centre"><circle cx="' + o.cx + '" cy="' + o.cy + '" r="' + (o.r0 - 26) + '" class="w-hub"/>';
    s += '<text class="w-hub-title" x="' + o.cx + '" y="' + (o.cy - 4) + '" text-anchor="middle">Research</text><text class="w-hub-title" x="' + o.cx + '" y="' + (o.cy + 20) + '" text-anchor="middle">objects</text>';
    s += '<g class="w-objects">';
    model.objects.forEach(function (ob, k) {
      var a = k / model.objects.length - 0.5 / model.objects.length, p = [o.cx + (o.r0 - 58) * Math.cos(a * 2 * Math.PI - Math.PI / 2), o.cy + (o.r0 - 58) * Math.sin(a * 2 * Math.PI - Math.PI / 2)];
      var ic = ob.icon || (window.SPII && SPII.researchObject && SPII.researchObject(ob.id) ? SPII.researchObject(ob.id).svg : "");
      s += '<g class="w-object" data-object="' + ob.id + '" tabindex="0" role="button" aria-label="' + esc(ob.label) + '"><circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="21"/>' + icon(ic, p[0], p[1], 24, "currentColor") + "<title>" + esc(ob.label) + "</title></g>";
    });
    s += "</g></g>";
    s += '<g class="w-chips"></g></g>';
    return s;
  }

  /* Badges on the wheel for one crosswalk: each item of the other model gets a number (its position in that
     model) and a badge on each slice it lands on: solid for a main match, dashed for a related one.
     Returns SVG markup for .w-chips; legend(cw) gives the numbered list. */
  function chips(model, cw, opts) {
    var G = geometry(model, opts), o = G.o, per = {}, s = "";
    cw.items.forEach(function (it, n) {
      it.strong.forEach(function (id) { (per[id] = per[id] || []).push({ n: n + 1, it: it, strong: true }); });
      it.weak.forEach(function (id) { if (it.strong.indexOf(id) < 0) (per[id] = per[id] || []).push({ n: n + 1, it: it, strong: false }); });
    });
    Object.keys(per).forEach(function (id) {
      var list = per[id].sort(function (a, b) { return b.strong - a.strong || a.n - b.n; });
      var mid = G.angle(id), span = 1 / G.n;
      list.forEach(function (c, k) {
        // two columns across the slice, rows outwards from the hub
        var row = Math.floor(k / 2), col = list.length === 1 ? 0 : (k % 2 ? 0.22 : -0.22);
        var p = G.polar(mid + col * span, o.r0 + 40 + row * 32);
        s += '<g class="w-chip' + (c.strong ? "" : " weak") + '" data-slice="' + id + '" data-item="' + c.it.id + '"><circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="13"/><text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 4.5).toFixed(1) + '" text-anchor="middle">' + c.n + "</text><title>" + esc(c.n + ". " + c.it.label + (c.strong ? "" : " (related)")) + "</title></g>";
      });
    });
    return s;
  }
  function legend(model, cw) {
    return '<ol class="w-legend">' + cw.items.map(function (it) {
      var on = it.strong.map(function (x) { return model.byId[x].label; }), rel = it.weak.filter(function (x) { return it.strong.indexOf(x) < 0; }).map(function (x) { return model.byId[x].label; });
      return "<li><b>" + esc(it.label) + "</b> → " + (on.length ? esc(on.join(", ")) : "") + (rel.length ? ' <span class="w-rel">' + (on.length ? "related: " : "related to ") + esc(rel.join(", ")) + "</span>" : "") + (!on.length && !rel.length ? '<span class="w-rel">no place on the wheel</span>' : "") + "</li>";
    }).join("") + "</ol>";
  }

  window.SPIIWheel = { TAX: TAX, load: load, parse: parse, draw: draw, chips: chips, legend: legend, geometry: geometry, esc: esc };
})();
