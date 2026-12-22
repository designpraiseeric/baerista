// Notaeble core: curve fitting, smoothing, eraser, timecodes, checklists, list filtering, sync merge, migration.
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "src", "notable", "nb_core.js"), "utf8");
const NB = new Function(src + "\nreturn { nbTolerance, nbStabilize, nbCatchUp, nbFit, nbSample, nbShapePath, nbPath, nbPolyline, nbConstrain, nbBBox, nbPolyDist, nbErase, nbStrokeLen, nbChecklist, nbToggleLine, nbFindTimes, nbParseTime, nbTimecode, nbMatches, nbInScope, nbVisible, nbClone, nbMerge, nbMigrate, nbCorners, nbPts, nbSerialize, nbSource, nbRepairSource, nbQuote, nbJoinEnds, nbPath };")();

let pass = 0, fail = 0;
function check(ok, msg) { if (ok) pass++; else { fail++; console.log("  FAIL " + msg); } }
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const sec = name => console.log("· " + name);

// distance from a point to a polyline (frame units)
function polyDist(poly, x, y) { return NB.nbPolyDist(poly, x, y); }
// how far a fitted path strays from the drawn points (ref px, frame 1000 wide), both ways
function fitError(flat, fit) {
  const poly = NB.nbSample(fit, 0.002);
  let worst = 0;
  for (let i = 0; i < flat.length; i += 2) worst = Math.max(worst, polyDist(poly, flat[i], flat[i + 1]) * 1000);
  for (let i = 0; i < poly.length; i += 2) worst = Math.max(worst, polyDist(flat, poly[i], poly[i + 1]) * 1000);
  return worst;
}
// strokes as a hand draws them: a path sampled at mouse rate with a little jitter
function drawn(fn, n, jitter, r) {
  const out = [];
  for (let i = 0; i <= n; i++) { const p = fn(i / n); out.push(p[0] + (r() - 0.5) * jitter, p[1] + (r() - 0.5) * jitter); }
  return out;
}
const SHAPES = {
  circle: t => [0.5 + 0.2 * Math.cos(t * 2 * Math.PI), 0.3 + 0.2 * Math.sin(t * 2 * Math.PI)],
  sine: t => [0.1 + 0.8 * t, 0.3 + 0.1 * Math.sin(t * 6 * Math.PI)],
  spiral: t => [0.5 + 0.25 * t * Math.cos(t * 8 * Math.PI), 0.3 + 0.25 * t * Math.sin(t * 8 * Math.PI)],
  zigzag: t => { const k = t * 4, f = k - Math.floor(k); return [0.1 + 0.8 * t, 0.2 + 0.2 * (Math.floor(k) % 2 ? 1 - f : f)]; },
  line: t => [0.1 + 0.7 * t, 0.2 + 0.25 * t],
  hook: t => t < 0.6 ? [0.2 + t, 0.2] : [0.8, 0.2 + (t - 0.6) * 0.8],
};

sec("tolerance and stabiliser");
check(Math.abs(NB.nbTolerance(0) - 0.6) < 1e-9 && NB.nbTolerance(100) > 25 && NB.nbTolerance(100) < 30, "tolerance range 0.6 … ~27 px");
let mono = true; for (let s = 1; s <= 100; s++) if (NB.nbTolerance(s) <= NB.nbTolerance(s - 1)) mono = false;
check(mono, "tolerance rises with smoothness");
check(JSON.stringify(NB.nbStabilize(0, 0, 10, 10, 0)) === "[10,10]", "smoothness 0: pen sits on the cursor");
const st = NB.nbStabilize(0, 0, 10, 0, 100); check(st[0] > 1 && st[0] < 2, "smoothness 100: pen follows at 12 % per move");
{ const p = [0, 0, 0.1, 0]; NB.nbCatchUp(p, 0.3, 0, 60); check(Math.abs(p[p.length - 2] - 0.3) < 1e-12 && p.length > 4, "catch-up ends exactly at the cursor"); }

