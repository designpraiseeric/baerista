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
  // a dropdown by the label in front of it, or by one of its items
  const dd = re => { const lab = findAll(win, "statictext").find(r => re.test(r.text)); if (lab) return lab.parent.children.find(c => c.type === "dropdownlist"); return findAll(win, "dropdownlist").find(d => d.items.some(it => re.test(it.text))); };
  const pick = (re, text) => { const d = dd(re); d.selection = d.items.findIndex(it => it.text === text); if (d.onChange) d.onChange(); };
  const bake = () => find(win, "button", /Apply & Bake/).onClick();
  return { env, comp, win, status, field, setField, dd, pick, bake, api: hooks.textjam_api };
}
function selectOnly(comp, list) { comp._layers.forEach(l => { l.selected = false; }); list.forEach(l => { l.selected = true; }); }
function textLayer(comp, str, size, just) {
  const L = comp.layers.addText(str);
  const st = L.property("ADBE Text Properties").property("ADBE Text Document");
  const d = st._value; d.fontSize = size || 120; d.justification = just || ParagraphJustification.CENTER_JUSTIFY;
  selectOnly(comp, [L]);
  return L;
}
const anims = L => L.property("ADBE Text Properties").property("ADBE Text Animators");
function jamAnims(L) { return anims(L)._props.filter(a => /^TextJam \d+$/.test(a.name)); }
function animProp(a, m) { return a.property("ADBE Text Animator Properties").property(m); }
// shape layer helpers
function addGroup(container, x, y, w, h, opt) {
  opt = opt || {};
  const g = container.addProperty("ADBE Vector Group"); g.name = opt.name || "Group";
  const tr = g.property("ADBE Vector Transform Group");
  tr.property("ADBE Vector Position").setValue([opt.gx || 0, opt.gy || 0]);
  if (opt.rot) tr.property("ADBE Vector Rotation").setValue(opt.rot);
  if (opt.scale) tr.property("ADBE Vector Scale").setValue([opt.scale, opt.scale]);
  if (opt.anchor) tr.property("ADBE Vector Anchor").setValue(opt.anchor);
  const r = g.property("ADBE Vectors Group").addProperty(opt.ellipse ? "ADBE Vector Shape - Ellipse" : "ADBE Vector Shape - Rect");
  r.property(opt.ellipse ? "ADBE Vector Ellipse Size" : "ADBE Vector Rect Size").setValue([w, h]);
  r.property(opt.ellipse ? "ADBE Vector Ellipse Position" : "ADBE Vector Rect Position").setValue([x, y]);
  return g;
}
const contents = L => L.property("ADBE Root Vectors Group");
const gpos = g => g.property("ADBE Vector Transform Group").property("ADBE Vector Position");
const grot = g => g.property("ADBE Vector Transform Group").property("ADBE Vector Rotation");
const lpos = L => L.property("ADBE Transform Group").property("ADBE Position");
const lrot = L => L.property("ADBE Transform Group").property("ADBE Rotate Z");
// layer → comp at t, the mock's own maths (independent of the tool's)
function layerM(L, t) {
  const tr = L.property("ADBE Transform Group"), p = tr.property("ADBE Position").valueAtTime(t), a = tr.property("ADBE Anchor Point").valueAtTime(t), sc = tr.property("ADBE Scale").valueAtTime(t), r = tr.property("ADBE Rotate Z").valueAtTime(t);
  let m = M.trs(p[0], p[1], r, sc[0] / 100, sc[1] / 100, a[0], a[1]);
  if (L.parent) m = M.mmul(layerM(L.parent, t), m);
  return m;
}
function inv(m) { const d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; }

section("TextJam bake", () => {
  for (const fps of [24, 25, 30, 60]) {
    const J = jamEnv(fps), tag = "@" + fps;
    const L = textLayer(J.comp, "DESIGNPRAISE");
    const nLayers = J.comp.numLayers;
    J.bake();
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
      const rEnd = r.numKeys ? r.keyValue(r.numKeys) : r._value; if (!near(p.keyValue(p.numKeys), [0, 0, 0], 1e-9) || Math.abs(rEnd - 360 * Math.round(rEnd / 360)) > 1e-9) endOk = false;
      if (p._keys.some(k => k.inInterp !== KeyframeInterpolationType.LINEAR)) ok = false;
      if (o && !(o.numKeys === 2 && o.keyValue(1) === 0 && o.keyValue(2) === 100 && o._keys[0].outInterp === KeyframeInterpolationType.HOLD)) opOk = false;
      if (r.numKeys && r._keys.some(k => !isFinite(k.value))) rotOk = false;
    });
    check(ok, "position keys span the layer's in-point to +2.5 s, linear " + tag);
    check(endOk, "every piece ends at rest in place, upright " + tag);
    check(idxOk, "selectors: Index units, Characters Excluding Spaces, one piece each " + tag);
    check(opOk && rotOk, "opacity pops on at launch with hold keys; rotation finite " + tag);
    check(/^Baked 12 pieces/.test(J.status()), "status " + tag + ": " + J.status());
    check(/TextJam 4: text=Letters; shapes=Groups; start=Layer in-point; launch=point; end=land; frame=1; duration=2.5/.test(L.comment), "settings recorded on the layer comment " + tag + ": " + L.comment);
    check(find(J.win, "checkbox", /Keep in frame/).value === true, "Keep in frame on by default " + tag);
    check(J.env.undo().unbalanced === 0 && J.env.undo().depth === 0, "undo balanced " + tag);
  }
});

