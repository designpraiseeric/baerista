// Bouncer core tests: node tests/bouncer.test.js
// Loads the exact code between @@BOUNCE_CORE_BEGIN/END from src/bouncer/Bouncer.jsx.
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../src/bouncer/Bouncer.jsx"), "utf8");
const core = src.split("// @@BOUNCE_CORE_BEGIN")[1].split("// @@BOUNCE_CORE_END")[0];
const { dpBounce, buildExpression, BOUNCE_CORE } = new Function("TAG", core + "\nreturn { dpBounce, buildExpression, BOUNCE_CORE };")("// Baerista · Bouncer");

let pass = 0, fail = 0; const fails = [];
function check(ok, what) { if (ok) pass++; else { fail++; if (fails.length < 400) fails.push(what); } }

// ── 1. Curve sweep ────────────────────────────────────────────────
const OS = [0, 0.001, 0.01, 0.05, 0.1, 0.2, 0.3, 0.45, 0.6, 0.75, 0.9, 0.95, 1.2];
const NB = [0.4, 1, 2, 3, 4, 5, 6, 8, 12, 20];
const AX = [0, 0.25, 0.5, 1, 2];
let curves = 0;
for (const os of OS) for (const nb of NB) for (const bounce of [false, true]) for (const ax of AX) {
  curves++;
  const tag = `os=${os} nb=${nb} bounce=${bounce} ax=${ax}`;
  const f = u => dpBounce(u, os, nb, bounce, ax);
  check(f(0) === 0 && f(-1) === 0 && f(1) === 1 && f(2) === 1, "ends " + tag);
  check(f(NaN) === 0, "NaN-safe " + tag);
  // continuity: a jump would not shrink as the grid gets finer
  const md = N => { let m = 0, p = f(0); for (let i = 1; i <= N; i++) { const v = f(i / N); if (!isFinite(v)) return Infinity; m = Math.max(m, Math.abs(v - p)); p = v; } return m; };
  const m1 = md(4000), m2 = md(16000);
  check(isFinite(m1) && m2 < m1 / 3, `continuous ${tag} (${m1.toFixed(5)} → ${m2.toFixed(5)})`);
  // starts at rest and ends at rest (slope ~0 at both ends)
  const h = 1e-7;
  check(Math.abs(f(h)) / h < 0.05, `starts at rest ${tag} slope=${(f(h) / h).toFixed(4)}`);
  check(Math.abs(1 - f(1 - h)) / h < 0.05, `lands at rest ${tag} slope=${((1 - f(1 - h)) / h).toFixed(4)}`);
  // range
  let mx = -1e9, mn = 1e9;
  for (let i = 0; i <= 4000; i++) { const v = f(i / 4000); mx = Math.max(mx, v); mn = Math.min(mn, v); }
  if (bounce) check(mx <= 1 + 1e-12, `rebound never passes the end ${tag} max=${mx}`);
  check(mn >= -1e-9, `never goes behind the start ${tag} min=${mn}`);
  // overshoot equals the setting (axis 0, pass-through style)
  if (!bounce && ax === 0) {
    const want = Math.max(0.002, Math.min(0.95, os));
    check(Math.abs((mx - 1) - want) < 0.01 || want <= 0.002, `peak = overshoot ${tag} got ${(mx - 1).toFixed(4)} want ${want}`);
    // bounce count: extremes of f-1 with amplitude above 0.2 % (only meaningful when overshoot ≥ 10 %)
    if (os >= 0.1) {
      const nbR = Math.max(1, Math.min(12, Math.round(nb)));
      let ext = 0, prev = f(0), dir = 0;
      for (let i = 1; i <= 8000; i++) { const v = f(i / 8000), d = Math.sign(v - prev); if (dir && d && d !== dir && Math.abs(prev - 1) > 0.002) ext++; if (d) dir = d; prev = v; }
      check(ext >= 1 && ext <= nbR, `bounces ≤ setting ${tag} extremes=${ext}`);
    }
  }
}

