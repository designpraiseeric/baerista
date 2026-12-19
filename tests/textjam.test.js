// TextJam core tests: node tests/textjam.test.js [--sheet]
// Loads the exact code between @@TJ_CORE_BEGIN/END from src/textjam/TextJam.jsx.
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../src/textjam/TextJam.jsx"), "utf8");
const core = src.split("// @@TJ_CORE_BEGIN")[1].split("// @@TJ_CORE_END")[0];
const TJ = new Function(core + "\nreturn { TJ_PARAMS, tjDefaults, tjClampParams, tjSplit, tjSimulate, tjReduce, tjRandom };")();

let pass = 0, fail = 0; const fails = [];
function check(ok, what) { if (ok) pass++; else { fail++; if (fails.length < 60) fails.push(what); } }

// Arial Bold advance widths (em) — close enough for layout geometry.
const W = { " ": .278, A: .722, B: .722, C: .722, D: .722, E: .667, F: .611, G: .778, H: .722, I: .278, J: .556, K: .722, L: .611, M: .833, N: .722, O: .778, P: .667, Q: .778, R: .722, S: .667, T: .611, U: .722, V: .667, W: .944, X: .667, Y: .667, Z: .611, "'": .238 };
function wOf(c) { return W[c] !== undefined ? W[c] : (W[c.toUpperCase()] !== undefined ? W[c.toUpperCase()] * 0.85 : 0.55); }
// Layout like measurePieces: centred lines, returns final centres, widths, lineH
function layout(text, mode, fs) {
  const pieces = TJ.tjSplit(text, mode), lines = text.split(/\r\n|\r|\n/), lineH = fs * 1.2;
  const starts = []; let acc = 0; for (const l of lines) { starts.push(acc); acc += l.length + 1; }
  const lineW = lines.map(l => [...l].reduce((s, c) => s + wOf(c) * fs, 0));
  const pos = [], widths = [];
  for (const p of pieces) {
    let L = 0; while (L + 1 < starts.length && starts[L + 1] <= p.startChar) L++;
    const line = lines[L], s0 = p.startChar - starts[L], s1 = p.endChar - starts[L];
    const pre = [...line.slice(0, s0)].reduce((s, c) => s + wOf(c) * fs, 0), w = [...line.slice(s0, s1 + 1)].reduce((s, c) => s + wOf(c) * fs, 0);
    pos.push({ x: -lineW[L] / 2 + pre + w / 2, y: (L - (lines.length - 1) / 2) * lineH }); widths.push(w);
  }
  return { pieces, pos, widths, lineH };
}
const FRAME = { l: -960, r: 960, t: -540, b: 540 };            // 1920×1080 comp, text centred
function run(text, mode, fs, P, fps, framed) {
  const L = layout(text, mode, fs);
  const radii = L.widths.map(w => 0.5 * Math.sqrt(w * L.lineH * 0.8) * P.size);
  const t0 = process.hrtime.bigint();
  const letterR = 0.5 * Math.sqrt(L.lineH * 0.55 * L.lineH * 0.8) * P.size;
  const halfSizes = L.widths.map(w => [w / 2, L.lineH * 0.4]);
  const sim = TJ.tjSimulate(L.pos, radii, P, fps, framed ? { bounds: FRAME, letterR, halfSizes } : { letterR });
  L.halfSizes = halfSizes;
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  return { L, radii, sim, ms };
}

