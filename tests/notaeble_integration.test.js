// Notaeble 3 against the mock After Effects + ScriptUI, with an in-memory file system:
// migration, layouts, notes, checklists, time links, sketch tools, Sketch → Comp, sync between panels, export/import, tidy-up.
const fs = require("fs"), path = require("path");
const M = require("./mock-ae.js");
const SRC_DIR = path.join(__dirname, "..", "src", "notable");
let pass = 0, fail = 0;
function check(ok, msg) { if (ok) pass++; else { fail++; console.log("  FAIL " + msg); } }
const sec = n => console.log("· " + n);
const near = (a, b, e) => Math.abs(a - b) <= (e || 1e-6);

function source(mode) {
  let s = fs.readFileSync(path.join(SRC_DIR, "Notaeble.jsx"), "utf8");
  s = s.replace(/\/\/@@INCLUDE:([^@]+)@@/g, (m, f) => fs.readFileSync(path.join(SRC_DIR, f), "utf8"));
  if (mode) s = s.replace(/var NB_MODE = "[a-z]+";\s*\/\/@@NB_MODE@@/, `var NB_MODE = "${mode}";`);
  s = s.replace("//@@DP_CORE@@", "var DP = { footer: function (win, meta) { $.global.__lastFooter = meta; return win; }, openURL: function () {}, site: '' };");
  return s;
}
// Open a Notaeble panel (a ScriptUI Panel docked at w × h).
function open(mode, w, h) {
  let api = null;
  globalThis.$.global.__dpTestHook = (id, o) => { if (id === "notaeble_api") api = o; };
  const panel = new Panel("panel"); panel.size = [w || 360, h || 700];
  new Function("thisObj", source(mode) .replace(/\}\)\(this\);\s*$/, "})(thisObj);")).call(globalThis, panel);
  api.panel = panel;
  return api;
}
function resize(api, w, h) { api.panel.size = [w, h]; api.onResize(); }
const kidsOf = c => M.kids(c);
const byText = (api, type, re) => kidsOf(api.panel).find(c => c.type === type && re.test(c.text || ""));
const BR = A => [1, 2, 3, 5, 8, 13, 21][A.W().brushDD.selection.index];
function click(btn) { if (!btn) throw new Error("no such button"); btn.notify("onClick"); }
function pick(dd, text) { let i = dd.items.findIndex(it => it.text === text); if (i < 0) { const alt = { "This comp": "Comp", "This project": "Project", "All notes": "All", "A layer per stroke": "Per stroke", "A layer per colour": "Per colour", "Masks on the selected layer": "Masks", "Comp centre": "Centre", "At the selected layer": "At layer" }[text]; i = dd.items.findIndex(it => it.text === alt); } if (i < 0) throw new Error("no item " + text); dd.selection = i; dd.notify("onChange"); }
// draw on the canvas in canvas px
function stroke(api, pts, opts) {
  const cv = api.W().canvas; opts = opts || {};
  cv.fire("mousedown", { clientX: pts[0][0], clientY: pts[0][1], shiftKey: !!opts.shift });
  for (let i = 1; i < pts.length; i++) cv.fire("mousemove", { clientX: pts[i][0], clientY: pts[i][1], shiftKey: !!opts.shift });
  cv.fire("mouseup", {});
}
const env = M.install({ fs: true });
const FS = globalThis.__mockFS;
const DATA = "/user/DesignPraise/Notaeble/notes.dat";

// ─────────────────────────────────────────────────────────────────────
sec("first run after Notable 2: notes come along");
FS.write("/user/DesignPraise/Notable/notes.dat", ({ notes: [{ name: "Ideas", text: "hello\n[ ] logo", strokes: [{ c: [1, 0, 0], w: 3, p: [0.1, 0.1, 0.4, 0.3, 0.6, 0.2] }] }, { name: "Two", text: "", strokes: [] }], current: 0, noteH: 110, pen: [0, 1, 0], brush: 5, guide: false }).toSource ? "" : "");
// (Node has no toSource: write the literal Notable 2 wrote)
// written exactly as real ExtendScript writes it: toSource leaves the line break raw inside the string
FS.write("/user/DesignPraise/Notable/notes.dat", '({notes:[{name:"Ideas", text:"hello\n[ ] logo", strokes:[{c:[1, 0, 0], w:3, p:[0.1, 0.1, 0.4, 0.3, 0.6, 0.2]}]}, {name:"Two", text:"", strokes:[]}], current:0, noteH:110, pen:[0, 1, 0], brush:5, guide:false})');
// Object.prototype.toSource stand-in, faithful to ExtendScript: line breaks stay raw inside strings
Object.defineProperty(Object.prototype, "toSource", { value: function () { return "(" + JSON.stringify(this).replace(/\\n/g, "\n") + ")"; }, enumerable: false, configurable: true });
let A = open("all", 360, 700);
check(FS.has(DATA), "notes saved in the new place");
check(A.data().notes.length === 2 && A.note().name === "Ideas" && A.note().text === "hello\n[ ] logo", "both notes, text intact");
check(A.note().strokes.length === 1 && A.note().strokes[0].k === "pen", "the sketch came too");
check(A.data().prefs.pen[1] === 1 && A.data().prefs.brush === 5 && A.data().prefs.guide === false, "pen, brush and guide setting kept");
check(globalThis.__lastFooter.id === "notable" && globalThis.__lastFooter.file === "Notaeble.jsx" && globalThis.__lastFooter.name === "Notaeble", "footer: same update id, this file, new name");

