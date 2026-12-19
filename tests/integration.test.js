// Runs the real Bouncer and TextJam sources against the mock AE: node tests/integration.test.js
const path = require("path");
const M = require("./mock-ae.js");
const { find, findAll } = M;
let pass = 0, fail = 0; const fails = [];
function check(ok, what) { if (ok) pass++; else { fail++; fails.push(what); } }
function section(name, fn) { try { fn(); } catch (e) { fail++; fails.push(name + " THREW " + (e.stack || e).toString().split("\n").slice(0, 3).join(" | ")); } }

const SRC = f => path.join(__dirname, "../src", f);
const coreB = require("fs").readFileSync(SRC("bouncer/Bouncer.jsx"), "utf8").split("// @@BOUNCE_CORE_BEGIN")[1].split("// @@BOUNCE_CORE_END")[0];
const { dpBounce } = new Function("TAG", coreB + "\nreturn { dpBounce };")("x");
const near = (a, b, e) => Array.isArray(a) ? a.every((x, i) => Math.abs(x - b[i]) <= (e || 1e-6)) : Math.abs(a - b) <= (e || 1e-6);

// ═══════════════════════════════ BOUNCER ═══════════════════════════════
function bouncerEnv(fps) {
  const env = M.install();
  const comp = new M.CompItem("Main", 1920, 1080, 6, fps || 25);
  app.project.activeItem = comp;
  const hooks = M.loadTool(SRC("bouncer/Bouncer.jsx"));
  const win = hooks.bouncer;
  const status = () => findAll(win, "statictext").filter(s => s.properties && s.properties.multiline)[0].text;
  const field = re => { const rows = findAll(win, "statictext"); const lab = rows.find(r => re.test(r.text)); return lab.parent.children.find(c => c.type === "edittext"); };
  const setField = (re, v) => { const f = field(re); f.text = String(v); f.onChange(); };
  return { env, comp, win, status, field, setField, api: hooks.bouncer_api };
}
function solid(comp, name, keys, opts) {
  const L = comp.layers.addSolid([1, 0, 0], name); opts = opts || {};
  if (opts.three) { L.threeDLayer = true; L._pos.propertyValueType = PropertyValueType.ThreeD_SPATIAL; L._pos._value = [960, 540, 0]; }
  const p = opts.prop ? L.property("ADBE Transform Group").property(opts.prop) : L._pos;
  keys.forEach(k => p.setValueAtTime(k[0], k[1]));
  if (opts.ease) for (let i = 1; i <= p.numKeys; i++) p.setTemporalEaseAtKey(i, [new KeyframeEase(0, 33)], [new KeyframeEase(0, 33)]);
  return { L, p };
}
function select(comp, L, props, keys) { comp._layers.forEach(l => { l.selected = false; }); L.selected = true; props.forEach(p => { p.selected = true; }); if (keys) props.forEach(p => { p._keys.forEach(k => { k.sel = false; }); keys.forEach(k => p.setSelectedAtKey(k, true)); }); }

section("Bouncer UI", () => {
  const B = bouncerEnv();
  check(!!B.win && B.win.shown, "Bouncer window builds and shows");
  check(!!find(B.win, "button", /Apply to selected/) && !!find(B.win, "button", /Bake between/) && !!find(B.win, "button", /^Remove$/), "buttons present");
  B.setField(/Overshoot/, 250); check(B.field(/Overshoot/).text === "90", "out-of-range overshoot clamps to 90: " + B.field(/Overshoot/).text);
  B.setField(/Overshoot/, "abc"); check(B.field(/Overshoot/).text === "90", "non-number restores the slider value");
  B.setField(/Bounces/, 5); check(B.env.settings["DesignPraise_Bouncer/nb2"] === "5", "settings saved");
  const g = findAll(B.win, "panel")[0]; g.onDraw(); check(g.graphics.ops > 100, "curve preview draws");
  B.setField(/Stagger/, 50); g.graphics.ops = 0; g.onDraw(); check(g.graphics.ops > 300, "preview draws three axes when staggered");
  // reopening reads saved settings
  const B2 = bouncerEnv(); B2.env.settings["DesignPraise_Bouncer/os2"] = "45"; const h = M.loadTool(SRC("bouncer/Bouncer.jsx"));
  const lab = findAll(h.bouncer, "statictext").find(r => /Overshoot/.test(r.text)); check(lab.parent.children.find(c => c.type === "edittext").text === "45", "reopening restores Overshoot");
});