section("TextJam timing, modes, re-bake, remove, read", () => {
  const J = jamEnv(25);
  const L = textLayer(J.comp, "LATE START"); L.startTime = 3;
  J.bake();
  const p = animProp(jamAnims(L)[0], "ADBE Text Position 3D");
  check(near(p.keyTime(1), 3) && near(p.keyTime(p.numKeys), 3 + 63 / 25), "layer starting at 3 s: keys 3 s → 5.52 s, whole frames (" + p.keyTime(1) + " → " + p.keyTime(p.numKeys) + ")");
  J.comp.time = 1.2; J.pick(/Start at/, "Playhead");
  J.bake();
  const p2 = animProp(jamAnims(L)[0], "ADBE Text Position 3D");
  check(near(p2.keyTime(1), 1.2) && jamAnims(L).length === 9, "Start at playhead: keys from 1.2 s; re-bake replaced the animators (" + jamAnims(L).length + ")");
  J.pick(/Start at/, "Layer in-point");
  const L2 = textLayer(J.comp, "GRACE UPON GRACE");
  L2.comment = "client note";
  L2.property("ADBE Text Properties").property("ADBE Text More Options").property("ADBE Text Anchor Point Align").setValue([10, -20]);
  const user = anims(L2).addProperty("ADBE Text Animator"); user.name = "Tracking";
  ["Physics_0", "FadeIn_0"].forEach(n => { anims(L2).addProperty("ADBE Text Animator").name = n; });
  const fx = L2.property("ADBE Effect Parade"); fx.addProperty("ADBE Slider Control").name = "Physics: duration";
  J.pick(/Text into/, "Words");
  J.bake();
  const names = anims(L2)._props.map(a => a.name);
  check(names[0] === "Tracking" && names.filter(n => /^TextJam/.test(n)).length === 3 && !names.some(n => /Physics_|FadeIn_/.test(n)), "words: 3 animators; user animator kept; v3 leftovers removed: " + names.join(","));
  check(fx.numProperties === 0, "v3 Physics: sliders removed");
  const s0 = jamAnims(L2)[1].property("ADBE Text Selectors").property(1);
  check(s0.property("ADBE Text Range Advanced").property("ADBE Text Range Type2").value === 3 && s0.property("ADBE Text Index Start").value === 1, "word selectors: Based On Words, index 1 for the 2nd word");
  check(L2.property("ADBE Text Properties").property("ADBE Text More Options").property("ADBE Text Anchor Point Option").value === 2, "words turn about their own centre (anchor grouping Word)");
  check(near(L2.property("ADBE Text Properties").property("ADBE Text More Options").property("ADBE Text Anchor Point Align").value, [0, -50], 1e-9), "pivot raised to mid-cap (Grouping Alignment 0, -50)");
  check(/^client note\nTextJam 4:/.test(L2.comment), "user comment kept above the record: " + JSON.stringify(L2.comment));
  J.bake();   // a second bake must still remember the user's own alignment
  find(J.win, "button", /^Remove$/).onClick();
  check(near(L2.property("ADBE Text Properties").property("ADBE Text More Options").property("ADBE Text Anchor Point Align").value, [10, -20], 1e-9), "Remove puts the user's Grouping Alignment back (after a re-bake too)");
  check(anims(L2).numProperties === 1 && anims(L2).property(1).name === "Tracking" && L2.comment === "client note", "Remove takes only TextJam's animators and record");
  J.setField(/Burst force/, 1234); J.setField(/Seed/, 77); J.pick(/Launch/, "From the layout"); J.pick(/Ending/, "Stay where they fall");
  J.bake();
  J.setField(/Burst force/, 10); J.setField(/Seed/, 1); J.pick(/Text into/, "Letters"); J.pick(/Launch/, "From a point"); J.pick(/Ending/, "Land on the layout");
  find(J.win, "button", /Read layer/).onClick();
  check(J.field(/Burst force/).text === "1234" && J.field(/Seed/).text === "77" && J.dd(/Text into/).selection.text === "Words", "Read layer restores the settings and the text mode");
  check(J.dd(/Launch/).selection.text === "From the layout" && J.dd(/Ending/).selection.text === "Stay where they fall", "Read layer restores Launch and Ending");
  check(!J.field(/Settle/).parent.enabled, "Settle is greyed out when pieces stay where they fall");
  J.pick(/Launch/, "From a point"); J.pick(/Ending/, "Land on the layout");
  const L3 = textLayer(J.comp, "SHOW\rDON'T TELL"); J.pick(/Text into/, "Lines");
  J.bake();
  const la = jamAnims(L3);
  check(la.length === 2 && la[1].property("ADBE Text Selectors").property(1).property("ADBE Text Range Advanced").property("ADBE Text Range Type2").value === 4, "lines: 2 animators, Based On Lines");
  // an old v4.0 record (mode=Letter) still reads
  const L4 = textLayer(J.comp, "OLD"); L4.comment = "TextJam 4: mode=Word; start=Layer in-point; frame=1; duration=3; burst=700";
  J.pick(/Text into/, "Letters"); find(J.win, "button", /Read layer/).onClick();
  check(J.dd(/Text into/).selection.text === "Words" && J.field(/Duration/).text === "3.0", "a v4.0 record still reads (mode=Word → Words)");
  check(J.env.undo().unbalanced === 0 && J.env.undo().depth === 0, "undo balanced");
});

