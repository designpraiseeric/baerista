// Flags a name declared with var more than once in the same function, which ExtendScript (ES3)
// silently treats as one variable: that's how the frame bounds got overwritten once.
const fs = require("fs"), path = require("path"), acorn = require("acorn"), walk = require("acorn-walk");
let bad = 0;
const allowed = { i: 1, j: 1, k: 1, e: 1, a: 1, f: 1, d: 1, t: 1, s: 1, q: 1, n: 1, v: 1, p: 1, r: 1, m: 1, g: 1, b: 1, u: 1, x: 1, y: 1, L: 1, h: 1, o: 1, w: 1, c: 1, l: 1, z: 1 };  // short loop/temp names, reused on purpose
for (const f of ["src/bouncer/Bouncer.jsx", "src/textjam/TextJam.jsx"]) {
  const src = fs.readFileSync(path.join(__dirname, "..", f), "utf8");
  const ast = acorn.parse(src, { ecmaVersion: 3, allowReserved: false, locations: true });
  const fns = [];
  walk.fullAncestor(ast, (node, _st, anc) => {
    if (node.type !== "VariableDeclarator") return;
    const fn = [...anc].reverse().find(n => /Function/.test(n.type)) || ast;
    let rec = fns.find(r => r.fn === fn); if (!rec) fns.push(rec = { fn, names: {} });
    const nm = node.id.name; (rec.names[nm] = rec.names[nm] || []).push(node.loc.start.line);
  });
  for (const r of fns) for (const [nm, lines] of Object.entries(r.names)) if (lines.length > 1 && !allowed[nm]) { bad++; console.log(`  FAIL ${f}: '${nm}' declared ${lines.length}× in one function (lines ${lines.join(", ")})`); }
}
console.log(`Scope check: ${bad ? bad + " duplicate declarations" : "no duplicate declarations"}`);
process.exitCode = bad ? 1 : 0;
