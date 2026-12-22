// LetsBeGuided.jsx
// After Effects ScriptUI panel: export a comp's guides and bring them into any other comp.
// Author: DesignPraise (@designpraiseeric) 🫶🏾
//
// 2.0 — what changed and why
//  * Orientation bug: AE 26.5+ reports guide orientation as GuideOrientationType constants whose
//    integers differ from the old 0 = horizontal / 1 = vertical. 1.x compared and added guides with
//    raw 0/1, so on new builds guides came back with the wrong (or mixed) orientation. Orientation is
//    now read and written through the constants when they exist, and every added guide is read back
//    and re-added another way if it landed wrong.
//  * Percentage and pinned guides (AE 26.5+) are read correctly instead of being treated as pixels.
//  * Placement modes: Match through nesting (a point in the source comp lands on the same visual
//    point in a precomp or parent at the playhead, any depth), Scale to fit, Same pixels, or Auto.
//  * Guide files are named after their comp, so you don't import a stale "guide1" by mistake.
//  * Works in unsaved projects (files go to Documents/Let's Be Guided).

(function(thisObj) {
    var scriptName = "Let's Be Guided";
    var VERSION = "2.0.3";

//@@DP_CORE@@

    // Older ExtendScript builds have no JSON object; guide files are plain data.
    var J = (typeof JSON !== "undefined") ? JSON : {
        stringify: function (v) { return v.toSource(); },
        parse: function (s) { return eval("(" + s + ")"); }
    };

    // ─── GUIDE API, ACROSS VERSIONS ──────────────────────────────────────
    var HAS_ORIENT_ENUM = (typeof GuideOrientationType !== "undefined");
    var HAS_POS_ENUM    = (typeof GuidePositionType !== "undefined");
    var HAS_OPTIONS     = (typeof GuideOptions !== "undefined");
    // A pinned guide's position is measured from the bottom (H) or right (V) edge (checked on AE 27.0).
    var PINNED_FROM_FAR_EDGE = true;

    function readGuide(comp, i) {
        var g = null;
        try { if (typeof comp.getGuideAsObject === "function") g = comp.getGuideAsObject(i); } catch (e) {}
        return g || comp.guides[i];
    }

    function guideIsH(g) {
        var o = g.orientationType;
        if (HAS_ORIENT_ENUM) {
            if (o === GuideOrientationType.HORIZONTAL) return true;
            if (o === GuideOrientationType.VERTICAL) return false;
        }
        return o === 0;                         // pre-26.5: 0 horizontal, 1 vertical
    }

    function guideIsPct(g) {
        return HAS_POS_ENUM && g.positionType === GuidePositionType.PERCENTAGE;
    }

    // Absolute pixel coordinate of a guide, measured from the comp's top (H) or left (V) edge.
    function guidePx(comp, g) {
        var isH = guideIsH(g), dim = isH ? comp.height : comp.width;
        var px = guideIsPct(g) ? g.position / 100 * dim : g.position;
        if (g.pinned === true && PINNED_FROM_FAR_EDGE) px = dim - px;
        return px;
    }

    // Add one guide and make sure it came out the right way round. Tries, in order:
    // GuideOptions (26.5+), addGuide(constant, pos), addGuide(0/1, pos).
    function addGuideSafe(comp, isH, value, opt) {
        opt = opt || {};
        var attempts = [];
        if (HAS_OPTIONS) attempts.push(function () {
            var o = new GuideOptions();
            o.orientationType = isH ? GuideOrientationType.HORIZONTAL : GuideOrientationType.VERTICAL;
            o.position = value;
            if (HAS_POS_ENUM) o.positionType = opt.pct ? GuidePositionType.PERCENTAGE : GuidePositionType.PIXEL;
            if (opt.pinned) o.pinned = true;
            if (opt.color) o.color = opt.color;
            comp.addGuide(o);
        });
        if (HAS_ORIENT_ENUM) attempts.push(function () {
            comp.addGuide(isH ? GuideOrientationType.HORIZONTAL : GuideOrientationType.VERTICAL, value);
        });
        attempts.push(function () { comp.addGuide(isH ? 0 : 1, value); });

        for (var k = 0; k < attempts.length; k++) {
            var before = comp.guides.length;
            try { attempts[k](); } catch (e) { continue; }
            if (comp.guides.length <= before) continue;
            var idx = comp.guides.length - 1;
            if (guideIsH(readGuide(comp, idx)) === isH) return true;
            comp.removeGuide(idx);                // wrong way round: undo and try the next way
        }
        return false;
    }

    function removeAllGuidesFromComp(comp) {
        for (var i = comp.guides.length - 1; i >= 0; i--) comp.removeGuide(i);
    }

    // ─── 2D AFFINE MATH (layer space -> comp space) ──────────────────────
    // m = [a, b, c, d, e, f] maps (x, y) to (a*x + c*y + e, b*x + d*y + f).
    function mMul(m, n) {
        return [m[0]*n[0] + m[2]*n[1],        m[1]*n[0] + m[3]*n[1],
                m[0]*n[2] + m[2]*n[3],        m[1]*n[2] + m[3]*n[3],
                m[0]*n[4] + m[2]*n[5] + m[4], m[1]*n[4] + m[3]*n[5] + m[5]];
    }
    function mInv(m) {
        var det = m[0]*m[3] - m[1]*m[2];
        if (Math.abs(det) < 1e-12) return null;   // a layer scaled to 0 can't be undone
        return [ m[3]/det, -m[1]/det, -m[2]/det, m[0]/det,
                (m[2]*m[5] - m[3]*m[4]) / det, (m[1]*m[4] - m[0]*m[5]) / det];
    }
    function mPt(m, x, y) { return [m[0]*x + m[2]*y + m[4], m[1]*x + m[3]*y + m[5]]; }
    function mVec(m, x, y) { return [m[0]*x + m[2]*y, m[1]*x + m[3]*y]; }

    function val(prop, t) { return prop.valueAtTime(t, false); }

    // Matrix of a layer (and its parents) at comp time t. Collects warnings for things guides can't follow.
    function layerMatrix(layer, t, warn) {
        var tr = layer.transform;
        var a = val(tr.anchorPoint, t), s = val(tr.scale, t), p, rot;
        if (tr.position.dimensionsSeparated) {
            p = [val(tr.property("ADBE Position_0"), t), val(tr.property("ADBE Position_1"), t)];
        } else {
            p = val(tr.position, t);
        }
        if (layer.threeDLayer) {
            rot = val(tr.zRotation, t);
            var ori = val(tr.orientation, t);
            if (val(tr.xRotation, t) || val(tr.yRotation, t) || ori[0] || ori[1])
                warn.push("\"" + layer.name + "\" is tilted in 3D; tilt and perspective are ignored.");
            else if (p.length > 2 && p[2]) warn.push("\"" + layer.name + "\" has Z depth; a camera's perspective is ignored.");
        } else {
            rot = val(tr.rotation, t);
        }
        var r = rot * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
        var sx = s[0] / 100, sy = s[1] / 100;
        // T(p) · R(rot) · S(scale) · T(-anchor)
        var m = [cs*sx, sn*sx, -sn*sy, cs*sy, 0, 0];
        var off = mVec(m, -a[0], -a[1]);
        m[4] = off[0] + p[0]; m[5] = off[1] + p[1];
        if (layer.parent) m = mMul(layerMatrix(layer.parent, t, warn), m);
        return m;
    }

    // Layers leading from comp `outer` down to comp `inner`, selected layers tried first. null if unrelated.
    function findPath(outer, inner, depth) {
        if (depth > 12) return null;
        var order = [], i, seen = {};
        for (i = 0; i < outer.selectedLayers.length; i++) { order.push(outer.selectedLayers[i]); seen[outer.selectedLayers[i].index] = true; }
        for (i = 1; i <= outer.numLayers; i++) if (!seen[i]) order.push(outer.layer(i));
        for (i = 0; i < order.length; i++) {
            var L = order[i];
            if (!L.source || !(L.source instanceof CompItem)) continue;
            if (L.source === inner) return [L];
            var sub = findPath(L.source, inner, depth + 1);
            if (sub) return [L].concat(sub);
        }
        return null;
    }

    // Matrix mapping inner-comp pixels to outer-comp pixels along a path, at the outer comp's playhead.
    function pathMatrix(outer, path, warn) {
        var m = [1, 0, 0, 1, 0, 0], t = outer.time;
        for (var i = 0; i < path.length; i++) {
            var L = path[i];
            m = mMul(m, layerMatrix(L, t, warn));
            t = (typeof L.sourceTime === "function") ? L.sourceTime(t) : (t - L.startTime) * 100 / L.stretch;
        }
        return m;
    }

    function pathLabel(outer, path) {
        var s = outer.name;
        for (var i = 0; i < path.length; i++) s += " › " + path[i].name;
        return s;
    }

    // ─── UI ──────────────────────────────────────────────────────────────
    var win = (thisObj instanceof Panel) ? thisObj : new Window("palette", scriptName, undefined, {resizeable: true});
    win.orientation = "column";
    win.alignChildren = ["fill", "top"];
    win.spacing = 8;
    win.margins = 16;

    var tipGroup = win.add("panel", undefined, "💡 Tip");
    tipGroup.orientation = "column";
    tipGroup.alignChildren = ["fill", "top"];
    tipGroup.margins = 12;
    tipGroup.add("statictext", undefined, "Match through nesting puts a guide point on the same spot in a precomp as in the comp it sits in, at the playhead. Moved the playhead or the layer? Hit Re-sync.", {multiline: true});

    var mainGrp = win.add("group");
    mainGrp.orientation = "column";
    mainGrp.alignChildren = ["fill", "top"];
    mainGrp.spacing = 10;

    var dropGrp = mainGrp.add("group");
    dropGrp.orientation = "row";
    dropGrp.alignChildren = ["fill", "center"];
    var guideDropdown = dropGrp.add("dropdownlist", undefined, []);
    guideDropdown.preferredSize.width = 180;
    var btnRefresh = dropGrp.add("button", undefined, "↻");
    btnRefresh.preferredSize.width = 30;
    btnRefresh.helpTip = "Refresh guide list";

    var modeGrp = mainGrp.add("group");
    modeGrp.orientation = "row";
    modeGrp.alignChildren = ["left", "center"];
    modeGrp.add("statictext", undefined, "Placement:");
    var MODES = ["auto", "match", "fit", "exact"];
    var modeDropdown = modeGrp.add("dropdownlist", undefined,
        ["Auto", "Match through nesting", "Scale to fit", "Same pixels"]);
    modeDropdown.selection = 0;
    modeDropdown.helpTip = "Auto: match through nesting when the comps are nested, otherwise scale to fit.";

    var btnGrp1 = mainGrp.add("group");
    btnGrp1.orientation = "row";
    btnGrp1.alignChildren = ["fill", "top"];
    var btnImport = btnGrp1.add("button", undefined, "Import Selected");
    var btnExport = btnGrp1.add("button", undefined, "Export Guides");
    btnImport.preferredSize.width = btnExport.preferredSize.width = 105;

    var btnGrp2 = mainGrp.add("group");
    btnGrp2.orientation = "row";
    btnGrp2.alignChildren = ["fill", "top"];
    var btnRename = btnGrp2.add("button", undefined, "Rename Selected");
    var btnClearFiles = btnGrp2.add("button", undefined, "Clear Guide Files");
    btnRename.preferredSize.width = btnClearFiles.preferredSize.width = 105;

    var btnGrp3 = mainGrp.add("group");
    btnGrp3.orientation = "row";
    btnGrp3.alignChildren = ["fill", "top"];
    var btnResync = btnGrp3.add("button", undefined, "Re-sync");
    btnResync.helpTip = "Replace this comp's guides with the last import, recalculated at the current playhead.";
    var btnClearCompGuides = btnGrp3.add("button", undefined, "Clear Comp Guides");
    btnResync.preferredSize.width = btnClearCompGuides.preferredSize.width = 105;

    var btnBatch = mainGrp.add("button", undefined, "Import to Selected Comps…");
    btnBatch.helpTip = "Select comps in the Project panel, then apply the chosen guide file to all of them.";

    // Make: generators and guides from layers
    var makePnl = win.add("panel", undefined, "Make");
    makePnl.orientation = "column";
    makePnl.alignChildren = ["fill", "top"];
    makePnl.margins = 12;
    var makeRow = makePnl.add("group");
    makeRow.alignChildren = ["fill", "center"];
    var GEN = ["Center cross", "Rule of thirds", "Golden ratio", "Safe zones (90% / 80%)",
               "Column grid…", "9:16 frame", "4:5 frame", "1:1 frame", "16:9 frame", "2.39:1 frame",
               "Selected layers' edges", "Selected layers' centres"];
    var genDropdown = makeRow.add("dropdownlist", undefined, GEN);
    genDropdown.selection = 0;
    genDropdown.preferredSize.width = 170;
    var btnMake = makeRow.add("button", undefined, "Add");
    btnMake.preferredSize.width = 45;

    // Tidy
    var tidyPnl = win.add("panel", undefined, "Tidy");
    tidyPnl.orientation = "column";
    tidyPnl.alignChildren = ["fill", "top"];
    tidyPnl.margins = 12;
    var tidyRow = tidyPnl.add("group");
    tidyRow.alignChildren = ["fill", "center"];
    var TIDY = ["Remove duplicates", "Round to whole pixels", "Mirror left ↔ right", "Mirror top ↔ bottom",
                "Nudge all…", "Bake to guide layer"];
    var tidyDropdown = tidyRow.add("dropdownlist", undefined, TIDY);
    tidyDropdown.selection = 0;
    tidyDropdown.preferredSize.width = 170;
    var btnTidy = tidyRow.add("button", undefined, "Apply");
    btnTidy.preferredSize.width = 45;

    var statusText = win.add("statictext", undefined, "Ready.", {multiline: true});
    statusText.alignment = ["fill", "top"];
    statusText.preferredSize.height = 34;
    function setStatus(msg) { statusText.text = msg; }

    // ─── FILES ───────────────────────────────────────────────────────────
    var currentFiles = [];
    var last = null;   // { file, mode } of the last import, for Re-sync

    function getGuideFolder() {
        if (app.project && app.project.file) return app.project.file.parent;
        var f = new Folder(Folder.myDocuments.fsName + "/Let's Be Guided");
        if (!f.exists) f.create();
        return f;
    }

    function displayName(file) { return decodeURI(file.name).replace(/\.guides$/, ""); }

    function refreshList(selectName) {
        var keep = selectName || (guideDropdown.selection ? guideDropdown.selection.text : null);
        guideDropdown.removeAll();
        currentFiles = [];
        var files = getGuideFolder().getFiles("*.guides");
        for (var i = 0; i < files.length; i++) {
            currentFiles.push(files[i]);
            guideDropdown.add("item", displayName(files[i]));
        }
        if (!guideDropdown.items.length) return;
        guideDropdown.selection = 0;
        for (var j = 0; j < guideDropdown.items.length; j++)
            if (guideDropdown.items[j].text === keep) { guideDropdown.selection = j; break; }
    }

    function safeName(s) { return s.replace(/[\\\/:*?"<>|]/g, "").replace(/^\s+|\s+$/g, "") || "guides"; }

    function getImportMode() {
        var dialog = new Window("dialog", "Import Guides");
        dialog.orientation = "column";
        dialog.alignChildren = "center";
        dialog.add("statictext", undefined, "Add to this comp's guides, or replace them?");
        var g = dialog.add("group");
        var bM = g.add("button", undefined, "Merge"), bO = g.add("button", undefined, "Overwrite"), bC = g.add("button", undefined, "Cancel");
        bM.preferredSize.width = bO.preferredSize.width = 80;
        var result = null;
        bM.onClick = function () { result = "merge"; dialog.close(); };
        bO.onClick = function () { result = "overwrite"; dialog.close(); };
        bC.onClick = function () { dialog.close(); };
        dialog.show();
        return result;
    }

    // Reads any guide file version into { src: {id, name, w, h} | null, guides: [{h, px, pct, raw, pinned, color}] }.
    function readGuideFile(file) {
        file.encoding = "UTF-8";
        file.open("r");
        var text = file.read();
        file.close();
        var data;
        try { data = J.parse(text); } catch (e) { data = null; }
        if (!data || !(data instanceof Array || data.guides instanceof Array))
            throw new Error("\"" + displayName(file) + "\" is damaged or isn't a guide file.");
        var src = null, list = data, out = [];
        if (data && data.guides) {
            list = data.guides;
            src = data.comp ? data.comp : { w: data.w, h: data.h };    // 2.0 : 1.1
        }
        for (var i = 0; i < list.length; i++) {
            var g = list[i];
            var isH = (g.o || g.type) === "h";
            out.push({ h: isH, px: (g.px !== undefined) ? g.px : g.pos,
                       pct: !!g.pct, raw: (g.raw !== undefined) ? g.raw : g.pos,
                       pinned: !!g.pinned, color: g.color || null });
        }
        return { src: src, guides: out };
    }

    // ─── PLACEMENT ───────────────────────────────────────────────────────
    function dedupeKey(isH, v) { return (isH ? "h" : "v") + Math.round(v * 100); }

    // Returns { list: [{h, value, pct, pinned, color}], note, warn[] }.
    function plan(comp, file, mode) {
        var srcW = (file.src && file.src.w) || comp.width;
        var srcH = (file.src && file.src.h) || comp.height;
        var srcComp = null, warn = [], list = [], i;
        if (file.src && file.src.id) {
            try { srcComp = app.project.itemByID(file.src.id); } catch (e) {}
            if (srcComp && !(srcComp instanceof CompItem)) srcComp = null;
        }

        // Find how the source comp and this comp are nested, either way round.
        var M = null, via = "", flat = false;
        if ((mode === "auto" || mode === "match") && srcComp && srcComp !== comp) {
            var path = findPath(srcComp, comp, 0);
            if (path) {                                    // source contains this comp: source → this = inverse
                M = mInv(pathMatrix(srcComp, path, warn));
                via = pathLabel(srcComp, path) + " at " + timeStr(srcComp);
            } else if ((path = findPath(comp, srcComp, 0))) { // this comp contains the source
                M = pathMatrix(comp, path, warn);
                via = pathLabel(comp, path) + " at " + timeStr(comp);
            }
            if (path && (!M || Math.abs(M[0]*M[3] - M[1]*M[2]) < 1e-9)) { M = null; flat = true; }
        }
        if (mode === "match" && !M) {
            if (flat) throw new Error("A layer between these comps is scaled to 0% at the playhead, so there's no point to match. Move the playhead, or use Scale to fit.");
            if (!srcComp) throw new Error("Match through nesting needs the comp these guides came from, and this file doesn't point to one in this project (it may be from 1.x or another project). Re-export from the source comp, or use Scale to fit.");
            if (srcComp === comp) mode = "exact";
            else throw new Error("\"" + srcComp.name + "\" and \"" + comp.name + "\" aren't nested in each other, so there's no point to match. Use Scale to fit.");
        }
        if (mode === "auto" && flat) warn.push("A layer between these comps is scaled to 0% at the playhead, so the guides were scaled to fit instead of matched.");
        if (mode === "auto") mode = M ? "match" : ((srcW !== comp.width || srcH !== comp.height) ? "fit" : "exact");

        if (mode === "exact" || mode === "fit") {
            var sx = mode === "fit" ? comp.width / srcW : 1, sy = mode === "fit" ? comp.height / srcH : 1;
            for (i = 0; i < file.guides.length; i++) {
                var g = file.guides[i];
                // A percentage guide already fits any size; keep it a percentage when the build supports it.
                var s = g.h ? sy : sx;
                if (g.pct && HAS_POS_ENUM && mode === "fit") list.push({ h: g.h, value: g.raw, pct: true, pinned: g.pinned, color: g.color });
                // A pinned guide keeps its distance from the far edge (scaled with the comp in Scale to fit).
                else if (g.pinned && HAS_OPTIONS) list.push({ h: g.h, value: ((g.h ? srcH : srcW) - g.px) * s, pct: false, pinned: true, color: g.color });
                else list.push({ h: g.h, value: g.px * s, pct: false, pinned: false, color: g.color });
            }
            return { list: list, warn: warn, note: mode === "fit" ? ("scaled from " + srcW + "×" + srcH) : "same pixels" };
        }

        // Match: carry each guide line across. Lines stay lines only if the mapping keeps them axis-aligned.
        var skewed = false, seen = {};
        for (i = 0; i < file.guides.length; i++) {
            var gd = file.guides[i];
            var p0 = gd.h ? mPt(M, 0, gd.px) : mPt(M, gd.px, 0);
            var d = gd.h ? mVec(M, 1, 0) : mVec(M, 0, 1);
            var len = Math.sqrt(d[0]*d[0] + d[1]*d[1]) || 1;
            var newH;
            if (Math.abs(d[1]) / len < 1e-4) newH = true;          // runs left-right
            else if (Math.abs(d[0]) / len < 1e-4) newH = false;    // runs up-down (a 90° turn swaps them)
            else { skewed = true; break; }
            var v = newH ? p0[1] : p0[0], k = dedupeKey(newH, v);
            if (!seen[k]) { seen[k] = true; list.push({ h: newH, value: v, pct: false, pinned: false, color: gd.color }); }
        }
        if (skewed) {
            // Rotated: lines can't stay parallel to the frame, but crossing points can land exactly.
            list = []; seen = {};
            var Hs = [], Vs = [], a, b;
            for (i = 0; i < file.guides.length; i++) (file.guides[i].h ? Hs : Vs).push(file.guides[i]);
            if (!Hs.length || !Vs.length) throw new Error("The layer path is rotated, so guides can't stay straight, and these guides don't cross each other, so there are no points to carry over.");
            for (a = 0; a < Hs.length; a++) for (b = 0; b < Vs.length; b++) {
                var pt = mPt(M, Vs[b].px, Hs[a].px), kh = dedupeKey(true, pt[1]), kv = dedupeKey(false, pt[0]);
                if (!seen[kv]) { seen[kv] = true; list.push({ h: false, value: pt[0], pct: false, pinned: false, color: Vs[b].color }); }
                if (!seen[kh]) { seen[kh] = true; list.push({ h: true, value: pt[1], pct: false, pinned: false, color: Hs[a].color }); }
            }
            warn.push("The path is rotated, so guides were placed through each crossing point instead of as the original lines.");
        }
        return { list: list, warn: warn, note: "matched through " + via };
    }

    function timeStr(c) { return timeToCurrentFormat(c.time, c.frameRate); }

    function doImport(comp, fileObj, mode, writeMode) {
        var file = readGuideFile(fileObj);
        var p = plan(comp, file, mode);                     // throws before anything changes
        app.beginUndoGroup("Import Guides");
        var added = 0, failed = 0;
        try {
            if (writeMode === "overwrite") removeAllGuidesFromComp(comp);
            for (var i = 0; i < p.list.length; i++) {
                var g = p.list[i];
                if (addGuideSafe(comp, g.h, g.value, g)) added++; else failed++;
            }
        } finally {
            app.endUndoGroup();
        }
        var msg = "Imported " + added + " guide(s) from " + displayName(fileObj) + ", " + p.note + ".";
        if (failed) msg += " " + failed + " couldn't be added.";
        setStatus(msg);
        if (p.warn.length) alert(scriptName + "\n\n" + uniq(p.warn).join("\n"));
    }

    function uniq(a) { var o = [], s = {}; for (var i = 0; i < a.length; i++) if (!s[a[i]]) { s[a[i]] = 1; o.push(a[i]); } return o; }

    function activeComp(msg) {
        var c = app.project.activeItem;
        if (!(c instanceof CompItem)) { alert(msg || "Please open a composition first."); return null; }
        return c;
    }

    // ─── ACTIONS ─────────────────────────────────────────────────────────
    refreshList();
    btnRefresh.onClick = function () { refreshList(); setStatus("List refreshed."); };

    btnExport.onClick = function () {
        try {
            var comp = activeComp();
            if (!comp) return;
            if (!comp.guides.length) { alert("No guides found in the active composition to export."); return; }

            var guides = [];
            for (var i = 0; i < comp.guides.length; i++) {
                var g = readGuide(comp, i), isH = guideIsH(g);
                var px = guidePx(comp, g);
                guides.push({ o: isH ? "h" : "v", px: px, frac: px / (isH ? comp.height : comp.width),
                              pct: guideIsPct(g), raw: g.position, pinned: g.pinned === true,
                              color: (g.color && g.color.length === 3) ? [g.color[0], g.color[1], g.color[2]] : null });
            }

            var folder = getGuideFolder(), base = safeName(comp.name), n = 1;
            var f = new File(folder.fsName + "/" + base + ".guides");
            while (f.exists) { n++; f = new File(folder.fsName + "/" + base + " " + n + ".guides"); }
            f.encoding = "UTF-8";
            if (!f.open("w")) { alert("Could not open file for writing:\n" + f.fsName); return; }
            f.write(J.stringify({ v: 2, app: app.version,
                comp: { id: comp.id, name: comp.name, w: comp.width, h: comp.height, time: comp.time },
                guides: guides }));
            f.close();

            refreshList(displayName(f));
            var hN = 0; for (i = 0; i < guides.length; i++) if (guides[i].o === "h") hN++;
            setStatus("Exported " + hN + " horizontal and " + (guides.length - hN) + " vertical guide(s) to " + displayName(f) +
                      (app.project.file ? "." : " in Documents/Let's Be Guided (project not saved)."));
        } catch (e) {
            alert("Export failed: " + e.toString() + (e.line ? (" (line " + e.line + ")") : ""));
        }
    };

    btnImport.onClick = function () {
        try {
            var comp = activeComp("Please open the composition to import guides into.");
            if (!comp) return;
            if (!guideDropdown.selection || !currentFiles.length) { alert("No guide file selected."); return; }
            var f = currentFiles[guideDropdown.selection.index];
            if (!f.exists) { refreshList(); alert("That guide file no longer exists. List refreshed."); return; }
            var writeMode = getImportMode();
            if (!writeMode) { setStatus("Import cancelled."); return; }
            var mode = MODES[modeDropdown.selection.index];
            doImport(comp, f, mode, writeMode);
            last = { file: f, mode: mode };
        } catch (e) {
            alert("Import failed: " + (e.message || e.toString()));
        }
    };

    btnResync.onClick = function () {
        try {
            if (!last || !last.file.exists) { alert("Import a guide file first, then Re-sync recalculates it at the playhead."); return; }
            var comp = activeComp();
            if (!comp) return;
            doImport(comp, last.file, last.mode, "overwrite");
        } catch (e) {
            alert("Re-sync failed: " + (e.message || e.toString()));
        }
    };

    btnRename.onClick = function () {
        try {
            if (!guideDropdown.selection || !currentFiles.length) { alert("No guide file selected."); return; }
            var f = currentFiles[guideDropdown.selection.index];
            if (!f.exists) { refreshList(); return; }
            var oldName = displayName(f);
            var newName = prompt("Rename this guide file to:", oldName, "Rename Guides");
            if (!newName || newName === oldName) return;
            newName = safeName(newName);
            if (new File(getGuideFolder().fsName + "/" + newName + ".guides").exists) { alert("A guide file named \"" + newName + "\" already exists."); return; }
            if (f.rename(newName + ".guides")) { refreshList(newName); setStatus("Renamed to " + newName + "."); }
            else alert("Couldn't rename. Make sure the file isn't open in another app.");
        } catch (e) {
            alert("Rename failed: " + e.toString());
        }
    };

    btnClearFiles.onClick = function () {
        try {
            var files = getGuideFolder().getFiles("*.guides");
            if (!files.length) { setStatus("No guide files to clear."); return; }
            if (!confirm("Delete all " + files.length + " guide file(s) in\n" + getGuideFolder().fsName + "?\nThis can't be undone.")) return;
            var removed = 0;
            for (var i = 0; i < files.length; i++) if (files[i].remove()) removed++;
            last = null;
            refreshList();
            setStatus("Cleared " + removed + " guide file(s).");
        } catch (e) {
            alert("Clear failed: " + e.toString());
        }
    };

    btnClearCompGuides.onClick = function () {
        try {
            var comp = activeComp();
            if (!comp) return;
            if (!comp.guides.length) { setStatus("This comp has no guides to clear."); return; }
            app.beginUndoGroup("Clear Comp Guides");
            removeAllGuidesFromComp(comp);
            app.endUndoGroup();
            setStatus("Cleared all guides from " + comp.name + ".");
        } catch (e) {
            alert("Clear failed: " + e.toString());
        }
    };

    // ─── BATCH ───────────────────────────────────────────────────────────
    btnBatch.onClick = function () {
        try {
            if (!guideDropdown.selection || !currentFiles.length) { alert("No guide file selected."); return; }
            var f = currentFiles[guideDropdown.selection.index], comps = [], i;
            for (i = 0; i < app.project.selection.length; i++)
                if (app.project.selection[i] instanceof CompItem) comps.push(app.project.selection[i]);
            if (!comps.length) { alert("Select one or more comps in the Project panel first."); return; }
            var writeMode = getImportMode();
            if (!writeMode) return;
            var mode = MODES[modeDropdown.selection.index], ok = 0, errs = [];
            var file = readGuideFile(f), warn = [];
            app.beginUndoGroup("Import Guides to Comps");
            try {
                for (i = 0; i < comps.length; i++) {
                    try {
                        var p = plan(comps[i], file, mode);
                        if (writeMode === "overwrite") removeAllGuidesFromComp(comps[i]);
                        for (var k = 0; k < p.list.length; k++) addGuideSafe(comps[i], p.list[k].h, p.list[k].value, p.list[k]);
                        warn = warn.concat(p.warn);
                        ok++;
                    } catch (e) { errs.push(comps[i].name + ": " + (e.message || e)); }
                }
            } finally { app.endUndoGroup(); }
            setStatus("Applied " + displayName(f) + " to " + ok + " of " + comps.length + " comp(s).");
            if (errs.length || warn.length) alert(scriptName + "\n\n" + uniq(errs.concat(warn)).join("\n"));
        } catch (e) {
            alert("Batch import failed: " + (e.message || e.toString()));
        }
    };

    // ─── MAKE ────────────────────────────────────────────────────────────
    function frameGuides(w, h, r) {                       // centred box of aspect r inside w×h
        if (w / h > r) { var bw = h * r; return [{ h: false, value: (w - bw) / 2 }, { h: false, value: (w + bw) / 2 }]; }
        var bh = w / r; return [{ h: true, value: (h - bh) / 2 }, { h: true, value: (h + bh) / 2 }];
    }

    function askGrid() {
        var d = new Window("dialog", "Column grid");
        d.alignChildren = ["fill", "top"];
        function row(label, def) {
            var g = d.add("group"); g.add("statictext", undefined, label).preferredSize.width = 90;
            var e = g.add("edittext", undefined, def); e.characters = 6; return e;
        }
        var eC = row("Columns", "12"), eR = row("Rows", "0"), eG = row("Gutter (px)", "20"), eM = row("Margin (px)", "80");
        var b = d.add("group"); b.alignment = "right";
        var ok = false;
        b.add("button", undefined, "OK", { name: "ok" }).onClick = function () { ok = true; d.close(); };
        b.add("button", undefined, "Cancel", { name: "cancel" });
        d.show();
        if (!ok) return null;
        return { c: Math.max(0, parseInt(eC.text, 10) || 0), r: Math.max(0, parseInt(eR.text, 10) || 0),
                 g: Math.max(0, parseFloat(eG.text) || 0), m: Math.max(0, parseFloat(eM.text) || 0) };
    }

    function gridAxis(len, n, gut, mar, isH, out) {
        if (n < 1) return;
        out.push({ h: isH, value: mar }); out.push({ h: isH, value: len - mar });
        var cell = (len - 2 * mar - gut * (n - 1)) / n;
        if (cell <= 0) throw new Error("Margins and gutters are wider than the comp.");
        for (var i = 1; i < n; i++) {
            var x = mar + i * cell + (i - 1) * gut;
            out.push({ h: isH, value: x });
            if (gut > 0) out.push({ h: isH, value: x + gut });
        }
    }

    // Comp-space bounds of a layer at the playhead (its four corners through the transform chain).
    function layerBounds(comp, L, warn) {
        var r;
        try { r = L.sourceRectAtTime(comp.time, false); } catch (e) { r = null; }
        if (!r || (!r.width && !r.height)) r = { left: 0, top: 0, width: L.width || comp.width, height: L.height || comp.height };
        var m = layerMatrix(L, comp.time, warn);
        var pts = [mPt(m, r.left, r.top), mPt(m, r.left + r.width, r.top), mPt(m, r.left, r.top + r.height), mPt(m, r.left + r.width, r.top + r.height)];
        var b = { l: pts[0][0], r: pts[0][0], t: pts[0][1], b: pts[0][1] };
        for (var i = 1; i < 4; i++) {
            b.l = Math.min(b.l, pts[i][0]); b.r = Math.max(b.r, pts[i][0]);
            b.t = Math.min(b.t, pts[i][1]); b.b = Math.max(b.b, pts[i][1]);
        }
        return b;
    }

    btnMake.onClick = function () {
        try {
            var comp = activeComp();
            if (!comp) return;
            var w = comp.width, h = comp.height, list = [], warn = [], kind = genDropdown.selection.text, i;
            switch (genDropdown.selection.index) {
                case 0: list = [{ h: false, value: w / 2 }, { h: true, value: h / 2 }]; break;
                case 1: list = [{ h: false, value: w / 3 }, { h: false, value: w * 2 / 3 }, { h: true, value: h / 3 }, { h: true, value: h * 2 / 3 }]; break;
                case 2: var phi = 0.381966;
                        list = [{ h: false, value: w * phi }, { h: false, value: w * (1 - phi) }, { h: true, value: h * phi }, { h: true, value: h * (1 - phi) }]; break;
                case 3: var fr = [0.05, 0.95, 0.1, 0.9];
                        for (i = 0; i < 4; i++) { list.push({ h: false, value: w * fr[i] }); list.push({ h: true, value: h * fr[i] }); } break;
                case 4: var gp = askGrid(); if (!gp) return;
                        gridAxis(w, gp.c, gp.g, gp.m, false, list); gridAxis(h, gp.r, gp.g, gp.m, true, list); break;
                case 5: list = frameGuides(w, h, 9 / 16); break;
                case 6: list = frameGuides(w, h, 4 / 5); break;
                case 7: list = frameGuides(w, h, 1); break;
                case 8: list = frameGuides(w, h, 16 / 9); break;
                case 9: list = frameGuides(w, h, 2.39); break;
                case 10: case 11:
                    if (!comp.selectedLayers.length) { alert("Select one or more layers first."); return; }
                    for (i = 0; i < comp.selectedLayers.length; i++) {
                        var b = layerBounds(comp, comp.selectedLayers[i], warn);
                        if (genDropdown.selection.index === 10)
                            list.push({ h: false, value: b.l }, { h: false, value: b.r }, { h: true, value: b.t }, { h: true, value: b.b });
                        else list.push({ h: false, value: (b.l + b.r) / 2 }, { h: true, value: (b.t + b.b) / 2 });
                    }
                    break;
            }
            app.beginUndoGroup("Make Guides");
            var added = 0;
            try { for (i = 0; i < list.length; i++) if (addGuideSafe(comp, list[i].h, list[i].value)) added++; }
            finally { app.endUndoGroup(); }
            setStatus("Added " + added + " guide(s): " + kind.replace("…", "") + ".");
            if (warn.length) alert(scriptName + "\n\n" + uniq(warn).join("\n"));
        } catch (e) {
            alert("Make failed: " + (e.message || e.toString()));
        }
    };

    // ─── TIDY ────────────────────────────────────────────────────────────
    function snapshot(comp) {
        var out = [];
        for (var i = 0; i < comp.guides.length; i++) {
            var g = readGuide(comp, i);
            out.push({ h: guideIsH(g), px: guidePx(comp, g), pct: guideIsPct(g), raw: g.position, pinned: g.pinned === true,
                       color: (g.color && g.color.length === 3) ? [g.color[0], g.color[1], g.color[2]] : null });
        }
        return out;
    }

    function rebuild(comp, list) {
        removeAllGuidesFromComp(comp);
        for (var i = 0; i < list.length; i++) {
            var g = list[i];
            var far = (g.h ? comp.height : comp.width) - g.px;   // pinned guides are set by distance from the far edge
            addGuideSafe(comp, g.h, g.pct ? g.raw : (g.pinned && HAS_OPTIONS ? far : g.px), g);
        }
    }

    function bakeToLayer(comp, guides) {
        var L = comp.layers.addShape();
        L.name = "Guides (baked)";
        L.guideLayer = true;
        L.label = 0;
        var root = L.property("ADBE Root Vectors Group");
        for (var i = 0; i < guides.length; i++) {
            var g = guides[i];
            var grp = root.addProperty("ADBE Vector Group");
            grp.name = (g.h ? "H " : "V ") + Math.round(g.px * 100) / 100;
            var vecs = grp.property("ADBE Vectors Group");
            var sh = new Shape();
            sh.vertices = g.h ? [[0, g.px], [comp.width, g.px]] : [[g.px, 0], [g.px, comp.height]];
            sh.closed = false;
            vecs.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(sh);
            var st = vecs.addProperty("ADBE Vector Graphic - Stroke");
            st.property("ADBE Vector Stroke Color").setValue(g.color || [0.18, 0.85, 1]);
            st.property("ADBE Vector Stroke Width").setValue(1);
        }
        // Shape layers sit centred on the comp; zero the offset so the lines land on the guides.
        L.transform.anchorPoint.setValue([0, 0]);
        L.transform.position.setValue([0, 0]);
        return L;
    }

    btnTidy.onClick = function () {
        try {
            var comp = activeComp();
            if (!comp) return;
            if (!comp.guides.length) { setStatus("This comp has no guides."); return; }
            var list = snapshot(comp), before = list.length, i, idx = tidyDropdown.selection.index;
            var dx = 0, dy = 0;
            if (idx === 4) {
                var s = prompt("Nudge all guides by x, y pixels (e.g. 10, -20):", "0, 0", "Nudge guides");
                if (!s) return;
                var parts = s.split(",");
                dx = parseFloat(parts[0]) || 0; dy = parseFloat(parts[1]) || 0;
            }
            app.beginUndoGroup("Tidy Guides");
            try {
                if (idx === 5) { bakeToLayer(comp, list); setStatus("Baked " + list.length + " guide(s) into a guide layer (it won't render)."); return; }
                var out = [], seen = {};
                for (i = 0; i < list.length; i++) {
                    var g = list[i];
                    if (idx === 0) {
                        var k = dedupeKey(g.h, g.px);
                        if (seen[k]) continue; seen[k] = true;
                    } else if (idx === 1) {
                        g.px = Math.round(g.px); g.pct = false;
                    } else if (idx === 2 && !g.h) {
                        g.px = comp.width - g.px; g.pct = false;
                    } else if (idx === 3 && g.h) {
                        g.px = comp.height - g.px; g.pct = false;
                    } else if (idx === 4) {
                        g.px += g.h ? dy : dx; g.pct = false;
                    }
                    out.push(g);
                }
                rebuild(comp, out);
                setStatus(TIDY[idx].replace("…", "") + ": " + before + " → " + out.length + " guide(s).");
            } finally { app.endUndoGroup(); }
        } catch (e) {
            alert("Tidy failed: " + (e.message || e.toString()));
        }
    };

    DP.footer(win, { id: "guided", name: scriptName, version: VERSION });

    win.onResizing = win.onResize = function () { win.layout.resize(); };
    if (win instanceof Window) { win.center(); win.show(); }
    else { win.layout.layout(true); win.layout.resize(); }

})(this);
