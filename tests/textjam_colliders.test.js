// TextJam colliders, start-from-layout and stay-where-they-fall: node tests/textjam_colliders.test.js [--sheet]
// Loads the exact code between @@TJ_CORE_BEGIN/END from src/textjam/TextJam.jsx.
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../src/textjam/TextJam.jsx"), "utf8");
const core = src.split("// @@TJ_CORE_BEGIN")[1].split("// @@TJ_CORE_END")[0];
const TJ = new Function(core + "\nreturn { tjDefaults, tjClampParams, tjSplit, tjSimulate, tjRandom };")();

let pass = 0, fail = 0; const fails = [];
function check(ok, what) { if (ok) pass++; else { fail++; if (fails.length < 60) fails.push(what); } }

const W = { A: .722, B: .722, C: .722, D: .722, E: .667, F: .611, G: .778, H: .722, I: .278, J: .556, K: .722, L: .611, M: .833, N: .722, O: .778, P: .667, Q: .778, R: .722, S: .667, T: .611, U: .722, V: .667, W: .944, X: .667, Y: .667, Z: .611 };
const wOf = c => W[c.toUpperCase()] !== undefined ? W[c.toUpperCase()] * (c === c.toUpperCase() ? 1 : 0.85) : 0.3;
function layout(text, mode, size) {
  const pieces = TJ.tjSplit(text, mode), lines = text.split(/\r\n|\r|\n/), lineH = size * 1.2;
  const starts = []; let acc = 0; for (const l of lines) { starts.push(acc); acc += l.length + 1; }
  const lineW = lines.map(l => [...l].reduce((s, c) => s + wOf(c) * size, 0));
  const pos = [], widths = [];
  for (const p of pieces) {
    let L = 0; while (L + 1 < starts.length && starts[L + 1] <= p.startChar) L++;
    const line = lines[L], s0 = p.startChar - starts[L], s1 = p.endChar - starts[L];
    const pre = [...line.slice(0, s0)].reduce((s, c) => s + wOf(c) * size, 0), w = [...line.slice(s0, s1 + 1)].reduce((s, c) => s + wOf(c) * size, 0);
    pos.push({ x: -lineW[L] / 2 + pre + w / 2, y: (L - (lines.length - 1) / 2) * lineH }); widths.push(w);
  }
  return { pieces, pos, widths, lineH };
}
const FRAME = { l: -960, r: 960, t: -540, b: 540 };
const rectPoly = (l, t, r, b, inside) => ({ pts: [[l, t], [r, t], [r, b], [l, b]], inside: !!inside });
const circlePoly = (cx, cy, R, nV, inside) => { const pts = []; for (let k = 0; k < nV; k++) { const a = k / nV * Math.PI * 2; pts.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } return { pts, inside: !!inside }; };
// a static set of outlines for every frame
const still = (polys, frames) => { const out = []; for (let f = 0; f <= frames; f++) out.push(polys); return { frames: out }; };

