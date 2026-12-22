// A small After Effects + ScriptUI stand-in, enough to run Baerista tools headlessly in Node.
// Models: comps, layers (solid/text), property groups, keyframes with linear/hold/eased
// interpolation, expressions (stored only), effects, text animators and selectors,
// sourceRectAtTime for text (advance widths, trailing spaces trimmed), settings, undo groups.
"use strict";
const fs = require("fs");

const PropertyValueType = { NO_VALUE: 6412, ThreeD_SPATIAL: 6413, ThreeD: 6414, TwoD_SPATIAL: 6415, TwoD: 6416, OneD: 6417, COLOR: 6418, CUSTOM_VALUE: 6419, MARKER: 6420, LAYER_INDEX: 6421, MASK_INDEX: 6422, SHAPE: 6423, TEXT_DOCUMENT: 6424 };
const PropertyType = { PROPERTY: 6812, INDEXED_GROUP: 6813, NAMED_GROUP: 6814 };
const KeyframeInterpolationType = { LINEAR: 6612, BEZIER: 6613, HOLD: 6614 };
const ParagraphJustification = { LEFT_JUSTIFY: 7413, RIGHT_JUSTIFY: 7414, CENTER_JUSTIFY: 7415 };
const MaskMode = { NONE: 6812, ADD: 6813, SUBTRACT: 6814, INTERSECT: 6815, LIGHTEN: 6816, DARKEN: 6817, DIFFERENCE: 6818 };
const TrackMatteType = { NO_TRACK_MATTE: 5012, ALPHA: 5013, ALPHA_INVERTED: 5014, LUMA: 5015, LUMA_INVERTED: 5016 };

const W = { " ": .278, A: .722, B: .722, C: .722, D: .722, E: .667, F: .611, G: .778, H: .722, I: .278, J: .556, K: .722, L: .611, M: .833, N: .722, O: .778, P: .667, Q: .778, R: .722, S: .667, T: .611, U: .722, V: .667, W: .944, X: .667, Y: .667, Z: .611, "'": .238, ",": .278, ".": .278 };
function charW(c) { return W[c] !== undefined ? W[c] : (W[c.toUpperCase()] !== undefined ? W[c.toUpperCase()] * 0.85 : 0.55); }

function clone(v) {
  if (Array.isArray(v)) return v.slice();
  if (v && v.__doc) return v.copy();
  if (v && v.vertices) return new Shape({ vertices: v.vertices.map(q => q.slice()), inTangents: v.inTangents.map(q => q.slice()), outTangents: v.outTangents.map(q => q.slice()), closed: v.closed });
  return v;
}

class TextDocument {
  constructor(text) { this.__doc = true; this.text = text; this.fontSize = 100; this.justification = ParagraphJustification.LEFT_JUSTIFY; this.fillColor = [1, 1, 1]; this.font = "ArialMT"; this.boxText = false; }
  copy() { const d = new TextDocument(this.text); Object.assign(d, this); return d; }
  toString() { return this.text; }
}

let ID = 1;
class PropBase {
  constructor(name, matchName) { this.name = name; this.matchName = matchName; this.parentProperty = null; this.selected = false; this._id = ID++; }
  get propertyDepth() { let d = 0, p = this.parentProperty; while (p) { d++; p = p.parentProperty; } return d; }
  get propertyIndex() { return this.parentProperty ? this.parentProperty._props.indexOf(this) + 1 : 0; }
  propertyGroup(n) { let p = this; for (let i = 0; i < (n || 1); i++) p = p.parentProperty; return p; }
  remove() { const g = this.parentProperty; g._props.splice(g._props.indexOf(this), 1); this._removed = true; }
}