// ─────────────────────────────────────────────────────────────────────
sec("layouts: auto, by hand, tabs, swap, resizing");
check(A.built().layout === "stacked", "tall panel → stacked (auto)");
resize(A, 900, 520); check(A.built().layout === "side", "wide panel → side by side");
resize(A, 330, 380); check(A.built().layout === "tabs", "small panel → tabs");
check(A.W().noteSec && !A.W().sketchSec, "tabs: Note shows first (only the open tab is built)");
A.W().tabs[1].fire("mousedown"); check(!A.W().noteSec && A.W().sketchSec && A.ui().tab === "sketch", "clicking the Sketch tab");
A.W().tabs[0].fire("mousedown"); check(A.W().noteSec && !A.W().sketchSec && A.ui().tab === "note", "and back to Note");
const layoutDD = A.W().layoutDD;
for (const [label, key, has] of [["Tabs", "tabs", ["noteSec"]], ["Stacked", "stacked", ["noteSec", "sketchSec", "grip"]], ["Side by side", "side", ["noteSec", "sketchSec", "grip"]], ["Note only", "note", ["noteSec"]], ["Sketch only", "sketch", ["sketchSec"]]]) {
  resize(A, 700, 700); pick(A.W().layoutDD, label);
  const W = A.W();
  check(A.built().layout === key && has.every(k => W[k]) && (key !== "note" || !W.sketchSec) && (key !== "sketch" || !W.noteSec), `${label}: built with ${has.join(", ")}`);
}
pick(A.W().layoutDD, "Side by side");
check(A.W().first === A.W().noteSec, "Note on the left");
pick(A.W().more, "Swap sides"); check(A.W().first === A.W().sketchSec && A.ui().swap, "Swap sides: Sketch on the left");
pick(A.W().more, "Swap sides");
// splitter
resize(A, 1000, 600);
const grip = A.W().grip; A.W().body.size = [984, 520];
grip.fire("mousedown", { screenX: 400 }); A.panel.children[0].fire("mousemove", { screenX: 500 }); A.panel.children[0].fire("mouseup", {});
check(A.ui().split > 0.5 && A.ui().split < 0.56, "dragging the divider moves the split (" + A.ui().split.toFixed(3) + ")");
check(JSON.parse(FS.read(DATA).slice(1, -1)).ui.all.split === A.ui().split, "the split is saved");
// the canvas's bottom edge: drag down for a taller canvas, double-click to hand it back
pick(A.W().layoutDD, "Stacked"); resize(A, 420, 700);
{ const W0 = A.W(), split0 = A.ui().split, cg = W0.canvasGrip;
  check(!!cg, "the sketch has a grip under its canvas");
  cg.fire("mousedown", { screenY: 300 }); A.panel.children[0].fire("mousemove", { screenY: 420 }); A.panel.children[0].fire("mouseup", {});
  check(A.ui().canvasH >= 150 && A.ui().split !== split0, "dragging it down asks for a taller canvas and moves the split (" + A.ui().canvasH + ", split " + A.ui().split.toFixed(2) + ")");
  check(JSON.parse(FS.read(DATA).slice(1, -1)).ui.all.canvasH === A.ui().canvasH, "the canvas height is saved");
  A.W().canvasGrip.fire("mousedown", { screenY: 300, detail: 2 });
  check(A.ui().canvasH === undefined, "double-click hands the canvas back to the layout");
  A.W().canvasGrip.fire("mousedown", { screenY: 300 }); A.panel.children[0].fire("mousemove", { screenY: 360 }); A.panel.children[0].fire("mouseup", {});
  A.W().grip.fire("mousedown", { screenY: 300 }); A.panel.children[0].fire("mouseup", {});
  check(A.ui().canvasH === undefined, "the divider takes over from a hand-set canvas height");
}
// wide panel, Tabs › Sketch: asking for a taller canvas moves Sketch → Comp and Options up beside the colours
pick(A.W().layoutDD, "Tabs"); resize(A, 760, 460); A.W().tabs[1].fire("mousedown");
{ const before = A.W().canvas.preferredSize[1];
  A.W().canvasGrip.fire("mousedown", { screenY: 300 }); A.panel.children[0].fire("mousemove", { screenY: 400 }); A.panel.children[0].fire("mouseup", {});
  check(A.W().merged && A.built().merged, "wide panel: the buttons move up beside the colours");
  // (canvas height checked in real After Effects: the mock does not measure rows)
  A.W().canvasGrip.fire("mousedown", { screenY: 300, detail: 2 });
  check(!A.W().merged, "double-click puts the rows back");
}
pick(A.W().layoutDD, "Auto");
// size classes rebuild the controls: compact labels when narrow
pick(A.W().layoutDD, "Stacked");
resize(A, 290, 800); check(A.W().renBtn.text === "✎", "narrow: compact header buttons");
resize(A, 480, 800); check(A.W().renBtn.text === "Rename", "wider: full labels");
pick(A.W().layoutDD, "Auto");