sec("fitting: stays within tolerance, fewer points when smoother");
for (const name in SHAPES) {
  const r = rng(name.length * 77);
  for (const jit of [0, 0.002]) {
    const flat = drawn(SHAPES[name], 240, jit, r);
    let prev = Infinity, counts = [];
    for (const sm of [0, 10, 25, 40, 60, 80, 100]) {
      const fit = NB.nbFit(flat, sm), err = fitError(flat, fit), tol = NB.nbTolerance(sm);
      counts.push(fit.v.length);
      // jitter itself is up to 1 px either side; corners may be rounded off at high smoothness
      check(err <= Math.max(tol * 1.6, 2.2), `${name} jitter ${jit} sm ${sm}: max error ${err.toFixed(2)} px ≤ tol ${tol.toFixed(2)}`);
      check(fit.v.length >= 2 && fit.i.length === fit.v.length && fit.o.length === fit.v.length, `${name} sm ${sm}: well-formed path`);
      check(fit.v.length <= prev + 1, `${name} jitter ${jit}: points don't grow with smoothness (${counts.join(",")})`);
      prev = fit.v.length;
      // the path starts and ends where the stroke does
      check(Math.abs(fit.v[0][0] - flat[0]) < 1e-9 && Math.abs(fit.v[fit.v.length - 1][0] - flat[flat.length - 2]) < 1e-9, `${name} sm ${sm}: ends pinned`);
    }
    check(counts[counts.length - 1] < counts[0] || counts[0] <= 6, `${name} jitter ${jit}: silky has fewer points than raw (${counts.join(",")})`);
    // smooth joins: tangents either side of interior vertices are collinear (no kinks), except at corners
    const fit = NB.nbFit(flat, 80);
    let kinks = 0;
    for (let k = 1; k < fit.v.length - 1; k++) {
      const a = fit.i[k], b = fit.o[k], la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]);
      if (la < 1e-9 || lb < 1e-9) continue;
      if ((a[0] * b[0] + a[1] * b[1]) / (la * lb) > -0.999) kinks++;
    }
    check(kinks === 0, `${name} jitter ${jit} sm 80: smooth joins (${kinks} kinks)`);
  }
}
{ // a hand-drawn jittery stroke: silky should be far lighter than raw
  const r = rng(5), flat = drawn(SHAPES.sine, 400, 0.004, r);
  const raw = NB.nbFit(flat, 0).v.length, silky = NB.nbFit(flat, 100).v.length;
  console.log(`   jittery sine: raw ${raw} points, silky ${silky}`);
  check(silky * 3 <= raw, "silky uses at most a third of raw's points on a jittery stroke");
}
sec("fitting: corners stay corners when it's not smooth");
{
  const flat = drawn(SHAPES.hook, 200, 0, rng(1));
  const fit = NB.nbFit(flat, 10);
  const cornerAt = fit.v.findIndex(v => Math.abs(v[0] - 0.8) < 0.004 && Math.abs(v[1] - 0.2) < 0.004);
  check(cornerAt > 0, "a right-angle hook keeps a vertex at the corner at smoothness 10");
  if (cornerAt > 0) { const a = fit.i[cornerAt], b = fit.o[cornerAt]; const c = (a[0] * b[0] + a[1] * b[1]) / (Math.hypot(...a) * Math.hypot(...b) || 1); check(c > -0.5, "…and it is a sharp corner, not a smooth turn"); }
  const fit2 = NB.nbFit(flat, 90); let corner2 = false;
  for (let k = 1; k < fit2.v.length - 1; k++) { const a = fit2.i[k], b = fit2.o[k], la = Math.hypot(...a), lb = Math.hypot(...b); if (la > 1e-9 && lb > 1e-9 && (a[0] * b[0] + a[1] * b[1]) / (la * lb) > -0.99) corner2 = true; }
  check(!corner2, "at smoothness 90 the corner is rounded off");
}
sec("fitting: edge cases");
check(NB.nbFit([], 40).v.length === 0, "empty stroke");
check(NB.nbFit([0.1, 0.1], 40).v.length === 1, "single point");
check(NB.nbFit([0.1, 0.1, 0.1, 0.1, 0.1, 0.1], 40).v.length === 1, "repeated point");
check(NB.nbFit([0.1, 0.1, 0.3, 0.2], 40).v.length === 2, "two points: a straight line");
{ let ok = true; const r = rng(99);
  for (let n = 0; n < 300; n++) {
    const len = 2 + Math.floor(r() * 80), flat = [];
    let x = r(), y = r() * 0.5;
    for (let i = 0; i < len; i++) { x += (r() - 0.5) * 0.05 * (r() < 0.1 ? 10 : 1); y += (r() - 0.5) * 0.05; flat.push(x, y); }
    const fit = NB.nbFit(flat, Math.floor(r() * 101));
    for (const arr of [fit.v, fit.i, fit.o]) for (const p of arr) if (!isFinite(p[0]) || !isFinite(p[1])) ok = false;
  }
  check(ok, "300 random scribbles: every number finite");
}
{ const t0 = Date.now(); const flat = drawn(SHAPES.spiral, 2000, 0.002, rng(3)); for (const sm of [0, 50, 100]) NB.nbFit(flat, sm); const ms = Date.now() - t0;
  check(ms < 400, `a 2000-point stroke fits at three smoothness levels in ${ms} ms (Node; ExtendScript is ~20× slower)`); }