section("TextJam: parented, rotated, scaled layers (comp space)", () => {
  const J = jamEnv(25);
  const nul = J.comp.layers.addNull(); lpos(nul).setValue([700, 400]); lrot(nul).setValue(20);
  nul.property("ADBE Transform Group").property("ADBE Scale").setValue([150, 150, 100]);
  const L = textLayer(J.comp, "TURNED", 90); L.parent = nul; lpos(L).setValue([80, 40]); lrot(L).setValue(15);
  L.property("ADBE Transform Group").property("ADBE Scale").setValue([80, 120, 100]);
  const opt = { textMode: "Letters", shapeMode: "Groups", startAt: "Layer in-point", launch: "point", ending: "land", keepInFrame: true, P: (() => { const P = {}; ["duration", "stagger", "burst", "lift", "gravity", "spin", "bounce", "settle", "size", "seed"].forEach(k => P[k] = J.field(new RegExp({ duration: "Duration", stagger: "Stagger", burst: "Burst force", lift: "^Lift", gravity: "Gravity", spin: "Spin", bounce: "Bounciness", settle: "Settle", size: "Collision size", seed: "Seed" }[k])).text * 1); return P; })(), colliders: [] };
  const pieces = J.api.collectPieces(J.comp, [L], "Letters", "Groups", 0, []);
  const r = J.api.bakeJam(J.comp, [L], opt, () => {});
  check(!r.err && r.pieces === 6, "parented + rotated + non-uniformly scaled text bakes: " + (r.err || r.pieces));
  // every frame: the piece's centre in the comp (layer matrix × (rest + animator offset)) is where the simulation put it
  let worst = 0, worstRot = 0;
  jamAnims(L).forEach((a, i) => {
    const pp = animProp(a, "ADBE Text Position 3D"), rp = animProp(a, "ADBE Text Rotation");
    for (let f = 0; f < r.sim.frames; f++) {
      const t = f / 25, off = pp.valueAtTime(t), m = layerM(L, t), c = M.mapp(m, pieces[i].restL[0] + off[0], pieces[i].restL[1] + off[1]);
      worst = Math.max(worst, Math.hypot(c[0] - r.sim.pos[i][f][0], c[1] - r.sim.pos[i][f][1]));
      worstRot = Math.max(worstRot, Math.abs(rp.valueAtTime(t) - r.sim.rot[i][f]));
    }
  });
  check(worst < 0.6, "keys reproduce the simulated centres in comp space (within the 0.5 px key thinning): worst " + worst.toFixed(3) + " px");
  check(worstRot < 0.6, "and the simulated rotations: worst " + worstRot.toFixed(3) + "°");
  // the comp frame holds the pieces (Keep in frame now works for parented and rotated layers)
  let outside = 0;
  for (let i = 0; i < r.sim.pos.length; i++) for (let f = 0; f < r.sim.frames; f++) { const q = r.sim.pos[i][f]; outside = Math.max(outside, -q[0], q[0] - 1920, -q[1], q[1] - 1080); }
  check(outside <= 0, "Keep in frame holds every centre inside the comp: worst " + outside.toFixed(1));
  // a mirrored layer (negative scale) turns its letters the right way
  const L2 = textLayer(J.comp, "MIRROR", 90); L2.property("ADBE Transform Group").property("ADBE Scale").setValue([-100, 100, 100]);
  const r2 = J.api.bakeJam(J.comp, [L2], opt, () => {});
  const rp2 = animProp(jamAnims(L2)[0], "ADBE Text Rotation"), f2 = Math.floor(r2.sim.frames / 2);
  check(!r2.err && near(rp2.valueAtTime(f2 / 25), -r2.sim.rot[0][f2], 0.6), "mirrored layer: animator rotation is flipped to look right");
  check(J.env.undo().unbalanced === 0, "undo balanced");
});