class Property extends PropBase {
  get selected() { return this._sel; }
  set selected(v) { this._sel = !!v; if (v && this._keys) this._keys.forEach(k => { k.sel = true; }); }   // like AE: selecting a property selects its keys
  constructor(name, matchName, pvt, value) {
    super(name, matchName); this._sel = false; this.propertyType = PropertyType.PROPERTY; this.propertyValueType = pvt; this._value = value; this._keys = [];
    this.expression = ""; this.expressionError = ""; this.canVaryOverTime = true; this.isSeparationLeader = false; this.dimensionsSeparated = false;
  }
  get value() { return clone(this.numKeys ? this.valueAtTime(this.layer ? this.layer.comp.time : 0, true) : this._value); }
  get layer() { let p = this; while (p.parentProperty) p = p.parentProperty; return p.__layer ? p : null; }
  get numKeys() { return this._keys.length; }
  _k(i) { if (i < 1 || i > this._keys.length) throw new Error("After Effects error: key index " + i + " out of range"); return this._keys[i - 1]; }
  keyTime(i) { return this._k(i).time; }
  keyValue(i) { return clone(this._k(i).value); }
  setValue(v) { if (this.numKeys) throw new Error("After Effects error: Can't set value of a property with keyframes"); this._value = clone(v); }
  _check(v) {
    const dims = { [PropertyValueType.OneD]: 0, [PropertyValueType.TwoD]: 2, [PropertyValueType.TwoD_SPATIAL]: 2, [PropertyValueType.ThreeD]: 3, [PropertyValueType.ThreeD_SPATIAL]: 3, [PropertyValueType.COLOR]: 4 }[this.propertyValueType];
    if (dims === 0 && typeof v !== "number") throw new Error("After Effects error: value must be a number for " + this.name);
    if (dims > 0 && (!Array.isArray(v) || v.length < Math.min(dims, 2))) throw new Error("After Effects error: value must be an array for " + this.name);
    if (Array.isArray(v)) v.forEach(x => { if (typeof x !== "number" || !isFinite(x)) throw new Error("After Effects error: bad number in value for " + this.name); });
    if (typeof v === "number" && !isFinite(v)) throw new Error("After Effects error: bad number for " + this.name);
  }
  setValueAtTime(t, v) {
    if (this.propertyValueType !== PropertyValueType.TEXT_DOCUMENT) this._check(v);
    if (Array.isArray(v) && Array.isArray(this._value) && v.length === 2 && this._value.length === 3) v = [v[0], v[1], this._value[2]];
    const ex = this._keys.find(k => Math.abs(k.time - t) < 1e-6);
    if (ex) { ex.value = clone(v); return; }
    const L = KeyframeInterpolationType.LINEAR;
    this._keys.push({ time: t, value: clone(v), inInterp: L, outInterp: L, inEase: null, outEase: null, inTan: null, outTan: null, sel: false });
    this._keys.sort((a, b) => a.time - b.time);
  }
  setValuesAtTimes(ts, vs) { if (ts.length !== vs.length) throw new Error("After Effects error: times/values length mismatch"); for (let i = 0; i < ts.length; i++) this.setValueAtTime(ts[i], vs[i]); }
  removeKey(i) { this._k(i); this._keys.splice(i - 1, 1); }
  nearestKeyIndex(t) { if (!this.numKeys) throw new Error("After Effects error: Can not operations on keys for this property because it has no keyframes."); let b = 0, bd = 1e9; this._keys.forEach((k, i) => { const d = Math.abs(k.time - t); if (d < bd) { bd = d; b = i; } }); return b + 1; }
  keyInInterpolationType(i) { return this._k(i).inInterp; }
  keyOutInterpolationType(i) { return this._k(i).outInterp; }
  setInterpolationTypeAtKey(i, a, b) { const k = this._k(i); k.inInterp = a; k.outInterp = b === undefined ? a : b; }
  setTemporalEaseAtKey(i, inE, outE) { const k = this._k(i); k.inEase = inE; k.outEase = outE || inE; k.inInterp = k.outInterp = KeyframeInterpolationType.BEZIER; }
  keyInSpatialTangent(i) { return clone(this._k(i).inTan || this._zeros()); }
  keyOutSpatialTangent(i) { return clone(this._k(i).outTan || this._zeros()); }
  setSpatialTangentsAtKey(i, a, b) { const k = this._k(i); k.inTan = clone(a); k.outTan = clone(b); }
  setSpatialAutoBezierAtKey(i, v) { this._k(i).autoBez = v; }
  setSpatialContinuousAtKey(i, v) { this._k(i).cont = v; }
  _zeros() { return Array.isArray(this._value) ? this._value.map(() => 0) : [0]; }
  get selectedKeys() { const o = []; this._keys.forEach((k, i) => { if (k.sel) o.push(i + 1); }); return o; }
  setSelectedAtKey(i, v) { this._k(i).sel = !!v; }
  valueAtTime(t, pre) {
    const K = this._keys;
    if (!K.length) return clone(this._value);
    if (t <= K[0].time) return clone(K[0].value);
    if (t >= K[K.length - 1].time) return clone(K[K.length - 1].value);
    for (let i = 0; i < K.length - 1; i++) {
      const a = K[i], b = K[i + 1];
      if (t >= a.time && t <= b.time) {
        if (a.outInterp === KeyframeInterpolationType.HOLD) return clone(a.value);
        let u = (t - a.time) / (b.time - a.time);
        const easedOut = a.outEase && a.outEase[0] && a.outEase[0].speed === 0, easedIn = b.inEase && b.inEase[0] && b.inEase[0].speed === 0;
        if (easedOut && easedIn) u = u * u * (3 - 2 * u); else if (easedIn) u = 1 - (1 - u) * (1 - u); else if (easedOut) u = u * u;
        if (a.value && a.value.__doc) return clone(a.value);
        if (a.value && a.value.vertices) {   // mask and path shapes interpolate vertex by vertex
          const L = (x, y) => x.map((q, k) => [q[0] + (y[k][0] - q[0]) * u, q[1] + (y[k][1] - q[1]) * u]);
          return new Shape({ vertices: L(a.value.vertices, b.value.vertices), inTangents: L(a.value.inTangents, b.value.inTangents), outTangents: L(a.value.outTangents, b.value.outTangents), closed: a.value.closed });
        }
        return Array.isArray(a.value) ? a.value.map((x, d) => x + (b.value[d] - x) * u) : a.value + (b.value - a.value) * u;
      }
    }
  }
  // No velocityAtTime: After Effects' scripting API doesn't have it (only expressions do).
}

