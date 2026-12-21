// node tests/run_all.js — every Baerista Node test, one exit code.
const { execFileSync } = require("child_process"), path = require("path");
let bad = 0;
for (const f of ["syntax.test.js", "scope.test.js", "seasons.test.js", "bouncer.test.js", "textjam.test.js", "textjam_colliders.test.js", "integration.test.js", "notaeble.test.js", "notaeble_integration.test.js"]) {
  try { const out = execFileSync(process.execPath, [path.join(__dirname, f)], { encoding: "utf8" }); console.log(out.trim().split("\n").filter(l => /passed|FAIL|ok/.test(l)).slice(-3).join("\n")); }
  catch (e) { bad++; console.log((e.stdout || "") + (e.stderr || "")); }
}
process.exitCode = bad ? 1 : 0;