section("Bouncer Live", () => {
  const B = bouncerEnv();
  const a = solid(B.comp, "A", [[0, [300, 300]], [1, [1300, 300]]]);
  const b = solid(B.comp, "B", [[0, 0], [0.5, 360]], { prop: "ADBE Rotate Z" });
  select(B.comp, a.L, [a.p]);
  find(B.win, "button", /Apply to selected/).onClick();
  const fx = a.L.property("ADBE Effect Parade");
  const names = fx._props.map(e => e.name);
  check(a.p.expression.indexOf("// Baerista · Bouncer") === 0, "Live sets the expression");
  check(["Overshoot %", "Bounces", "Rebound", "After the key", "Frequency", "Stagger axes", "X", "Y"].every(s => names.indexOf("Bounce · Position " + s) >= 0) && names.indexOf("Bounce · Position Z") < 0, "2D Position gets its controls (no Z): " + names.join(", "));
  check(/Live bounce on 1 property/.test(B.status()), "status: " + B.status());
  check(B.env.undo().unbalanced === 0 && B.env.undo().depth === 0, "undo balanced");
  // the expression references exactly the controls that exist
  const refs = (a.p.expression.match(/effect\("([^"]+)"\)/g) || []).map(s => s.slice(8, -2));
  check(refs.length > 0 && refs.every(r => names.indexOf(r) >= 0), "every effect the expression uses exists: " + refs.filter(r => names.indexOf(r) < 0).join(", "));
  // apply again: no duplicates, values updated
  B.setField(/Overshoot/, 55);
  find(B.win, "button", /Apply to selected/).onClick();
  check(fx.numProperties === names.length, "re-applying doesn't duplicate controls");
  check(fx.property("Bounce · Position Overshoot %").property(1).value === 55, "re-applying updates the slider");
  // rotation (1D) on another layer, and a 3D layer
  select(B.comp, b.L, [b.p]); find(B.win, "button", /Apply to selected/).onClick();
  const bn = b.L.property("ADBE Effect Parade")._props.map(e => e.name);
  check(bn.indexOf("Bounce · Rotation Overshoot %") >= 0 && bn.indexOf("Bounce · Rotation X") < 0, "1D property: no axis boxes");
  const c = solid(B.comp, "C", [[0, [0, 0, 0]], [1, [100, 100, 100]]], { three: true });
  select(B.comp, c.L, [c.p]); find(B.win, "button", /Apply to selected/).onClick();
  check(!!c.L.property("ADBE Effect Parade").property("Bounce · Position Z"), "3D layer gets a Z box");
  const sc = solid(B.comp, "S", [[0, [0, 0, 100]], [0.4, [100, 100, 100]]], { prop: "ADBE Scale" });
  select(B.comp, sc.L, [sc.p]); find(B.win, "button", /Apply to selected/).onClick();
  check(!sc.L.property("ADBE Effect Parade").property("Bounce · Scale Z"), "Scale on a 2D layer: no Z box");
  // Remove only touches the selected property
  select(B.comp, a.L, [a.p]); find(B.win, "button", /^Remove$/).onClick();
  check(a.p.expression === "" && a.L.property("ADBE Effect Parade").numProperties === 0, "Remove clears expression and its controls");
  check(b.p.expression !== "" && b.L.property("ADBE Effect Parade").numProperties > 0, "Remove leaves other layers alone");
  // fewer than two keys
  const d = solid(B.comp, "D", [[0, [1, 1]]]);
  select(B.comp, d.L, [d.p]); find(B.win, "button", /Apply to selected/).onClick();
  check(d.p.expression === "" && /Skipped 1/.test(B.status()), "one keyframe is skipped: " + B.status());
  // nothing selected / no comp
  B.comp._layers.forEach(l => { l.selected = false; l._props.forEach(function w(p) { p.selected = false; (p._props || []).forEach(w); }); });
  find(B.win, "button", /Apply to selected/).onClick();
  check(/Select one or more/.test(B.status()), "nothing selected: helpful status");
  app.project.activeItem = null; find(B.win, "button", /Bake between/).onClick();
  check(/Open a composition/.test(B.status()), "no comp: helpful status");
  check(B.env.undo().unbalanced === 0 && B.env.undo().depth === 0, "undo balanced after all Live flows");
});

section("Bouncer Live: After the key on eased keys warns", () => {
  const B = bouncerEnv();
  const a = solid(B.comp, "A", [[0, [300, 300]], [1, [1300, 300]]], { ease: true });
  select(B.comp, a.L, [a.p]);
  find(B.win, "checkbox", /After the key/).value = true; find(B.win, "checkbox", /After the key/).onClick();
  find(B.win, "button", /Apply to selected/).onClick();
  check(/arrive eased/.test(B.status()), "warns that eased keys give After the key nothing: " + B.status());
  find(B.win, "checkbox", /After the key/).value = false; find(B.win, "checkbox", /After the key/).onClick();
  find(B.win, "button", /Apply to selected/).onClick();
  check(!/arrive eased/.test(B.status()), "no warning in the default mode");
});

section("Bouncer Bake", () => {
  for (const fps of [24, 25, 29.97, 30, 60]) {
    const B = bouncerEnv(fps);
    // A: 2D move with a third key after (must stay untouched), eased in on the first key
    const a = solid(B.comp, "A", [[0.2, [300, 300]], [1.2, [1300, 700]], [2, [1300, 700]], [3, [0, 0]]]);
    a.p.setInterpolationTypeAtKey(1, KeyframeInterpolationType.HOLD, KeyframeInterpolationType.LINEAR);
    a.p.setInterpolationTypeAtKey(2, KeyframeInterpolationType.LINEAR, KeyframeInterpolationType.HOLD);
    a.p.setSpatialTangentsAtKey(1, [-50, 0], [0, 0]); a.p.setSpatialTangentsAtKey(2, [0, 0], [40, 10]);
    select(B.comp, a.L, [a.p], [1, 2]);
    B.setField(/Overshoot/, 30); B.setField(/Bounces/, 3); B.setField(/Stagger/, 0);
    find(B.win, "button", /Bake between/).onClick();
    const tag = `@${fps}fps`;
    const K = a.p._keys;
    const inner = K.filter(k => k.time > 0.2 + 1e-6 && k.time < 1.2 - 1e-6);
    const step = 1 / fps;
    check(inner.length === Math.floor((1 - step * 0.5) / step + 1e-9) || inner.length === Math.round(1 * fps) - 1, `one key per frame between ${tag}: ${inner.length}`);
    check(near(K[0].value, [300, 300]) && near(K[0].time, 0.2), "start key untouched " + tag);
    const end = K.find(k => near(k.time, 1.2)); check(end && near(end.value, [1300, 700]), "end key untouched " + tag);
    check(K.some(k => near(k.time, 3) && near(k.value, [0, 0])) && K.some(k => near(k.time, 2)), "keys outside the segment untouched " + tag);
    let worst = 0; inner.forEach(k => { const u = (k.time - 0.2) / 1; const f = dpBounce(u, 0.3, 3, false, 0); worst = Math.max(worst, Math.abs(k.value[0] - (300 + 1000 * f)), Math.abs(k.value[1] - (300 + 400 * f))); });
    check(worst < 1e-6, "baked values follow the curve " + tag + " err " + worst);
    check(inner.every(k => k.inInterp === KeyframeInterpolationType.LINEAR && k.outInterp === KeyframeInterpolationType.LINEAR), "baked keys are linear " + tag);
    check(K[0].inInterp === KeyframeInterpolationType.HOLD && K[0].outInterp === KeyframeInterpolationType.LINEAR, "first key keeps its incoming type " + tag);
    check(end.outInterp === KeyframeInterpolationType.HOLD && end.inInterp === KeyframeInterpolationType.LINEAR, "end key keeps its outgoing type " + tag);
    check(near(K[0].inTan, [-50, 0]) && near(end.outTan, [40, 10]) && inner.every(k => near(k.inTan, [0, 0]) && near(k.outTan, [0, 0])), "spatial: straight lines, outer tangents kept " + tag);
    check(/Baked 1 property/.test(B.status()), "status " + B.status());
    check(B.env.undo().unbalanced === 0 && B.env.undo().depth === 0, "undo balanced " + tag);
  }
  // Y axis off: Y follows the original motion (eased)
  {
    const B = bouncerEnv(25);
    const a = solid(B.comp, "A", [[0, [0, 0]], [1, [1000, 500]]], { ease: true });
    const before = []; for (let i = 1; i < 25; i++) before.push(a.p.valueAtTime(i / 25)[1]);
    select(B.comp, a.L, [a.p], [1, 2]);
    find(B.win, "checkbox", /^Y$/).value = false;
    find(B.win, "button", /Bake between/).onClick();
    const after = []; for (let i = 1; i < 25; i++) after.push(a.p.valueAtTime(i / 25)[1]);
    check(before.every((v, i) => Math.abs(v - after[i]) < 1e-6), "unticked axis keeps its original motion");
    check(a.p.valueAtTime(0.5)[0] !== a.p.valueAtTime(0.5)[1] * 2, "ticked axis was baked");
    find(B.win, "checkbox", /^Y$/).value = true;
  }
  // three keys: both segments; scalar; hold segment; live expression removed first
  {
    const B = bouncerEnv(25);
    const r = solid(B.comp, "R", [[0, 0], [1, 90], [2, 90], [3, 0]], { prop: "ADBE Rotate Z" });
    select(B.comp, r.L, [r.p]);
    find(B.win, "button", /Apply to selected/).onClick();
    select(B.comp, r.L, [r.p], [1, 2, 3, 4]);
    find(B.win, "button", /Bake between/).onClick();
    check(r.p.expression === "" && /Removed the Live expression/.test(B.status()), "bake removes the Live expression first");
    const between = (t0, t1) => r.p._keys.filter(k => k.time > t0 + 1e-6 && k.time < t1 - 1e-6).length;
    check(between(0, 1) === 24 && between(1, 2) === 0 && between(2, 3) === 24, `both moves baked, the hold left alone: ${between(0, 1)}/${between(1, 2)}/${between(2, 3)}`);
    check(r.p._keys.some(k => near(k.time, 1) && near(k.value, 90)) && r.p._keys.some(k => near(k.time, 2) && near(k.value, 90)), "middle keys kept");
    // re-bake the same segment: still one key per frame, still lands
    r.p._keys.forEach(k => { k.sel = false; }); r.p.setSelectedAtKey(1, true); r.p.setSelectedAtKey(r.p._keys.findIndex(k => near(k.time, 1)) + 1, true);
    find(B.win, "button", /Bake between/).onClick();
    check(between(0, 1) === 24 && r.p._keys.some(k => near(k.time, 1) && near(k.value, 90)), "re-baking replaces, doesn't pile up");
  }
  // keys not on frame boundaries; two frames apart; one key selected
  {
    const B = bouncerEnv(25);
    const a = solid(B.comp, "A", [[0.013, [0, 0]], [0.93, [100, 0]]]);
    select(B.comp, a.L, [a.p], [1, 2]); find(B.win, "button", /Bake between/).onClick();
    const inner = a.p._keys.slice(1, -1);
    check(inner.length >= 21 && inner.every((k, i) => i === 0 || k.time - inner[i - 1].time > 0.039), "off-frame keys: evenly spaced keys, none crammed at the end");
    const s = solid(B.comp, "S", [[0, [0, 0]], [0.08, [100, 0]]]);
    select(B.comp, s.L, [s.p], [1, 2]); find(B.win, "button", /Bake between/).onClick();
    check(s.p.numKeys === 3, "two frames apart: one key in between: " + s.p.numKeys);
    const o = solid(B.comp, "O", [[0, [0, 0]], [1, [100, 0]]]);
    select(B.comp, o.L, [o.p], [1]); find(B.win, "button", /Bake between/).onClick();
    check(o.p.numKeys === 2 && /select at least 2/.test(B.status()), "one key selected: explains: " + B.status());
  }
});

// ═══════════════════════════════ TEXTJAM ═══════════════════════════════
function jamEnv(fps) {
  const env = M.install();
  const comp = new M.CompItem("Main", 1920, 1080, 8, fps || 25);
  app.project.activeItem = comp;
  const hooks = M.loadTool(SRC("textjam/TextJam.jsx"));
  const win = hooks.textjam;
  const status = () => findAll(win, "statictext").filter(s => s.properties && s.properties.multiline)[0].text;
  const field = re => { const lab = findAll(win, "statictext").find(r => re.test(r.text)); return lab.parent.children.find(c => c.type === "edittext"); };
  const setField = (re, v) => { const f = field(re); f.text = String(v); f.onChange(); };
  return { env, comp, win, status, field, setField, api: hooks.textjam_api };
}
function textLayer(comp, str, size, just) {
  const L = comp.layers.addText(str);
  const st = L.property("ADBE Text Properties").property("ADBE Text Document");
  const d = st._value; d.fontSize = size || 120; d.justification = just || ParagraphJustification.CENTER_JUSTIFY;
  comp._layers.forEach(l => { l.selected = false; }); L.selected = true;
  return L;
}
const anims = L => L.property("ADBE Text Properties").property("ADBE Text Animators");
function jamAnims(L) { return anims(L)._props.filter(a => /^TextJam \d+$/.test(a.name)); }
function animProp(a, m) { return a.property("ADBE Text Animator Properties").property(m); }

section("TextJam bake", () => {
  for (const fps of [24, 25, 30, 60]) {
    const J = jamEnv(fps), tag = "@" + fps;
    const L = textLayer(J.comp, "DESIGNPRAISE");
    const nLayers = J.comp.numLayers;
    find(J.win, "button", /Apply & Bake/).onClick();
    const A = jamAnims(L);
    check(A.length === 12, "12 animators " + tag + ": " + A.length + " / " + J.status());
    check(J.comp.numLayers === nLayers && L.enabled, "scratch layer removed, original re-enabled " + tag);
    check(!J.comp._rectWithAnimators, "measured without any animators on the scratch layer " + tag);
    const T = 2.5, last = Math.round(T * fps) / fps;
    let ok = true, endOk = true, idxOk = true, opOk = true, rotOk = true;
    A.forEach((a, i) => {
      const sel = a.property("ADBE Text Selectors").property(1), adv = sel.property("ADBE Text Range Advanced");
      if (adv.property("ADBE Text Range Units").value !== 2 || adv.property("ADBE Text Range Type2").value !== 2 || sel.property("ADBE Text Index Start").value !== i || sel.property("ADBE Text Index End").value !== i + 1) idxOk = false;
      const p = animProp(a, "ADBE Text Position 3D"), r = animProp(a, "ADBE Text Rotation"), o = animProp(a, "ADBE Text Opacity");
      if (!p.numKeys || !near(p.keyTime(1), 0) || !near(p.keyTime(p.numKeys), last, 1e-6)) ok = false;
      var rEnd = r.numKeys ? r.keyValue(r.numKeys) : r._value; if (!near(p.keyValue(p.numKeys), [0, 0, 0], 1e-9) || Math.abs(rEnd - 360 * Math.round(rEnd / 360)) > 1e-9) endOk = false;
      if (p._keys.some(k => k.inInterp !== KeyframeInterpolationType.LINEAR)) ok = false;
      if (o.numKeys && !(o.numKeys === 2 && o.keyValue(1) === 0 && o.keyValue(2) === 100 && o._keys[0].outInterp === KeyframeInterpolationType.HOLD)) opOk = false;
      if (r.numKeys && r._keys.some(k => !isFinite(k.value))) rotOk = false;
    });
    check(ok, "position keys span the layer's in-point to +2.5 s, linear " + tag);
    check(endOk, "every piece ends at rest in place, upright " + tag);
    check(idxOk, "selectors: Index units, Characters Excluding Spaces, one piece each " + tag);
    check(opOk && rotOk, "opacity pops on at launch with hold keys; rotation finite " + tag);
    check(/^Baked 12 letters/.test(J.status()), "status " + tag + ": " + J.status());
    check(/TextJam 4: mode=Letter; start=Layer in-point; frame=1; duration=2.5/.test(L.comment), "settings recorded on the layer comment " + tag + ": " + L.comment);
    check(find(J.win, "checkbox", /Keep in frame/).value === true && !/Keep in frame skipped/.test(J.status()), "Keep in frame on by default and used " + tag);
    check(J.env.undo().unbalanced === 0 && J.env.undo().depth === 0, "undo balanced " + tag);
  }
});

section("TextJam timing, modes, re-bake, remove, read", () => {
  const J = jamEnv(25);
  // late layer
  const L = textLayer(J.comp, "LATE START"); L.startTime = 3;
  find(J.win, "button", /Apply & Bake/).onClick();
  const p = animProp(jamAnims(L)[0], "ADBE Text Position 3D");
  check(near(p.keyTime(1), 3) && near(p.keyTime(p.numKeys), 3 + 63 / 25), "layer starting at 3 s: keys 3 s → 5.52 s, whole frames (" + p.keyTime(1) + " → " + p.keyTime(p.numKeys) + ")");
  // playhead
  J.comp.time = 1.2; findAll(J.win, "dropdownlist")[1].selection = 1;
  find(J.win, "button", /Apply & Bake/).onClick();
  const p2 = animProp(jamAnims(L)[0], "ADBE Text Position 3D");
  check(near(p2.keyTime(1), 1.2) && jamAnims(L).length === 9, "Start at playhead: keys from 1.2 s; re-bake replaced the animators (" + jamAnims(L).length + ")");
  findAll(J.win, "dropdownlist")[1].selection = 0;
  // user animator + user comment survive; legacy v3 bits get cleaned
  const L2 = textLayer(J.comp, "GRACE UPON GRACE");
  L2.comment = "client note";
  L2.property("ADBE Text Properties").property("ADBE Text More Options").property("ADBE Text Anchor Point Align").setValue([10, -20]);
  const user = anims(L2).addProperty("ADBE Text Animator"); user.name = "Tracking";
  ["Physics_0", "FadeIn_0"].forEach(n => { anims(L2).addProperty("ADBE Text Animator").name = n; });
  const fx = L2.property("ADBE Effect Parade"); fx.addProperty("ADBE Slider Control").name = "Physics: duration";
  findAll(J.win, "dropdownlist")[0].selection = 1;   // Word
  find(J.win, "button", /Apply & Bake/).onClick();
  const names = anims(L2)._props.map(a => a.name);
  check(names[0] === "Tracking" && names.filter(n => /^TextJam/.test(n)).length === 3 && !names.some(n => /Physics_|FadeIn_/.test(n)), "words: 3 animators; user animator kept; v3 leftovers removed: " + names.join(","));
  check(fx.numProperties === 0, "v3 Physics: sliders removed");
  const s0 = jamAnims(L2)[1].property("ADBE Text Selectors").property(1);
  check(s0.property("ADBE Text Range Advanced").property("ADBE Text Range Type2").value === 3 && s0.property("ADBE Text Index Start").value === 1, "word selectors: Based On Words, index 1 for the 2nd word");
  check(L2.property("ADBE Text Properties").property("ADBE Text More Options").property("ADBE Text Anchor Point Option").value === 2, "words turn about their own centre (anchor grouping Word)");
  {
    const mo = L2.property("ADBE Text Properties").property("ADBE Text More Options"), al = mo.property("ADBE Text Anchor Point Align");
    check(near(al.value, [0, -50], 1e-9), "pivot raised to mid-cap (Grouping Alignment 0, -50)");
  }
  check(/^client note\nTextJam 4:/.test(L2.comment), "user comment kept above the record: " + JSON.stringify(L2.comment));
  find(J.win, "button", /Apply & Bake/).onClick();   // a second bake must still remember the user's own alignment
  // remove
  find(J.win, "button", /^Remove$/).onClick();
  check(near(L2.property("ADBE Text Properties").property("ADBE Text More Options").property("ADBE Text Anchor Point Align").value, [10, -20], 1e-9), "Remove puts the user's Grouping Alignment back (after a re-bake too)");
  check(anims(L2).numProperties === 1 && anims(L2).property(1).name === "Tracking" && L2.comment === "client note", "Remove takes only TextJam's animators and record");
  // read layer
  J.setField(/Burst force/, 1234); J.setField(/Seed/, 77);
  find(J.win, "button", /Apply & Bake/).onClick();
  J.setField(/Burst force/, 10); J.setField(/Seed/, 1); findAll(J.win, "dropdownlist")[0].selection = 0;
  find(J.win, "button", /Read layer/).onClick();
  check(J.field(/Burst force/).text === "1234" && J.field(/Seed/).text === "77" && findAll(J.win, "dropdownlist")[0].selection.text === "Word", "Read layer restores the settings and mode");
  // lines
  const L3 = textLayer(J.comp, "SHOW\rDON'T TELL"); findAll(J.win, "dropdownlist")[0].selection = 2;
  find(J.win, "button", /Apply & Bake/).onClick();
  const la = jamAnims(L3);
  check(la.length === 2 && la[1].property("ADBE Text Selectors").property(1).property("ADBE Text Range Advanced").property("ADBE Text Range Type2").value === 4, "lines: 2 animators, Based On Lines");
  check(J.env.undo().unbalanced === 0 && J.env.undo().depth === 0, "undo balanced");
});

section("TextJam keep in frame", () => {
  const J = jamEnv(25);
  const P = textLayer(J.comp, "PARENTED"); const nul = J.comp.layers.addSolid([0, 0, 0], "null"); P.parent = nul; J.comp._layers.forEach(l => { l.selected = false; }); P.selected = true;
  find(J.win, "button", /Apply & Bake/).onClick();
  check(/Keep in frame skipped/.test(J.status()), "parented layer: explains that Keep in frame was skipped: " + J.status());
  find(J.win, "checkbox", /Keep in frame/).value = false; find(J.win, "checkbox", /Keep in frame/).onClick();
  find(J.win, "button", /Apply & Bake/).onClick();
  check(!/Keep in frame skipped/.test(J.status()) && /frame=0/.test(P.comment), "turned off: no note, recorded as off");
  find(J.win, "checkbox", /Keep in frame/).value = true; find(J.win, "checkbox", /Keep in frame/).onClick();
  find(J.win, "button", /Read layer/).onClick();
  check(find(J.win, "checkbox", /Keep in frame/).value === false, "Read layer restores Keep in frame");
});

section("TextJam errors and odd input", () => {
  const J = jamEnv(25);
  const E = textLayer(J.comp, "   ");
  find(J.win, "button", /Apply & Bake/).onClick();
  check(/empty/.test(J.status()) && anims(E).numProperties === 0, "empty text: clear message, nothing added");
  const S = J.comp.layers.addSolid([1, 1, 1], "solid"); J.comp._layers.forEach(l => { l.selected = false; }); S.selected = true;
  find(J.win, "button", /Apply & Bake/).onClick();
  check(/isn't a text layer/.test(J.status()), "solid selected: clear message");
  J.comp._layers.forEach(l => { l.selected = false; });
  find(J.win, "button", /Apply & Bake/).onClick();
  check(/Select a text layer/.test(J.status()), "nothing selected: clear message");
  // keyed source text is left exactly as it was
  const K = textLayer(J.comp, "KEYED"); const st = K.property("ADBE Text Properties").property("ADBE Text Document");
  const d2 = new M.TextDocument("KEYED"); d2.fontSize = 120; st.setValueAtTime(0, d2); st.setValueAtTime(1, d2);
  find(J.win, "button", /Apply & Bake/).onClick();
  check(st.numKeys === 2 && jamAnims(K).length === 5, "keyframed source text untouched; baked from it");
  // 3D text layer, single letter, long text
  const one = textLayer(J.comp, "I"); find(J.win, "button", /Apply & Bake/).onClick();
  check(jamAnims(one).length === 1 && /Baked 1 letter,/.test(J.status()), "single letter works: " + J.status());
  const big = textLayer(J.comp, "x".repeat(401)); find(J.win, "button", /Apply & Bake/).onClick();
  check(/too many/.test(J.status()) && anims(big).numProperties === 0, "401 letters: refuses politely");
  const t0 = Date.now(); const long = textLayer(J.comp, "In the beginning was the Word, and the Word was with God, and the Word was God.", 60);
  find(J.win, "button", /Apply & Bake/).onClick();
  check(jamAnims(long).length === 63, "63-letter sentence bakes (" + (Date.now() - t0) + " ms in Node)");
  check(J.env.undo().unbalanced === 0 && J.env.undo().depth === 0, "undo balanced through errors");
});

console.log(`Integration (mock AE): ${pass} passed, ${fail} failed`);
fails.forEach(f => console.log("  FAIL " + f));
process.exitCode = fail ? 1 : 0;