function sim(text, mode, size, P, fps, extra) {
  const L = layout(text, mode, size);
  const radii = L.widths.map(w => 0.5 * Math.sqrt(w * L.lineH * 0.8) * P.size);
  const halfSizes = L.widths.map(w => [w / 2, L.lineH * 0.4]);
  const letterR = 0.5 * Math.sqrt(L.lineH * 0.55 * L.lineH * 0.8) * P.size;
  const frames = Math.max(2, Math.round(P.duration * fps));
  const opts = Object.assign({ bounds: FRAME, letterR, halfSizes }, typeof extra === "function" ? extra(frames, L) : extra);
  const t0 = process.hrtime.bigint();
  const s = TJ.tjSimulate(L.pos, radii, P, fps, opts);
  return { L, s, halfSizes, opts, ms: Number(process.hrtime.bigint() - t0) / 1e6 };
}
// Same rounded box the core uses: corner insets by rc = 0.35·min(hw, hh). Returns world points and rc.
function shapeOf(hw, hh) {
  const rc = Math.max(1.5, 0.35 * Math.min(hw, hh)), iw = Math.max(0, hw - rc), ih = Math.max(0, hh - rc);
  return { rc, pts: [[-iw, -ih], [iw, -ih], [iw, ih], [-iw, ih], [0, -ih], [0, ih]] };
}
function pointPoly(poly, x, y) {
  const P = poly.pts; let best = 1e18, ins = false;
  for (let e = 0, w = P.length - 1; e < P.length; w = e++) {
    const ax = P[w][0], ay = P[w][1], ex = P[e][0] - ax, ey = P[e][1] - ay, L2 = ex * ex + ey * ey;
    let u = L2 > 0 ? ((x - ax) * ex + (y - ay) * ey) / L2 : 0; u = Math.max(0, Math.min(1, u));
    const cx = ax + ex * u, cy = ay + ey * u; best = Math.min(best, (x - cx) ** 2 + (y - cy) ** 2);
    if (((ay > y) !== (P[e][1] > y)) && (x < ax + (y - ay) * ex / (P[e][1] - ay))) ins = !ins;
  }
  return { d: Math.sqrt(best), inside: ins };
}
// Deepest that any piece's rounded box gets into the wrong side of any outline, over frames [f0, f1].
function worstPenetration(r, polysAt, f0, f1, onlyLaunched) {
  let worst = 0, at = null;
  for (let i = 0; i < r.s.pos.length; i++) {
    const sh = shapeOf(r.halfSizes[i][0], r.halfSizes[i][1]);
    for (let f = f0; f <= f1; f++) {
      if (onlyLaunched && f < r.s.launchFrame[i] + (onlyLaunched === "settled" ? 8 : 0)) continue;
      const [x, y] = r.s.pos[i][f], a = r.s.rot[i][f] * Math.PI / 180, c = Math.cos(a), sn = Math.sin(a);
      for (const poly of polysAt(f)) for (const [lx, ly] of sh.pts) {
        const px = x + lx * c - ly * sn, py = y + lx * sn + ly * c, q = pointPoly(poly, px, py);
        const wrong = poly.inside ? !q.inside : q.inside;
        const pen = wrong ? q.d + sh.rc : 0;   // centre on the wrong side
        if (pen > worst) { worst = pen; at = { i, f, poly: poly.inside ? "container" : "obstacle" }; }
      }
    }
  }
  return { worst, at };
}
function maxStep(r, f0, f1) { let m = 0; for (const p of r.s.pos) for (let f = Math.max(1, f0); f <= f1; f++) m = Math.max(m, Math.hypot(p[f][0] - p[f - 1][0], p[f][1] - p[f - 1][1])); return m; }
function spikes(r, detail) {
  // velocity jumps far bigger than the motion around them (a snap)
  let n = 0;
  for (let i = 0; i < r.s.pos.length; i++) { const p = r.s.pos[i]; for (let f = 2; f < p.length - 1; f++) {
    const v0 = Math.hypot(p[f - 1][0] - p[f - 2][0], p[f - 1][1] - p[f - 2][1]), v1 = Math.hypot(p[f][0] - p[f - 1][0], p[f][1] - p[f - 1][1]), v2 = Math.hypot(p[f + 1][0] - p[f][0], p[f + 1][1] - p[f][1]);
    if (f <= r.s.launchFrame[i] + 2) continue;          // the launch itself is a burst on purpose
    if (v1 > 3 * Math.max(v0, v2) + 25) { n++; if (detail) detail.push({ i, f, v0: +v0.toFixed(1), v1: +v1.toFixed(1), v2: +v2.toFixed(1), launch: r.s.launchFrame[i], hit: !!r.s.stats.hits[i][f] }); }
  } }
  return n;
}
const D = TJ.tjDefaults();
const P_ = o => TJ.tjClampParams(Object.assign({}, D, o));

