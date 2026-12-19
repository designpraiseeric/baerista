// Every shipped tool must parse as strict ES3 (reserved words included: ExtendScript rejects them).
const fs = require("fs"), path = require("path"), acorn = require("acorn");
const root = path.join(__dirname, "..");
let bad = 0, n = 0;
for (const dir of ["src", "tools"]) for (const id of fs.readdirSync(path.join(root, dir))) for (const f of fs.readdirSync(path.join(root, dir, id))) {
  if (!f.endsWith(".jsx")) continue; n++;
  try { acorn.parse(fs.readFileSync(path.join(root, dir, id, f), "utf8"), { ecmaVersion: 3, allowReserved: false }); }
  catch (e) { bad++; console.log("  FAIL " + dir + "/" + id + "/" + f + ": " + e.message); }
}
console.log(`Strict ES3 syntax: ${n} files, ${n - bad} passed, ${bad} failed`);
process.exitCode = bad ? 1 : 0;