class PropertyGroup extends PropBase {
  constructor(name, matchName, kind) { super(name, matchName); this.propertyType = kind || PropertyType.NAMED_GROUP; this._props = []; this._factory = null; }
  get numProperties() { return this._props.length; }
  _add(p) { p.parentProperty = this; this._props.push(p); return p; }
  property(k) {
    if (typeof k === "number") { if (k < 1 || k > this._props.length) return null; return this._props[k - 1]; }
    return this._props.find(p => p.matchName === k) || this._props.find(p => p.name === k) || null;
  }
  addProperty(matchName) {
    if (!this._factory) throw new Error("After Effects error: can't add " + matchName + " to " + this.name);
    const p = this._factory(matchName, this);
    if (!p) throw new Error("After Effects error: can't add " + matchName + " to " + this.name);
    return this._add(p);
  }
  canAddProperty(m) { try { return !!(this._factory && this._factory(m, this)); } catch (e) { return false; } }
}

function effectFactory(m) {
  const map = { "ADBE Slider Control": ["Slider Control", "ADBE Slider Control-0001", "Slider", PropertyValueType.OneD, 0],
                "ADBE Checkbox Control": ["Checkbox Control", "ADBE Checkbox Control-0001", "Checkbox", PropertyValueType.OneD, 0] };
  const d = map[m]; if (!d) return null;
  const g = new PropertyGroup(d[0], m, PropertyType.INDEXED_GROUP);
  g._add(new Property(d[2], d[1], d[3], d[4]));
  return g;
}
function selectorFactory(m) {
  if (m !== "ADBE Text Selector") return null;
  const g = new PropertyGroup("Range Selector 1", m, PropertyType.NAMED_GROUP);
  g._add(new Property("Start", "ADBE Text Percent Start", PropertyValueType.OneD, 0));
  g._add(new Property("End", "ADBE Text Percent End", PropertyValueType.OneD, 100));
  g._add(new Property("Offset", "ADBE Text Percent Offset", PropertyValueType.OneD, 0));
  g._add(new Property("Start", "ADBE Text Index Start", PropertyValueType.OneD, 0));
  g._add(new Property("End", "ADBE Text Index End", PropertyValueType.OneD, 1));
  const adv = g._add(new PropertyGroup("Advanced", "ADBE Text Range Advanced"));
  adv._add(new Property("Units", "ADBE Text Range Units", PropertyValueType.OneD, 1));
  adv._add(new Property("Based On", "ADBE Text Range Type2", PropertyValueType.OneD, 1));
  return g;
}
function animPropFactory(m) {
  const map = { "ADBE Text Position 3D": ["Position", PropertyValueType.ThreeD_SPATIAL, [0, 0, 0]], "ADBE Text Rotation": ["Rotation", PropertyValueType.OneD, 0],
                "ADBE Text Opacity": ["Opacity", PropertyValueType.OneD, 100], "ADBE Text Scale 3D": ["Scale", PropertyValueType.ThreeD, [100, 100, 100]] };
  const d = map[m]; if (!d) return null;
  return new Property(d[0], m, d[1], d[2]);
}
function animatorFactory(m, group) {
  if (m !== "ADBE Text Animator") return null;
  const g = new PropertyGroup("Animator " + (group.numProperties + 1), m, PropertyType.NAMED_GROUP);
  const sels = g._add(new PropertyGroup("Selectors", "ADBE Text Selectors", PropertyType.INDEXED_GROUP)); sels._factory = selectorFactory;
  const props = g._add(new PropertyGroup("Properties", "ADBE Text Animator Properties")); props._factory = animPropFactory;
  return g;
}