// ── 1. Start from the layout ──────────────────────────────────────────────────────────────
for (const [text, mode] of [["HELLO WORLD", "Letter"], ["GRACE UPON GRACE", "Word"], ["FIRST LINE\rSECOND", "Line"]]) {
  for (const fps of [24, 30]) {
    const r = sim(text, mode, 120, P_({ gravity: 0, burst: 0 }), fps, { start: "layout", ending: "stay" });
    let still0 = 0; for (let i = 0; i < r.s.pos.length; i++) for (const q of r.s.pos[i]) still0 = Math.max(still0, Math.hypot(q[0] - r.L.pos[i].x, q[1] - r.L.pos[i].y));
    check(still0 < 1e-9, `layout + no burst + no gravity: nothing moves (${text}, ${fps} fps) — ${still0}`);
    const r2 = sim(text, mode, 120, P_({}), fps, { start: "layout" });
    let f0 = 0, fe = 0; for (let i = 0; i < r2.s.pos.length; i++) { f0 = Math.max(f0, Math.hypot(r2.s.pos[i][0][0] - r2.L.pos[i].x, r2.s.pos[i][0][1] - r2.L.pos[i].y)); const q = r2.s.pos[i][r2.s.pos[i].length - 1]; fe = Math.max(fe, Math.hypot(q[0] - r2.L.pos[i].x, q[1] - r2.L.pos[i].y)); }
    check(f0 < 1e-9, `layout + land: first frame is the layout (${text}, ${fps}) — ${f0}`);
    check(fe < 1e-9, `layout + land: last frame is the layout (${text}, ${fps}) — ${fe}`);
    check(spikes(r2) === 0, `layout + land: no snaps (${text}, ${fps}) — ${spikes(r2)}`);
    let moved = 0; for (let i = 0; i < r2.s.pos.length; i++) { const m = r2.s.pos[i].reduce((a, q) => Math.max(a, Math.hypot(q[0] - r2.L.pos[i].x, q[1] - r2.L.pos[i].y)), 0); if (m > 60) moved++; }
    check(moved === r2.s.pos.length, `layout + land: every piece actually leaves its place (${text}) — ${moved}/${r2.s.pos.length}`);
  }
}
// neighbours that overlap in the layout don't blow apart on frame 1
{
  const r = sim("MMMMMMMM", "Letter", 140, P_({ burst: 0, gravity: 0 }), 30, { start: "layout", ending: "stay" });
  check(maxStep(r, 1, r.s.pos[0].length - 1) < 1e-9, "tightly set letters don't push each other apart when nothing else moves them");
}

// ── 2. Stay where they fall: pieces drop, land on the floor and come to rest ────────────────
for (const [text, mode] of [["HELLO WORLD", "Letter"], ["GRACE UPON GRACE", "Word"], ["IN THE BEGINNING\rWAS THE WORD", "Line"]]) {
  for (const start of ["point", "layout"]) {
    const P = P_({ duration: 6, gravity: 1400 });
    const r = sim(text, mode, 110, P, 30, { start, ending: "stay" });
    const F = r.s.pos[0].length - 1;
    const pen = worstPenetration(r, () => [rectPoly(FRAME.l, FRAME.t, FRAME.r, FRAME.b, true)], 0, F, true);
    check(pen.worst < 6, `stay (${start}): the frame holds every piece (${text}) — worst ${pen.worst.toFixed(1)} px`);
    let lastMove = 0; for (const p of r.s.pos) for (let f = F - 15; f <= F; f++) lastMove = Math.max(lastMove, Math.hypot(p[f][0] - p[f - 1][0], p[f][1] - p[f - 1][1]));
    check(lastMove < 1.0, `stay (${start}): everything has come to rest by the end (${text}) — ${lastMove.toFixed(2)} px/frame`);
    let rot = 0; for (const a of r.s.rot) for (let f = F - 15; f <= F; f++) rot = Math.max(rot, Math.abs(a[f] - a[f - 1]));
    check(rot < 0.6, `stay (${start}): no rocking at rest (${text}) — ${rot.toFixed(2)}°/frame`);
    let lowest = 0; for (let i = 0; i < r.s.pos.length; i++) lowest = Math.max(lowest, r.s.pos[i][F][1]);
    check(lowest > FRAME.b - 200, `stay (${start}): pieces end on the floor (${text}) — lowest centre ${lowest.toFixed(0)}`);
    let notHome = 0; for (let i = 0; i < r.s.pos.length; i++) if (Math.hypot(r.s.pos[i][F][0] - r.L.pos[i].x, r.s.pos[i][F][1] - r.L.pos[i].y) > 50) notHome++;
    check(notHome > r.s.pos.length / 2, `stay (${start}): the last frame is not snapped back to the layout (${text})`);
    check(spikes(r) === 0, `stay (${start}): no snaps (${text}) — ${spikes(r)}`);
  }
}