// Septic landing: the last step is ≈ (35·Δ + 15·v₀·D + 3.5·a₀·D²) / N⁴ for a path of N frames over
// D seconds starting Δ away at speed v₀ and acceleration a₀ (from the basis functions); ×2 margin.
function landingBound(P, fps, fly) {
  const T = P.duration, S = Math.min(0.85 * T, Math.max(T * P.settle / 100, Math.min(0.6, 0.8 * T)));
  const D = Math.max(4 / fps, S - Math.min(0.25, T * 0.1)), N = D * fps;
  const v0 = P.burst * 1.35 + Math.abs(P.gravity) * (T - S), a0 = Math.abs(P.gravity) + 0.9 * v0;
  return Math.max(1.0, 2 * (35 * fly + 15 * v0 * D + 3.5 * a0 * D * D) / Math.pow(N, 4));
}
// ── metrics ───────────────────────────────────────────────────────
function analyse(r, P, fps) {
  const { L, radii, sim } = r, n = L.pos.length, F = sim.frames, out = { finite: true };
  let maxJerkRatio = 0, maxJerk = 0, maxSpeed = 0, worst = null;
  for (let i = 0; i < n; i++) {
    const p = sim.pos[i];
    for (let f = 0; f < F; f++) if (!isFinite(p[f][0]) || !isFinite(p[f][1]) || !isFinite(sim.rot[i][f])) out.finite = false;
    const lf = sim.launchFrame[i];
    for (let f = lf + 2; f < F; f++) {
      const v1 = [p[f - 1][0] - p[f - 2][0], p[f - 1][1] - p[f - 2][1]], v2 = [p[f][0] - p[f - 1][0], p[f][1] - p[f - 1][1]];
      const s = Math.hypot(...v2); maxSpeed = Math.max(maxSpeed, s);
      const j = Math.hypot(v2[0] - v1[0], v2[1] - v1[1]);
      if (j > maxJerk) { maxJerk = j; worst = { i, f }; }
    }
  }
  out.maxJerk = maxJerk; out.maxSpeed = maxSpeed; out.worst = worst;
  // homing phase: a velocity break shows up as an acceleration spike far above its neighbours.
  let spikes = 0, freezeLurch = 0, homeJerk = 0; const hs = Math.floor(F * 0.55);
  for (let i = 0; i < n; i++) { const p = sim.pos[i];
    const acc = f => Math.hypot(p[f][0] - 2 * p[f - 1][0] + p[f - 2][0], p[f][1] - 2 * p[f - 1][1] + p[f - 2][1]);
    for (let f = Math.max(hs, sim.launchFrame[i] + 3); f < F - 1; f++) {
      const a0 = acc(f - 1), a1 = acc(f), a2 = acc(f + 1);
      const hit = sim.stats.hits[i]; if (hit[f] || hit[f - 1] || hit[f - 2] || hit[f + 1]) continue;
      const spd = Math.hypot(p[f][0] - p[f - 1][0], p[f][1] - p[f - 1][1]);
      if (a1 > 2.5 * (a0 + a2) / 2 + 2 && a1 > Math.max(6, 0.2 * spd) && a1 - Math.max(a0, a2) > 5) { spikes++; if (spikes < 3) out.spikeAt = { piece: i, frame: f, a0, a1, a2 }; }
      homeJerk = Math.max(homeJerk, Math.abs(a1 - a0));
      const v1 = Math.hypot(p[f - 1][0] - p[f - 2][0], p[f - 1][1] - p[f - 2][1]), v2 = Math.hypot(p[f][0] - p[f - 1][0], p[f][1] - p[f - 1][1]);
      if (v1 < 0.3 && v2 > 8 && a1 > 2 * a0 + 4) freezeLurch++;
    } }
  out.spikes = spikes;
  // how far pieces fly out: largest mean distance from their own resting place
  let disp = 0; for (let f = 0; f < F; f++) { let m = 0; for (let i = 0; i < n; i++) m += Math.hypot(sim.pos[i][f][0] - L.pos[i].x, sim.pos[i][f][1] - L.pos[i].y); disp = Math.max(disp, m / n); }
  out.flyOut = disp;
  // furthest any piece's edge (85 % radius) goes past the frame, as a fraction of its radius
  let outside = 0;
  for (let i = 0; i < n; i++) for (let f = 0; f < F; f++) { const p = sim.pos[i][f], a = sim.rot[i][f] * Math.PI / 180, hs = L.halfSizes[i];
    const mx = Math.min(960, Math.abs(hs[0] * Math.cos(a)) + Math.abs(hs[1] * Math.sin(a))), my = Math.min(540, Math.abs(hs[0] * Math.sin(a)) + Math.abs(hs[1] * Math.cos(a)));
    const o = Math.max(FRAME.l + mx - p[0], p[0] - (FRAME.r - mx), FRAME.t + my - p[1], p[1] - (FRAME.b - my)); if (o > 0) outside = Math.max(outside, o / L.lineH); }
  out.outside = outside;
  out.maxRot = Math.max(...sim.rot.map(r => Math.max(...r.map(Math.abs))));
  out.homeJerk = homeJerk; out.freezeLurch = freezeLurch;
  // landing
  let endErr = 0, endRot = 0, lastSpeed = 0, notDecel = 0;
  for (let i = 0; i < n; i++) { const P_ = sim.pos[i], e = P_[F - 1]; endErr = Math.max(endErr, Math.hypot(e[0] - L.pos[i].x, e[1] - L.pos[i].y)); endRot = Math.max(endRot, Math.abs(sim.rot[i][F - 1] - 360 * Math.round(sim.rot[i][F - 1] / 360)));
    const st = k => Math.hypot(P_[k][0] - P_[k - 1][0], P_[k][1] - P_[k - 1][1]);
    lastSpeed = Math.max(lastSpeed, st(F - 1));
    for (let k = F - (P.duration >= 1 ? 4 : 3); k < F; k++) if (k > 1 && st(k) > st(k - 1) + 0.05) notDecel++; }
  out.notDecel = notDecel;
  out.endErr = endErr; out.endRot = endRot; out.lastSpeed = lastSpeed;
  // overlap during flight (both pieces well before homing): sample frames up to 45 %
  let worstOverlap = 0;
  for (let f = 1; f < Math.floor(F * 0.4); f++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    if (f <= sim.launchFrame[i] + 1 || f <= sim.launchFrame[j] + 1) continue;
    const d = Math.hypot(sim.pos[i][f][0] - sim.pos[j][f][0], sim.pos[i][f][1] - sim.pos[j][f][1]);
    worstOverlap = Math.max(worstOverlap, (radii[i] + radii[j] - d) / Math.min(radii[i], radii[j]));
  }
  out.overlap = worstOverlap;
  out.spreadGain = sim.stats.maxSpread / Math.max(1, sim.stats.finalSpread);
  out.residual = 0;
  return out;
}