class Layer extends PropertyGroup {
  constructor(comp, name) {
    super(name, "ADBE AV Layer");
    this.__layer = true; this.comp = comp; this.containingComp = comp; this.selected = false; this.enabled = true;
    this._st = 0; this._in = 0; this._out = comp.duration; this.threeDLayer = false; this.comment = "";
    const tr = this._add(new PropertyGroup("Transform", "ADBE Transform Group"));
    this._pos = tr._add(new Property("Position", "ADBE Position", PropertyValueType.TwoD_SPATIAL, [comp.width / 2, comp.height / 2]));
    tr._add(new Property("Scale", "ADBE Scale", PropertyValueType.ThreeD, [100, 100, 100]));
    tr._add(new Property("Rotation", "ADBE Rotate Z", PropertyValueType.OneD, 0));
    tr._add(new Property("Opacity", "ADBE Opacity", PropertyValueType.OneD, 100));
    tr._add(new Property("Anchor Point", "ADBE Anchor Point", PropertyValueType.ThreeD_SPATIAL, [0, 0, 0]));
    const fx = this._add(new PropertyGroup("Effects", "ADBE Effect Parade", PropertyType.INDEXED_GROUP)); fx._factory = effectFactory;
    const mp = this._add(new PropertyGroup("Masks", "ADBE Mask Parade", PropertyType.INDEXED_GROUP)); mp._factory = maskFactory;
    this._add(new Property("Marker", "ADBE Marker", PropertyValueType.MARKER || 6012, null));
    this.parent = null; this.guideLayer = false; this.hasTrackMatte = false; this.trackMatteLayer = null; this.trackMatteType = TrackMatteType.NO_TRACK_MATTE;
  }
  get index() { return this.comp._layers.indexOf(this) + 1; }
  get inPoint() { return this._in; } set inPoint(v) { this._in = v; }
  get outPoint() { return this._out; } set outPoint(v) { this._out = v; }
  get startTime() { return this._st; } set startTime(v) { const d = v - this._st; this._st = v; this._in += d; this._out += d; }
  remove() { this.comp._layers.splice(this.comp._layers.indexOf(this), 1); this._removed = true; }
}
class AVLayer extends Layer {
  sourceRectAtTime() { const sz = this.source || { width: 100, height: 100 }; return { left: 0, top: 0, width: sz.width, height: sz.height }; }
}
class TextLayer extends AVLayer {
  constructor(comp, text) {
    super(comp, text.replace(/[\r\n]+/g, " ").slice(0, 30));
    const tg = this._add(new PropertyGroup("Text", "ADBE Text Properties"));
    tg._add(new Property("Source Text", "ADBE Text Document", PropertyValueType.TEXT_DOCUMENT, new TextDocument(text)));
    const an = tg._add(new PropertyGroup("Animators", "ADBE Text Animators", PropertyType.INDEXED_GROUP)); an._factory = animatorFactory;
    const mo = tg._add(new PropertyGroup("More Options", "ADBE Text More Options"));
    mo._add(new Property("Anchor Point Grouping", "ADBE Text Anchor Point Option", PropertyValueType.OneD, 1));
    mo._add(new Property("Grouping Alignment", "ADBE Text Anchor Point Align", PropertyValueType.TwoD, [0, 0]));
  }
  duplicate() {
    const src = this.property("ADBE Text Properties").property("ADBE Text Document");
    const d = new TextLayer(this.comp, src._value.text);
    d.property("ADBE Text Properties").property("ADBE Text Document")._value = src._value.copy();
    d.property("ADBE Text Properties").property("ADBE Text Document")._keys = src._keys.map(k => ({ ...k, value: clone(k.value) }));
    d.name = this.name + " 2"; d._st = this._st; d._in = this._in; d._out = this._out; d.threeDLayer = this.threeDLayer;
    // copy animators by count so the tool's cleanup has something to remove
    const an = this.property("ADBE Text Properties").property("ADBE Text Animators"), dan = d.property("ADBE Text Properties").property("ADBE Text Animators");
    for (let i = 0; i < an.numProperties; i++) dan.addProperty("ADBE Text Animator").name = an.property(i + 1).name;
    this.comp._layers.splice(this.index - 1, 0, d);
    return d;
  }
  sourceRectAtTime(t) {
    const st = this.property("ADBE Text Properties").property("ADBE Text Document");
    const doc = st.numKeys ? st.valueAtTime(t) : st._value;
    const an = this.property("ADBE Text Properties").property("ADBE Text Animators");
    if (an.numProperties) this.comp._rectWithAnimators = (this.comp._rectWithAnimators || 0) + 1;   // measuring with animators on = wrong
    const fsz = doc.fontSize, lineH = fsz * 1.2, lines = doc.text.split(/\r\n|\r|\n|\u0003/);
    let left = 1e9, right = -1e9;
    lines.forEach(l => {
      const trimmed = l.replace(/\s+$/, ""), lead = l.length - l.replace(/^\s+/, "").length;
      const full = [...trimmed].reduce((s, c) => s + charW(c) * fsz, 0);
      if (!trimmed.replace(/\s/g, "")) return;
      const leadW = [...trimmed.slice(0, lead)].reduce((s, c) => s + charW(c) * fsz, 0);
      const advW = [...l].reduce((s, c) => s + charW(c) * fsz, 0);
      let x0 = 0;
      if (doc.justification === ParagraphJustification.CENTER_JUSTIFY) x0 = -advW / 2; else if (doc.justification === ParagraphJustification.RIGHT_JUSTIFY) x0 = -advW;
      left = Math.min(left, x0 + leadW); right = Math.max(right, x0 + full);
    });
    if (left > right) { left = 0; right = 0; }
    return { left, top: -fsz * 0.8, width: right - left, height: lineH * lines.length };
  }
}
class ShapeLayer extends AVLayer {
  constructor(comp, name) {
    super(comp, name || "Shape Layer");
    this.matchName = "ADBE Vector Layer";
    const root = this._add(new PropertyGroup("Contents", "ADBE Root Vectors Group", PropertyType.INDEXED_GROUP)); root._factory = vectorFactory;
  }
  // Bounds of every enabled path, rectangle and ellipse, through group transforms (layer space).
  sourceRectAtTime(t) {
    let l = 1e9, tp = 1e9, r = -1e9, b = -1e9;
    const walk = (g, m) => {
      for (const p of g._props) {
        if (p.enabled === false) continue;
        let pts = [];
        if (p.matchName === "ADBE Vector Group") { walk(p.property("ADBE Vectors Group"), mmul(m, groupM(p, t))); continue; }
        if (p.matchName === "ADBE Vector Shape - Rect") { const sz = p.property("ADBE Vector Rect Size").valueAtTime(t), ps = p.property("ADBE Vector Rect Position").valueAtTime(t); pts = [[ps[0] - sz[0] / 2, ps[1] - sz[1] / 2], [ps[0] + sz[0] / 2, ps[1] - sz[1] / 2], [ps[0] + sz[0] / 2, ps[1] + sz[1] / 2], [ps[0] - sz[0] / 2, ps[1] + sz[1] / 2]]; }
        else if (p.matchName === "ADBE Vector Shape - Ellipse") { const sz = p.property("ADBE Vector Ellipse Size").valueAtTime(t), ps = p.property("ADBE Vector Ellipse Position").valueAtTime(t); for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2; pts.push([ps[0] + Math.cos(a) * sz[0] / 2, ps[1] + Math.sin(a) * sz[1] / 2]); } }
        else if (p.matchName === "ADBE Vector Shape - Group") pts = p.property("ADBE Vector Shape").valueAtTime(t).vertices;
        for (const q of pts) { const w = mapp(m, q[0], q[1]); l = Math.min(l, w[0]); r = Math.max(r, w[0]); tp = Math.min(tp, w[1]); b = Math.max(b, w[1]); }
      }
    };
    walk(this.property("ADBE Root Vectors Group"), [1, 0, 0, 1, 0, 0]);
    if (l > r) return { left: 0, top: 0, width: 0, height: 0 };
    return { left: l, top: tp, width: r - l, height: b - tp };
  }
}
// 2D matrices for the mock's own bounds (same convention as the tool: [a, b, c, d, e, f])
function mmul(m, n) { return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]; }
function mapp(m, x, y) { return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
function trs(px, py, rot, sx, sy, ax, ay) { const r = rot * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), a = c * sx, b = s * sx, cc = -s * sy, d = c * sy; return [a, b, cc, d, px - (a * ax + cc * ay), py - (b * ax + d * ay)]; }
function groupM(g, t) { const tr = g.property("ADBE Vector Transform Group"), p = tr.property("ADBE Vector Position").valueAtTime(t), a = tr.property("ADBE Vector Anchor").valueAtTime(t), sc = tr.property("ADBE Vector Scale").valueAtTime(t), r = tr.property("ADBE Vector Rotation").valueAtTime(t); return trs(p[0], p[1], r, sc[0] / 100, sc[1] / 100, a[0], a[1]); }
class Shape { constructor(o) { o = o || {}; this.vertices = o.vertices || []; this.inTangents = o.inTangents || this.vertices.map(() => [0, 0]); this.outTangents = o.outTangents || this.vertices.map(() => [0, 0]); this.closed = o.closed !== false; } }
function vectorFactory(m) {
  let g = null;
  if (m === "ADBE Vector Group") {
    g = new PropertyGroup("Group", m, PropertyType.NAMED_GROUP);
    const v = g._add(new PropertyGroup("Contents", "ADBE Vectors Group", PropertyType.INDEXED_GROUP)); v._factory = vectorFactory;
    const tr = g._add(new PropertyGroup("Transform", "ADBE Vector Transform Group"));
    tr._add(new Property("Anchor Point", "ADBE Vector Anchor", PropertyValueType.TwoD_SPATIAL, [0, 0]));
    tr._add(new Property("Position", "ADBE Vector Position", PropertyValueType.TwoD_SPATIAL, [0, 0]));
    tr._add(new Property("Scale", "ADBE Vector Scale", PropertyValueType.TwoD, [100, 100]));
    tr._add(new Property("Rotation", "ADBE Vector Rotation", PropertyValueType.OneD, 0));
  } else if (m === "ADBE Vector Shape - Rect") {
    g = new PropertyGroup("Rectangle Path 1", m, PropertyType.NAMED_GROUP);
    g._add(new Property("Size", "ADBE Vector Rect Size", PropertyValueType.TwoD, [100, 100]));
    g._add(new Property("Position", "ADBE Vector Rect Position", PropertyValueType.TwoD_SPATIAL, [0, 0]));
    g._add(new Property("Roundness", "ADBE Vector Rect Roundness", PropertyValueType.OneD, 0));
  } else if (m === "ADBE Vector Shape - Ellipse") {
    g = new PropertyGroup("Ellipse Path 1", m, PropertyType.NAMED_GROUP);
    g._add(new Property("Size", "ADBE Vector Ellipse Size", PropertyValueType.TwoD, [100, 100]));
    g._add(new Property("Position", "ADBE Vector Ellipse Position", PropertyValueType.TwoD_SPATIAL, [0, 0]));
  } else if (m === "ADBE Vector Shape - Group") {
    g = new PropertyGroup("Path 1", m, PropertyType.NAMED_GROUP);
    g._add(new Property("Path", "ADBE Vector Shape", PropertyValueType.SHAPE, new Shape()));
  } else if (m === "ADBE Vector Graphic - Fill") {
    g = new PropertyGroup("Fill 1", m, PropertyType.NAMED_GROUP);
  } else if (m === "ADBE Vector Graphic - Stroke") {
    g = new PropertyGroup("Stroke 1", m, PropertyType.NAMED_GROUP);
    g._add(new Property("Color", "ADBE Vector Stroke Color", PropertyValueType.COLOR || 6417, [1, 1, 1, 1]));
    g._add(new Property("Stroke Width", "ADBE Vector Stroke Width", PropertyValueType.OneD, 2));
    g._add(new Property("Line Cap", "ADBE Vector Stroke Line Cap", PropertyValueType.OneD, 1));
    g._add(new Property("Line Join", "ADBE Vector Stroke Line Join", PropertyValueType.OneD, 1));
    const tp = g._add(new PropertyGroup("Taper", "ADBE Vector Stroke Taper"));
    ["Start Length", "End Length", "Start Width", "End Width"].forEach(n => tp._add(new Property(n, "ADBE Vector Taper " + n, PropertyValueType.OneD, n.indexOf("Width") >= 0 ? 100 : 0)));
  } else if (m === "ADBE Vector Filter - Trim") {
    g = new PropertyGroup("Trim Paths 1", m, PropertyType.NAMED_GROUP);
    g._add(new Property("Start", "ADBE Vector Trim Start", PropertyValueType.OneD, 0));
    g._add(new Property("End", "ADBE Vector Trim End", PropertyValueType.OneD, 100));
    g._add(new Property("Offset", "ADBE Vector Trim Offset", PropertyValueType.OneD, 0));
  }
  if (g) g.enabled = true;
  return g;
}
function maskFactory(m) {
  if (m !== "ADBE Mask Atom") return null;
  const g = new PropertyGroup("Mask 1", m, PropertyType.NAMED_GROUP);
  g._add(new Property("Mask Path", "ADBE Mask Shape", PropertyValueType.SHAPE, new Shape()));
  g.maskMode = MaskMode.ADD; g.inverted = false; g.enabled = true;
  return g;
}