sec("shapes, constraint, geometry");
{ const r = NB.nbShapePath({ k: "rect", p: [0.4, 0.3, 0.1, 0.1] }); check(r.closed && r.v.length === 4 && r.v[0][0] === 0.1 && r.v[2][1] === 0.3, "rect normalised from any corner");
  const e = NB.nbShapePath({ k: "ellipse", p: [0.1, 0.1, 0.5, 0.3] }); const poly = NB.nbSample({ v: e.v.concat([e.v[0]]), i: e.i.concat([e.i[0]]), o: e.o.concat([e.o[0]]) }, 0.001);
  let worst = 0; for (let i = 0; i < poly.length; i += 2) { const dx = (poly[i] - 0.3) / 0.2, dy = (poly[i + 1] - 0.2) / 0.1; worst = Math.max(worst, Math.abs(Math.hypot(dx, dy) - 1)); }
  check(worst < 0.001, `ellipse path within 0.1 % of a true ellipse (${(worst * 100).toFixed(3)} %)`);
  const l = NB.nbShapePath({ k: "line", p: [0, 0, 1, 1] }); check(!l.closed && l.v.length === 2, "line");
  const c1 = NB.nbConstrain("line", 0, 0, 1, 0.1); check(Math.abs(c1[1]) < 1e-12, "line snaps flat");
  const c2 = NB.nbConstrain("line", 0, 0, 1, 0.9); check(Math.abs(c2[0] - c2[1]) < 1e-12, "line snaps to 45°");
  const c3 = NB.nbConstrain("rect", 0, 0, 0.3, -0.1); check(c3[0] === 0.3 && c3[1] === -0.3, "rect snaps to a square, keeping direction");
  const pl = NB.nbPolyline({ k: "rect", p: [0.1, 0.1, 0.2, 0.2] }); check(Math.abs(pl[pl.length - 2] - 0.1) < 1e-9 && Math.abs(pl[pl.length - 1] - 0.1) < 1e-9, "closed shapes draw back to their start");
  const bb = NB.nbBBox([0.1, 0.5, 0.3, 0.2, 0.2, 0.4]); check(bb.join() === "0.1,0.2,0.3,0.5", "bounding box");
  check(Math.abs(NB.nbPolyDist([0, 0, 1, 0], 0.5, 0.2) - 0.2) < 1e-12, "distance to a line");
  const len = NB.nbStrokeLen(NB.nbShapePath({ k: "rect", p: [0, 0, 1, 1] })); check(Math.abs(len - 4) < 1e-9, "rect length 4");
}

sec("eraser");
{ const flat = []; for (let i = 0; i <= 100; i++) flat.push(i / 100, 0.2);
  check(NB.nbErase(flat, 0.5, 0.6, 0.05) === null, "far away: untouched (null)");
  const mid = NB.nbErase(flat, 0.5, 0.2, 0.05); check(mid && mid.length === 2, "through the middle: two pieces");
  if (mid) { const a = mid[0], b = mid[1]; check(a[a.length - 2] < 0.451 && b[0] > 0.549, "the cut is as wide as the eraser"); check(a[0] === 0 && b[b.length - 2] === 1, "the ends are kept"); }
  const end = NB.nbErase(flat, 0, 0.2, 0.05); check(end && end.length === 1 && end[0][0] > 0.049, "at an end: shortened");
  const all = NB.nbErase([0.5, 0.2, 0.51, 0.2], 0.5, 0.2, 0.05); check(all && all.length === 0, "a tiny stroke under the eraser: gone");
  const sparse = NB.nbErase([0, 0.2, 1, 0.2], 0.5, 0.2, 0.02); check(sparse && sparse.length === 2, "a two-point line is still cut in the middle (resampled)");
}