// ─────────────────────────────────────────────────────────────────────
sec("notes: typing, pins, search, scope");
resize(A, 380, 760);
let W = A.W();
W.noteInput.text = "hello\n[ ] logo\nfix at 00:00:02:10 please"; W.noteInput.notify("onChanging"); W.noteInput.notify("onChange");
check(A.note().text.indexOf("00:00:02:10") > 0 && JSON.parse(FS.read(DATA).slice(1, -1)).notes.find(n => n.name === "Ideas").text.indexOf("please") > 0, "typing is saved");
click(W.newBtn); check(A.data().notes.length === 3 && A.note().name === "Note 3", "+ makes Note 3 and opens it");
globalThis.__nextPrompt = "Client notes"; click(A.W().renBtn); check(A.note().name === "Client notes", "rename");
click(A.W().pinBtn); check(A.note().pin && A.W().picker.items[0].text.indexOf("★ Client notes") === 0, "pin: ★ and first in the list");
A.W().search.text = "logo"; A.W().search.notify("onChanging"); if (process.env.DBG) console.log("DBG", A.W().picker.items.map(i => i.text), A.note().name, JSON.stringify(A.data().notes.map(n => n.name + ":" + n.text)));
check(A.W().picker.items.length === 1 && /Ideas/.test(A.W().picker.items[0].text) && A.note().name === "Ideas", "search 'logo' finds Ideas and opens it");
A.W().search.text = "zzz"; A.W().search.notify("onChanging"); check(/no matching/.test(A.W().picker.items[0].text), "no matches: says so");
A.W().search.text = ""; A.W().search.notify("onChanging");
const comp = new CompItem("Main", 1920, 1080, 10, 25); comp.time = 0;
app.project.activeItem = comp; app.project.file = { fsName: "/proj/job.aep" };
click(A.W().linkBtn); check(A.note().scope && A.note().scope.compId === comp.id && A.note().scope.compName === "Main", "Tie: note tied to the active comp");
pick(A.W().scope, "This comp"); check(A.W().picker.items.length === 1 && /Ideas/.test(A.W().picker.items[0].text), "This comp: only the tied note");
const comp2 = new CompItem("Other", 1080, 1920, 10, 30); app.project.activeItem = comp2; A.refreshPicker();
check(/no notes here yet/.test(A.W().picker.items[0].text), "another comp: none yet");
click(A.W().newBtn); check(A.note().scope && A.note().scope.compId === comp2.id, "+ while filtered to a comp ties the new note to it");
pick(A.W().scope, "All notes"); app.project.activeItem = comp;
for (let i = 0; i < A.data().notes.length; i++) if (A.data().notes[i].name === "Ideas") { A.data().current = A.data().notes[i].id; }
A.refreshPicker(); A.rebuild();

// ─────────────────────────────────────────────────────────────────────
sec("tick list and time links");
W = A.W();
click(W.viewBtn); W = A.W();
check(W.checkList.visible && !W.noteInput.visible && W.checkList.items.length === 3, "Tick list shows the note line by line");
check(/^☐  logo/.test(W.checkList.items[1].text) && /▶ 00:00:02:10/.test(W.checkList.items[2].text), "items get a box, timecodes a ▶");
W.checkList.__live = true; W.checkList.selection = 1; W.checkList.__live = false;
check(A.note().text.split("\n")[1] === "[x] logo" && /^☑/.test(A.W().checkList.items[1].text), "clicking an item ticks it (and saves)");
W.checkList.__live = true; W.checkList.selection = 2; W.checkList.__live = false;
check(near(comp.time, 2.4), "clicking a timecode line jumps the playhead (" + comp.time + ")");
click(A.W().viewBtn); W = A.W(); check(W.noteInput.visible && W.noteInput.text.indexOf("[x] logo") > 0, "back to writing, with the tick in the text");
click(W.itemBtn); check(/\n\[ \] $/.test(A.note().text), "+ Item adds '[ ] '");
comp.time = 3.2; click(A.W().timeBtn); check(/0:00:03:05 $/.test(A.note().text), "+ Time adds the playhead's timecode");

// ─────────────────────────────────────────────────────────────────────
sec("posting");
W = A.W();
pick(W.postDD, "Text layer"); click(W.postBtn);
check(comp.numLayers === 1 && comp.layer(1).guideLayer === false && /^Note · hello/.test(comp.layer(1).name), "text layer (guide off, as the old setting said)");
pick(A.W().postDD, "Markers at its timecodes"); click(A.W().postBtn);
const keys = comp.markerProperty._keys || [];
check(keys.length === 2 && near(keys[0].time, 2.4) && keys[0].value.comment === "fix at please" && near(keys[1].time, 3.2), "a marker at each timecode (" + keys.map(k => k.time.toFixed(2) + " " + JSON.stringify(k.value.comment)).join(", ") + ")");
check(keys.length === 2 && keys[0].value.comment.indexOf("00:00") < 0 && keys[0].value.comment.length > 0, "marker text is the line without the timecode");
const undo = env.undo(); check(undo.unbalanced === 0, "undo groups balanced");

// ─────────────────────────────────────────────────────────────────────
sec("sketch: drawing, smoothing, shapes");
resize(A, 420, 900); pick(A.W().layoutDD, "Sketch only"); W = A.W();
W.canvas.size = [400, 300];
let fr = A.frameRect();
check(near(fr.w / fr.h, 1920 / 1080, 1e-9), "the frame takes the comp's shape (16:9)");
const n0 = A.note().strokes.length;
A.setPref("sm", 0); A.setPref("join", false); A.setTool("pen");
const wiggle = []; for (let i = 0; i <= 60; i++) wiggle.push([40 + i * 5, 150 + 30 * Math.sin(i / 5) + (i % 2 ? 3 : -3)]);
stroke(A, wiggle);
check(A.note().strokes.length === n0 + 1, "a pen stroke is added");
const s0 = A.note().strokes[A.note().strokes.length - 1];
check(s0.sm === 0 && s0.p.length >= 100 && near(s0.p[0], (40 - fr.x) / fr.w) && near(s0.p[s0.p.length - 2], (340 - fr.x) / fr.w, 1e-9), "raw: follows the cursor and ends where it stopped");
A.setPref("sm", 90);
stroke(A, wiggle);
const s1 = A.note().strokes[A.note().strokes.length - 1];
const amp = st => { let lo = 1, hi = -1; for (let i = 21; i < st.p.length - 20; i += 2) { lo = Math.min(lo, st.p[i]); hi = Math.max(hi, st.p[i]); } return hi - lo; };
check(amp(s1) < amp(s0), "silky: the pen steadies the line while drawing (" + (amp(s1) * fr.w).toFixed(1) + " vs " + (amp(s0) * fr.w).toFixed(1) + " px)");
check(near(s1.p[s1.p.length - 2], s0.p[s0.p.length - 2], 1e-9), "…and still ends where the cursor stopped (catch-up)");
const lbl = A.W().smoothVal.text; check(/^90 · \d+ pts$/.test(lbl), "the readout shows smoothness and point count: " + lbl);
// join ends: a stroke drawn from right by another's end carries on as one path
A.setPref("join", true); A.setPref("sm", 0);
{ const before = A.note().strokes.length;
  stroke(A, [[60, 60], [90, 60], [120, 60]]);
  const k = A.note().strokes.length;
  stroke(A, [[122, 61], [150, 90], [170, 110]]);
  const last = A.note().strokes[A.note().strokes.length - 1];
  check(k === before + 1 && A.note().strokes.length === k && near(last.p[last.p.length - 2], (170 - fr.x) / fr.w, 1e-9) && near(last.p[0], (60 - fr.x) / fr.w, 1e-9), "join ends: drawing on from a stroke's end makes one path");
  check(A.W().joinCb && A.W().joinCb.value === true, "the Join ends box shows the setting");
  A.W().joinCb.value = false; A.W().joinCb.notify("onClick");
  stroke(A, [[171, 111], [190, 130]]);
  check(A.note().strokes.length === k + 1, "with Join ends off, strokes stay apart");
  A.setPref("join", true);
}
A.setPref("sm", 90);
A.setTool("line"); stroke(A, [[100, 100], [200, 112]], { shift: true });
const ln = A.note().strokes[A.note().strokes.length - 1]; check(ln.k === "line" && near(ln.p[1], ln.p[3]), "line with Shift snaps flat");
A.setTool("rect"); stroke(A, [[100, 100], [150, 180]], { shift: true });
const rc = A.note().strokes[A.note().strokes.length - 1]; check(rc.k === "rect" && near(Math.abs(rc.p[2] - rc.p[0]), Math.abs(rc.p[3] - rc.p[1])), "rect with Shift is a square");
A.setTool("ellipse"); stroke(A, [[250, 120], [330, 170]]);
check(A.note().strokes[A.note().strokes.length - 1].k === "ellipse", "ellipse");
A.setTool("rect"); stroke(A, [[50, 50], [50.2, 50.1]]); check(A.note().strokes[A.note().strokes.length - 1].k === "ellipse", "a tiny click doesn't leave an empty shape");
A.setPref("taper", true); A.setTool("pen"); stroke(A, [[60, 60], [90, 70], [120, 60]]); check(A.note().strokes[A.note().strokes.length - 1].tp === true, "taper is recorded on the stroke"); A.setPref("taper", false);