// ── 2. Frame-level behaviour (what a viewer sees) ─────────────────
for (const fps of [12, 23.976, 24, 25, 30, 50, 60]) for (const dur of [2 / 25, 0.12, 0.25, 0.5, 1, 2, 5, 10]) for (const os of [0, 0.15, 0.3, 0.6, 0.9]) for (const nb of [1, 3, 6]) {
  const N = Math.floor(dur * fps); if (N < 2) continue;
  const tag = `fps=${fps} dur=${dur} os=${os} nb=${nb}`;
  const v = []; for (let k = 0; k <= N; k++) v.push(dpBounce(k / N, os, nb, false, 0));
  const steps = v.slice(1).map((x, i) => Math.abs(x - v[i])), big = Math.max(...steps);
  if (N >= 8) {
    check(steps[0] < big * 0.75, `first frame is not the biggest step (no jump) ${tag} first=${steps[0].toFixed(3)} max=${big.toFixed(3)}`);
    check(steps[N - 1] < Math.max(0.02, big * 0.35), `last frame is gentle ${tag} last=${steps[N - 1].toFixed(3)}`);
  }
  check(v[N] === 1, "frame N exact " + tag);
}

// ── 3. Old v1 failure cases, now fixed ────────────────────────────
{
  const N = 25, half = [], ph = [];
  for (let k = 0; k <= N; k++) { half.push(dpBounce(k / N, 0.15, 3, false, 0)); ph.push(dpBounce(k / N, 0.3, 3, false, 2 * 0.5)); }
  check(half[1] < 0.15, "low overshoot no longer jumps on frame 1: " + half[1].toFixed(3));
  check(ph[1] < 0.15, "staggered axis no longer jumps on frame 1: " + ph[1].toFixed(3));
}