sec("checklists");
{ check(NB.nbChecklist("[ ] milk").done === false && NB.nbChecklist("[x] milk").done === true && NB.nbChecklist("[X] milk").done === true, "unchecked / checked");
  check(NB.nbChecklist("- [ ] eggs").text === "eggs" && NB.nbChecklist("  * [x] a").pre === "  * ", "with a bullet and indent");
  check(NB.nbChecklist("just text") === null && NB.nbChecklist("[link] x") === null, "plain lines aren't items");
  check(NB.nbToggleLine("- [ ] eggs") === "- [x] eggs" && NB.nbToggleLine("[x] milk") === "[ ] milk" && NB.nbToggleLine("text") === "text", "toggle"); }

sec("time links");
{ const T = (s, f) => NB.nbParseTime(s, f);
  check(T("0:00:12:05", 25) === 12.2, "h:m:s:f");
  check(Math.abs(T("00:12:05", 25) - 12.2) < 1e-9, "m:s:f");
  check(T("1:30", 25) === 90, "m:s");
  check(T("12.5s", 25) === 12.5, "seconds");
  check(T("00:12:30", 25) === null && T("1:75", 25) === null, "impossible frames / seconds rejected");
  check(Math.abs(T("00:01:29", 29.97) - (1 + 29 / 29.97)) < 1e-9, "29.97 fps accepts frame 29");
  const f = NB.nbFindTimes("fix the logo at 00:12:05 and again at 1:30, see 12.5s", 25);
  check(f.length === 3 && f[0].text === "00:12:05" && f[1].text === "1:30" && f[2].text === "12.5s", "three times found in a line: " + f.map(x => x.text).join(" | "));
  check(NB.nbFindTimes("version 2.0.3 on 21/12", 25).length === 0, "version numbers and dates aren't times");
  check(NB.nbFindTimes("ratio 16:9 frame", 25).length === 1, "a bare n:n still reads as m:s (16:09)");
  check(NB.nbTimecode(12.2, 25) === "0:00:12:05" && NB.nbTimecode(3725, 25) === "1:02:05:00", "seconds back to timecode");
  let rt = true; for (let s = 0; s < 4000; s += 7.36) { const tc = NB.nbTimecode(s, 25), back = T(tc, 25); if (Math.abs(back - Math.round(s * 25) / 25) > 1e-9) rt = false; }
  check(rt, "timecode round-trips"); }

sec("list: search, scope, pins");
{ const notes = [{ name: "Shot list", text: "intro", pin: false, scope: { proj: "/a.aep", compId: 1 } }, { name: "Client", text: "logo bigger", pin: true, scope: null },
                 { name: "VO", text: "Shot 3 timing", pin: false, scope: { proj: "/a.aep", compId: 2 } }, { name: "Other", text: "", pin: true, scope: { proj: "/b.aep", compId: 1 } }];
  check(NB.nbVisible(notes, "", "all", {}).join() === "1,3,0,2", "pinned first, then in order");
  check(NB.nbVisible(notes, "shot", "all", {}).join() === "0,2", "search matches names and text, ignoring case");
  check(NB.nbVisible(notes, "", "project", { proj: "/a.aep", compId: 1 }).join() === "0,2", "this project");
  check(NB.nbVisible(notes, "", "comp", { proj: "/a.aep", compId: 2 }).join() === "2", "this comp");
  check(NB.nbVisible(notes, "", "comp", { proj: "", compId: 2 }).length === 0, "unsaved project: no scoped matches"); }