// ── 3. Static obstacles ─────────────────────────────────────────────────────────────────────
{
  const obstacles = [rectPoly(-500, 200, 500, 260), circlePoly(-650, -250, 110, 24), { pts: [[300, -380], [520, -290], [380, -170]], inside: false }];
  for (const ending of ["stay", "land"]) for (const start of ["point", "layout"]) for (const [text, mode] of [["HELLO WORLD", "Letter"], ["GRACE UPON GRACE", "Word"]]) {
    const P = P_({ duration: ending === "stay" ? 5 : 3, gravity: 900 });
    const r = sim(text, mode, 100, P, 30, fr => Object.assign({ start, ending }, { colliders: still(obstacles, fr) }));
    const F = r.s.pos[0].length - 1;
    // land: obstacles act until the pieces are well into their glide home (they fade out after that)
    const until = ending === "stay" ? F : Math.round(F * (1 - P.settle / 100));
    const pen = worstPenetration(r, () => obstacles, 0, until, true);
    check(pen.worst < 8, `obstacles (${ending}, ${start}, ${mode}): nothing passes into an obstacle — worst ${pen.worst.toFixed(1)} px ${JSON.stringify(pen.at)}`);
    check(r.s.stats.colliderHits > 0, `obstacles (${ending}, ${start}, ${mode}): pieces actually hit them — ${r.s.stats.colliderHits}`);
    if (ending === "land") {
      let fe = 0; for (let i = 0; i < r.s.pos.length; i++) { const q = r.s.pos[i][F]; fe = Math.max(fe, Math.hypot(q[0] - r.L.pos[i].x, q[1] - r.L.pos[i].y)); }
      check(fe < 1e-9, `obstacles (land, ${start}, ${mode}): still lands exactly — ${fe}`);
    }
    check(spikes(r) === 0, `obstacles (${ending}, ${start}, ${mode}): no snaps — ${spikes(r)}`);
  }
  // text laid out over an obstacle (layout start) is pushed clear within a couple of frames
  {
    const blk = [rectPoly(-80, -60, 80, 60)];
    const r0 = sim("HELLO", "Letter", 120, P_({ gravity: 0, burst: 0 }), 30, fr => ({ start: "layout", ending: "stay", colliders: still(blk, fr) }));
    const pen0 = worstPenetration(r0, () => blk, 3, r0.s.pos[0].length - 1, false);
    check(pen0.worst < 4, `letters laid out over an obstacle are pushed clear — worst after frame 3: ${pen0.worst.toFixed(1)} px`);
  }
  // a shelf under the text in stay mode: letters come to rest ON it
  const shelf = [rectPoly(-700, 150, 700, 190)];
  const r = sim("HELLO WORLD", "Letter", 100, P_({ duration: 5, gravity: 1200, burst: 0 }), 30, fr => ({ start: "layout", ending: "stay", colliders: still(shelf, fr) }));
  const F = r.s.pos[0].length - 1; let onShelf = 0;
  for (let i = 0; i < r.s.pos.length; i++) { const y = r.s.pos[i][F][1]; if (y < 150 && y > 150 - 140) onShelf++; }
  check(onShelf === r.s.pos.length, `a shelf catches every dropped letter — ${onShelf}/${r.s.pos.length}`);
  let lastMove = 0; for (const p of r.s.pos) for (let f = F - 15; f <= F; f++) lastMove = Math.max(lastMove, Math.hypot(p[f][0] - p[f - 1][0], p[f][1] - p[f - 1][1]));
  check(lastMove < 0.5, `letters resting on a shelf stay still — ${lastMove.toFixed(2)} px/frame`);
}