// ── 4. Live expression = the same curve (mock AE expression engine) ──
function runExpr(expr, ctx) {
  const body = expr.replace(/out;\s*$/, "return out;");
  const fn = new Function("effect", "value", "numKeys", "key", "nearestKey", "time", "velocityAtTime", "thisComp", body);
  return fn(ctx.effect, ctx.value, ctx.numKeys, ctx.key, ctx.nearestKey, ctx.time, ctx.velocityAtTime, ctx.thisComp);
}
function linInterp(keys, t) {
  if (t <= keys[0].time) return keys[0].value;
  if (t >= keys[keys.length - 1].time) return keys[keys.length - 1].value;
  for (let i = 0; i < keys.length - 1; i++) if (t >= keys[i].time && t <= keys[i + 1].time) {
    const u = (t - keys[i].time) / (keys[i + 1].time - keys[i].time), a = keys[i].value, b = keys[i + 1].value;
    return Array.isArray(a) ? a.map((x, d) => x + (b[d] - x) * u) : a + (b - a) * u;
  }
}
function ctxFor(keys, t, controls, eased) {
  const value = linInterp(keys, t);
  const nearest = () => { let bi = 0, bd = 1e9; keys.forEach((k, i) => { const d = Math.abs(k.time - t); if (d < bd) { bd = d; bi = i; } }); return { index: bi + 1 }; };
  return {
    effect: name => { const s = name.split(" ").slice(3).join(" "); if (!(s in controls)) throw new Error("missing control " + s); return () => controls[s]; },
    value, numKeys: keys.length, key: i => keys[i - 1], nearestKey: nearest, time: t,
    velocityAtTime: tt => { if (eased) return Array.isArray(value) ? value.map(() => 0) : 0; const h = 1e-4, a = linInterp(keys, tt - h), b = linInterp(keys, tt + h); return Array.isArray(a) ? a.map((x, d) => (b[d] - x) / (2 * h)) : (b - a) / (2 * h); },
    thisComp: { frameDuration: 1 / 25 }
  };
}
const ctl = { "Overshoot %": 30, "Bounces": 3, "Rebound": 0, "After the key": 0, "Stagger axes": 0, "Frequency": 3, X: 1, Y: 1, Z: 1 };
const scenarios = [
  { name: "scalar 3 keys", keys: [{ time: 0, value: 0 }, { time: 1, value: 360 }, { time: 2, value: 90 }], ax: 0 },
  { name: "2D", keys: [{ time: 0.5, value: [300, 300] }, { time: 1.5, value: [1300, 700] }], ax: 2 },
  { name: "3D with a hold", keys: [{ time: 0, value: [0, 0, 0] }, { time: 1, value: [100, 200, -300] }, { time: 2, value: [100, 200, -300] }, { time: 3, value: [0, 0, 0] }], ax: 3 },
  { name: "colour", keys: [{ time: 0, value: [1, 0, 0, 1] }, { time: 1, value: [0, 0, 1, 1] }], ax: 0 }
];
for (const sc of scenarios) for (const variant of [ctl, { ...ctl, "Rebound": 1 }, { ...ctl, "Stagger axes": 50 }, { ...ctl, Y: 0 }, { ...ctl, "Overshoot %": 0, "Bounces": 1 }]) {
  const expr = buildExpression("Bounce · Position", sc.ax);
  const t0 = sc.keys[0].time - 0.5, t1 = sc.keys[sc.keys.length - 1].time + 0.5;
  for (let t = t0; t <= t1 + 1e-9; t += 1 / 100) {
    let got; try { got = runExpr(expr, ctxFor(sc.keys, t, variant)); } catch (e) { check(false, `${sc.name} expression threw at ${t}: ${e.message}`); break; }
    // expected
    let k = -1; for (let i = 0; i < sc.keys.length; i++) if (sc.keys[i].time <= t + 1e-12) k = i;
    let want = linInterp(sc.keys, t);
    if (k >= 0 && k < sc.keys.length - 1) {
      const a = sc.keys[k], b = sc.keys[k + 1], u = (t - a.time) / (b.time - a.time);
      const os = variant["Overshoot %"] / 100, nb = variant["Bounces"], bo = variant["Rebound"] === 1, sp = variant["Stagger axes"] / 100;
      if (Array.isArray(a.value)) want = a.value.map((x, d) => { const on = d >= sc.ax || [variant.X, variant.Y, variant.Z][d] === 1; return on && b.value[d] !== x ? x + (b.value[d] - x) * dpBounce(u, os, nb, bo, d * sp) : linInterp(sc.keys, t)[d]; });
      else want = a.value + (b.value - a.value) * dpBounce(u, os, nb, bo, 0);
    }
    const err = Array.isArray(want) ? Math.max(...want.map((x, d) => Math.abs(x - got[d]))) : Math.abs(want - got);
    check(isFinite(err) && err < 1e-9, `${sc.name} live = bake at t=${t.toFixed(2)} err=${err}`);
  }
  // lands on every key exactly
  for (const kk of sc.keys) { const got = runExpr(expr, ctxFor(sc.keys, kk.time, variant)); const e = Array.isArray(kk.value) ? Math.max(...kk.value.map((x, d) => Math.abs(x - got[d]))) : Math.abs(kk.value - got); check(e < 1e-9, `${sc.name} exact on key ${kk.time}`); }
}
// After-the-key mode: linear keys wobble, eased keys don't explode, value is continuous at the key
{
  const keys = [{ time: 0, value: [300, 300] }, { time: 1, value: [1300, 300] }];
  const expr = buildExpression("Bounce · Position", 2), c = { ...ctl, "After the key": 1 };
  let peak = 0, prev = null, maxStep = 0;
  for (let t = 0.9; t <= 3; t += 1 / 100) {
    const v = runExpr(expr, ctxFor(keys, t, c))[0];
    if (t > 1) peak = Math.max(peak, v - 1300);
    if (prev !== null) maxStep = Math.max(maxStep, Math.abs(v - prev)); prev = v;
  }
  check(peak > 20 && peak < 120, "after-the-key overshoots a 1000 px/s move by a sensible amount: " + peak.toFixed(1));
  check(maxStep < 1000 / 100 * 1.6, "after-the-key has no jump at the key: max step " + maxStep.toFixed(2));
  const eased = runExpr(expr, ctxFor(keys, 1.2, c, true))[0];
  check(eased === 1300, "after-the-key with eased keys leaves the value alone");
}

// ── 5. ES3 syntax: the expression and the whole tool ──────────────
try {
  const acorn = require("acorn");
  for (const nA of [0, 2, 3]) acorn.parse(buildExpression("Bounce · Position", nA), { ecmaVersion: 3, allowReserved: false });
  acorn.parse(src, { ecmaVersion: 3, allowReserved: false });
  check(true, "ES3");
} catch (e) { check(false, "ES3 parse: " + e.message); }

console.log(`Bouncer core: ${curves} curves swept, ${pass} passed, ${fail} failed`);
fails.forEach(f => console.log("  FAIL " + f));
process.exitCode = fail ? 1 : 0;