sec("sync merge");
{ const base = { v: 3, notes: [{ id: "a", name: "A", text: "one", strokes: [], tT: 1, sT: 1, mT: 1 }, { id: "b", name: "B", text: "", strokes: [], tT: 1, sT: 1, mT: 1 }], deleted: [], current: "a", cT: 1, pT: 1, prefs: { sm: 40 }, ui: {} };
  const mine = NB.nbClone(base), disk = NB.nbClone(base);
  mine.notes[0].text = "typed in the note panel"; mine.notes[0].tT = 5;
  disk.notes[0].strokes = [{ id: "s1", k: "pen", p: [0, 0, 1, 1] }]; disk.notes[0].sT = 6;
  const m = NB.nbMerge(mine, disk);
  check(m.notes[0].text === "typed in the note panel" && m.notes[0].strokes.length === 1, "text from one panel and a sketch from the other both survive");
  disk.notes.push({ id: "c", name: "C", text: "new", strokes: [], tT: 7, sT: 7, mT: 7, cT: 7 });
  check(NB.nbMerge(mine, disk).notes.length === 3, "a note made in the other panel appears");
  const del = NB.nbClone(base); del.notes.splice(1, 1); del.deleted = [{ id: "b", at: 8 }];
  check(NB.nbMerge(mine, del).notes.length === 1, "a note deleted in the other panel goes");
  const edited = NB.nbClone(base); edited.notes[1].text = "edited later"; edited.notes[1].tT = 9;
  check(NB.nbMerge(edited, del).notes.length === 2, "…unless it was edited after it was deleted");
  const allGone = NB.nbClone(base); allGone.notes = []; allGone.deleted = [{ id: "a", at: 9 }, { id: "b", at: 9 }];
  check(NB.nbMerge(NB.nbClone(base), allGone).notes.length >= 1, "there's always at least one note");
  const pref = NB.nbClone(base); pref.prefs = { sm: 80 }; pref.pT = 3;
  check(NB.nbMerge(NB.nbClone(base), pref).prefs.sm === 80, "newer settings win");
  const ui1 = NB.nbClone(base); ui1.ui = { note: { layout: "note", t: 2 } }; const ui2 = NB.nbClone(base); ui2.ui = { all: { layout: "tabs", t: 3 } };
  const mu = NB.nbMerge(ui1, ui2); check(mu.ui.note && mu.ui.all && mu.ui.all.layout === "tabs", "each panel keeps its own layout");
  const tr = NB.nbClone(base); tr.notes[0]._cache = 1; check(!("_cache" in NB.nbClone(tr).notes[0]), "scratch fields (_…) aren't saved"); }

sec("migration from Notable 2");
{ const old = { notes: [{ name: "Ideas", text: "hello", strokes: [{ c: [1, 0, 0], w: 3, p: [0.1, 0.1, 0.5, 0.7] }] }, { name: "Two", text: "", strokes: [] }], current: 1, noteH: 120, pen: [0, 1, 0], brush: 5, guide: false };
  const m = NB.nbMigrate(old, 1000);
  check(m.v === 3 && m.notes.length === 2 && m.notes[0].text === "hello" && m.notes[0].name === "Ideas", "notes and text carried over");
  check(m.current === m.notes[1].id, "the open note stays open");
  check(m.notes[0].strokes[0].k === "pen" && Math.abs(m.notes[0].strokes[0].w - 0.01) < 1e-12 && m.notes[0].strokes[0].p[3] === 0.7, "strokes kept, width as a share of the frame");
  check(m.notes[0].asp >= 0.72, "the frame is tall enough for the old drawing");
  check(m.prefs.pen[1] === 1 && m.prefs.brush === 5 && m.prefs.guide === false, "pen, brush and guide setting kept");
  check(NB.nbMigrate({ v: 3, notes: [{}] }, 1) .v === 3 && NB.nbMigrate(null, 1) === null && NB.nbMigrate({ notes: [] }, 1) === null, "already new / nothing to migrate"); }