let COMP_ID = 100;
class CompItem {
  constructor(name, w, h, dur, fps) {
    this.name = name; this.width = w; this.height = h; this.duration = dur; this.frameRate = fps; this.frameDuration = 1 / fps; this.time = 0;
    this.workAreaStart = 0; this.workAreaDuration = dur; this._layers = []; this.displayStartTime = 0; this.id = ++COMP_ID;
    this.markerProperty = new Property("Marker", "ADBE Marker", PropertyValueType.MARKER || 6012, null);
    this.saveFrameToPng = function (t, f) { if (globalThis.__mockFS) globalThis.__mockFS.write(f.fsName, "\x89PNG" + "x".repeat(200)); };
    const self = this;
    this.layers = {
      addText(s) { const L = new TextLayer(self, s || ""); self._layers.unshift(L); return L; },
      addSolid(color, name, w, h) { const L = new AVLayer(self, name); L.source = { width: w || self.width, height: h || self.height }; L.property("ADBE Transform Group").property("ADBE Anchor Point")._value = [L.source.width / 2, L.source.height / 2, 0]; self._layers.unshift(L); return L; },
      addShape() { const L = new ShapeLayer(self); self._layers.unshift(L); return L; },
      addNull() { const L = new AVLayer(self, "Null 1"); L.source = { width: 100, height: 100 }; self._layers.unshift(L); return L; }
    };
  }
  layer(i) { return this._layers[i - 1]; }
  get numLayers() { return this._layers.length; }
  get selectedLayers() { return this._layers.filter(l => l.selected); }
  get selectedProperties() {
    const out = [];
    const walk = g => { g._props.forEach(p => { if (p.selected) out.push(p); if (p._props) walk(p); }); };
    this._layers.forEach(l => { if (l.selected) walk(l); });
    return out;
  }
}