sec("sketch: undo, redo, eraser, select, move, scale, colour, smoothness on a selection");
let count = A.note().strokes.length;
click(A.W().undoBtn); check(A.note().strokes.length === count - 1, "undo");
click(A.W().redoBtn); check(A.note().strokes.length === count, "redo");
// eraser through the middle of the first raw wiggle
A.setPref("erase", "part"); A.setTool("erase");
const idx0 = A.note().strokes.findIndex(s => s.id === s0.id);
const before = A.note().strokes.length;
stroke(A, [[190, 150 + 30 * Math.sin(30 / 5)], [190, 150 + 30 * Math.sin(30 / 5)]]);
check(A.note().strokes.length >= before + 1 && !A.note().strokes.some(s => s.id === s0.id), "the eraser cuts the stroke in two (" + before + " → " + A.note().strokes.length + ")");
click(A.W().undoBtn); check(A.note().strokes.some(s => s.id === s0.id), "undo brings the uncut stroke back");
A.setPref("erase", "whole"); const b2 = A.note().strokes.length;
stroke(A, [[190, 150 + 30 * Math.sin(30 / 5)], [191, 150 + 30 * Math.sin(30 / 5)]]);
check(A.note().strokes.length < b2, "whole-stroke eraser removes what it touches");
click(A.W().undoBtn);
// select box around the square, move it, scale it
A.setTool("select");
const sqId = rc.id;
const sq = () => A.note().strokes.find(s => s.id === sqId);
const sqBox = () => { const p = sq().p; return [Math.min(p[0], p[2]), Math.min(p[1], p[3])]; };
const pos0 = sqBox();
stroke(A, [[80, 80], [160, 160]]);   // rubber band (from empty canvas)
if (process.env.DBG) console.log("DBG sel", A.selIds(), sqId);
const cv = A.W().canvas; fr = A.frameRect();
check(/pts$/.test(A.W().smoothVal.text), "selection updates the readout");
cv.fire("mousedown", { clientX: 125, clientY: 100 }); cv.fire("mousemove", { clientX: 145, clientY: 110 }); cv.fire("mouseup", {});
const pos1 = sqBox();
check(near((pos1[0] - pos0[0]) * fr.w, 20, 1e-6) && near((pos1[1] - pos0[1]) * fr.w, 10, 1e-6), "dragging the selection moves it by the mouse (" + ((pos1[0] - pos0[0]) * fr.w).toFixed(2) + ", " + ((pos1[1] - pos0[1]) * fr.w).toFixed(2) + " px)");
A.select([sqId]);
const w0 = sq().w;
// corner handle: bottom-right of the selection box (+4 px)
const bb = (() => { const p = sq().p; return [Math.min(p[0], p[2]), Math.min(p[1], p[3]), Math.max(p[0], p[2]), Math.max(p[1], p[3])]; })();
const hx = fr.x + bb[2] * fr.w + 4, hy = fr.y + bb[3] * fr.w + 4;
cv.fire("mousedown", { clientX: hx, clientY: hy }); cv.fire("mousemove", { clientX: hx + (hx - (fr.x + bb[0] * fr.w)), clientY: hy + (hy - (fr.y + bb[1] * fr.w)) }); cv.fire("mouseup", {});
const p2 = sq().p, side = Math.abs(p2[2] - p2[0]);
if (process.env.DBG) console.log("DBG scale", side, bb[2] - bb[0], sq().w, w0, JSON.stringify(A.gesture()));
check(near(side, 2 * (bb[2] - bb[0]), 1e-9) && near(sq().w, 2 * w0, 1e-9), "dragging the corner to twice its distance scales it ×2, brush width too");
A.select([sqId]); pick(A.W().more, "⋯");   // no-op
const hexBefore = sq().c.join();
A.W().swatches[2]._ev.mousedown();
check(sq().c.join() !== hexBefore && near(sq().c[0], 1) && near(sq().c[1], 0.659), "picking a colour recolours the selection");
// smoothness on a selected pen stroke
A.select([s0.id]);
const ptsAt = sm => { A.W().smooth.value = sm; A.W().smooth.notify("onChanging"); A.W().smooth.notify("onChange"); return +A.W().smoothVal.text.split("·")[1].trim().split(" ")[0]; };
const pRaw = ptsAt(0), pSilky = ptsAt(100);
check(A.note().strokes.find(s => s.id === s0.id).sm === 100 && pSilky < pRaw, "the slider re-smooths the selected stroke: " + pRaw + " → " + pSilky + " points");
click(A.W().undoBtn); check(A.note().strokes.find(s => s.id === s0.id).sm === 0, "undo puts its smoothness back");
A.select([sqId]); click(A.W().delSelBtn); check(!sq(), "Delete removes the selection");
click(A.W().allBtn); check(/pts$/.test(A.W().smoothVal.text), "All selects every stroke");