sec("storage text survives real ExtendScript (raw line breaks in toSource output)");
{
  const tricky = ["", "plain", "two\nlines", "cr\r\nlf", 'quote " and \\ backslash', "tab\there", "\u2028sep\u2029", "ünïcödé ✓ — “curly”", "</script>", "\u0001ctrl", "ends with \\"];
  const data = { v: 3, notes: tricky.map((t, i) => ({ id: "n" + i, name: t, text: t + "\n[ ] item " + i, strokes: [{ id: "s", c: [0.1, 0.2, 0.3], w: 0.004, p: [0.1, 0.2, 0.3, 0.4] }], pin: i % 2 === 0, scope: null })), current: "n0", deleted: [], prefs: { brush: 5, sm: 40.5, neg: -0.25, big: 1e21 }, ui: { all: { layout: "auto", split: 0.42 } } };
  const src = NB.nbSource(data);
  const back = eval(src);
  check(JSON.stringify(back) === JSON.stringify(data), "nbSource round-trips every awkward string");
  check(src.indexOf("\n") < 0 && src.indexOf("\r") < 0, "nbSource writes no raw line breaks");
  check(eval(NB.nbRepairSource(src)) && JSON.stringify(eval(NB.nbRepairSource(src))) === JSON.stringify(data), "repairing already-good text changes nothing");
  // what ExtendScript's toSource really writes: strings with raw line breaks
  const raw = '({notes:[({name:"Shot list", text:"a\n[ ] b\r\nc \\"q\\" \\\\", strokes:[]})], current:0, brush:5})';
  let threw = false; try { eval(raw); } catch (e) { threw = true; }
  check(threw, "raw toSource text really is refused by eval (the bug)");
  const fixed = eval(NB.nbRepairSource(raw));
  check(fixed && fixed.notes[0].text === 'a\n[ ] b\r\nc "q" \\', "nbRepairSource mends it, text intact");
  check(eval(NB.nbRepairSource("\ufeff({a:'x\ny'})")).a === "x\ny", "single quotes and a BOM are handled");
  check(NB.nbSerialize({ f: function () {}, u: undefined, n: NaN, i: Infinity }) === '{"n":0,"i":0}', "functions and undefined are left out, non-finite numbers become 0");
  for (let k = 0; k < 300; k++) {
    const r = rng(k + 7); let t = "";
    const pool = ["a", "\n", "\r", '"', "'", "\\", "\t", "\u2028", "é", "✓", " ", "{", "}", ",", ":"];
    const L = Math.floor(r() * 40); for (let j = 0; j < L; j++) t += pool[Math.floor(r() * pool.length)];
    const o = { notes: [{ name: t, text: t }] };
    const a = eval(NB.nbSource(o)), b = eval(NB.nbRepairSource(NB.nbSource(o)));
    if (a.notes[0].text !== t || b.notes[0].text !== t) { check(false, "random string round trip " + k + " " + JSON.stringify(t)); break; }
    // and the ExtendScript-style raw form
    const rawForm = "({notes:[{name:" + JSON.stringify(t).replace(/\\n/g, "\n").replace(/\\r/g, "\r") + ", text:" + JSON.stringify(t).replace(/\\n/g, "\n").replace(/\\r/g, "\r") + "}]})";
    let c2 = null; try { c2 = eval(NB.nbRepairSource(rawForm)); } catch (e) {}
    if (!c2 || c2.notes[0].text !== t) { check(false, "raw form repaired " + k + " " + JSON.stringify(t)); break; }
    if (k === 299) check(true, "300 random strings round-trip both ways");
  }
}


