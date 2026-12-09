/* SPII research landscape wheel.
   Reads the SPII 2A taxonomy (SKOS JSON-LD) and draws it as a wheel in SVG.
   Shared by the 2A landscape explainer and the 3A guidelines explainer:
     SPIIWheel.load(url)                -> Promise of a model
     SPIIWheel.draw(model, opts)        -> SVG markup (a <g>) of the wheel
     SPIIWheel.shellOuter(model, ids, opts) -> outer radius of the shells
     SPIIWheel.geometry(model, opts)    -> { angle(id), point(id, r), polar(frac, r), arc(i, r0, r1) }
     SPIIWheel.shells(model, ids, opts) -> SVG markup of other lifecycles laid over the stages as outer arcs
   The wheel, from the centre out: the hub with the research object types; a ring of GORC icons; the MaLDReTH stages
   plus Assessment; shells; the research phases (before, during, after) as chevrons. Tool classes per stage come from four vocabularies (PRISM, Scholarly Communication Lifecycle (Bosman&Kramer), SPII activities, EOSC).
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
    // tool classes: PRISM categories (skos:narrower) and the SPII activities and EOSC service classes (skos:narrowMatch)
    var VOCAB = { "kramer-bosman-workflow": "Scholarly Communication Lifecycle (Bosman&Kramer): research activities", "spii-activities": "SPII research activities", "eosc-service-classification": "EOSC service classification" };
    var tc = function (n) { return n ? { id: short(n["@id"]), uri: n["@id"], label: val(n["skos:prefLabel"]), def: val(n["skos:definition"]) || val(n["skos:note"]) || "", examples: arr(n["skos:example"]).map(val), use: val(n["skos:scopeNote"]) || "", icon: n["spii:iconSvg"] || "" } : null; };
    var slices = order.map(function (id) {
      var c = concepts[id], node = byId[base + "#" + id], nm = arr(node["skos:narrowMatch"]).map(function (x) { return byId[x["@id"]]; }).filter(Boolean);
      var classes = [{ vocab: "prism", label: "PRISM tool categories (MaLDReTH II)", items: c.narrower.map(function (x) { return concepts[x]; }).filter(function (k) { return k && k.role === "prism"; }).map(function (k) { return { id: k.id, label: k.label, def: k.def, examples: k.examples }; }) }];
      Object.keys(VOCAB).forEach(function (v) { classes.push({ vocab: v, label: VOCAB[v], items: nm.filter(function (n) { return n["@id"].indexOf(base + "/" + v + "#") === 0; }).map(tc) }); });
      return Object.assign({}, c, { kind: cycle.indexOf(id) >= 0 ? "cycle" : m.indexOf(id) >= 0 ? "m" : "spii", classes: classes,
        subs: [], cats: classes[0].items });
    });
    var phaseCol = byId[base + "/research-phases"];
    var phases = phaseCol ? phaseCol["skos:memberList"]["@list"].map(function (x) { var c = byId[x["@id"]]; return { id: x["@id"].split("/").pop(), label: val(c["skos:prefLabel"]), items: c["skos:memberList"]["@list"].map(function (y) { return short(y["@id"]); }) }; }) : [];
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
      // the phases or classes of the other model: its top concepts (narrower ones, such as the activities of the Scholarly Communication Lifecycle, are tool classes)
      var items = g.filter(function (n) { return n["@type"] === "skos:Concept" && (n["skos:inScheme"] || {})["@id"] === sid && n["skos:topConceptOf"]; });
      if (col) { var ord = col["skos:memberList"]["@list"].map(function (x) { return x["@id"]; }); items.sort(function (a, b) { return ord.indexOf(a["@id"]) - ord.indexOf(b["@id"]); }); }
      crosswalks[k] = { id: k, label: val(s["skos:prefLabel"]), description: val(s["dct:description"]), note: val(s["skos:editorialNote"]),
        sources: arr(s["dct:source"]).map(function (x) { return x["@id"]; }),
        items: items.map(function (n) {
          var rel = {}; REL.forEach(function (r) { rel[r] = arr(n["skos:" + r]).map(function (x) { return short(x["@id"]); }).filter(function (x) { return concepts[x]; }); });
          var main = rel.exactMatch.concat(rel.closeMatch, rel.broadMatch, rel.narrowMatch);
          return { id: short(n["@id"]), label: val(n["skos:prefLabel"]), def: val(n["skos:definition"]) || "", note: val(n["skos:note"]) || "",
            scope: val(n["skos:scopeNote"]) || "", examples: arr(n["skos:example"]).map(val), group: n["spii:lifecycleCycle"] || "", rel: rel,
            quality: n["spii:matchQuality"] || "", why: val(n["spii:matchNote"]) || "", shell: n["spii:shellLabel"] || "",
            // the slices it lands on: main matches strongly, related ones weakly (narrower activities fold into their stage)
            strong: uniq(main.reduce(function (a, x) { return a.concat(up(x)); }, [])),
            weak: uniq(rel.relatedMatch.reduce(function (a, x) { return a.concat(up(x)); }, [])) };
        }) };
    });
    var persp = {};
    var perspIcons = {};
    g.filter(function (n) { return /\/gorc-perspective#/.test(n["@id"]); }).forEach(function (n) { persp[short(n["@id"])] = val(n["skos:prefLabel"]); perspIcons[short(n["@id"])] = { svg: n["spii:iconSvg"] || "", viewBox: n["spii:iconViewBox"] || "0 0 20 20" }; });
    return { base: base, version: scheme["owl:versionInfo"], groups: [{ id: "m", label: colLabel("maldreth-lifecycle"), items: m }, { id: "spii", label: colLabel("beyond-the-data-lifecycle"), items: beyond }],
      cycle: cycle, phases: phases, phasesNote: phaseCol ? val(phaseCol["skos:scopeNote"]) : "", slices: slices, byId: concepts, objects: objects, objectScheme: ot ? { label: val(ot["skos:prefLabel"]), description: val(ot["dct:description"]), note: val(ot["skos:editorialNote"]) } : null,
      crosswalks: crosswalks, perspectives: persp, perspIcons: perspIcons, up: up };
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

  /* The wheel, from the centre out (each layer a <g> with a class, so a page can show, hide or dim it with CSS):
     .w-centre   the hub, with the research object types
     .w-persp    a ring of GORC icons per stage: Services & Tools (researcher-facing), Compute, Storage, Network, AAI (enabling)
     .w-slices   one <g class="w-slice" data-id data-kind> per stage: band, code (inner end), icon with its name under it (outer end)
     .w-phases   the research phases (before, during, after) as curved chevrons; opts.phaseR sets their inner radius
                 (default just outside the stages; a page with shells puts them outside the shells: SPIIWheel.shellOuter)
     .w-chips    empty: pages put crosswalk tags here with SPIIWheel.chips() */
  function draw(model, opts) {
    var G = geometry(model, opts), o = G.o, s = '<g class="w-wheel">';
    // the hub with the research object types
    var hubR = o.r0 - 40;
    s += '<g class="w-centre"><circle cx="' + o.cx + '" cy="' + o.cy + '" r="' + hubR + '" class="w-hub"/>';
    s += '<text class="w-hub-title" x="' + o.cx + '" y="' + (o.cy - 4) + '" text-anchor="middle">Research</text><text class="w-hub-title" x="' + o.cx + '" y="' + (o.cy + 20) + '" text-anchor="middle">objects</text>';
    s += '<g class="w-objects">';
    model.objects.forEach(function (ob, k) {
      var rr = hubR - 32, a = k / model.objects.length - 0.5 / model.objects.length, p = [o.cx + rr * Math.cos(a * 2 * Math.PI - Math.PI / 2), o.cy + rr * Math.sin(a * 2 * Math.PI - Math.PI / 2)];
      var ic = ob.icon || (window.SPII && SPII.researchObject && SPII.researchObject(ob.id) ? SPII.researchObject(ob.id).svg : "");
      s += '<g class="w-object" data-object="' + ob.id + '" tabindex="0" role="button" aria-label="' + esc(ob.label) + '"><circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="21"/>' + icon(ic, p[0], p[1], 24, "currentColor") + "<title>" + esc(ob.label) + "</title></g>";
    });
    s += "</g></g>";
    // GORC perspective: a ring between the hub and the stages, with the GORC icon(s) of each stage
    s += '<g class="w-persp">';
    model.slices.forEach(function (sl, i) {
      var ks = ["researcher-facing", "enabling"].filter(function (k) { return sl.audience.indexOf(k) >= 0; }), mid = (i + 0.5) / G.n, span = 1 / G.n, rr = (hubR + o.r0) / 2;
      s += '<g class="p-cell" data-id="' + sl.id + '" data-audience="' + ks.join(" ") + '"><path class="p-seg" d="' + G.arc(i, hubR + 4, o.r0 - 3) + '"/>';
      ks.forEach(function (k, j) {
        var ic = model.perspIcons && model.perspIcons[k]; if (!ic || !ic.svg) return;
        var off = ks.length > 1 ? (j ? 0.2 : -0.2) * span : 0, pt = G.polar(mid + off, rr), sz = 24;
        s += '<svg class="p-icon p-icon-' + k + '" x="' + (pt[0] - sz / 2).toFixed(1) + '" y="' + (pt[1] - sz / 2).toFixed(1) + '" width="' + sz + '" height="' + sz + '" viewBox="' + ic.viewBox + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><title>' + esc(model.perspectives[k] || k) + "</title>" + ic.svg + "</svg>";
      });
      s += "</g>";
    });
    s += "</g>";
    // the stages: code at the inner end, icon with its name under it at the outer end
    s += '<g class="w-slices">';
    model.slices.forEach(function (sl, i) {
      var c = COLOUR[sl.kind], mid = (i + 0.5) / G.n, cc = G.polar(mid, o.r1 - 58), ip = [cc[0], cc[1] - 12], lp = [cc[0], cc[1] + 22], cp = G.polar(mid, o.r0 + 17);
      var words = sl.label.split(" & ");
      s += '<g class="w-slice" data-id="' + sl.id + '" data-kind="' + sl.kind + '" tabindex="0" role="button" aria-label="' + esc(sl.label) + '">';
      s += '<path class="w-band" d="' + G.arc(i, o.r0, o.r1) + '" fill="' + c + '"/>';
      s += '<path class="w-hit" d="' + G.arc(i, o.r0, o.r1, 0) + '" fill="transparent"/>';
      s += icon(sl.icon, ip[0], ip[1], 34, "var(--w-on-band, #fff)");
      s += '<text class="w-label" x="' + lp[0].toFixed(1) + '" y="' + (lp[1] + 5 - (words.length - 1) * 8).toFixed(1) + '" text-anchor="middle" fill="var(--w-on-band, #fff)">' +
        words.map(function (w, k) { return '<tspan x="' + lp[0].toFixed(1) + '" dy="' + (k ? 16 : 0) + '">' + esc(w + (k < words.length - 1 ? " &" : "")) + "</tspan>"; }).join("") + "</text>";
      s += '<text class="w-code" x="' + cp[0].toFixed(1) + '" y="' + (cp[1] + 4).toFixed(1) + '" text-anchor="middle">' + esc(sl.notation) + "</text>";
      s += "</g>";
    });
    s += "</g>";
    // the research phases: curved chevrons that fall into each other
    if (o.phases !== false && model.phases.length) {
      var pr0 = o.phaseR || o.r1 + 4, pr1 = pr0 + 28;
      s += '<g class="w-phases">';
      model.phases.forEach(function (ph, k) {
        var i0 = G.index(ph.items[0]), i1 = G.index(ph.items[ph.items.length - 1]);
        if (i0 == null || i1 == null) return;
        s += '<path class="w-phase" data-phase="' + ph.id + '" d="' + chevron(G, i0 / G.n, (i1 + 1) / G.n, pr0, pr1) + '"><title>' + esc(ph.label) + "</title></path>";
        var tip = 16 / ((pr0 + pr1) / 2) / (2 * Math.PI);
        s += arcText(G, "w-ph-" + (o.idp || "") + k, i0 / G.n + tip, (i1 + 1) / G.n, (pr0 + pr1) / 2, ph.label, "w-phase-label");
      });
      s += "</g>";
    }
    s += '<g class="w-chips"></g></g>';
    return s;
  }
  // a curved chevron from fraction f0 to f1 between radii r0 and r1: a notch at the start, a point at the end
  function chevron(G, f0, f1, r0, r1) {
    var rm = (r0 + r1) / 2, t = 16 / rm / (2 * Math.PI), a0 = f0 + 0.0025, a1 = f1 - 0.0025, large = a1 - a0 > 0.5 ? 1 : 0;
    var p = [G.polar(a0, r1), G.polar(a1, r1), G.polar(a1 + t, rm), G.polar(a1, r0), G.polar(a0, r0), G.polar(a0 + t, rm)];
    return "M" + f(p[0]) + "A" + r1 + "," + r1 + " 0 " + large + " 1 " + f(p[1]) + "L" + f(p[2]) + "L" + f(p[3]) + "A" + r0 + "," + r0 + " 0 " + large + " 0 " + f(p[4]) + "L" + f(p[5]) + "Z";
  }

  // a band from fraction f0 to f1 between radii r0 and r1 (slice indexes i0..i1)
  function band(G, i0, i1, r0, r1) {
    var a0 = i0 / G.n + 0.002, a1 = i1 / G.n - 0.002, large = a1 - a0 > 0.5 ? 1 : 0, p = [G.polar(a0, r1), G.polar(a1, r1), G.polar(a1, r0), G.polar(a0, r0)];
    return "M" + f(p[0]) + "A" + r1 + "," + r1 + " 0 " + large + " 1 " + f(p[1]) + "L" + f(p[2]) + "A" + r0 + "," + r0 + " 0 " + large + " 0 " + f(p[3]) + "Z";
  }
  // text along an arc (readable: flipped on the lower half of the wheel)
  function arcText(G, id, f0, f1, r, text, cls) {
    var mid = (f0 + f1) / 2 % 1, lower = mid > 0.25 && mid < 0.75, a = G.polar(f0 + 0.003, r), b = G.polar(f1 - 0.003, r), large = f1 - f0 > 0.5 ? 1 : 0;
    var d = lower ? "M" + f(b) + "A" + r + "," + r + " 0 " + large + " 0 " + f(a) : "M" + f(a) + "A" + r + "," + r + " 0 " + large + " 1 " + f(b);
    return '<path id="' + id + '" d="' + d + '" fill="none" stroke="none"/><text class="' + cls + '" dy="' + (lower ? "0.75em" : "-0.2em") + '"><textPath href="#' + id + '" startOffset="50%" text-anchor="middle">' + esc(text) + "</textPath></text>";
  }
  /* Other lifecycles as shells round the wheel, after the SPII landscape model of Maurits van der Graaf:
     each phase is an arc over the stage(s) it maps to (exact, close or broad matches), labelled along the arc.
     Phases with the same shell label (spii:shellLabel) share one arc. ids: crosswalk ids, innermost first. */
  var SH = { gap: 5, band: 26, lane: 29, between: 3 };
  // the outer radius of the shells for these crosswalks (pages put the research phases just outside it)
  function shellOuter(model, ids, opts) {
    shells(model, ids, opts); return shells.last;
  }
  function shells(model, ids, opts) {
    var G = geometry(model, opts), o = G.o, s = '<g class="w-shells">', r = o.r1 + SH.gap;
    ids.forEach(function (cid, ci) {
      var cw = model.crosswalks[cid]; if (!cw) return;
      // group items into arcs: contiguous runs of stages; items with the same shell label share an arc
      var arcs = [];
      cw.items.forEach(function (it) {
        var idx = it.strong.map(function (x) { return G.index(x); }).filter(function (x) { return x != null; }).sort(function (a, b) { return a - b; });
        var runs = []; idx.forEach(function (x) { var last = runs[runs.length - 1]; if (last && x === last[1] + 1) last[1] = x; else runs.push([x, x]); });
        runs.forEach(function (rn) {
          var key = (it.shell || it.id) + "@" + rn[0] + "-" + rn[1], ex = arcs.filter(function (a) { return a.key === key; })[0];
          if (ex) ex.items.push(it); else arcs.push({ key: key, i0: rn[0], i1: rn[1], label: it.shell || it.label, items: [it] });
        });
      });
      // lanes: an arc goes in the first lane where it does not overlap another
      var lanes = [];
      arcs.sort(function (a, b) { return a.i0 - b.i0 || (b.i1 - b.i0) - (a.i1 - a.i0); }).forEach(function (a) {
        var l = 0; while (lanes[l] && lanes[l].some(function (b) { return !(a.i1 < b.i0 || a.i0 > b.i1); })) l++;
        (lanes[l] = lanes[l] || []).push(a); a.lane = l;
      });
      s += '<g class="w-shell" data-cw="' + cid + '">';
      arcs.forEach(function (a, k) {
        var r0 = r + a.lane * SH.lane, r1 = r0 + SH.band, q = a.items.map(function (it) { return it.quality; }).filter(Boolean)[0] || "";
        s += '<g class="w-shell-arc" data-cw="' + cid + '" data-items="' + a.items.map(function (it) { return it.id; }).join(" ") + '" data-quality="' + esc(q.toLowerCase()) + '" tabindex="0" role="button" aria-label="' + esc(a.label + " (" + cw.label + ")") + '"><path d="' + band(G, a.i0, a.i1 + 1, r0, r1) + '"/>' +
          arcText(G, "w-sh-" + (o.idp || "") + cid + "-" + k, a.i0 / G.n, (a.i1 + 1) / G.n, (r0 + r1) / 2, a.label, "w-shell-label") + "<title>" + esc(a.items.map(function (it) { return it.label + (it.quality ? " (" + it.quality + ")" : ""); }).join(", ")) + "</title></g>";
      });
      s += "</g>";
      r += (lanes.length || 1) * SH.lane + SH.between;
    });
    shells.last = r - SH.between;
    return s + "</g>";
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
      return "<li><b>" + esc(it.label) + "</b> → " + (on.length ? esc(on.join(", ")) : "") + (it.quality ? ' <span class="w-q">' + esc(it.quality) + "</span>" : "") + (rel.length ? ' <span class="w-rel">' + (on.length ? "related: " : "related to ") + esc(rel.join(", ")) + "</span>" : "") + (!on.length && !rel.length ? '<span class="w-rel">no place on the wheel</span>' : "") + "</li>";
    }).join("") + "</ol>";
  }

  window.SPIIWheel = { TAX: TAX, load: load, parse: parse, draw: draw, shells: shells, shellOuter: shellOuter, chips: chips, legend: legend, geometry: geometry, esc: esc };
})();