// ── ScriptUI ──────────────────────────────────────────────────────
class Graphics {
  constructor() { this.PenType = { SOLID_COLOR: 0 }; this.BrushType = { SOLID_COLOR: 0 }; this.ops = 0; }
  newPen(t, c, w) { return { c, w }; } newBrush(t, c) { return { c }; } newPath() { this.ops++; } moveTo() { this.ops++; } lineTo() { this.ops++; } drawImage() { this.ops++; this.images = (this.images || 0) + 1; }
  strokePath() { this.ops++; } fillPath() {} rectPath() {} ellipsePath() {} drawString() { this.ops++; } measureString() { return [10, 10]; }
}
class Control {
  constructor(type, text, extra) {
    this.type = type; this.text = text === undefined ? "" : String(text); this.children = []; this.enabled = true; this.visible = true; this.helpTip = "";
    // ScriptUI dimensions: assigning [w, h] gives back an object with .width / .height and [0] / [1]
    const dim = (w, h) => { const d = [w, h]; Object.defineProperty(d, "width", { get() { return d[0]; }, set(v) { d[0] = v; } }); Object.defineProperty(d, "height", { get() { return d[1]; }, set(v) { d[1] = v; } }); return d; };
    for (const k of ["preferredSize", "minimumSize", "maximumSize", "size"]) {
      let v = k === "size" ? dim(280, 100) : k === "maximumSize" ? dim(10000, 10000) : k === "minimumSize" ? dim(0, 0) : dim(-1, -1);
      Object.defineProperty(this, k, { get() { return v; }, set(x) {
        v = dim(x[0] !== undefined ? x[0] : x.width, x[1] !== undefined ? x[1] : x.height);
        // like real ScriptUI on macOS: giving a shown window a size fires its onResize at once
        if (k === "size" && this.type === "window" && this.shown && typeof this.onResize === "function" && !this.resizeLoop) {
          this._rz = (this._rz || 0) + 1;
          if (this._rz > 50) this.resizeLoop = true;   // the loop that froze After Effects: recorded, then cut short
          else try { this.onResize(); } finally { this._rz--; }
        }
      }, enumerable: true });
    }
    this.graphics = new Graphics(); this.properties = extra || {};
    this.layout = { layout() {}, resize() {} }; this.value = false; this.parent = null;
  }
  add(type, bounds, a, b, c) {
    let ctl;
    if (this.items && type === "item") { const it = { text: String(bounds), index: this.items.length }; this.items.push(it); return it; }   // list items
    if (type === "dropdownlist" || type === "listbox") {
      ctl = new Control(type, ""); ctl.items = (a || []).map((t, i) => ({ text: String(t), index: i }));
      let sel = null;
      Object.defineProperty(ctl, "selection", { get() { return sel; }, set(v) { sel = v === null ? null : (typeof v === "number" ? ctl.items[v] || null : v); if (ctl.onChange && ctl.__live) ctl.onChange(); } });
      ctl.removeAll = function () { ctl.items = []; sel = null; };
    } else if (type === "slider") { ctl = new Control(type, ""); ctl.value = a; ctl.minvalue = b; ctl.maxvalue = c; }
    else if (type === "checkbox" || type === "radiobutton") { ctl = new Control(type, a); ctl.value = false; }
    else if (type === "iconbutton") { ctl = new Control(type, ""); }
    else ctl = new Control(type, a, b);
    ctl.parent = this; this.children.push(ctl);
    return ctl;
  }
  notify(ev) { const h = this[ev || "onClick"]; if (h) h.call(this); }
  remove(c) { const i = this.children.indexOf(typeof c === "number" ? this.children[c] : c); if (i >= 0) this.children.splice(i, 1); }
  fire(ev, e) { const fn = this._ev && this._ev[ev]; if (fn) fn.call(this, Object.assign({ clientX: 0, clientY: 0, screenX: 0, screenY: 0, shiftKey: false }, e || {})); }
  hide() { this.visible = false; } show() { this.visible = true; if (this.onDraw) this.onDraw(); }
  update() {} center() {} close() { this.closed = true; }
  addEventListener(ev, fn) { const m = (this._ev = this._ev || {}); const prev = m[ev]; m[ev] = prev ? function (e) { prev.call(this, e); fn.call(this, e); } : fn; } removeEventListener() {} dispatchEvent() {}
}
class Window extends Control { constructor(kind, title) { super("window", title); this.kind = kind; } show() { this.shown = true; } }
class Panel extends Control {}