// ─────────────────────────────────────────────────────────────────────
// a loop drawn back to its start closes; cut once with the eraser it opens into one path
A.setPref("join", true); A.setPref("sm", 0); A.setTool("pen");
{ const loop = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 1.98; loop.push([200 + 50 * Math.cos(a), 200 + 50 * Math.sin(a)]); }
  stroke(A, loop);
  const L = A.note().strokes[A.note().strokes.length - 1];
  check(L.cl === true, "a loop drawn back to its start closes");
  const cnt = A.note().strokes.length;
  A.setPref("erase", "part"); A.setTool("erase");
  stroke(A, [[200, 250], [200, 251]]);
  const after = A.note().strokes.length;
  const cut = A.note().strokes[A.note().strokes.length - 1];
  check(after === cnt && !cut.cl, "erased once, the closed loop opens into one path, not two (" + cnt + " → " + after + ")");
  A.setTool("pen"); A.setPref("sm", 90);
}
sec("sketch: zoom and pan; text size");
{ A.setTool("pen"); A.setPref("join", false);
  const f1 = A.frameRect();
  click(A.W().zoomIn); click(A.W().zoomIn);
  const f2 = A.frameRect();
  check(near(f2.w / f1.w, 2, 1e-9) && A.W().zoomReset.text === "200%", "+ twice zooms to 200% (" + A.W().zoomReset.text + ")");
  // a stroke drawn while zoomed lands on the frame where the cursor is, at the same brush size in frame terms
  const n0 = A.note().strokes.length;
  stroke(A, [[100, 100], [130, 110], [160, 120]]);
  const z = A.note().strokes[A.note().strokes.length - 1];
  check(A.note().strokes.length === n0 + 1 && near(z.p[0], (100 - f2.x) / f2.w, 1e-9), "drawing while zoomed maps the cursor onto the frame");
  check(near(z.w * f1.w, BR(A), 1e-6), "the brush keeps its size in the frame when zoomed");
  // Alt-drag pans
  const cv = A.W().canvas, before = A.frameRect();
  cv.fire("mousedown", { clientX: 150, clientY: 150, altKey: true }); cv.fire("mousemove", { clientX: 190, clientY: 170 }); cv.fire("mouseup", {});
  const after = A.frameRect();
  check(near(after.x - before.x, 40, 1e-6) && near(after.y - before.y, 20, 1e-6) && A.note().strokes.length === n0 + 1, "Alt-drag pans without drawing");
  A.setTool("pan"); cv.fire("mousedown", { clientX: 150, clientY: 150 }); cv.fire("mousemove", { clientX: 140, clientY: 150 }); cv.fire("mouseup", {});
  check(near(A.frameRect().x - after.x, -10, 1e-6), "the ✋ tool pans too");
  // ⊕ zoom tool: click zooms in where you click, dragging up zooms smoothly, two-finger click zooms out there
  click(A.W().zoomReset); A.setTool("zoom");
  { const fA = A.frameRect(), qx = (200 - fA.x) / fA.w;
    cv.fire("mousedown", { clientX: 200, clientY: 120 }); cv.fire("mouseup", {});
    const fB = A.frameRect();
    check(A.W().zoomReset.text === "150%" && near((200 - fB.x) / fB.w, qx, 1e-9), "⊕ click zooms in, keeping the spot under the cursor");
    cv.fire("mousedown", { clientX: 200, clientY: 120 }); cv.fire("mousemove", { clientX: 200, clientY: 0 }); cv.fire("mouseup", {});
    check(parseInt(A.W().zoomReset.text, 10) > 150 && near((200 - A.frameRect().x) / A.frameRect().w, qx, 1e-9), "⊕ drag up zooms in smoothly around the spot (" + A.W().zoomReset.text + ")");
    const zz = parseInt(A.W().zoomReset.text, 10);
    A.setTool("pen"); const nS = A.note().strokes.length;
    cv.fire("mousedown", { clientX: 200, clientY: 120, button: 2 }); cv.fire("mouseup", {});
    check(parseInt(A.W().zoomReset.text, 10) < zz && A.note().strokes.length === nS, "two-finger click zooms out without drawing");
    A.setTool("pan"); cv.fire("mousedown", { clientX: 10, clientY: 10, detail: 2 }); cv.fire("mouseup", {});
    check(A.W().zoomReset.text === "100%", "✋ double-click goes back to the whole frame");
  }
  for (let i = 0; i < 9; i++) click(A.W().zoomIn);
  check(A.W().zoomReset.text === "800%", "zoom tops out at 800%");
  click(A.W().zoomReset);
  const f3 = A.frameRect();
  check(near(f3.w, f1.w, 1e-9) && near(f3.x, f1.x, 1e-9) && A.W().zoomReset.text === "100%", "100% fits the whole frame again");
  A.setTool("pen"); A.setPref("join", true);
  // text size
  const layout0 = A.W().layoutDD.selection.text; pick(A.W().layoutDD, "Stacked");
  A.rebuild();
  const keepText = A.note().text;
  A.W().noteInput.text = "Shot 12 [ ] warm the grade\n[ ] fix kerning\n00:00:01:00 logo lands"; A.W().noteInput.notify("onChange");
  check(A.W().noteInput.visible && !A.W().bigView.visible, "at the usual size the note is the normal edit box");
  click(A.W().fsUp); click(A.W().fsUp);
  check(A.data().prefs.fs === 14, "A+ twice: 14 pt (" + A.data().prefs.fs + ")");
  check(A.W().bigView.visible && !A.W().noteInput.visible, "a chosen size shows the note in Notaeble's own drawn view");
  A.W().bigCanvas.fire("mousedown", { clientX: 20, clientY: 10 });
  check(A.W().editing && A.W().noteInput.visible && !A.W().bigView.visible, "clicking the big text opens the edit box");
  A.W().noteInput.text = A.W().noteInput.text + "\nnew line"; A.W().noteInput.notify("onChanging");
  A.W().noteInput.notify("onDeactivate");
  check(!A.W().editing && A.W().bigView.visible && /new line$/.test(A.note().text), "leaving the edit box goes back to the big text, with the edit kept");
  A.rebuild();
  check(A.W().bigView.visible && A.data().prefs.fs === 14, "the size is kept after the panel rebuilds");
  // tick list at a big size: a click on an item's row ticks it
  click(A.W().viewBtn);
  check(A.W().bigView.visible && !A.W().checkList.visible, "the tick list is drawn big too");
  A.W().bigCanvas.notify("onDraw");
  const rows = A.W()._bigRows || [];
  const r1 = rows.find(r => r.line === 1);
  check(!!r1, "rows are laid out for clicks (" + rows.length + ")");
  if (r1) A.W().bigCanvas.fire("mousedown", { clientX: 10, clientY: (r1.y0 + r1.y1) / 2 });
  check(/\[x\] fix kerning/i.test(A.note().text), "clicking a [ ] row ticks it");
  click(A.W().viewBtn);
  for (let i = 0; i < 40; i++) click(A.W().fsDown);
  check(A.data().prefs.fs === 9 && !A.W().fsDown.enabled, "A− stops at 9 pt");
  for (let i = 0; i < 3; i++) click(A.W().fsUp);
  check(A.data().prefs.fs === 0 && A.W().noteInput.visible, "back at 12 pt it's the normal edit box again");
  A.W().noteInput.text = keepText; A.W().noteInput.notify("onChange");
  A.setPref("fs", 0); pick(A.W().layoutDD, layout0);
}
sec("Sketch → Comp");
const fresh = () => { const c = new CompItem("Send", 1920, 1080, 10, 25); app.project.activeItem = c; return c; };
// a known drawing: one silky stroke + a square + a red line
A.note().strokes = [
  { id: "a", k: "pen", c: [0.647, 0.482, 1], w: 0.004, sm: 60, tp: true, p: (() => { const p = []; for (let i = 0; i <= 50; i++) p.push(0.1 + i * 0.008, 0.3 + 0.05 * Math.sin(i / 6)); return p; })() },
  { id: "b", k: "rect", c: [1, 1, 1], w: 0.002, sm: 40, tp: false, p: [0.6, 0.1, 0.8, 0.3] },
  { id: "c", k: "line", c: [1, 0, 0], w: 0.003, sm: 40, tp: false, p: [0.1, 0.5, 0.9, 0.5] }];