// ── 4. Containers (a mask the pieces stay inside) ───────────────────────────────────────────
for (const [text, mode] of [["HELLO WORLD", "Letter"], ["GRACE UPON GRACE", "Word"]]) {
  const bowl = [circlePoly(0, 0, 520, 48, true)];
  const r = sim(text, mode, 90, P_({ duration: 6, gravity: 1100 }), 30, fr => ({ ending: "stay", colliders: still(bowl, fr) }));
  const F = r.s.pos[0].length - 1;
  const pen = worstPenetration(r, () => bowl, 0, F, true);
  check(pen.worst < 8, `container (${mode}): pieces stay inside a round mask — worst ${pen.worst.toFixed(1)} px ${JSON.stringify(pen.at)}`);
  let lastMove = 0; for (const p of r.s.pos) for (let f = F - 15; f <= F; f++) lastMove = Math.max(lastMove, Math.hypot(p[f][0] - p[f - 1][0], p[f][1] - p[f - 1][1]));
  check(lastMove < 1.5, `container (${mode}): pieces settle in the bottom of the bowl — ${lastMove.toFixed(2)} px/frame`);
}

// ── 5. Moving colliders ─────────────────────────────────────────────────────────────────────
{
  // a bar sweeps left to right through letters sitting still (layout, no gravity, no burst)
  // (the bar stops short of the far wall, so letters aren't crushed between the two)
  const fps = 30, dur = 3, frames = dur * fps, bar = f => { const x = -1000 + 1500 * f / frames; return rectPoly(x - 30, -200, x + 30, 200); };
  const mk = () => { const out = []; for (let f = 0; f <= frames; f++) out.push([bar(f)]); return { frames: out }; };
  // a long stagger keeps the letters asleep until the bar (or a letter it pushes) reaches them
  const r = sim("H E L L O", "Letter", 120, P_({ duration: dur, gravity: 0, burst: 0, spin: 0, stagger: 0.3 }), fps, { start: "layout", ending: "stay", colliders: mk() });
  const pen = worstPenetration(r, f => [bar(f)], 0, frames, false);
  check(pen.worst < 10, `a moving bar never passes through the letters — worst ${pen.worst.toFixed(1)} px ${JSON.stringify(pen.at)}`);
  let pushed = 0; for (let i = 0; i < r.s.pos.length; i++) if (r.s.pos[i][frames][0] > r.L.pos[i].x + 100) pushed++;
  check(pushed === r.s.pos.length, `every letter is pushed along in the bar's direction — ${pushed}/${r.s.pos.length}`);
  // nothing moves until the bar reaches the first letter
  const first = Math.min(...r.L.pos.map((p, i) => p.x - r.halfSizes[i][0])), tf = Math.floor((first - 30 + 1000) / 1500 * frames) - 1;
  let before = 0; for (let i = 0; i < r.s.pos.length; i++) for (let f = 0; f < tf; f++) before = Math.max(before, Math.hypot(r.s.pos[i][f][0] - r.L.pos[i].x, r.s.pos[i][f][1] - r.L.pos[i].y));
  check(before < 1e-9, `nothing moves until the bar reaches the first letter — ${before}`);
  check(spikes(r) === 0, `pushes are smooth (no snaps) — ${spikes(r)}`);
  // letters that touch in the layout (their circles overlap) are shoved together by the bar: they must not pass
  // through each other. Each pair stays at least 85 % of its starting distance apart (the core leaves that much slack so
  // neighbours resting side by side don't chatter), or its contact distance if that's smaller.
  for (const stag of [0.05, 0.3]) {
    const rr = sim("PUSHED", "Letter", 110, P_({ duration: dur, gravity: 0, burst: 0, spin: 0, stagger: stag }), fps, { start: "layout", ending: "stay", colliders: mk() });
    const radii = rr.L.widths.map(w => 0.5 * Math.sqrt(w * rr.L.lineH * 0.8));
    let worstF = 0, at = null;
    for (let i = 0; i < radii.length; i++) for (let j = i + 1; j < radii.length; j++) {
      const d0 = Math.hypot(rr.L.pos[j].x - rr.L.pos[i].x, rr.L.pos[j].y - rr.L.pos[i].y), lim = Math.min(0.85 * d0, radii[i] + radii[j]);
      for (let f = 0; f <= frames; f++) { const d = Math.hypot(rr.s.pos[j][f][0] - rr.s.pos[i][f][0], rr.s.pos[j][f][1] - rr.s.pos[i][f][1]), sq = (lim - d) / Math.min(radii[i], radii[j]); if (sq > worstF) { worstF = sq; at = [i, j, f]; } }
    }
    check(worstF < 0.15, `stagger ${stag}: letters shoved together by a moving bar don't pass through each other — deepest squeeze ${(worstF * 100).toFixed(0)}% of a radius ${JSON.stringify(at)}`);
  }

  // a paddle rising under falling words (stay) and a spinning blade (land)
  const paddle = f => rectPoly(-400, 400 - f * 4, 400, 440 - f * 4);
  const mk2 = () => { const out = []; for (let f = 0; f <= frames; f++) out.push([paddle(f)]); return { frames: out }; };
  const r2 = sim("GRACE UPON GRACE", "Word", 90, P_({ duration: dur, gravity: 900, burst: 300 }), fps, { start: "layout", ending: "stay", colliders: mk2() });
  const pen2 = worstPenetration(r2, f => [paddle(f)], 0, frames, true);
  check(pen2.worst < 10, `a rising paddle carries words without them sinking in — worst ${pen2.worst.toFixed(1)} px ${JSON.stringify(pen2.at)}`);
  const blade = f => { const a = f / frames * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), pts = [[-350, -20], [350, -20], [350, 20], [-350, 20]].map(([x, y]) => [x * c - y * s + 0, x * s + y * c + 280]); return { pts, inside: false }; };
  const mk3 = () => { const out = []; for (let f = 0; f <= frames; f++) out.push([blade(f)]); return { frames: out }; };
  const r3 = sim("HELLO WORLD", "Letter", 100, P_({ duration: dur }), fps, { colliders: mk3() });
  const F3 = r3.s.pos[0].length - 1; let fe = 0; for (let i = 0; i < r3.s.pos.length; i++) { const q = r3.s.pos[i][F3]; fe = Math.max(fe, Math.hypot(q[0] - r3.L.pos[i].x, q[1] - r3.L.pos[i].y)); }
  check(fe < 1e-9, `a spinning blade (land): pieces still land exactly — ${fe}`);
  check(spikes(r3) === 0, `a spinning blade (land): no snaps — ${spikes(r3)}`);
}

