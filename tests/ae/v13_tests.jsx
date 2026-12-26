// Sinew 1.3 live AE test harness
(function () {
var DIR = "~/Claude/Sinew/test";
$.global.SINEW_HEADLESS = true;
var out = [], pass = 0, fail = 0, made = [];
function log(s) { out.push(s); }
function prog(s) { var pf = new File(DIR + "/v13_progress.txt"); pf.open("a"); pf.writeln(new Date().toTimeString().slice(0,8) + " " + s); pf.close(); }
prog("start");
function ok(c, m) { if (c) { pass++; log("PASS " + m); } else { fail++; log("FAIL " + m); } }
function near(a, b, tol) { if (a instanceof Array) { for (var i = 0; i < Math.min(a.length, b.length); i++) if (!(Math.abs(a[i] - b[i]) <= tol)) return false; return true; } return Math.abs(a - b) <= tol; }
function f2(v) { if (v instanceof Array) { var o = []; for (var i = 0; i < v.length; i++) o.push(Math.round(v[i] * 100) / 100); return "[" + o.join(",") + "]"; } return Math.round(v * 100) / 100; }
function dist(a, b) { var dx = a[0] - b[0], dy = a[1] - b[1]; return Math.sqrt(dx * dx + dy * dy); }
try { $.evalFile(new File(DIR + "/Sinew.jsx")); } catch (e) { log("FAIL load: " + e.message + " line " + e.line); }
log("Sinew " + (Sinew && Sinew.version));
function TG(L) { return L.property("ADBE Transform Group"); }
function POS(L) { return TG(L).property("ADBE Position"); }
function ROTp(L) { return TG(L).property("ADBE Rotate Z"); }
function SCL(L) { return TG(L).property("ADBE Scale"); }
function OPA(L) { return TG(L).property("ADBE Opacity"); }
function FX(L, n) { return L.property("ADBE Effect Parade").property(n).property(1); }
function mkComp(name) { var c = app.project.items.addComp("SNWTEST " + name, 1920, 1080, 1, 10, 30); made.push(c); $.global.SINEW_COMP = c; c.time = 0; c.openInViewer(); prog("comp " + name); return c; }
function solid(c, name, w, h, x, y) { var L = c.layers.addSolid([0.5 + Math.random() * 0.4, 0.5, 0.6], name, w, h, 1); L.name = name; POS(L).setValue([x, y]); return L; }
function L(c, n) { for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).name === n) return c.layer(i); return null; }
var probeN = 0;
function probe(c) {
    var p = L(c, "PROBE"); if (p) return p;
    p = c.layers.addNull(); p.name = "PROBE"; p.enabled = false;
    var fx = p.property("ADBE Effect Parade");
    fx.addProperty("ADBE Point Control").name = "P"; fx.addProperty("ADBE Slider Control").name = "S";
    return p;
}
function ev2(c, expr, t) { var p = FX(probe(c), "P"); p.expression = expr; var v = p.valueAtTime(t, false); var er = p.expressionError; p.expression = ""; if (er) throw new Error("probe: " + er + " :: " + expr); return v; }
function ev1(c, expr, t) { var p = FX(probe(c), "S"); p.expression = expr; var v = p.valueAtTime(t, false); var er = p.expressionError; p.expression = ""; if (er) throw new Error("probe: " + er + " :: " + expr); return v; }
function q(s) { return '"' + s.replace(/"/g, '\\"') + '"'; }
function wpt(c, n, t) { return ev2(c, "var l = thisComp.layer(" + q(n) + "); l.toComp(l.anchorPoint)", t); }
function wrot(c, n, t) { return ev1(c, "var l = thisComp.layer(" + q(n) + "), o = l.toComp([0,0]), x = l.toComp([100,0]); Math.atan2(x[1]-o[1], x[0]-o[0])*180/Math.PI", t); }
function local(c, n, xy, t) { return ev2(c, "thisComp.layer(" + q(n) + ").fromComp([" + xy[0] + "," + xy[1] + "])", t); }
function layerPtW(c, n, lp, t) { return ev2(c, "thisComp.layer(" + q(n) + ").toComp([" + lp[0] + "," + lp[1] + "])", t); }
function R(cmd, names, opts) {
    prog("  run " + cmd);
    try { var r = Sinew.run(cmd, names, opts); log("  " + cmd + " -> " + r); return r; }
    catch (e) { fail++; log("FAIL run " + cmd + ": " + e.message + (e.line ? " (line " + e.line + ")" : "")); return null; }
}
function errScan(c, label) {
    var errs = [];
    function walk(g, Ln) {
        for (var j = 1; j <= g.numProperties; j++) {
            var pr = g.property(j);
            if (pr.propertyType === PropertyType.PROPERTY) { if (pr.canSetExpression && pr.expression !== "" && pr.expressionEnabled && pr.expressionError) errs.push(Ln + "/" + pr.name + ": " + pr.expressionError); }
            else walk(pr, Ln);
        }
    }
    for (var i = 1; i <= c.numLayers; i++) if (c.layer(i).name !== "PROBE") walk(c.layer(i), c.layer(i).name);
    ok(errs.length === 0, label + ": no expression errors" + (errs.length ? " — " + errs.slice(0, 4).join(" | ") : ""));
}
function sinewExprs(c) {
    var n = 0;
    function walk(g) { for (var j = 1; j <= g.numProperties; j++) { var pr = g.property(j); if (pr.propertyType === PropertyType.PROPERTY) { if (pr.canSetExpression && pr.expression.indexOf("Sinew") >= 0) n++; } else walk(pr); } }
    for (var i = 1; i <= c.numLayers; i++) walk(c.layer(i));
    return n;
}

// One picture per check: only the one-piece drawing is on. v13_look.py finds the middle of the red and blue dots and compares them with the rigged elbow and hand.
var shots = [], nShot = 0;
function look(c, skin, side, t, why, mid, end) {
    var i, on = [], n = "s" + (++nShot), bg = c.bgColor; for (i = 1; i <= c.numLayers; i++) { on[i] = c.layer(i).enabled; c.layer(i).enabled = c.layer(i).name === skin; }
    var f = new File(DIR + "/shots/" + n + ".png"), e = wpt(c, mid || side + " Forearm", t), h = wpt(c, end || side + " Hand", t); c.saveFrameToPng(t, f); for (i = 0; i < 80 && !f.exists; i++) $.sleep(100); $.sleep(120);
    for (i = 1; i <= c.numLayers; i++) c.layer(i).enabled = on[i]; shots.push([n, f2(e[0]), f2(e[1]), f2(h[0]), f2(h[1]), 0, why].join("\t"));
}
function op(c, n, t) { return OPA(L(c, n)).valueAtTime(t === undefined ? c.time : t, false); }
function drawArm(c, name, A, E, T) {
    var S = c.layers.addShape(); S.name = name; TG(S).property("ADBE Anchor Point").setValue([0, 0]); POS(S).setValue([0, 0]);
    var root = S.property("ADBE Root Vectors Group");
    function dot(pt, r, col) { var g = root.addProperty("ADBE Vector Group"), gi = g.propertyIndex, v = root.property(gi).property("ADBE Vectors Group"), e = v.addProperty("ADBE Vector Shape - Ellipse"); e.property("ADBE Vector Ellipse Size").setValue([r * 2, r * 2]); e.property("ADBE Vector Ellipse Position").setValue(pt); root.property(gi).property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill").property("ADBE Vector Fill Color").setValue(col); }
    dot(E, 26, [1, 0, 0, 1]); dot(T, 22, [0, 0, 1, 1]); dot(A, 22, [0, 1, 0, 1]);
    var g = root.addProperty("ADBE Vector Group"), gi = g.propertyIndex, sh = new Shape(); sh.vertices = [A, E, T]; sh.inTangents = sh.outTangents = [[0, 0], [0, 0], [0, 0]]; sh.closed = false;
    root.property(gi).property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape").setValue(sh);
    var st = root.property(gi).property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke"); st.property("ADBE Vector Stroke Width").setValue(100); st.property("ADBE Vector Stroke Color").setValue([.6, .6, .6, 1]);
    return S;
}
function arm(c, side, x, bend) {
    solid(c, side + " Upper Arm", 90, 260, x, 330); solid(c, side + " Forearm", 80, 260, x + bend, 550); solid(c, side + " Hand", 90, 90, x + bend * 1.4, 700);
    R("rigLimb", [side + " Upper Arm", side + " Forearm", side + " Hand"]);
    var S = drawArm(c, side + " ArmSkin", wpt(c, side + " Upper Arm", 0), wpt(c, side + " Forearm", 0), wpt(c, side + " Hand", 0)); return "SNW " + side + " Hand IK";
}
function T_(name, f) { try { prog(name); f(); } catch (e) { fail++; log("FAIL " + name + " stopped: " + e.message + " (line " + e.line + ")"); } }
var P0 = [[260, 40], [300, -260], [-300, -200], [60, -330], [-180, 60], [420, 200]];
T_("skin link", function () {
    var c = mkComp("skin"), k, C = arm(c, "L", 960, 40), S = "L ArmSkin", F; look(c, S, "L", 0, "before linking"); R("skinLink", [C, S]); errScan(c, "after linking"); look(c, S, "L", 0, "just linked");
    ok(near(op(c, S), 100, .01) && near(op(c, "L Upper Arm"), 0, .01) && near(op(c, "L Forearm"), 0, .01) && near(op(c, "L Hand"), 100, .01), "one drawing shows, the pieces hide, the hand stays");
    F = L(c, C); var home = POS(F).value; for (k = 0; k < P0.length; k++) POS(F).setValueAtTime(k + 1, [home[0] + P0[k][0], home[1] + P0[k][1]]); POS(F).setValueAtTime(0, home);
    for (k = 1; k <= P0.length; k++) look(c, S, "L", k, "pose " + k); FX(F, "Sinew Flip Bend").setValue(1); for (k = 1; k <= 3; k++) look(c, S, "L", k, "other bend, pose " + k); FX(F, "Sinew Flip Bend").setValue(0);
    ROTp(L(c, "L Upper Arm")).setValue(-70); ROTp(L(c, "L Forearm")).setValue(-50); var B = [0, 25, 50, 75]; for (k = 0; k < 4; k++) { FX(F, "Sinew IK-FK").setValue(B[k]); look(c, S, "L", 1, "IK/FK " + B[k]); }
    FX(F, "Sinew IK-FK").setValue(100); errScan(c, "after posing"); var d = R("doctor", []); ok(/healthy/.test(d), "Rig Doctor is happy");
    FX(F, "Sinew Skin").setValue(0); ok(near(op(c, S), 0, .01) && near(op(c, "L Upper Arm"), 100, .01) && near(op(c, "L Forearm"), 100, .01), "untick shows the pieces"); FX(F, "Sinew Skin").setValue(1);
    c.time = 2; R("skinLink", [S, C]); c.time = 0; var n = 0, fx = L(c, S).property("ADBE Effect Parade"); for (k = 1; k <= fx.numProperties; k++) if (fx.property(k).matchName === "DPRA Sinew Skin") n++; ok(n === 1, "linking again adds no second effect"); look(c, S, "L", 3, "linked again");
    R("bake", []); look(c, S, "L", 3, "baked"); R("unbake", []);
    c.time = 1; var w = wpt(c, "L Hand", 1); R("removeRig", [C]); ok(sinewExprs(c) === 0, "Remove Rig leaves no Sinew expression (" + sinewExprs(c) + ")"); L(c, C).remove(); errScan(c, "controller deleted"); ok(near(op(c, S, 1), 100, .01) && near(wpt(c, "L Hand", 1), w, .5), "the pose stays"); look(c, S, "L", 1, "rig removed, controller deleted");
});
function carried(kind) { T_("carried " + kind, function () {
    var c = mkComp("carried"), C, k, S = "R ArmSkin", root, L1, F; C = arm(c, "R", 700, -50);
    if (kind !== "shape") { var i = L(c, S).index, pc = c.layers.precompose([i], "SNWTEST " + S, true); made.push(pc); L(c, "SNWTEST " + S) && (L(c, "SNWTEST " + S).name = S); if (kind === "collapsed") L(c, S).collapseTransformation = true; }
    R("skinLink", [C, S]); root = c.layers.addNull(); root.name = "ROOT"; POS(root).setValue([960, 540]); L1 = ["R Upper Arm", S, C]; for (k = 0; k < 3; k++) L(c, L1[k]).parent = root;
    F = L(c, C); var v = POS(F).value; POS(F).setValueAtTime(0, v); POS(F).setValueAtTime(1, [v[0] + 260, v[1] - 220]); var X = [[[60, 60], 0], [[100, 100], 35], [[-100, 100], 0], [[-70, 70], -50]];
    for (k = 0; k < 4; k++) { SCL(root).setValue(X[k][0]); ROTp(root).setValue(X[k][1]); look(c, S, "R", 1, kind + " carried, scale " + X[k][0].join() + " turn " + X[k][1]); } errScan(c, "carried " + kind); c.time = 0.5; R("skinLink", [C, S]); c.time = 0; look(c, S, "R", 1, kind + ", linked again while turned");
    c.time = 1; R("removeRig", [C]); ok(sinewExprs(c) === 0, "nothing of Sinew left"); L(c, C).remove(); ROTp(root).setValue(20); SCL(root).setValue([90, 90]); look(c, S, "R", 1, kind + ", rig removed, then carried"); errScan(c, "carried, removed");
}); }
carried("shape"); carried("raster"); carried("collapsed");
T_("doctor sees a changed switch", function () { var c = mkComp("switch"), C = arm(c, "L", 960, 40), S = "L ArmSkin"; made.push(c.layers.precompose([L(c, S).index], "SNWTEST sw", true)); L(c, "SNWTEST sw").name = S; R("skinLink", [C, S]); L(c, S).collapseTransformation = true; ok(/Run Skin Link again/.test(R("doctor", [])), "Rig Doctor says to link again"); R("skinLink", [C, S]); ok(/healthy/.test(R("doctor", [])), "and is happy after"); });
T_("a walk", function () {
    var c = mkComp("walk"), k, N = []; solid(c, "Body", 160, 260, 960, 300); solid(c, "L Thigh", 90, 220, 930, 510); solid(c, "L Shin", 80, 220, 940, 690); solid(c, "L Foot", 120, 50, 960, 810); solid(c, "R Thigh", 90, 220, 990, 510); solid(c, "R Shin", 80, 220, 1000, 690); solid(c, "R Foot", 120, 50, 1020, 810);
    R("rigLimb", ["Body", "L Thigh", "L Shin", "L Foot"]); R("rigLimb", ["Body", "R Thigh", "R Shin", "R Foot"]); drawArm(c, "L LegSkin", wpt(c, "L Thigh", 0), wpt(c, "L Shin", 0), wpt(c, "L Foot", 0)); R("skinLink", ["SNW L Foot IK", "L LegSkin"]); R("walk", ["SNW L Foot IK", "SNW R Foot IK", "Body"]); errScan(c, "walk with skin");
    for (k = 0; k < 6; k++) { look(c, "L LegSkin", "L", k * .17, "walk at " + k * .17, "L Shin", "L Foot"); } var b = R("benchmark", []); log("speed: " + b);
});
T_("plain refusals", function () {
    var c = mkComp("refuse"), C = arm(c, "L", 960, 40), t = [[[C, "L Forearm"], /own pieces/], [["L Hand", "L ArmSkin"], /limb controller/]], k; for (k = 0; k < 2; k++) { var m = ""; try { Sinew.run("skinLink", t[k][0]); } catch (e) { m = e.message; } ok(t[k][1].test(m), "refused: " + m); }
    OPA(L(c, "L ArmSkin")).expression = "50"; var m2 = ""; try { Sinew.run("skinLink", [C, "L ArmSkin"]); } catch (e) { m2 = e.message; } ok(/own opacity/.test(m2), "your own expression is left alone: " + m2); ok(OPA(L(c, "L ArmSkin")).expression === "50", "and unchanged");
});
T_("hand poses", function () {
    var c = mkComp("hands"), C = arm(c, "L", 960, 40), k, j, N = ["L Hand", "L Pose Open", "L Pose Point", "L Pose Fist"]; for (k = 1; k < 4; k++) solid(c, N[k], 90, 90, 1010, 700); L(c, "L Pose Fist").moveToEnd(); L(c, "L Pose Point").moveBefore(L(c, "L Pose Fist")); L(c, "L Pose Open").moveBefore(L(c, "L Pose Point")); OPA(L(c, "L Pose Point")).setValue(80);
    var at0 = wpt(c, "L Pose Open", 0); R("handPoses", ["L Pose Fist", C, "L Pose Open", "L Pose Point"]); ok(near(wpt(c, "L Pose Open", 0), at0, .1), "drawings stay where they were"); var s = FX(L(c, C), "Sinew Hand Pose"), full = [100, 100, 80, 100];
    for (k = 1; k <= 4; k++) { s.setValue(k); var o = []; for (j = 0; j < 4; j++) o.push(op(c, N[j])); var good = true; for (j = 0; j < 4; j++) if (!near(o[j], j === k - 1 ? full[j] : 0, .01)) good = false; ok(good, "number " + k + " shows only " + N[k - 1] + " " + f2(o)); }
    s.setValueAtTime(0, 1); s.setValueAtTime(1, 3); s.setInterpolationTypeAtKey(1, KeyframeInterpolationType.HOLD); ok(near(op(c, N[0], .9), 100, .01) && near(op(c, N[2], 1), 80, .01), "it can be keyed"); POS(L(c, C)).setValue([1200, 500]); ok(near(wpt(c, "L Pose Point", 0), wpt(c, "L Hand", 0), 160), "drawings travel with the hand"); errScan(c, "hands"); s.removeKey(2); s.removeKey(1); s.setValue(3);
    R("skinLink", [C, "L ArmSkin"]); errScan(c, "hands and skin together"); ok(near(op(c, N[2]), 80, .01) && near(op(c, "L ArmSkin"), 100, .01), "hand drawings and one-piece arm work together"); R("removeRig", [C]); L(c, C).remove(); errScan(c, "hands removed"); ok(near(op(c, N[2]), 80, .01) && near(op(c, N[0]), 0, .01), "Remove Rig keeps the chosen hand");
});
T_("blink", function () {
    var c = mkComp("blink"), k, sh = 0, other = 0, v, w, was = 100, nBl = 0; solid(c, "L Eye", 80, 80, 800, 500); solid(c, "R Eye", 80, 80, 1000, 500); var B = c.layers.addShape(); B.name = "Moving"; R("blink", ["L Eye", "R Eye"]); errScan(c, "blink");
    for (k = 0; k < 300; k++) { v = SCL(L(c, "L Eye")).valueAtTime(k / 30, false)[1]; w = SCL(L(c, "R Eye")).valueAtTime(k / 30, false)[1]; if (Math.abs(v - w) > .001) other++; if (v < 60 && was >= 60) nBl++; was = v; if (v < sh || !k) sh = v; } ok(other === 0, "both eyes blink on the same frames (" + other + " apart)"); ok(nBl >= 2 && nBl <= 4, nBl + " blinks in ten seconds"); ok(sh < 40, "the eye closes, to " + f2(sh));
});
T_("panel", function () { $.global.SINEW_HEADLESS = false; var seen = null; $.global.__sinewUITest = function (w, st) { seen = { w: w, st: st }; }; $.evalFile(new File(DIR + "/Sinew.jsx")); $.global.__sinewUITest = null; $.global.SINEW_HEADLESS = true; var names = []; (function walk(g) { for (var i = 0; i < g.children.length; i++) { var x = g.children[i]; if (x.type === "button" || x.text) names.push(x.text); if (x.children && x.children.length) walk(x); } })(seen.w); var s = names.join("|"); ok(/Skin Link/.test(s) && /Hand Poses/.test(s), "both buttons are in the panel");
    var c = mkComp("panel"), C = arm(c, "L", 960, 40), b; c.openInViewer(); $.global.SINEW_COMP = null; for (var i = 1; i <= c.numLayers; i++) c.layer(i).selected = c.layer(i).name === C || c.layer(i).name === "L ArmSkin"; (function walk(g) { for (var i = 0; i < g.children.length; i++) { var x = g.children[i]; if (x.text === "Skin Link") b = x; if (x.children && x.children.length) walk(x); } })(seen.w); b.notify("onClick"); ok(FX(L(c, C), "Sinew Skin").value === 1 && L(c, "L ArmSkin").property("ADBE Effect Parade").numProperties === 1, "the button does it: " + seen.st.text); try { seen.w.close(); } catch (e) {} });
$.global.SINEW_COMP = null; $.global.SINEW_HEADLESS = undefined;
out.push("Sinew " + Sinew.version + ": " + pass + " passed, " + fail + " failed"); var sf = new File(DIR + "/shots/list.txt"); sf.lineFeed = "Unix"; sf.open("w"); sf.write(shots.join("\n")); sf.close(); var rf = new File(DIR + "/v13_results.txt"); rf.encoding = "UTF-8"; rf.lineFeed = "Unix"; rf.open("w"); rf.write(out.join("\n")); rf.close();
})();