function install(opts) {
  opts = opts || {};
  const settings = {}, log = [];
  let undoDepth = 0, undoGroups = 0, undoUnbalanced = 0;
  const g = globalThis;
  Object.assign(g, { PropertyValueType, PropertyType, KeyframeInterpolationType, ParagraphJustification, CompItem, TextLayer, AVLayer, ShapeLayer, Window, Panel, TextDocument, Shape, MaskMode, TrackMatteType });
  g.KeyframeEase = function (speed, influence) { this.speed = speed; this.influence = influence; };
  g.ScriptUI = { newFont(name, style, size) { return { name: name, style: style, size: size }; }, newImage() { return {}; } };
  g.system = { callSystem() { return ""; } };
  if (opts.fs) {
    // A tiny in-memory file system: enough for tools that keep their data in files (Notaeble).
    const files = {}, times = {}; let clock = 1;
    const mfs = g.__mockFS = { files, write(p, s) { files[p] = String(s); if (!g.__mockFS || !g.__mockFS.freeze) ++clock; times[p] = clock * 1000; }, read: p => files[p], has: p => p in files, del(p) { delete files[p]; delete times[p]; }, time: p => times[p] || 0 };
    const base = p => p.replace(/\/+$/, "").split("/").pop();
    const parentOf = p => p.replace(/\/[^/]*$/, "");
    g.File = function (p) {
      p = typeof p === "object" ? p.fsName : String(p);
      let buf = null, mode = null;
      return {
        fsName: p, name: base(p), encoding: "UTF-8", lineFeed: "Unix",
        get exists() { return mfs.has(p); }, get length() { return mfs.has(p) ? files[p].length : 0; },
        get modified() { return mfs.has(p) ? new Date(mfs.time(p)) : null; },
        get parent() { return g.Folder(parentOf(p)); },
        open(m) { mode = m; buf = m === "w" ? "" : (files[p] || ""); if (m === "r" && !mfs.has(p)) return false; return true; },
        read() { return buf; }, write(s) { buf += String(s); return true; }, close() { if (mode === "w") mfs.write(p, buf); mode = null; return true; },
        remove() { if (!mfs.has(p)) return false; mfs.del(p); return true; },
        copy(to) { if (!mfs.has(p)) return false; mfs.write(typeof to === "object" ? to.fsName : to, files[p]); return true; }
      };
    };
    g.File.saveDialog = () => g.__nextSaveFile ? g.File(g.__nextSaveFile) : null;
    g.File.openDialog = () => g.__nextOpenFile ? g.File(g.__nextOpenFile) : null;
    g.Folder = function (p) { p = typeof p === "object" ? p.fsName : String(p); return { fsName: p, name: base(p), get parent() { return g.Folder(parentOf(p)); }, exists: true, create() { return true; } }; };
    g.Folder.userData = { fsName: "/user" }; g.Folder.temp = { fsName: "/tmp" }; g.Folder.appPackage = g.Folder("/Applications/AE/AE.app");
  } else {
    g.File = function (p) { return { fsName: p, exists: false, parent: { fsName: "." } }; };
    g.Folder = function (p) { return { fsName: p, exists: true, create() {} }; }; g.Folder.userData = { fsName: "/tmp" };
  }
  g.MarkerValue = function (c) { this.comment = c; };
  g.prompt = (m, d) => (g.__nextPrompt !== undefined ? g.__nextPrompt : d);
  g.$ = { global: g, os: "Macintosh OS 14", fileName: opts.fileName || "/tmp/tool.jsx", writeln() {}, sleep() {} };
  g.alert = m => log.push("alert: " + m); g.confirm = m => { log.push("confirm: " + m); return true; };
  g.app = {
    version: "27.0x00", path: "/Applications/AE", project: { activeItem: null, items: [], file: null },
    settings: { haveSetting: (s, k) => (s + "/" + k) in settings, getSetting: (s, k) => settings[s + "/" + k], saveSetting: (s, k, v) => { settings[s + "/" + k] = String(v); } },
    beginUndoGroup() { if (undoDepth > 0) undoUnbalanced++; undoDepth++; undoGroups++; }, endUndoGroup() { if (undoDepth <= 0) undoUnbalanced++; undoDepth = Math.max(0, undoDepth - 1); },
    scheduleTask() { return 1; }, cancelTask() {}, preferences: { getPrefAsLong() { return 1; } }
  };
  return { settings, log, undo: () => ({ depth: undoDepth, groups: undoGroups, unbalanced: undoUnbalanced }) };
}

// Load a tool from src/, with the DP core replaced by a stub footer that calls the test hook.
function loadTool(file) {
  let src = fs.readFileSync(file, "utf8");
  src = src.replace("//@@DP_CORE@@", "var DP = { footer: function (win, meta) { if (typeof $.global.__dpTestHook === 'function') $.global.__dpTestHook(meta.id, win); return win; }, openURL: function () {}, site: '' };");
  const hooks = {};
  globalThis.$.global.__dpTestHook = (id, obj) => { hooks[id] = obj; };
  new Function(src).call(globalThis);
  return hooks;
}

function kids(c, out) { out = out || []; (c.children || []).forEach(k => { out.push(k); kids(k, out); }); return out; }
function find(win, type, re) { return kids(win).find(c => c.type === type && re.test(c.text || "")) || null; }
function findAll(win, type) { return kids(win).filter(c => c.type === type); }

module.exports = { install, loadTool, find, findAll, kids, CompItem, TextDocument, KeyframeInterpolationType, ParagraphJustification, PropertyValueType, charW, Shape, MaskMode, TrackMatteType, mmul, mapp, trs, groupM };