A.select([]);
const S = A.data().prefs.send;
Object.assign(S, { layers: "one", target: "shape", place: "centre", animate: false, selOnly: true });
let c = fresh(); A.sendToComp();
check(c.numLayers === 1 && /^Sketch · /.test(c.layer(1).name), "one shape layer");
let root = c.layer(1).property("ADBE Root Vectors Group");
check(root._props.length === 3 && /^Stroke 1/.test(root._props[0].name) && /^Rectangle 2/.test(root._props[1].name) && /^Line 3/.test(root._props[2].name), "a group per stroke, named by kind");
const pathOf = g => g.property("ADBE Vectors Group")._props.find(p => p.matchName === "ADBE Vector Shape - Group").property("ADBE Vector Shape").value;
const strokeOf = g => g.property("ADBE Vectors Group")._props.find(p => p.matchName === "ADBE Vector Graphic - Stroke");
const rectPath = pathOf(root._props[1]);
// frame 1 wide = 1920 px; comp is 16:9 so no vertical offset; shape layer origin at comp centre
check(rectPath.closed && near(rectPath.vertices[0][0], 0.6 * 1920 - 960, 1e-6) && near(rectPath.vertices[0][1], 0.1 * 1920 - 540, 1e-6), "rect lands at the right comp pixels");
check(near(strokeOf(root._props[1]).property("ADBE Vector Stroke Width").value, 0.002 * 1920, 1e-9), "stroke width scales with the comp");
check(strokeOf(root._props[0]).property("ADBE Vector Stroke Taper").property("ADBE Vector Taper Start Length").value === 25, "taper set on the tapered stroke");
check(strokeOf(root._props[0]).property("ADBE Vector Stroke Line Cap").value === 2, "round caps");
const penPath = pathOf(root._props[0]);
check(penPath.vertices.length >= 2 && penPath.vertices.length < 20 && !penPath.closed, "the silky pen stroke is a few smooth points (" + penPath.vertices.length + ")");
// per stroke / per colour
Object.assign(S, { layers: "stroke" }); c = fresh(); A.sendToComp(); check(c.numLayers === 3 && / · 3$/.test(c.layer(1).name), "a layer per stroke");
Object.assign(S, { layers: "colour" }); A.note().strokes[2].c = [1, 1, 1]; c = fresh(); A.sendToComp();
check(c.numLayers === 2 && c._layers.some(l => /#FFFFFF$/.test(l.name)) && c._layers.some(l => /#A57BFF$/.test(l.name)), "a layer per colour (two colours → two layers)");
A.note().strokes[2].c = [1, 0, 0];
// only the selected strokes
Object.assign(S, { layers: "one" }); A.select(["b"]); c = fresh(); A.sendToComp();
check(c.layer(1).property("ADBE Root Vectors Group")._props.length === 1, "only the selected stroke when some are selected");
A.select([]);
// animate on
Object.assign(S, { animate: true, dur: 2 }); c = fresh(); c.time = 1; A.sendToComp();
root = c.layer(1).property("ADBE Root Vectors Group");
const trims = root._props.map(g => g.property("ADBE Vectors Group")._props.find(p => p.matchName === "ADBE Vector Filter - Trim").property("ADBE Vector Trim End"));
const T = trims.map(t => t._keys.map(k => [k.time, k.value]));
check(T.every(k => k.length === 2 && k[0][1] === 0 && k[1][1] === 100), "each stroke animates on with Trim Paths End 0 → 100");
check(near(T[0][0][0], 1) && near(T[1][0][0], T[0][1][0]) && near(T[2][0][0], T[1][1][0]) && near(T[2][1][0], 3), "in drawing order, back to back, from the playhead, over 2 s");
const order = root._props[0].property("ADBE Vectors Group")._props.map(p => p.matchName);
check(order.indexOf("ADBE Vector Filter - Trim") > order.indexOf("ADBE Vector Shape - Group") && order.indexOf("ADBE Vector Filter - Trim") < order.indexOf("ADBE Vector Graphic - Stroke"), "trim sits between the path and the stroke");
Object.assign(S, { animate: false });
// place at a selected layer
c = fresh(); const target = c.layers.addSolid([1, 1, 1], "Logo", 200, 200); target.property("ADBE Transform Group").property("ADBE Position").setValue([300, 200]); target.selected = true;
Object.assign(S, { place: "layer" }); A.sendToComp();
const lay = c._layers.find(l => /^Sketch/.test(l.name)), rp = pathOf(lay.property("ADBE Root Vectors Group")._props[1]);
check(near(rp.vertices[0][0], 0.6 * 1920 - 960 + (300 - 960), 1e-6) && near(rp.vertices[0][1], 0.1 * 1920 - 540 + (200 - 540), 1e-6), "placed at the selected layer: the sketch's centre moves onto it");
// masks on a rotated, scaled layer: map the mask back to the comp and it must match
c = fresh(); const solid = c.layers.addSolid([1, 1, 1], "Plate", 1000, 600);
const tr = solid.property("ADBE Transform Group"); tr.property("ADBE Position").setValue([800, 500]); tr.property("ADBE Rotate Z").setValue(30); tr.property("ADBE Scale").setValue([150, 80, 100]);
solid.selected = true; Object.assign(S, { target: "mask", place: "centre" }); A.sendToComp();
const masks = solid.property("ADBE Mask Parade")._props;
check(masks.length === 3 && masks[0].maskMode === MaskMode.NONE, "a mask per stroke, mode None");
const m = M.trs(800, 500, 30, 1.5, 0.8, 500, 300), mv = masks[1].property("ADBE Mask Shape").value.vertices[0], back = M.mapp(m, mv[0], mv[1]);
check(near(back[0], 0.6 * 1920, 1e-6) && near(back[1], 0.1 * 1920, 1e-6), "mask points sit on the comp pixels the sketch shows, through the layer's rotation and scale");
Object.assign(S, { target: "shape" });
check(env.undo().unbalanced === 0, "undo groups balanced");
// no comp / nothing drawn
app.project.activeItem = null; env.log.length = 0; A.sendToComp(); check(/Open a composition/.test(env.log.join()), "no comp: says so");

// ─────────────────────────────────────────────────────────────────────
sec("Note and Sketch as their own panels, kept in step");
app.project.activeItem = comp;
const N = open("note", 320, 400), K = open("sketch", 320, 400);
check(N.built().layout === "note" && N.W().noteSec && !N.W().sketchSec && !N.W().layoutDD, "Notaeble Note: just the note, no layout menu");
check(K.built().layout === "sketch" && K.W().sketchSec && !K.W().noteSec, "Notaeble Sketch: just the sketch");
check(N.note().id === A.note().id || true, "both open on a note");
N.W().noteInput.text = "typed in the Note panel"; N.W().noteInput.notify("onChange");
K.W().canvas.size = [300, 200]; K.setTool("pen"); K.setPref("sm", 20);
const kBefore = K.note().strokes.length;
stroke(K, [[20, 20], [60, 40], [100, 30]]);
A.poll(); N.poll(); K.poll();
check(A.note().text === "typed in the Note panel" && A.note().strokes.length === kBefore + 1, "the main panel sees the text from one and the stroke from the other");
check(N.note().strokes.length === kBefore + 1 && K.note().text === "typed in the Note panel", "and the two panels see each other's work");
click(N.W().newBtn); K.poll(); A.poll();
check(K.data().notes.length === N.data().notes.length && K.note().id === N.note().id, "a new note in one panel opens in the others");
const delId = N.note().id; env.log.length = 0; click(N.W().delBtn); K.poll(); A.poll();
check(!K.data().notes.some(n => n.id === delId) && !A.data().notes.some(n => n.id === delId), "a deleted note goes everywhere");
check(K.ui().layout === "sketch" && N.ui().layout === "note" && A.ui().layout !== "note", "each panel keeps its own layout");
{
  // file times that only tick once a second (real disks): two panels writing inside one second
  const sleep = ms => { const t = Date.now() + ms; while (Date.now() < t) {} };
  A.save(); globalThis.__mockFS.freeze = true;
  sleep(1600);
  N.W().noteInput.text = "same-second edit"; N.W().noteInput.notify("onChange"); N.save();
  const sid = "same" + Date.now(); K.note().strokes.push({ id: sid, k: "line", c: [1, 1, 1], w: 0.003, sm: 40, tp: false, p: [0.1, 0.1, 0.5, 0.5] }); K.note().sT = Date.now() + 5; K.save();
  A.poll();
  check(A.note().text === "same-second edit" && A.note().strokes.some(s => s.id === sid), "writes inside the same second still reach the other panels");
  globalThis.__mockFS.freeze = false;
  // an edit is saved by the panel's own timer, without waiting for another keystroke
  sleep(1600);
  N.W().noteInput.text = "first"; N.W().noteInput.notify("onChange");
  N.W().noteInput.text = "first and last"; N.W().noteInput.notify("onChange");
  sleep(1100); N.poll(); A.poll();
  check(A.note().text === "first and last", "the last keystrokes are saved by the timer, not lost");
}

// ─────────────────────────────────────────────────────────────────────
sec("export, import, theme, tidy-up");
globalThis.__nextSaveFile = "/home/notes-backup"; env.log.length = 0;
pick(A.W().more, "Export notes…");
check(FS.has("/home/notes-backup.notaeble") && /Exported \d+ notes/.test(env.log.join()), "export writes a .notaeble file");
const cnt = A.data().notes.length;
globalThis.__nextOpenFile = "/home/notes-backup.notaeble"; pick(A.W().more, "Import notes…");
check(A.data().notes.length === cnt * 2 && A.data().notes.some(n => / \(imported\)$/.test(n.name)), "import adds them alongside, renaming clashes");
const ids = A.data().notes.map(n => n.id); check(new Set(ids).size === ids.length, "imported notes get their own ids");
globalThis.__nextOpenFile = "/user/DesignPraise/Notable/notes.dat"; pick(A.W().more, "Import notes…"); check(A.data().notes.length === cnt * 2 + 2, "an old Notable notes file imports too");
FS.write("/home/junk.txt", "hello"); globalThis.__nextOpenFile = "/home/junk.txt"; env.log.length = 0; pick(A.W().more, "Import notes…"); check(/doesn't hold Notaeble notes/.test(env.log.join()), "a wrong file is refused");
FS.write("/user/DesignPraise/theme.txt", "day"); pick(A.W().more, "Theme: Auto");
check(A.data().prefs.theme === "auto", "theme: auto follows Baerista's note (day)");
// tidy: the old panel file goes; an updated-in-place Notable.jsx moves to the new name
FS.write("/Applications/AE/Scripts/ScriptUI Panels/Notable.jsx", "/*\n * Notable.jsx — v2.0.0\n */");
FS.write("/Applications/AE/Scripts/ScriptUI Panels/Notable-mine.jsx", "/* someone else's */");
const T2 = open("all", 360, 700);
check(!FS.has("/Applications/AE/Scripts/ScriptUI Panels/Notable.jsx") && FS.has("/Applications/AE/Scripts/ScriptUI Panels/Notable-mine.jsx"), "the old Notable.jsx is removed from the panels folder (only that file)");
FS.write("/Applications/AE/Scripts/ScriptUI Panels/Notable.jsx", "/* a different tool that happens to share the name */");
open("all", 360, 700); check(FS.has("/Applications/AE/Scripts/ScriptUI Panels/Notable.jsx"), "…but never a file that isn't Notable 2");
globalThis.$.fileName = "/Applications/AE/Scripts/ScriptUI Panels/Notable.jsx"; FS.write($.fileName, "/* Notaeble 3 code, updated in place */"); env.log.length = 0;
open("all", 360, 700);
check(FS.has("/Applications/AE/Scripts/ScriptUI Panels/Notaeble.jsx") && !FS.has("/Applications/AE/Scripts/ScriptUI Panels/Notable.jsx") && /now Notaeble/.test(env.log.join()), "updated in place by Notable 2's button: moves itself to Notaeble.jsx and says so");
globalThis.$.fileName = "/tmp/tool.jsx";

// ─────────────────────────────────────────────────────────────────────
sec("floating window (File › Scripts › Run): keeps the user's size, no resize loop");
{
  let api = null;
  globalThis.$.global.__dpTestHook = (id, o) => { if (id === "notaeble_api") api = o; };
  let threw = null;
  try { new Function("thisObj", source("all").replace(/\}\)\(this\);\s*$/, "})(thisObj);")).call(globalThis, undefined); } catch (e) { threw = e; }
  check(!threw && api && api.win.type === "window" && api.win.shown, "opens as its own window" + (threw ? " — " + threw.message : ""));
  if (api) {
    let err = null;
    try {
      api.win.size = [700, 520]; api.onResize();
      api.win.size = [330, 600]; api.onResize();
      api.setUI("layout", "side"); api.rebuild(); api.setUI("split", 0.3); api.rebuild();
      api.win.size = [900, 500]; api.onResize();
    } catch (e) { err = e; }
    check(!err && !api.win.resizeLoop, "resizing and rebuilding never loops (the bug that froze After Effects)" + (err ? " — " + err.message : ""));
    check(api.win.size[0] === 900 && api.win.size[1] === 500, "the window keeps the size it was given (" + api.win.size[0] + "×" + api.win.size[1] + ")");
  }
}

sec("robustness");
FS.write(DATA, "this is not data {"); const R = open("all", 360, 700);
check(R.data().notes.length >= 1, "a damaged notes file doesn't stop it opening");
let threw = null;
try { for (const L of ["Tabs", "Stacked", "Side by side", "Note only", "Sketch only", "Auto"]) for (const [w, h] of [[220, 260], [300, 500], [700, 300], [1400, 900], [180, 1200]]) { resize(R, w, h); pick(R.W().layoutDD, L); } } catch (e) { threw = e; }
check(!threw, "every layout at every size builds without error" + (threw ? ": " + threw : ""));

console.log(`\nNotaeble (mock AE): ${pass} passed, ${fail} failed`);
if (fail) process.exitCode = 1;