// ── 6. Random sweep: every combination stays sane ───────────────────────────────────────────
{
  const rng = TJ.tjRandom(77), texts = [["HELLO WORLD", "Letter"], ["DESIGNPRAISE", "Letter"], ["GRACE UPON GRACE", "Word"], ["ONE\rTWO\rTHREE", "Line"]];
  let worstStay = 0, worstAt = null; const snappy = [];
  for (let k = 0; k < 120; k++) {
    const [text, mode] = texts[Math.floor(rng() * texts.length)], start = rng() < 0.5 ? "layout" : "point", ending = rng() < 0.5 ? "stay" : "land";
    const P = P_({ duration: 1.5 + rng() * 4, burst: rng() * 2000, gravity: -300 + rng() * 2300, bounce: rng(), spin: rng() * 900, lift: rng(), stagger: rng() * 0.15, seed: k + 1 });
    const fps = [24, 25, 30, 60][k % 4];
    const obs = [rectPoly(-300 + rng() * 300, 100 + rng() * 200, 200 + rng() * 400, 300 + rng() * 150), circlePoly(-500 + rng() * 1000, -350 + rng() * 300, 60 + rng() * 120, 20)];
    const r = sim(text, mode, 70 + rng() * 70, P, fps, fr => ({ start, ending, colliders: still(obs, fr) }));
    const F = r.s.pos[0].length - 1;
    let finite = true; for (const p of r.s.pos) for (const q of p) if (!isFinite(q[0]) || !isFinite(q[1])) finite = false;
    check(finite, `sweep #${k}: all positions finite`);
    if (ending === "land") { let fe = 0; for (let i = 0; i < r.s.pos.length; i++) { const q = r.s.pos[i][F]; fe = Math.max(fe, Math.hypot(q[0] - r.L.pos[i].x, q[1] - r.L.pos[i].y)); } check(fe < 1e-9, `sweep #${k} (land): lands exactly — ${fe}`); }
    if (ending === "stay") {
      // (a piece that starts inside an obstacle is pushed out over its first frames; measured after that)
      const pen = worstPenetration(r, () => obs.concat([rectPoly(FRAME.l, FRAME.t, FRAME.r, FRAME.b, true)]), 0, F, "settled");
      if (pen.worst > worstStay) { worstStay = pen.worst; worstAt = { k, text, ...pen.at }; }
      check(pen.worst < 0.25 * r.L.lineH, `sweep #${k} (stay): no piece sinks into an outline — ${pen.worst.toFixed(1)} px (${text}, burst ${P.burst.toFixed(0)}, gravity ${P.gravity.toFixed(0)}, ${fps} fps) ${JSON.stringify(pen.at)} launch ${pen.at && r.s.launchFrame[pen.at.i]}`);
    }
    const det = []; const ns = spikes(r, det);
    if (ns) snappy.push(`#${k} ${text} ${start} ${ending} ${fps} fps ${JSON.stringify(det[0])}`);
    // From the layout nothing launches on top of anything, so there must be no snaps at all.
    if (start === "layout") check(ns === 0, `sweep #${k} (layout): no snaps — ${ns} (${text} ${ending} ${fps} fps) ${JSON.stringify(det.slice(0, 2))}`);
  }
  console.log("  worst stay penetration in sweep:", worstStay.toFixed(1), "px", JSON.stringify(worstAt));
  // A burst from the point can launch a piece onto one still near the middle; it's pushed off over a
  // few frames (the old version did this in one, more often). Allow it in at most 3 of 120 runs.
  check(snappy.length <= 3, `sweep: one-frame shoves from the point burst in at most 3 of 120 runs — ${snappy.length}: ${snappy.join(" | ")}`);
  console.log("  runs with a one-frame shove:", snappy.length);
}

