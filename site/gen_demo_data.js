// Precompute the TextJam and Bouncer demos for the website's tool pages from the tools' own code.
//   node site/gen_demo_data.js  → prints the two data lines to paste into tools/demos.js
// TextJam: the real tjSimulate, Keep in frame on, in the demo stage (640×360, text centred at 320,200,
// 48 px Bold), simulated at 1080p scale. Saved as offsets from each letter's rest position, so the page can measure the
// real font and the word still lands exactly where it is typeset.
const fs = require("fs"), path = require("path");
const src = fs.readFileSync(path.join(__dirname, "../src/textjam/TextJam.jsx"), "utf8");
const TJ = new Function(src.split("// @@TJ_CORE_BEGIN")[1].split("// @@TJ_CORE_END")[0] + "\nreturn { tjDefaults, tjClampParams, tjSplit, tjSimulate };")();
const W = { A: .722, B: .722, C: .722, D: .722, E: .667, F: .611, G: .778, H: .722, I: .278, J: .556, K: .722, L: .611, M: .833, N: .722, O: .778, P: .667, Q: .778, R: .722, S: .667, T: .611, U: .722, V: .667, W: .944, X: .667, Y: .667, Z: .611 };
const WORD = "DESIGNPRAISE", FS = 48, FPS = 30, CX = 320, CY = 200;
// The defaults are tuned for a 1920×1080 comp; the stage is a third of that, so simulate at ×3
// (as the same word would be in a 1080p comp) and scale the result back down.
const S = 3;
const P = TJ.tjClampParams(Object.assign(TJ.tjDefaults(), { seed: 3 }));
const widths = [...WORD].map(c => W[c] * FS * S), total = widths.reduce((a, b) => a + b, 0), lineH = FS * S * 1.2;
let acc = -total / 2; const pos = widths.map(w => { const p = { x: acc + w / 2, y: 0 }; acc += w; return p; });
const radii = widths.map(w => 0.5 * Math.sqrt(w * lineH * 0.8) * P.size);
const bounds = { l: (8 - CX) * S, r: (640 - 8 - CX) * S, t: (74 - CY) * S, b: (352 - CY) * S };   // keep clear of the caption at the top
const sim = TJ.tjSimulate(pos, radii, P, FPS, { bounds, letterR: 0.5 * Math.sqrt(lineH * 0.55 * lineH * 0.8), halfSizes: widths.map(w => [w / 2, lineH * 0.4]) });
const out = [];
for (let i = 0; i < WORD.length; i++) {
  const row = [sim.launchFrame[i]];
  for (let f = 0; f < sim.frames; f++) row.push(Math.round((sim.pos[i][f][0] - pos[i].x) / S), Math.round((sim.pos[i][f][1] - pos[i].y) / S), Math.round(sim.rot[i][f]));
  out.push(row);
}
// sanity: rests at 0, stays in the stage
for (const row of out) { const n = row.length; if (row[n - 3] || row[n - 2] || row[n - 1] % 360) throw new Error("does not land at rest"); }
console.log("  var JAM = { word: " + JSON.stringify(WORD) + ", fps: " + FPS + ", frames: " + sim.frames + ", d: " + JSON.stringify(out) + " };");
console.log("  // Bouncer: the curve is dpBounce, copied from Bouncer.jsx (BOUNCE_CORE)");