const D = TJ.tjDefaults();
const TEXTS = [
  ["DESIGNPRAISE", "Letter", 140], ["SHOW\rDON'T TELL", "Letter", 120], ["GRACE UPON GRACE", "Word", 140],
  ["In the beginning was the Word", "Letter", 80], ["In the beginning was the Word,\rand the Word was with God,\rand the Word was God.", "Word", 70],
  ["HELLO\r\rWORLD", "Line", 120], ["I", "Letter", 200], ["AB", "Letter", 200],
  ["The quick brown fox jumps over the lazy dog again and again and again", "Letter", 50]
];

// ── 1. Defaults on every text ─────────────────────────────────────
const report = [];
for (const framed of [false, true]) for (const [text, mode, fs] of TEXTS) for (const fps of [24, 25, 30, 60]) {
  const r = run(text, mode, fs, D, fps, framed), a = analyse(r, D, fps), tag = `"${text.slice(0, 18)}" ${mode} ${fps}fps${framed ? " framed" : ""}`;
  if (framed) check(a.outside < 0.05, `stays in frame ${tag}: worst ${(a.outside * 100).toFixed(0)} % of a line height past the edge`);
  if (fps === 25 && framed) report.push({ tag, n: r.L.pos.length, ms: r.ms.toFixed(1), flyOut: a.flyOut.toFixed(0), spikes: a.spikes, outside: (a.outside * 100).toFixed(0) + '%', maxRot: a.maxRot.toFixed(0), maxSpeed: a.maxSpeed.toFixed(0), overlap: a.overlap.toFixed(2), coll: r.sim.stats.collisions });
  check(a.finite, "finite " + tag);
  check(a.endErr === 0 && a.endRot === 0, `lands exactly ${tag} err=${a.endErr} rot=${a.endRot}`);
  check(a.lastSpeed < 1.0 && a.notDecel === 0, `comes to rest: last step ${a.lastSpeed.toFixed(2)} px, slowing every frame (${a.notDecel}) ${tag}`);
  check(a.freezeLurch === 0, `no freeze-then-lurch ${tag} (${a.freezeLurch})`);
  check(a.flyOut > 0.12 * D.burst, `it actually bursts ${tag} pieces fly out ${a.flyOut.toFixed(0)} px on average`);
  check(a.spikes === 0, `no velocity breaks while settling ${tag} ${JSON.stringify(a.spikeAt)}`);
  check(a.overlap < 0.35, `pieces stay solid in flight ${tag} worst overlap ${(a.overlap * 100).toFixed(0)} % of radius`);
}