sec("join ends");
{
  const pen = (p, extra) => Object.assign({ k: "pen", c: [1, 0, 0], w: 0.01, tp: false, p }, extra || {});
  let A = pen([0, 0, 0.5, 0]), list = [A];
  let st = pen([0.505, 0.004, 0.8, 0.3]);
  let r = NB.nbJoinEnds(list, st, 0.02);
  check(r.stroke === null && list.length === 1 && A.p.length === 6 && A.p[2] === 0.5 && A.p[3] === 0 && A.p[4] === 0.8, "starts by another stroke's end: snaps and carries on as one path");
  A = pen([0, 0, 0.5, 0]); list = [A];
  st = pen([0.8, 0.3, 0.003, -0.002]);
  r = NB.nbJoinEnds(list, st, 0.02);
  check(r.stroke === st && list.length === 0 && st.p[0] === 0.8 && st.p[st.p.length - 2] === 0.5 && st.p.length === 6, "ends by another stroke's start: the two become one path");
  A = pen([0, 0, 0.5, 0]); const Bs = pen([0.9, 0.9, 0.6, 0.6]); list = [A, Bs];
  st = pen([0.502, 0, 0.598, 0.601]);
  r = NB.nbJoinEnds(list, st, 0.02);
  check(r.stroke === null && list.length === 1 && list[0] === A && A.p[A.p.length - 2] === 0.9 && A.p[A.p.length - 1] === 0.9, "bridges two strokes into one");
  A = pen([0, 0, 0.5, 0]); list = [A];
  st = pen([0.501, 0.001, 0.8, 0.3], { c: [0, 0, 1] });
  r = NB.nbJoinEnds(list, st, 0.02);
  check(r.stroke === st && list.length === 1 && st.p[0] === 0.5 && st.p[1] === 0 && A.p.length === 4, "a different colour snaps onto the end but stays its own stroke");
  A = pen([0, 0, 0.5, 0]); list = [A];
  st = pen([0.6, 0, 0.9, 0]);
  r = NB.nbJoinEnds(list, st, 0.02);
  check(r.stroke === st && r.joined === 0 && st.p[0] === 0.6, "too far away: untouched");
  A = pen([0, 0, 0.5, 0, 0.5, 0.5]); list = [A];
  st = pen([0.5, 0.501, 0.0, 0.5, 0.001, 0.002]);
  r = NB.nbJoinEnds(list, st, 0.02);
  check(r.stroke === null && A.p[0] === A.p[A.p.length - 2] && A.p[1] === A.p[A.p.length - 1], "closing a shape: the path ends where it began");
  check(A.cl === true && NB.nbPath(A).closed === true, "…and is marked closed, so it comes out as a closed shape");
  // one stroke drawn back to its own start closes by itself
  const loop = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 1.97; loop.push(0.5 + 0.2 * Math.cos(a), 0.5 + 0.2 * Math.sin(a)); }
  st = pen(loop.slice()); list = [];
  r = NB.nbJoinEnds(list, st, 0.02);
  const P = NB.nbPath(st);
  check(r.stroke === st && st.cl === true && st.p[st.p.length - 2] === st.p[0] && st.p[st.p.length - 1] === st.p[1], "a path drawn back to its own start closes");
  check(P.closed === true && P.v.length >= 2 && !(P.v[0][0] === P.v[P.v.length - 1][0] && P.v[0][1] === P.v[P.v.length - 1][1]), "the closed shape has no doubled point at the seam");
  { const o = P.o[0], i0 = P.i[0], cr = o[0] * i0[1] - o[1] * i0[0], dt = o[0] * i0[0] + o[1] * i0[1];
    check(Math.abs(cr) < 1e-9 * Math.max(1, Math.hypot(...o) * Math.hypot(...i0)) + 1e-12 && dt < 0, "a smooth loop gets a smooth seam"); }
  st = pen([0.5, 0.5, 0.51, 0.5, 0.505, 0.501, 0.501, 0.501]); r = NB.nbJoinEnds([], st, 0.02);
  check(!st.cl, "a tiny scribble doesn't close itself");
  st = pen([0.1, 0.1, 0.5, 0.1, 0.5, 0.5, 0.3, 0.6]); r = NB.nbJoinEnds([], st, 0.02);
  check(!st.cl, "an open path whose end is far from its start stays open");
  const Cl = pen(loop.slice()); NB.nbJoinEnds([], Cl, 0.02);
  st = pen([Cl.p[0] + 0.004, Cl.p[1], 0.95, 0.95]); list = [Cl]; r = NB.nbJoinEnds(list, st, 0.02);
  check(r.stroke === st && st.p[0] === Cl.p[0] + 0.004 && Cl.cl, "closed shapes aren't joined onto");
  const R = { k: "rect", c: [1, 0, 0], w: 0.01, p: [0.5, 0, 0.7, 0.2] }; list = [R];
  st = pen([0.501, 0.001, 0.9, 0.9]);
  r = NB.nbJoinEnds(list, st, 0.02);
  check(r.stroke === st && st.p[0] === 0.501, "rectangles and ellipses aren't joined to");
  const L = { k: "line", c: [1, 0, 0], w: 0.01, p: [0, 0, 0.5, 0] }; list = [L];
  st = pen([0.505, 0.003, 0.9, 0.9]);
  r = NB.nbJoinEnds(list, st, 0.02);
  check(r.stroke === st && st.p[0] === 0.5 && st.p[1] === 0 && list.length === 1, "a straight line's end: snaps on, stays a line");
}
console.log(`\nNotaeble core: ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