function stdOpt(J, over) {
  const P = {}; const map = { duration: /Duration/, stagger: /Stagger/, burst: /Burst force/, lift: /^Lift/, gravity: /Gravity/, spin: /Spin/, bounce: /Bounciness/, settle: /Settle/, size: /Collision size/, seed: /Seed/ };
  for (const k in map) P[k] = J.field(map[k]).text * 1;
  return Object.assign({ textMode: "Letters", shapeMode: "Groups", startAt: "Layer in-point", launch: "point", ending: "land", keepInFrame: true, P, colliders: [] }, over || {});
}
// centre of a shape group in the comp at time t, from its keyed transform (mock maths)
function groupCentre(L, chain, g, restLayerCentre, g0, t) {
  // layer-space centre at rest → group content space (with the transform before the bake) → back out with the keyed one
  let up0 = [1, 0, 0, 1, 0, 0], up = [1, 0, 0, 1, 0, 0];
  for (const pg of chain) { up0 = M.mmul(up0, M.groupM(pg, 0)); up = M.mmul(up, M.groupM(pg, t)); }
  const content = M.mapp(inv(M.mmul(up0, g0)), restLayerCentre[0], restLayerCentre[1]);
  const lay = M.mapp(M.mmul(up, M.groupM(g, t)), content[0], content[1]);
  return M.mapp(layerM(L, t), lay[0], lay[1]);
}

