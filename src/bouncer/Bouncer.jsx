/*
 * Bouncer.jsx — v2.0.0
 * Overshoot and bounce for any keyframed property.
 *
 *  Live  — adds an expression plus sliders in Effect Controls. Keep animating;
 *          every move between two keyframes springs into its end keyframe.
 *  Bake  — writes the same curve as real keyframes between the selected keys.
 *
 * Both use one curve (BOUNCE_CORE below): it starts at rest on the first key, overshoots
 * by exactly the Overshoot you set, makes the number of Bounces you set, and comes to
 * rest on the second key at its time, with no jumps anywhere. "After the key" keeps your
 * own easing and adds an inertial wobble after each key instead.
 *
 * Author: DesignPraise (@designpraiseeric) · MIT License
 */

(function (thisObj) {
    var TOOL = "Bouncer";
    var VERSION = "2.0.2";
    var SETTINGS = "DesignPraise_Bouncer";
    var TAG = "// Baerista · Bouncer";

//@@DP_CORE@@

// @@BOUNCE_CORE_BEGIN
    // Shared curve. Plain ES3 so it runs in ExtendScript, in AE expressions (pasted in
    // as text) and in the Node tests. u: 0..1 through the move. Returns progress 0..1.
    //   os     first overshoot, as a fraction of the move (0..0.95)
    //   nb     number of bounces (extremes) before it settles (1..12)
    //   bounce true: rebound off the end value instead of passing through it
    //   ax     per-axis spread: 0 for the first axis, larger values bounce a little faster
    var BOUNCE_CORE =
        "function dpBounce(u, os, nb, bounce, ax) {\n" +
        "  if (!(u > 0)) return 0;\n" +
        "  if (u >= 1) return 1;\n" +
        "  os = Math.max(0.002, Math.min(0.95, os));\n" +
        "  nb = Math.max(1, Math.min(12, Math.round(nb)));\n" +
        "  ax = Math.max(0, Math.min(2, ax || 0));\n" +
        "  var u1 = (0.22 + 0.18 / nb) * (1 - 0.12 * ax);\n" +
        "  var e, q;\n" +
        "  if (u <= u1) {\n" +
        "    q = u / u1; q = q * q * q * (q * (q * 6 - 15) + 10);\n" +
        "    e = 1 - (1 + os) * q;\n" +
        "  } else {\n" +
        "    var uN = u1, x = 0;\n" +
        "    if (nb > 1) {\n" +
        "      var w = (nb - 1) * Math.PI / (0.8 - u1) * (1 + 0.22 * ax), s = -Math.log(os) * w / Math.PI;\n" +
        "      uN = u1 + (nb - 1) * Math.PI / w; x = Math.min(u, uN) - u1;\n" +
        "      e = -os * Math.exp(-s * x) * (Math.cos(w * x) + (s / w) * Math.sin(w * x));\n" +
        "    } else e = -os;\n" +
        "    if (u > uN) { q = (u - uN) / (1 - uN); e *= 1 - q * q * q * (q * (q * 6 - 15) + 10); }\n" +
        "  }\n" +
        "  if (bounce) e = Math.abs(e);\n" +
        "  return 1 - e;\n" +
        "}\n";
    // dpBounce is defined by evaluating BOUNCE_CORE (one source for script and expression).
    var dpBounce = eval("(function(){" + BOUNCE_CORE + "return dpBounce;})()");

    // Live expression. ctl(name) gives the effect reference for one of the sliders.
    function buildExpression(pfx, nAxes) {
        function ctl(s) { return 'effect("' + pfx + " " + s + '")(1)'; }
        var axisList = [];
        for (var i = 0; i < nAxes; i++) axisList.push(ctl(["X", "Y", "Z"][i]));
        return TAG + "\n" +
            "var os = " + ctl("Overshoot %") + " / 100, nb = " + ctl("Bounces") + ";\n" +
            "var bounce = " + ctl("Rebound") + " == 1, after = " + ctl("After the key") + " == 1;\n" +
            "var spread = " + ctl("Stagger axes") + " / 100, hz = " + ctl("Frequency") + ";\n" +
            "var on = [" + axisList.join(", ") + "];\n" +
            BOUNCE_CORE +
            "function axOn(i) { return i >= on.length || on[i] == 1; }\n" +
            "var out = value;\n" +
            "if (numKeys > 1) {\n" +
            "  var k = nearestKey(time).index;\n" +
            "  if (key(k).time > time) k--;\n" +
            "  if (!after && k >= 1 && k < numKeys) {\n" +
            "    var a = key(k), b = key(k + 1), d = b.time - a.time;\n" +
            "    if (d > 0) {\n" +
            "      var u = (time - a.time) / d, v0 = a.value, v1 = b.value;\n" +
            "      if (v0 instanceof Array) {\n" +
            "        out = value.slice(0);\n" +
            "        for (var i = 0; i < out.length && i < v0.length; i++)\n" +
            "          if (axOn(i) && v1[i] != v0[i]) out[i] = v0[i] + (v1[i] - v0[i]) * dpBounce(u, os, nb, bounce, i * spread);\n" +
            "      } else if (v1 != v0) out = v0 + (v1 - v0) * dpBounce(u, os, nb, bounce, 0);\n" +
            "    }\n" +
            "  } else if (after && k >= 1) {\n" +
            "    var t = time - key(k).time;\n" +
            "    var vel = velocityAtTime(key(k).time - thisComp.frameDuration / 10);\n" +
            "    var w = Math.max(0.1, hz) * Math.PI * 2;\n" +
            "    var dec = 3 * w / (Math.max(1, Math.round(nb)) * Math.PI);\n" +
            "    var amt = os / 0.3;\n" +
            "    var sn = Math.sin(t * w); if (bounce) sn = -Math.abs(sn);\n" +
            "    var g = amt * sn * Math.exp(-dec * t) / w;\n" +
            "    if (vel instanceof Array) {\n" +
            "      out = value.slice(0);\n" +
            "      for (var j = 0; j < out.length && j < vel.length; j++) if (axOn(j)) out[j] += vel[j] * g;\n" +
            "    } else out = value + vel * g;\n" +
            "  }\n" +
            "}\n" +
            "out;";
    }
// @@BOUNCE_CORE_END

    function getSetting(k, d) { try { return app.settings.haveSetting(SETTINGS, k) ? app.settings.getSetting(SETTINGS, k) : d; } catch (e) { return d; } }
    function setSetting(k, v) { try { app.settings.saveSetting(SETTINGS, k, String(v)); } catch (e) {} }

    var NUMERIC = {};
    NUMERIC[PropertyValueType.OneD] = 1;
    NUMERIC[PropertyValueType.TwoD] = 2; NUMERIC[PropertyValueType.TwoD_SPATIAL] = 2;
    NUMERIC[PropertyValueType.ThreeD] = 3; NUMERIC[PropertyValueType.ThreeD_SPATIAL] = 3;
    NUMERIC[PropertyValueType.COLOR] = 4;
    function isSpatial(p) { return p.propertyValueType === PropertyValueType.TwoD_SPATIAL || p.propertyValueType === PropertyValueType.ThreeD_SPATIAL; }

    // Selected numeric properties. A Position that is split into X/Y(/Z) is swapped for its parts.
    function selectedNumericProps() {
        var comp = app.project.activeItem;
        if (!(comp instanceof CompItem)) return { err: "Open a composition first." };
        var out = [], seen = {}, sel = comp.selectedProperties;
        function push(p) {
            var id = layerOf(p).index + "/" + p.propertyIndex + "/" + p.propertyDepth + "/" + p.matchName;
            if (seen[id]) return; seen[id] = true; out.push(p);
        }
        for (var i = 0; i < sel.length; i++) {
            var p = sel[i];
            if (p.propertyType !== PropertyType.PROPERTY) continue;
            var sep = false;
            try { sep = p.isSeparationLeader && p.dimensionsSeparated; } catch (e) {}
            if (sep) {
                for (var d = 0; d < 3; d++) {
                    try { var f = p.getSeparationFollower(d); if (f && (d < 2 || layerOf(p).threeDLayer)) push(f); } catch (e2) {}
                }
                continue;
            }
            if (NUMERIC[p.propertyValueType] && p.canVaryOverTime) push(p);
        }
        if (!out.length) return { err: "Select one or more keyframed properties (Position, Scale, Rotation…)." };
        return { comp: comp, props: out };
    }

    function layerOf(p) { return p.propertyGroup(p.propertyDepth); }

    // Number of values an expression sees for this property.
    function exprDims(p) {
        var d = NUMERIC[p.propertyValueType] || 1;
        if (d === 3 && !layerOf(p).threeDLayer && (isSpatial(p) || p.matchName === "ADBE Scale" || p.matchName === "ADBE Anchor Point")) d = 2;
        return d;
    }

    // ════════════════════════════════════════════════════════════════
    //  LIVE — expression + sliders
    // ════════════════════════════════════════════════════════════════
    function controlPrefix(p) {
        var g = p.parentProperty, name = p.name;
        if (g && g.matchName !== "ADBE Transform Group" && g.propertyDepth > 0) name = g.name + " " + name;
        return "Bounce · " + name;
    }

    function getOrMakeControl(layer, name, matchName, value) {
        var fx = layer.property("ADBE Effect Parade");
        var e = fx.property(name);
        if (!e) { e = fx.addProperty(matchName); e.name = name; }
        e.property(1).setValue(value);
        return e;
    }

    function applyLive() {
        var pick = selectedNumericProps();
        if (pick.err) { setStatus(pick.err, false); return; }
        var v = readControls();
        var done = 0, noKeys = 0, flat = 0, sepMaster = 0;
        app.beginUndoGroup(TOOL + " · Live");
        try {
            for (var i = 0; i < pick.props.length; i++) {
                var p = pick.props[i];
                if (p.numKeys < 2) { noKeys++; continue; }
                var L = layerOf(p), pfx = controlPrefix(p), dims = exprDims(p);
                var nAxes = (dims > 1 && dims < 4) ? dims : 0;
                getOrMakeControl(L, pfx + " Overshoot %", "ADBE Slider Control", v.os);
                getOrMakeControl(L, pfx + " Bounces", "ADBE Slider Control", v.nb);
                getOrMakeControl(L, pfx + " Rebound", "ADBE Checkbox Control", v.bounce ? 1 : 0);
                getOrMakeControl(L, pfx + " After the key", "ADBE Checkbox Control", v.after ? 1 : 0);
                getOrMakeControl(L, pfx + " Frequency", "ADBE Slider Control", v.hz);
                getOrMakeControl(L, pfx + " Stagger axes", "ADBE Slider Control", v.spread);
                for (var a = 0; a < nAxes; a++) getOrMakeControl(L, pfx + " " + ["X", "Y", "Z"][a], "ADBE Checkbox Control", v.axes[a] ? 1 : 0);
                p.expression = buildExpression(pfx, nAxes);
                if (v.after && hasOnlyEasedArrivals(p)) flat++;
                done++;
            }
        } catch (e) {
            app.endUndoGroup();
            setStatus("Error: " + e.toString(), false);
            return;
        }
        app.endUndoGroup();
        var msg = "Live bounce on " + done + " propert" + (done === 1 ? "y" : "ies") + ".";
        if (noKeys) msg += " Skipped " + noKeys + " with fewer than 2 keyframes.";
        if (flat) msg += " 'After the key' needs speed at the key: " + flat + " arrive eased, so untick it there.";
        else msg += " Tweak it in Effect Controls.";
        setStatus(msg, done > 0 && !flat);
    }

    // True when every key that ends a move is reached at (almost) zero speed, i.e. eased:
    // arrival speed under 15 % of the move's average speed.
    function hasOnlyEasedArrivals(p) {
        var moves = 0;
        for (var k = 2; k <= p.numKeys; k++) {
            var a = p.keyValue(k - 1), b = p.keyValue(k), dt = p.keyTime(k) - p.keyTime(k - 1), d;
            if (a instanceof Array) { var sq = 0; for (var i = 0; i < a.length; i++) sq += (b[i] - a[i]) * (b[i] - a[i]); d = Math.sqrt(sq); } else d = Math.abs(b - a);
            if (d < 1e-6 || dt <= 0) continue;
            moves++;
            // Scripting has no velocityAtTime: measure the speed over the last hundredth of the move.
            var h = Math.min(0.01, dt / 10), t1 = p.keyTime(k), va = p.valueAtTime(t1 - h, true), vb = p.valueAtTime(t1, true), dv;
            if (va instanceof Array) { var s2 = 0; for (var j = 0; j < va.length; j++) s2 += (vb[j] - va[j]) * (vb[j] - va[j]); dv = Math.sqrt(s2); } else dv = Math.abs(vb - va);
            if (dv / h > 0.15 * d / dt) return false;
        }
        return moves > 0;
    }

    function removeLive() {
        var pick = selectedNumericProps();
        if (pick.err) { setStatus(pick.err, false); return; }
        var n = 0;
        app.beginUndoGroup(TOOL + " · Remove");
        try {
            for (var i = 0; i < pick.props.length; i++) {
                var p = pick.props[i];
                if (p.expression.indexOf(TAG) === 0) { p.expression = ""; n++; }
                var fx = layerOf(p).property("ADBE Effect Parade"), pfx = controlPrefix(p) + " ";
                for (var j = fx.numProperties; j >= 1; j--) if (fx.property(j).name.indexOf(pfx) === 0) fx.property(j).remove();
            }
        } finally { app.endUndoGroup(); }
        setStatus("Removed the bounce from " + n + " propert" + (n === 1 ? "y" : "ies") + ".", true);
    }

    // ════════════════════════════════════════════════════════════════
    //  BAKE — the same curve as keyframes between selected keys
    // ════════════════════════════════════════════════════════════════
    function sameValue(a, b) {
        if (a instanceof Array) { for (var i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 1e-9) return false; return true; }
        return Math.abs(a - b) <= 1e-9;
    }

    function keyIndexAt(prop, t) {
        if (!prop.numKeys) return 0;
        var k = prop.nearestKeyIndex(t);
        return Math.abs(prop.keyTime(k) - t) < 1e-5 ? k : 0;
    }

    function zeroTangent(n) { var z = []; for (var i = 0; i < n; i++) z.push(0); return z; }

    // One segment. Values for unselected axes come from the original motion, sampled first.
    function bakeSegment(prop, t0, t1, v, fps) {
        var k0 = keyIndexAt(prop, t0), k1 = keyIndexAt(prop, t1);
        var v0 = prop.keyValue(k0), v1 = prop.keyValue(k1);
        if (sameValue(v0, v1)) return 0;
        var scalar = !(v0 instanceof Array), dims = scalar ? 1 : v0.length;
        var step = 1 / fps, dur = t1 - t0;
        var times = [];
        for (var n = 1; t0 + n * step < t1 - step * 0.5; n++) times.push(t0 + n * step);
        if (!times.length) return 0;
        var original = [];
        for (var o = 0; o < times.length; o++) original.push(prop.valueAtTime(times[o], true));
        var inType0 = prop.keyInInterpolationType(k0), outType1 = prop.keyOutInterpolationType(k1);
        var spatial = isSpatial(prop), inTan0 = null, outTan1 = null;
        if (spatial) { inTan0 = prop.keyInSpatialTangent(k0); outTan1 = prop.keyOutSpatialTangent(k1); }

        for (var r = prop.numKeys; r >= 1; r--) {
            var kt = prop.keyTime(r);
            if (kt > t0 + 1e-6 && kt < t1 - 1e-6) prop.removeKey(r);
        }
        var values = [];
        for (var i = 0; i < times.length; i++) {
            var u = (times[i] - t0) / dur;
            if (scalar) { values.push(v0 + (v1 - v0) * dpBounce(u, v.os / 100, v.nb, v.bounce, 0)); continue; }
            var val = [];
            for (var d = 0; d < dims; d++) {
                if (d < 3 && !v.axes[d] || v0[d] === v1[d]) val.push(original[i][d]);
                else val.push(v0[d] + (v1[d] - v0[d]) * dpBounce(u, v.os / 100, v.nb, v.bounce, d * v.spread / 100));
            }
            values.push(val);
        }
        prop.setValuesAtTimes(times, values);

        k0 = keyIndexAt(prop, t0); k1 = keyIndexAt(prop, t1);
        var L = KeyframeInterpolationType.LINEAR;
        for (var k = k0; k <= k1; k++) {
            var inT = k === k0 ? inType0 : L, outT = k === k1 ? outType1 : L;
            prop.setInterpolationTypeAtKey(k, inT, outT);
            if (spatial) {
                try {
                    prop.setSpatialAutoBezierAtKey(k, false); prop.setSpatialContinuousAtKey(k, false);
                    prop.setSpatialTangentsAtKey(k, k === k0 ? inTan0 : zeroTangent(dims), k === k1 ? outTan1 : zeroTangent(dims));
                } catch (eS) {}
            }
        }
        return times.length;
    }

    function bake() {
        var pick = selectedNumericProps();
        if (pick.err) { setStatus(pick.err, false); return; }
        var v = readControls();
        var fps = pick.comp.frameRate;
        var done = 0, skipped = 0, keysMade = 0, hadExpr = 0;
        app.beginUndoGroup(TOOL + " · Bake");
        try {
            for (var pi = 0; pi < pick.props.length; pi++) {
                var prop = pick.props[pi];
                var sel = prop.selectedKeys;
                if (!sel || sel.length < 2) { skipped++; continue; }
                var ts = [];
                for (var i = 0; i < sel.length; i++) ts.push(prop.keyTime(sel[i]));
                ts.sort(function (a, b) { return a - b; });
                if (prop.expression.indexOf(TAG) === 0) { prop.expression = ""; hadExpr++; }
                for (var s = 0; s < ts.length - 1; s++) keysMade += bakeSegment(prop, ts[s], ts[s + 1], v, fps);
                done++;
            }
        } catch (e) {
            app.endUndoGroup();
            setStatus("Error: " + e.toString() + (e.line ? " (line " + e.line + ")" : ""), false);
            return;
        }
        app.endUndoGroup();
        setStatus("Baked " + done + " propert" + (done === 1 ? "y" : "ies") + " (" + keysMade + " keys)." +
            (skipped ? " Skipped " + skipped + ": select at least 2 keyframes on each." : "") +
            (hadExpr ? " Removed the Live expression first." : ""), done > 0);
    }

    // ════════════════════════════════════════════════════════════════
    //  UI
    // ════════════════════════════════════════════════════════════════
    var win = (thisObj instanceof Panel) ? thisObj : new Window("palette", TOOL, undefined, { resizeable: true });
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    win.spacing = 8;
    win.margins = 10;

    var LILAC = [0.647, 0.482, 1], VIOLET = [0.392, 0.012, 0.933], GRID = [0.5, 0.5, 0.55];

    // Curve preview
    var graph = win.add("panel", undefined, "");
    graph.preferredSize = [260, 92];
    graph.alignment = ["fill", "top"];
    graph.helpTip = "The move from one keyframe (left) to the next (right). The dashed line is the end value.";

    function sliderRow(parent, label, min, max, def, key, decimals) {
        var g = parent.add("group");
        g.alignChildren = ["left", "center"];
        g.alignment = ["fill", "top"];
        var l = g.add("statictext", undefined, label); l.preferredSize.width = 92;
        var start = parseFloat(getSetting(key, def));
        if (isNaN(start)) start = parseFloat(def);
        var sl = g.add("slider", undefined, Math.max(min, Math.min(max, start)), min, max);
        sl.alignment = ["fill", "center"]; sl.preferredSize.width = 110;
        var t = g.add("edittext", undefined, start.toFixed(decimals)); t.characters = 5;
        t.alignment = ["right", "center"];
        sl.onChanging = function () { t.text = sl.value.toFixed(decimals); refresh(); };
        sl.onChange = function () { setSetting(key, sl.value.toFixed(decimals)); refresh(); };
        t.onChange = function () {
            var x = parseFloat(t.text);
            if (isNaN(x)) { t.text = sl.value.toFixed(decimals); return; }
            x = Math.max(min, Math.min(max, x)); t.text = x.toFixed(decimals);
            sl.value = x; setSetting(key, x); refresh();
        };
        t._min = min; t._max = max;
        return t;
    }
    function num(t, d) { var x = parseFloat(t.text); if (isNaN(x)) return d; return Math.max(t._min, Math.min(t._max, x)); }

    var pFeel = win.add("panel", undefined, "Feel");
    pFeel.orientation = "column"; pFeel.alignChildren = ["fill", "top"]; pFeel.margins = [10, 14, 10, 10]; pFeel.spacing = 4;
    var osT = sliderRow(pFeel, "Overshoot %", 0, 90, "30", "os2", 0);
    var nbT = sliderRow(pFeel, "Bounces", 1, 8, "3", "nb2", 0);
    var spreadT = sliderRow(pFeel, "Stagger axes %", 0, 100, "0", "spread2", 0);
    var styleRow = pFeel.add("group");
    var reboundCb = styleRow.add("checkbox", undefined, "Rebound off the end (no pass-through)");
    reboundCb.value = getSetting("bounce", "false") === "true";
    var axisRow = pFeel.add("group");
    axisRow.add("statictext", undefined, "Axes:");
    var axisCbs = [];
    for (var ai = 0; ai < 3; ai++) {
        var cb = axisRow.add("checkbox", undefined, ["X", "Y", "Z"][ai]);
        cb.value = getSetting("axis" + ai, "true") !== "false";
        (function (c, i) { c.onClick = function () { setSetting("axis" + i, c.value); }; })(cb, ai);
        axisCbs.push(cb);
    }

    var pLive = win.add("panel", undefined, "Live (expression)");
    pLive.orientation = "column"; pLive.alignChildren = ["fill", "top"]; pLive.margins = [10, 14, 10, 10]; pLive.spacing = 4;
    var afterCb = pLive.add("checkbox", undefined, "After the key (keep my easing, wobble afterwards)");
    afterCb.value = getSetting("after", "false") === "true";
    afterCb.helpTip = "Needs speed at the key: works with linear or fast keys, not Easy Ease.";
    var hzT = sliderRow(pLive, "Frequency (Hz)", 0.5, 10, "3", "hz2", 1);
    var liveBtns = pLive.add("group");
    var liveBtn = liveBtns.add("button", undefined, "Apply to selected");
    var removeBtn = liveBtns.add("button", undefined, "Remove");

    var pBake = win.add("panel", undefined, "Bake (keyframes)");
    pBake.orientation = "column"; pBake.alignChildren = ["fill", "top"]; pBake.margins = [10, 14, 10, 10]; pBake.spacing = 4;
    var bakeBtn = pBake.add("button", undefined, "Bake between selected keyframes");
    bakeBtn.helpTip = "One key per frame between each pair of selected keys. The two end keys stay where they are.";

    var statusTxt = win.add("statictext", undefined, "Select keyframed properties in the timeline.", { multiline: true });
    statusTxt.preferredSize.height = 30;

    DP.footer(win, { id: "bouncer", name: TOOL, version: VERSION });

    function readControls() {
        return {
            os: num(osT, 30), nb: Math.round(num(nbT, 3)), spread: num(spreadT, 0), hz: num(hzT, 3),
            bounce: reboundCb.value, after: afterCb.value,
            axes: [axisCbs[0].value, axisCbs[1].value, axisCbs[2].value]
        };
    }

    function setStatus(msg, ok) {
        statusTxt.text = msg;
        try { statusTxt.graphics.foregroundColor = statusTxt.graphics.newPen(statusTxt.graphics.PenType.SOLID_COLOR, ok ? [0.6, 0.85, 0.65] : [0.95, 0.45, 0.4], 1); } catch (e) {}
    }

    graph.onDraw = function () {
        var g = this.graphics, W = this.size[0], H = this.size[1];
        try {
            var v = readControls();
            var pad = 8, top = 14, bot = H - 16, x0 = pad, x1 = W - pad;
            var lo = v.bounce ? 0 : -0.05, hi = 1 + Math.max(0.15, v.os / 100 + 0.05);
            function Y(f) { return bot - (f - lo) / (hi - lo) * (bot - top); }
            var dash = g.newPen(g.PenType.SOLID_COLOR, GRID, 1);
            for (var xd = x0; xd < x1; xd += 6) { g.moveTo(xd, Y(1)); g.lineTo(Math.min(xd + 3, x1), Y(1)); }
            g.strokePath(dash);
            g.newPath(); g.moveTo(x0, Y(0)); g.lineTo(x1, Y(0)); g.strokePath(g.newPen(g.PenType.SOLID_COLOR, [0.35, 0.35, 0.4], 1));
            var axes = v.spread > 0 ? 3 : 1, cols = [LILAC, [1, 0.66, 0], [0.01, 0.93, 0.85]];
            for (var a = axes - 1; a >= 0; a--) {
                g.newPath();
                for (var i = 0; i <= 120; i++) {
                    var u = i / 120, f = v.after ? (u * u * (3 - 2 * u)) : dpBounce(u, v.os / 100, v.nb, v.bounce, a * v.spread / 100);
                    var px = x0 + u * (x1 - x0), py = Y(f);
                    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
                }
                g.strokePath(g.newPen(g.PenType.SOLID_COLOR, a === 0 ? LILAC : cols[a], a === 0 ? 2 : 1));
            }
            if (v.after) g.drawString("After the key: your easing, then a wobble", g.newPen(g.PenType.SOLID_COLOR, GRID, 1), x0, bot + 1);
        } catch (e) {}
    };
    function refresh() { try { hzT.parent.enabled = afterCb.value; graph.notify("onDraw"); graph.hide(); graph.show(); } catch (e) {} }

    reboundCb.onClick = function () { setSetting("bounce", reboundCb.value); refresh(); };
    afterCb.onClick = function () { setSetting("after", afterCb.value); refresh(); };
    liveBtn.onClick = applyLive;
    removeBtn.onClick = removeLive;
    bakeBtn.onClick = bake;

    // Test hook: lets the Baerista test harness reach the internals.
    if (typeof $.global.__dpTestHook === "function") { try { $.global.__dpTestHook("bouncer_api", { dpBounce: dpBounce, buildExpression: buildExpression, readControls: readControls }); } catch (eH) {} }

    refresh();
    win.onResizing = win.onResize = function () { this.layout.resize(); };
    if (win instanceof Window) { win.center(); win.show(); }
    else { win.layout.layout(true); win.layout.resize(); }
})(this);