// ── 7. Determinism and speed ────────────────────────────────────────────────────────────────
{
  const obs = f => [rectPoly(-400, 250, 400, 290), circlePoly(0, -200, 120, 32)];
  const a = sim("DESIGNPRAISE", "Letter", 120, P_({}), 30, fr => ({ start: "layout", ending: "stay", colliders: still(obs(0), fr) }));
  const b = sim("DESIGNPRAISE", "Letter", 120, P_({}), 30, fr => ({ start: "layout", ending: "stay", colliders: still(obs(0), fr) }));
  check(JSON.stringify(a.s.pos) === JSON.stringify(b.s.pos), "same settings give the same result");
  const t = sim("THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG", "Letter", 80, P_({}), 30, fr => ({ start: "layout", ending: "stay", colliders: still([rectPoly(-400, 250, 400, 290), circlePoly(0, -200, 120, 32), circlePoly(0, 0, 700, 48, true)], fr) }));
  check(t.ms < 600, `35 letters with three outlines simulate fast enough for ExtendScript — ${t.ms.toFixed(0)} ms`);
  console.log("  35 letters + 3 outlines:", t.ms.toFixed(0), "ms");
}

console.log(`TextJam colliders: ${pass} passed, ${fail} failed`);
for (const f of fails) console.log("  FAIL " + f);
if (process.argv.includes("--sheet")) module.exports = { sim, rectPoly, circlePoly, still, P_, spikes, TJ };
process.exitCode = fail ? 1 : 0;