section("TextJam: shape layers (groups, sub-groups, whole layer)", () => {
  const J = jamEnv(25);
  const S = J.comp.layers.addShape(); S.name = "Shapes";
  const c = contents(S);
  const g1 = addGroup(c, -300, 0, 120, 80, { name: "A" });
  const g2 = addGroup(c, 0, -50, 100, 100, { name: "B", gx: 40, gy: 10, rot: 30, anchor: [5, 5] });
  const g3 = addGroup(c, 0, 0, 90, 140, { name: "C", gx: 300, gy: 60, scale: 120, ellipse: true });
  selectOnly(J.comp, [S]);
  const before = [g1, g2, g3].map(g => ({ p: gpos(g).value, r: grot(g).value, a: g.property("ADBE Vector Transform Group").property("ADBE Vector Anchor").value }));
  const pieces = J.api.collectPieces(J.comp, [S], "Letters", "Groups", 0, []);
  check(pieces.length === 3 && pieces.every(p => p.kind === "group"), "Groups: one piece per top-level group (" + pieces.length + ")");
  check(near([pieces[0].x, pieces[0].y], [960 - 300, 540], 1e-6) && near([pieces[0].hw, pieces[0].hh], [60, 40], 1e-6), "group A measured on its own: centre (660, 540), box 120 × 80");
  const r = J.api.bakeJam(J.comp, [S], stdOpt(J), () => {});
  check(!r.err && r.pieces === 3, "bake: " + (r.err || r.pieces + " pieces"));
  check([g1, g2, g3].every(g => gpos(g).numKeys > 1 && grot(g).numKeys > 1), "each group's own Position and Rotation are keyed");
  check([g1, g2, g3].every((g, i) => near(g.property("ADBE Vector Transform Group").property("ADBE Vector Anchor").value, before[i].a, 1e-12)), "anchor points untouched");
  let worst = 0;
  [g1, g2, g3].forEach((g, i) => {
    const g0 = M.trs(before[i].p[0], before[i].p[1], before[i].r, 1, 1, 0, 0);
    const g0full = M.groupM(Object.assign(Object.create(Object.getPrototypeOf(g)), g), 0);   // placeholder (not used)
    const tr = g.property("ADBE Vector Transform Group"), sc = tr.property("ADBE Vector Scale").value, an = tr.property("ADBE Vector Anchor").value;
    const g0m = M.trs(before[i].p[0], before[i].p[1], before[i].r, sc[0] / 100, sc[1] / 100, an[0], an[1]);
    const restL = M.mapp(inv(layerM(S, 0)), pieces[i].x, pieces[i].y);
    for (let f = 0; f < r.sim.frames; f++) { const cc = groupCentre(S, [], g, restL, g0m, f / 25); worst = Math.max(worst, Math.hypot(cc[0] - r.sim.pos[i][f][0], cc[1] - r.sim.pos[i][f][1])); }
  });
  check(worst < 0.8, "group keys put each group's centre where the simulation did, turning about that centre: worst " + worst.toFixed(3) + " px");
  check([g1, g2, g3].every((g, i) => near(gpos(g).keyValue(gpos(g).numKeys), before[i].p, 1e-9)), "Land on the layout: every group ends exactly where it started");
  check(/keyed=g:1@/.test(S.comment) && /\|g:3@/.test(S.comment), "record lists the keyed groups: " + S.comment.slice(-90));
  find(J.win, "button", /^Remove$/).onClick();
  check([g1, g2, g3].every((g, i) => gpos(g).numKeys === 0 && grot(g).numKeys === 0 && near(gpos(g).value, before[i].p, 1e-12) && near(grot(g).value, before[i].r, 1e-12)), "Remove takes the keys off and puts every group back exactly");
  check(S.comment === "", "Remove clears the record");

  // sub-groups: a group of two plus a lone group → three pieces; keys go on the inner groups
  const S2 = J.comp.layers.addShape(); S2.name = "Nested";
  const outer = addGroup(contents(S2), 0, 0, 10, 10, { name: "Outer", gx: -200, rot: 10 });
  outer.property("ADBE Vectors Group").property(1).remove();
  const in1 = addGroup(outer.property("ADBE Vectors Group"), -60, 0, 50, 50, { name: "In1" });
  const in2 = addGroup(outer.property("ADBE Vectors Group"), 60, 0, 50, 50, { name: "In2", gy: 20 });
  const lone = addGroup(contents(S2), 250, 0, 80, 80, { name: "Lone" });
  selectOnly(J.comp, [S2]);
  const ps2 = J.api.collectPieces(J.comp, [S2], "Letters", "Sub-groups", 0, []);
  check(ps2.length === 3 && ps2[0].path.join(".") === "1.1" && ps2[1].path.join(".") === "1.2" && ps2[2].path.join(".") === "2", "Sub-groups: the groups inside a group, plus a group with none inside (" + ps2.map(p => p.path.join(".")).join(", ") + ")");
  const in1before = { p: gpos(in1).value, r: grot(in1).value };
  const r2 = J.api.bakeJam(J.comp, [S2], stdOpt(J, { shapeMode: "Sub-groups" }), () => {});
  check(!r2.err && gpos(in1).numKeys > 1 && gpos(outer).numKeys === 0, "sub-group keys go on the inner groups; the outer group is left alone");
  let worst2 = 0;
  const tr1 = in1.property("ADBE Vector Transform Group"), sc1 = tr1.property("ADBE Vector Scale").value, an1 = tr1.property("ADBE Vector Anchor").value;
  const g0in1 = M.trs(in1before.p[0], in1before.p[1], in1before.r, sc1[0] / 100, sc1[1] / 100, an1[0], an1[1]);
  const restL1 = M.mapp(inv(layerM(S2, 0)), ps2[0].x, ps2[0].y);
  for (let f = 0; f < r2.sim.frames; f++) { const cc = groupCentre(S2, [outer], in1, restL1, g0in1, f / 25); worst2 = Math.max(worst2, Math.hypot(cc[0] - r2.sim.pos[0][f][0], cc[1] - r2.sim.pos[0][f][1])); }
  check(worst2 < 0.8, "inside a rotated outer group, keys still follow the simulation: worst " + worst2.toFixed(3) + " px");

  // whole layer
  const S3 = J.comp.layers.addShape(); addGroup(contents(S3), 0, 0, 200, 100);
  lpos(S3).setValue([400, 300]);
  const r3 = J.api.bakeJam(J.comp, [S3], stdOpt(J, { shapeMode: "Whole layer" }), () => {});
  check(!r3.err && r3.pieces === 1 && lpos(S3).numKeys > 1 && lrot(S3).numKeys > 1, "Whole layer: the shape layer moves as one piece on its own Position and Rotation");
  check(near(lpos(S3).keyValue(lpos(S3).numKeys), [400, 300], 1e-9), "and lands back exactly");
  // a group with its own animation is left alone (and said so)
  const S4 = J.comp.layers.addShape(); const ga = addGroup(contents(S4), 0, 0, 50, 50); const gb = addGroup(contents(S4), 100, 0, 50, 50);
  gpos(ga).setValueAtTime(0, [0, 0]); gpos(ga).setValueAtTime(1, [50, 0]);
  const r4 = J.api.bakeJam(J.comp, [S4], stdOpt(J), () => {});
  check(!r4.err && r4.pieces === 1 && gpos(ga).numKeys === 2 && r4.notes.some(n => /own position or rotation animation/.test(n)), "a group with its own animation is skipped, with a note: " + r4.notes.join("; "));
  check(J.env.undo().unbalanced === 0, "undo balanced");
});

