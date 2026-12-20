// CEP + Node mock for testing Baerista's panel in a plain browser. Files persist in sessionStorage across reloads.
(function () {
  var SELF = "/ext/Baerista", HOMEDIR = "/Users/test";
  var FILES = {};
  try { FILES = JSON.parse(sessionStorage.getItem("mockfs") || "{}"); } catch (e) {}
  var SEED = window.__SEED__ || {};
  for (var k in SEED) if (!(k in FILES)) FILES[k] = SEED[k];
  function persist() { sessionStorage.setItem("mockfs", JSON.stringify(FILES)); }
  function norm(p) { return String(p).replace(/\/+/g, "/"); }
  function err(code, p) { var e = new Error(code + ": " + p); e.code = code; return e; }
  function B(str) { if (str && str.byteLength !== undefined && !(typeof str === "string")) { str = new TextDecoder().decode(str); } return { _s: str, toString: function (enc) { return enc === "base64" ? btoa(unescape(encodeURIComponent(str))) : str; } }; }
  var fs = {
    readFileSync: function (p, enc) { p = norm(p); if (!(p in FILES)) throw err("ENOENT", p); return enc ? FILES[p] : B(FILES[p]); },
    writeFileSync: function (p, d) { if (window.__readonly && norm(p).indexOf(window.__readonly) === 0) throw err("EACCES", p); FILES[norm(p)] = typeof d === "string" ? d : (d && d._s) || String(d); persist(); },
    mkdirSync: function () {},
    existsSync: function (p) { return norm(p) in FILES; },
    statSync: function (p) { p = norm(p); if (!(p in FILES)) throw err("ENOENT", p); return { isFile: function () { return true; } }; },
    renameSync: function (a, b) { a = norm(a); b = norm(b); FILES[b] = FILES[a]; delete FILES[a]; persist(); },
    copyFileSync: function (a, b) { a = norm(a); if (!(a in FILES)) throw err("ENOENT", a); FILES[norm(b)] = FILES[a]; persist(); },
    unlinkSync: function (p) { delete FILES[norm(p)]; persist(); }
  };
  var path = {
    join: function () { return norm([].slice.call(arguments).join("/")); },
    dirname: function (p) { return norm(p).replace(/\/[^\/]*$/, "") || "/"; },
    basename: function (p) { return norm(p).split("/").pop(); },
    extname: function (p) { var m = /\.[^.\/]*$/.exec(p); return m ? m[0] : ""; }
  };
  var mods = { fs: fs, path: path, os: { homedir: function () { return HOMEDIR; } }, crypto: { createHash: function () { return { update: function () { return { digest: function () { return window.__shaOK || ""; } }; } }; } } };
  window.Buffer = { from: function (d, enc) { if (d instanceof ArrayBuffer) return B(new TextDecoder().decode(d)); return B(enc === "base64" ? decodeURIComponent(escape(atob(d))) : String(d)); } };
  window.cep_node = { require: function (n) { return mods[n]; } };
  window.process = { platform: "darwin", env: {} };
  window.__calls = [];
  window.__dialog = [];
  window.__adobe_cep__ = {
    getSystemPath: function () { return SELF; },
    getHostEnvironment: function () { return JSON.stringify({ appSkinInfo: { panelBackgroundColor: { color: { red: 35, green: 35, blue: 35 } } }, appName: "AEFT", appVersion: "27.0" }); },
    evalScript: function (s, cb) {
      window.__calls.push(s);
      var r = "";
      var m = /^baerista_runUser\((".*?"),/.exec(s);
      if (m) r = (JSON.parse(m[1]) in FILES) ? "ran" : "missing";
      if (/^baerista_(pickFile|saveFile)\(/.test(s)) { r = window.__dialog.shift() || ""; window.__hostDialogs = (window.__hostDialogs || 0) + 1; }
      if (cb) setTimeout(function () { cb(r); }, 0);
    },
    addEventListener: function () {}, removeEventListener: function () {}, dispatchEvent: function () {},
    getScaleFactor: function () { return 2; }, requestOpenExtension: function () {},
    invokeSync: function () { return "{}"; }, invokeAsync: function () {}
  };
  window.cep = {
    util: { openURLInDefaultBrowser: function (u) { window.__calls.push("open:" + u); } },
    fs: { showOpenDialogEx: function () { var p = window.__dialog.shift(); return { err: 0, data: p ? [p] : [] }; }, showSaveDialogEx: function () { return { err: 0, data: window.__dialog.shift() || "" }; } }
  };
  window.__FILES = FILES;
})();