// ── 2. Random parameter sweep across the full ranges ──────────────
const rnd = TJ.tjRandom(4242);
let sweeps = 0;
for (let k = 0; k < 400; k++) {
  const P = {}; for (const d of TJ.TJ_PARAMS) P[d.key] = d.min + (d.max - d.min) * rnd();
  if (k % 10 === 0) for (const d of TJ.TJ_PARAMS) P[d.key] = rnd() < 0.5 ? d.min : d.max;   // corners
  const Q = TJ.tjClampParams(P);
  const [text, mode, fs] = TEXTS[k % TEXTS.length], fps = [24, 25, 30, 60][k % 4];
  const framed = k % 2 === 1;
  const r = run(text, mode, fs, Q, fps, framed), a = analyse(r, Q, fps), tag = `#${k} ${JSON.stringify(Q)} "${text.slice(0, 10)}" ${mode} ${fps}${framed ? " framed" : ""}`;
  if (framed) check(a.outside < 0.1, `stays in frame ${tag}: worst ${(a.outside * 100).toFixed(0)} % of a line height`);
  sweeps++;
  check(a.finite, "finite " + tag);
  check(a.endErr === 0 && a.endRot === 0, "lands exactly " + tag);
  check(a.lastSpeed < landingBound(Q, fps, a.flyOut) && a.notDecel === 0, `comes to rest ${tag} last=${a.lastSpeed.toFixed(2)} notDecel=${a.notDecel}`);
  check(a.freezeLurch === 0, `no freeze-then-lurch ${tag}`);
  if (Q.duration >= 1) check(a.spikes === 0, `no velocity breaks while settling ${tag} ${JSON.stringify(a.spikeAt)}`);
  check(r.sim.frames === Math.max(2, Math.round(Q.duration * fps)) + 1, "frame count " + tag);
  const lastLaunch = Math.max(...r.sim.launchFrame) / fps;
  check(lastLaunch <= Math.min(0.4 * Q.duration, Math.max(0.1 * Q.duration, Q.duration - 1)) + 1 / fps, `everything launches early enough ${tag} last=${lastLaunch.toFixed(2)}`);
}

// ── 3. Determinism, seed sensitivity ──────────────────────────────
{
  const a = run("DESIGNPRAISE", "Letter", 140, D, 25).sim, b = run("DESIGNPRAISE", "Letter", 140, D, 25).sim;
  check(JSON.stringify(a.pos) === JSON.stringify(b.pos), "same seed, same burst");
  const c = run("DESIGNPRAISE", "Letter", 140, { ...D, seed: 2 }, 25).sim;
  check(JSON.stringify(a.pos) !== JSON.stringify(c.pos), "new seed, new burst");
}

// ── 3b. Words spin less than letters ──────────────────────────────
{
  const L = run("GRACE UPON GRACE", "Letter", 140, D, 25, true), Wd = run("GRACE UPON GRACE", "Word", 140, D, 25, true);
  const mr = r => Math.max(...r.sim.rot.map(x => Math.max(...x.map(Math.abs))));
  check(mr(Wd) < mr(L) * 0.6, `words turn less than letters: ${mr(Wd).toFixed(0)}° vs ${mr(L).toFixed(0)}°`);
}

// ── 4. Split: indices match After Effects' counting ───────────────
{
  const t = "SHOW\rDON'T  TELL";
  const L = TJ.tjSplit(t, "Letter"); check(L.length === 13 && L.map(p => p.idx).join() === "0,1,2,3,4,5,6,7,8,9,10,11,12" && L[4].text === "D" && L[7].text === "'", "letters: index excludes spaces and returns");
  const Wd = TJ.tjSplit(t, "Word"); check(Wd.length === 3 && Wd[1].text === "DON'T" && Wd[2].idx === 2, "words");
  const Ln = TJ.tjSplit("A\r\rB C\r\nD", "Line"); check(Ln.length === 3 && Ln[0].idx === 0 && Ln[1].idx === 2 && Ln[1].text === "B C" && Ln[2].idx === 3, "lines keep their numbers past empty lines: " + JSON.stringify(Ln));
  check(TJ.tjSplit("   ", "Letter").length === 0 && TJ.tjSplit("", "Word").length === 0, "empty text");
}