section("TextJam: other layers, mixed selections", () => {
  const J = jamEnv(25);
  const solid = J.comp.layers.addSolid([1, 0, 0], "Red", 200, 120); lpos(solid).setValue([300, 700]);
  const T = textLayer(J.comp, "HI");
  const S = J.comp.layers.addShape(); addGroup(contents(S), 0, 0, 80, 80); addGroup(contents(S), 150, 0, 80, 80);
  selectOnly(J.comp, [solid, T, S]);
  J.bake();
  check(/^Baked 5 pieces on 3 layers/.test(J.status()), "text + shape + solid jam together as one simulation: " + J.status());
  check(lpos(solid).numKeys > 1 && jamAnims(T).length === 2 && gpos(contents(S).property(1)).numKeys > 1, "each layer keyed its own way (layer transform, text animators, group transforms)");
  check([solid, T, S].every(L => /TextJam 4:/.test(L.comment)), "each layer has its record");
  // a parented solid lands back in its parent's space
  const nul = J.comp.layers.addNull(); lpos(nul).setValue([1000, 200]); lrot(nul).setValue(-25);
  const sol2 = J.comp.layers.addSolid([0, 1, 0], "Green", 100, 100); sol2.parent = nul; lpos(sol2).setValue([50, 80]);
  const r = J.api.bakeJam(J.comp, [sol2], stdOpt(J), () => {});
  check(!r.err && near(lpos(sol2).keyValue(lpos(sol2).numKeys), [50, 80], 1e-9), "parented solid: lands back on its own position");
  // its centre follows the simulation in comp space
  let worst = 0;
  for (let f = 0; f < r.sim.frames; f++) { const t = f / 25, m = layerM(sol2, t), cc = M.mapp(m, 50, 50); worst = Math.max(worst, Math.hypot(cc[0] - r.sim.pos[0][f][0], cc[1] - r.sim.pos[0][f][1])); }
  check(worst < 0.8, "parented solid's centre follows the simulation (it turns about its centre, not its anchor): worst " + worst.toFixed(3) + " px");
  // a layer that already moves is left alone
  const mover = J.comp.layers.addSolid([0, 0, 1], "Mover", 50, 50); lpos(mover).setValueAtTime(0, [100, 100]); lpos(mover).setValueAtTime(1, [200, 100]);
  const r2 = J.api.bakeJam(J.comp, [mover, sol2], stdOpt(J), () => {});
  check(!r2.err && lpos(mover).numKeys === 2 && r2.notes.some(n => /Mover: has its own/.test(n)), "a layer with its own Position animation is skipped, with a note");
  check(r2.pieces === 1 && lpos(sol2).numKeys > 1, "…and a re-bake of the parented solid replaced its earlier keys");
  // Remove puts a layer back
  selectOnly(J.comp, [sol2]); find(J.win, "button", /^Remove$/).onClick();
  check(lpos(sol2).numKeys === 0 && lrot(sol2).numKeys === 0 && near(lpos(sol2).value, [50, 80, 0], 1e-12) && sol2.comment === "", "Remove on a layer: keys gone, position and rotation back, record cleared");
  // 3D layers are skipped
  const D3 = J.comp.layers.addSolid([1, 1, 1], "Deep", 50, 50); D3.threeDLayer = true;
  selectOnly(J.comp, [D3]); J.bake();
  check(/3D shape and solid layers aren't supported/.test(J.status()) && lpos(D3).numKeys === 0, "3D solid: clear message, nothing keyed");
  // 3D text is jammed as if flat (as TextJam 4.0 did), with a note
  const T3 = textLayer(J.comp, "DEEP", 90); T3.threeDLayer = true;
  selectOnly(J.comp, [T3]); J.bake();
  check(/^Baked 4 pieces/.test(J.status()) && /placed as if flat/.test(J.status()) && jamAnims(T3).length === 4, "3D text bakes as if flat, with a note: " + J.status());
  check(J.env.undo().unbalanced === 0, "undo balanced");
});

section("TextJam: colliders", () => {
  const J = jamEnv(25);
  const T = textLayer(J.comp, "FALLING", 100);
  // obstacle: a shape layer with a rectangle under the text
  const shelf = J.comp.layers.addShape(); shelf.name = "Shelf"; addGroup(contents(shelf), 0, 0, 1400, 60);
  lpos(shelf).setValue([960, 800]);
  // outlines
  const ob = J.api.colliderOutlines({ layer: shelf, outline: "Auto", side: "Obstacle" }, 0);
  check(ob.length === 1 && ob[0].pts.length === 4 && !ob[0].inside && near(ob[0].pts[0], [260, 770], 1e-9) && near(ob[0].pts[2], [1660, 830], 1e-9), "Auto on a shape layer: its rectangle path, in comp space");
  const bd = J.api.colliderOutlines({ layer: shelf, outline: "Bounds", side: "Container" }, 0);
  check(bd.length === 1 && bd[0].inside && near(bd[0].pts[0], [260, 770], 1e-9), "Bounds as a container");
  // shape paths through group transforms: a rotated, scaled group with an ellipse
  const sp = J.comp.layers.addShape(); addGroup(contents(sp), 10, 0, 100, 50, { ellipse: true, gx: 100, gy: 0, rot: 90, scale: 200 }); lpos(sp).setValue([500, 500]);
  const so = J.api.colliderOutlines({ layer: sp, outline: "Shape paths", side: "Obstacle" }, 0);
  // ellipse point at angle 0 is (10 + 50, 0) in content → scaled 2 → (120, 0) → rotated 90° → (0, 120) → + group (100, 0) → (100, 120) → + layer (500, 500)
  check(so.length === 1 && so[0].pts.length === 32 && near(so[0].pts[0], [600, 620], 1e-6), "shape paths: an ellipse through a rotated, scaled group lands where After Effects draws it: " + JSON.stringify(so[0] && so[0].pts[0]));
  // masks: curved segments get 8 points; inverted swaps the side; mask mode None is ignored
  const ms = J.comp.layers.addSolid([0, 0, 0], "Masked", 400, 400); lpos(ms).setValue([1400, 300]);
  const mk = ms.property("ADBE Mask Parade").addProperty("ADBE Mask Atom");
  mk.property("ADBE Mask Shape").setValue(new M.Shape({ vertices: [[0, 0], [400, 0], [400, 400], [0, 400]], inTangents: [[0, 0], [0, 0], [0, 0], [0, 0]], outTangents: [[100, -50], [0, 0], [0, 0], [0, 0]] }));
  const mo = J.api.colliderOutlines({ layer: ms, outline: "Auto", side: "Obstacle" }, 0);
  check(mo.length === 1 && mo[0].pts.length === 8 + 3 && near(mo[0].pts[0], [1200, 100], 1e-9), "Auto on a masked layer: the mask, curved segment as 8 points (" + (mo[0] && mo[0].pts.length) + ")");
  mk.inverted = true;
  check(J.api.colliderOutlines({ layer: ms, outline: "Masks", side: "Obstacle" }, 0)[0].inside === true, "an inverted mask turns an obstacle into a container");
  mk.maskMode = M.MaskMode.NONE;
  const fb = J.api.colliderOutlines({ layer: ms, outline: "Auto", side: "Obstacle" }, 0);
  check(fb.length === 1 && fb[0].pts.length === 4, "mask set to None: Auto falls back to the layer's bounds");
  check(J.api.colliderOutlines({ layer: ms, outline: "Masks", side: "Obstacle" }, 0).length === 0, "…and Masks gives nothing");
  // an open path becomes a line pieces can hit
  const ln = J.comp.layers.addShape(); const lg = contents(ln).addProperty("ADBE Vector Group"); const pth = lg.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Group");
  pth.property("ADBE Vector Shape").setValue(new M.Shape({ vertices: [[0, 0], [300, 100], [600, 0]], closed: false }));
  const lo = J.api.colliderOutlines({ layer: ln, outline: "Shape paths", side: "Container" }, 0);
  check(lo.length === 1 && lo[0].pts.length === 4 && lo[0].inside === false, "an open path is a thin line obstacle, even when Container is chosen");
  // track matte: the matte's outline, inverted matte swaps
  const matte = J.comp.layers.addShape(); addGroup(contents(matte), 0, 0, 300, 300); lpos(matte).setValue([960, 540]);
  const user = J.comp.layers.addSolid([1, 1, 1], "Matted", 1920, 1080); user.trackMatteLayer = matte; user.hasTrackMatte = true; user.trackMatteType = M.TrackMatteType.ALPHA;
  const tm = J.api.colliderOutlines({ layer: user, outline: "Track matte", side: "Container" }, 0);
  check(tm.length === 1 && tm[0].inside && near(tm[0].pts[0], [810, 390], 1e-9), "Track matte: the matte's outline (a 300 px square), as a container");
  user.trackMatteType = M.TrackMatteType.ALPHA_INVERTED;
  check(J.api.colliderOutlines({ layer: user, outline: "Track matte", side: "Container" }, 0)[0].inside === false, "an inverted matte swaps container for obstacle");
  // a moving collider: its outline follows its keys frame by frame
  const mv = J.comp.layers.addShape(); addGroup(contents(mv), 0, 0, 100, 100); lpos(mv).setValueAtTime(0, [200, 540]); lpos(mv).setValueAtTime(2, [1700, 540]);
  const m0 = J.api.colliderOutlines({ layer: mv, outline: "Auto", side: "Obstacle" }, 0)[0].pts[0], m1 = J.api.colliderOutlines({ layer: mv, outline: "Auto", side: "Obstacle" }, 1)[0].pts[0];
  check(near(m0, [150, 490], 1e-9) && near(m1, [900, 490], 1e-9), "a moving collider's outline follows its own animation");

  // the bake: pieces hit the shelf in Stay mode and the collider layer itself isn't jammed even if selected
  selectOnly(J.comp, [T, shelf]);
  J.api.clearColliders(); J.api.addCollider(shelf, "Auto", "Obstacle");
  J.pick(/Ending/, "Stay where they fall"); J.pick(/Launch/, "From the layout"); J.setField(/Burst force/, 0); J.setField(/Gravity/, 1500); J.setField(/Duration/, 3);
  J.bake();
  check(/^Baked 7 pieces/.test(J.status()) && lpos(shelf).numKeys === 0 && !/TextJam/.test(shelf.comment), "a selected collider isn't jammed itself: " + J.status());
  check(/colliders=Shelf~Auto~Obstacle/.test(T.comment) && /launch=layout; end=stay/.test(T.comment), "record keeps the colliders, Launch and Ending: " + T.comment.slice(0, 160));
  // the letters end up resting on the shelf (above y = 770, below where they started)
  const A = jamAnims(T), last = Math.round(3 * 25) / 25;
  const ys = A.map(a => animProp(a, "ADBE Text Position 3D").valueAtTime(last)[1]);
  check(ys.every(y => y > 100 && y < 770 - 540 + 60), "Stay: letters fall and come to rest on the shelf (offsets " + ys.map(y => y.toFixed(0)).join(", ") + ")");
  check(A.every(a => !animProp(a, "ADBE Text Opacity")), "From the layout: no opacity pop (pieces are visible from the start)");
  check(A.every(a => near(animProp(a, "ADBE Text Position 3D").valueAtTime(0), [0, 0, 0], 1e-9)), "From the layout: the first frame is the text as typed");
  // read the layer back: colliders come back into the list
  J.api.clearColliders(); selectOnly(J.comp, [T]);
  find(J.win, "button", /Read layer/).onClick();
  const lb = findAll(J.win, "listbox")[0];
  check(lb.items.length === 1 && /Shelf/.test(lb.items[0].text), "Read layer puts the colliders back in the list: " + lb.items.map(i => i.text).join(" | "));
  // a collider that no longer exists is reported
  T.comment = T.comment.replace("colliders=Shelf~", "colliders=Gone~");
  find(J.win, "button", /Read layer/).onClick();
  check(/1 collider wasn't found/.test(J.status()), "a missing collider is reported: " + J.status());
  check(J.env.undo().unbalanced === 0, "undo balanced");
});

section("TextJam errors and odd input", () => {
  const J = jamEnv(25);
  const E = textLayer(J.comp, "   ");
  J.bake();
  check(/empty/.test(J.status()) && anims(E).numProperties === 0, "empty text: clear message, nothing added");
  J.comp._layers.forEach(l => { l.selected = false; });
  J.bake();
  check(/Select the layers to jam/.test(J.status()), "nothing selected: clear message");
  const K = textLayer(J.comp, "KEYED"); const st = K.property("ADBE Text Properties").property("ADBE Text Document");
  const d2 = new M.TextDocument("KEYED"); d2.fontSize = 120; st.setValueAtTime(0, d2); st.setValueAtTime(1, d2);
  J.bake();
  check(st.numKeys === 2 && jamAnims(K).length === 5, "keyframed source text untouched; baked from it");
  const one = textLayer(J.comp, "I"); J.bake();
  check(jamAnims(one).length === 1 && /Baked 1 piece,/.test(J.status()), "single letter works: " + J.status());
  const big = textLayer(J.comp, "x".repeat(401)); J.bake();
  check(/too many/.test(J.status()) && anims(big).numProperties === 0, "401 letters: refuses politely");
  const t0 = Date.now(); const long = textLayer(J.comp, "In the beginning was the Word, and the Word was with God, and the Word was God.", 60);
  J.bake();
  check(jamAnims(long).length === 63, "63-letter sentence bakes (" + (Date.now() - t0) + " ms in Node)");
  check(J.env.undo().unbalanced === 0 && J.env.undo().depth === 0, "undo balanced through errors");
});

console.log(`Integration (mock AE): ${pass} passed, ${fail} failed`);
fails.forEach(f => console.log("  FAIL " + f));
process.exitCode = fail ? 1 : 0;