// ── 5. Key reduction keeps every frame within tolerance ───────────
{
  const r = run("In the beginning was the Word", "Letter", 80, D, 25);
  let full = 0, kept = 0, worst = 0;
  for (let i = 0; i < r.L.pos.length; i++) {
    const vals = r.sim.pos[i].map(p => [p[0] - r.L.pos[i].x, p[1] - r.L.pos[i].y]);
    const idx = TJ.tjReduce(vals, 0.5, [r.sim.launchFrame[i]]);
    full += vals.length; kept += idx.length;
    check(idx[0] === 0 && idx[idx.length - 1] === vals.length - 1 && idx.indexOf(r.sim.launchFrame[i]) >= 0, "reduction keeps ends and launch");
    for (let k = 0; k < idx.length - 1; k++) for (let f = idx[k]; f <= idx[k + 1]; f++) {
      const u = (f - idx[k]) / (idx[k + 1] - idx[k]), a = vals[idx[k]], b = vals[idx[k + 1]];
      worst = Math.max(worst, Math.hypot(a[0] + (b[0] - a[0]) * u - vals[f][0], a[1] + (b[1] - a[1]) * u - vals[f][1]));
    }
    const rot = r.sim.rot[i], ri = TJ.tjReduce(rot, 0.5, [r.sim.launchFrame[i]]);
    for (let k = 0; k < ri.length - 1; k++) for (let f = ri[k]; f <= ri[k + 1]; f++) { const u = (f - ri[k]) / (ri[k + 1] - ri[k]); worst = Math.max(worst, Math.abs(rot[ri[k]] + (rot[ri[k + 1]] - rot[ri[k]]) * u - rot[f])); }
  }
  check(worst <= 0.5 + 1e-9, "reduced keys within 0.5 px / 0.5° everywhere: worst " + worst.toFixed(3));
  check(kept < full * 0.85, `reduction saves keys: ${kept} of ${full}`);
  console.log(`  key reduction: ${kept} of ${full} position keys kept (${(100 * kept / full).toFixed(0)} %), worst error ${worst.toFixed(3)}`);
}

// ── 6. Params: clamping and bad input ─────────────────────────────
{
  const q = TJ.tjClampParams({ duration: "x", burst: 99999, gravity: -99999, seed: 3.7 });
  check(q.duration === 2.5 && q.burst === 3000 && q.gravity === -1500 && q.seed === 4, "clamps " + JSON.stringify(q));
}

// ── 7. Speed budget (ExtendScript is ~30–80× slower than Node) ────
{
  const r = run("The quick brown fox jumps over the lazy dog again and again and again", "Letter", 50, D, 30);
  console.log(`  55-letter sentence at 30 fps: ${r.ms.toFixed(0)} ms in Node`);
  check(r.ms < 120, "sentence simulates fast enough for ExtendScript: " + r.ms.toFixed(0) + " ms");
}

// ── 8. ES3 syntax ─────────────────────────────────────────────────
try { require("acorn").parse(src, { ecmaVersion: 3, allowReserved: false }); check(true, "ES3"); } catch (e) { check(false, "ES3 parse: " + e.message); }

console.table(report);
console.log(`TextJam core: ${sweeps} random sweeps, ${pass} passed, ${fail} failed`);
fails.forEach(f => console.log("  FAIL " + f));
if (process.argv.includes("--sheet")) fs.writeFileSync(path.join(__dirname, "out_textjam.json"), JSON.stringify(TEXTS.slice(0, 5).map(([t, m, s]) => { const r = run(t, m, s, D, 25); return { text: t, mode: m, final: r.L.pos, pieces: r.L.pieces.map(p => p.text), radii: r.radii, pos: r.sim.pos, rot: r.sim.rot, launch: r.sim.launchFrame }; })));
process.exitCode = fail ? 1 : 0;
