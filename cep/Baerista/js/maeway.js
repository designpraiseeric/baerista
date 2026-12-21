/* Mae Way — Baerista's off-menu mode.
 * Users add their own scripts and ScriptUI panels. They are listed in <data>/maeway/custom.json
 * (outside the bar's own folder, so bar updates never touch them) and only show while Mae Way is on.
 * Each switch-on plays one splash line (shuffle bag: no repeat until all have shown).
 * bar.js calls MaeWay.init(ctx) once, MaeWay.decorate(grid) after every render, MaeWay.mountNews(footer). */
(function () {
  "use strict";
  var A = window.MaeArt;
  var ctx, store, file, iconDir;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };

  var DEFAULTS = { on: false, tone: "phase", quiet: false, splash: true, items: [], bag: [], last: -1, seen: {} };
  var WHATS_NEW = {
    version: "0.4.0",
    title: "New: Mae Way, your off-menu",
    strip: "New: Mae Way",
    body: "Add your own scripts and ScriptUI panels to Baerista. They live in Mae Way, your off-menu: switch it on in the top bar and they're served right under the DesignPraise tools. Switch it off and they tuck away, saved.",
    points: ["Pick any .jsx or .jsxbin, name it, give it an icon (or bring your own).", "Bar updates never touch your tools.", "Right-click one of your tiles to edit or remove it.", "Settings › Export packs your tools into one file for another computer or a friend."]
  };

  // ── store ───────────────────────────────────────────────────────
  function load() {
    var s = {};
    try { s = JSON.parse(ctx.fs.readFileSync(file, "utf8")); } catch (e) {}
    var out = {};
    for (var k in DEFAULTS) out[k] = s.hasOwnProperty(k) ? s[k] : JSON.parse(JSON.stringify(DEFAULTS[k]));
    if (!Array.isArray(out.items)) out.items = [];
    return out;
  }
  function save() {
    try {
      ctx.fs.mkdirSync(ctx.path.dirname(file), { recursive: true });
      var tmp = file + ".tmp";
      ctx.fs.writeFileSync(tmp, JSON.stringify(store, null, 2));
      ctx.fs.renameSync(tmp, file);
    } catch (e) { ctx.toast("Mae Way couldn't save: " + e.message, 5000); }
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function exists(p) { try { return ctx.fs.statSync(p).isFile(); } catch (e) { return false; } }

  // ── tone ────────────────────────────────────────────────────────
  function applyTone() {
    var t = A.TONES.filter(function (x) { return x.id === store.tone; })[0] || A.TONES[0];
    document.documentElement.style.setProperty("--skin", t.a);
    document.documentElement.style.setProperty("--skin2", t.b);
    return t;
  }

  // ── splash ──────────────────────────────────────────────────────
  function nextLine() {
    var n = A.LINES.length;
    store.bag = (store.bag || []).filter(function (i) { return i >= 0 && i < n; });
    if (!store.bag.length) {
      var bag = [];
      for (var i = 0; i < n; i++) bag.push(i);
      for (var j = n - 1; j > 0; j--) { var r = Math.floor(Math.random() * (j + 1)); var t = bag[j]; bag[j] = bag[r]; bag[r] = t; }
      if (bag[bag.length - 1] === store.last) bag.unshift(bag.pop());     // never the same line twice in a row
      store.bag = bag;
    }
    store.last = store.bag.pop();
    return store.last;
  }
  var splashTimer, outTimer;
  function play(i) {
    var l = A.LINES[i];
    var sp = $("mwSplash");
    if (!sp) {
      sp = document.createElement("div");
      sp.id = "mwSplash"; sp.className = "mw-splash"; sp.setAttribute("role", "status");
      sp.innerHTML = '<div class="emo"></div><p class="line"></p><div class="verse">And whatsoever ye do, do it heartily, as to the Lord, and not unto men.<cite>Colossians 3:23 (KJV)</cite></div><p class="tap">click to carry on</p>';
      document.body.appendChild(sp);
      sp.addEventListener("click", hideSplash);
      sp.addEventListener("mouseover", function (e) { if (e.target.closest(".vh")) { clearTimeout(splashTimer); sp.querySelector(".verse").classList.add("on"); } });
      sp.addEventListener("mouseout", function (e) { if (e.target.closest(".vh")) { sp.querySelector(".verse").classList.remove("on"); arm(); } });
    }
    clearTimeout(splashTimer); clearTimeout(outTimer);
    sp.classList.remove("out"); sp.classList.toggle("quiet", !!store.quiet); sp.hidden = false;
    sp.style.animation = "none"; void sp.offsetWidth; sp.style.animation = "";
    sp.querySelector(".emo").innerHTML = A.svg(l.a);
    sp.querySelector(".line").innerHTML = l.verse ? '<span class="vh">' + esc(l.t) + "</span>" : esc(l.t);
    sp.querySelector(".verse").classList.remove("on");
    arm();
  }
  function arm() { clearTimeout(splashTimer); splashTimer = setTimeout(hideSplash, store.quiet ? 1100 : 2000); }
  function hideSplash() {
    var sp = $("mwSplash");
    if (!sp || sp.hidden) return;
    clearTimeout(splashTimer);
    sp.classList.add("out");
    outTimer = setTimeout(function () { sp.hidden = true; sp.classList.remove("out"); }, 380);
  }

  // ── switch ──────────────────────────────────────────────────────
  function setOn(v, quietly) {
    store.on = !!v;
    $("mw").setAttribute("aria-checked", store.on ? "true" : "false");
    $("mwTip").classList.remove("on");
    if (store.on && store.splash && !quietly) play(nextLine());
    if (!store.on) hideSplash();
    save();
    if (!store.on) {
      var leaving = document.querySelectorAll(".offhead,.tile.off,.tile.add");
      for (var i = 0; i < leaving.length; i++) leaving[i].classList.add("leaving");
      setTimeout(function () { if (!store.on) ctx.render(); }, 330);
    } else {
      ctx.render();
      var g = $("grid"); if (g) g.scrollTo({ top: g.scrollHeight, behavior: "smooth" });
    }
  }

  // ── tiles ───────────────────────────────────────────────────────
  function initials(n) {
    var p = String(n).replace(/[^A-Za-z0-9 ]/g, "").trim().split(/\s+/);
    var s = (p.length > 1 ? p[0][0] + p[1][0] : String(n).replace(/[^A-Za-z0-9]/g, "").slice(0, 2)) || "?";
    return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
  }
  function iconSrc(p) {
    try {
      var ext = ctx.path.extname(p).toLowerCase();
      var mime = ext === ".svg" ? "image/svg+xml" : "image/png";
      return "data:" + mime + ";base64," + ctx.fs.readFileSync(p).toString("base64");
    } catch (e) { return ""; }
  }
  function monoHTML(it) {
    var ico = it.ico || { t: "none" };
    if (ico.t === "lib" && A.IC[ico.k]) return '<span class="mono lib" style="color:' + esc(ico.c || "") + '">' + A.icon(ico.k) + "</span>";
    if (ico.t === "img") { var src = iconSrc(ico.file); if (src) return '<span class="mono user"><img alt="" src="' + src + '"></span>'; }
    return '<span class="mono">' + esc(initials(it.name)) + "</span>";
  }
  var BELL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 18h16M6 18a6 6 0 0 1 12 0M12 9V7M10 7h4"/></svg>';

  // Hover note through the bar's shared card; plain title text if the bar didn't provide one.
  function note(tile, n, fallback) {
    if (window.BaeristaTip) window.BaeristaTip.attach(tile, n);
    else if (fallback) tile.title = fallback;
  }

  function decorate(grid) {
    if (!store.on) return;
    var head = document.createElement("div");
    head.className = "offhead";
    head.innerHTML = BELL + "<span>Off-menu · " + store.items.length + " of yours</span>" +
      '<button class="icon" id="mwGear" title="Mae Way settings" aria-label="Mae Way settings"><svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4"/></svg></button>';
    grid.appendChild(head);
    store.items.forEach(function (it, i) {
      var missing = !exists(it.file);
      var tile = document.createElement("div");
      tile.className = "tile off" + (missing ? " missing" : "");
      tile.style.animationDelay = (80 + i * 60) + "ms";
      var verb = missing ? "Find file" : (it.kind === "panel" ? "Open" : "Run");
      var sub = missing ? "file moved or renamed" : (it.kind === "panel" ? "ScriptUI panel" : "runs once");
      tile.innerHTML =
        '<div class="cube"><div class="face front"><div class="row">' + monoHTML(it) + '<span class="name"></span></div>' +
        '<div class="meta"><span class="dot"></span><span class="ver"></span></div></div>' +
        '<div class="face action"><span class="verb"></span><span class="sub"></span><button></button></div></div>';
      tile.querySelector(".name").textContent = it.name;
      tile.querySelector(".ver").textContent = ctx.path.basename(it.file);
      tile.querySelector(".verb").textContent = verb;
      tile.querySelector(".sub").textContent = sub;
      var btn = tile.querySelector("button");
      btn.setAttribute("aria-label", verb + " " + it.name);
      btn.addEventListener("click", function () { if (missing) openEdit(it); else runItem(it); });
      tile.addEventListener("contextmenu", function (e) { e.preventDefault(); openEdit(it); });
      note(tile, {
        name: it.name, badge: missing ? "moved" : "yours",
        tag: missing ? "Can't find this file" : (it.kind === "panel" ? "Your ScriptUI panel" : "Your script — runs once per click"),
        tip: missing ? "It was moved or renamed. Click to point Mae Way to it again; nothing else is lost."
                     : "Served from where it lives, so edits to the file are picked up next time you click.",
        foot: [it.file, { cls: "tt-hint", text: "Right-click to edit or remove (removing never deletes the file)." }]
      }, it.name + " — right-click to edit");
      grid.appendChild(tile);
    });
    var add = document.createElement("div");
    add.className = "tile add";
    add.style.animationDelay = (80 + store.items.length * 60) + "ms";
    add.innerHTML = '<div class="cube"><div class="face front"><b>+</b>Add a script or tool</div><div class="face action"><span class="verb">Add</span><span class="sub">.jsx · .jsxbin · panel</span><button aria-label="Add a script or tool"></button></div></div>';
    add.querySelector("button").addEventListener("click", function () { openEdit(null); });
    note(add, {
      name: "Add a script or tool",
      tag: "Put your own tools on the off-menu",
      tip: "Pick a .jsx or .jsxbin to run once per click, or a ScriptUI panel to open. Choose a name and icon; it shows only while Mae Way is on, and bar updates never touch it.",
      foot: [{ cls: "tt-hint", text: "Export or import a whole setup from Mae Way settings." }]
    }, "");
    grid.appendChild(add);
    $("mwGear").addEventListener("click", openSettings);
  }

  function runItem(it) {
    var menu = it.kind === "panel" ? ctx.path.basename(it.file) : "";
    ctx.evalHost("baerista_runUser", [it.file, menu]).then(function (res) {
      if (res === "missing") { ctx.toast(it.name + ": can't find the file. Right-click to point to it again."); ctx.render(); }
      else if (res && res.indexOf("error:") === 0) ctx.toast(it.name + " stopped: " + res.slice(6), 6000);
    });
  }

  // ── sheets ──────────────────────────────────────────────────────
  function sheet(html, cls) {
    closeSheet();
    var m = document.createElement("div");
    m.className = "modal"; m.id = "mwModal";
    m.innerHTML = '<div class="sheet mw-sheet ' + (cls || "") + '" role="dialog">' + html + "</div>";
    m.addEventListener("mousedown", function (e) { if (e.target === m) closeSheet(); });
    document.body.appendChild(m);
    return m.firstChild;
  }
  function closeSheet() { var m = $("mwModal"); if (m) m.parentNode.removeChild(m); }

  function openSettings() {
    var s = sheet(
      '<h2>Mae Way settings</h2><p class="hint">Your splash, and moving your tools between computers.</p>' +
      '<label class="f">Emoji skin tone</label><div class="mw-tones" id="mwTones" role="radiogroup" aria-label="Emoji skin tone"></div>' +
      '<div class="mw-prev"><span id="mwPrevArt"></span><span id="mwPrevTxt"></span></div>' +
      '<div class="mw-sw"><div>Quiet splash<small>Shorter, and the emoji holds still.</small></div><button class="mw-chk" id="mwQuiet" role="switch" aria-label="Quiet splash"></button></div>' +
      '<div class="mw-sw"><div>Show a splash<small>Off: Mae Way switches on silently.</small></div><button class="mw-chk" id="mwShow" role="switch" aria-label="Show a splash"></button></div>' +
      '<label class="f">Your setup</label><div class="mw-setup"><button class="ghost" id="mwExport">Export…</button><button class="ghost" id="mwImportSet">Import…</button></div>' +
      '<p class="mw-note">Export packs your tools, their scripts and icons into one .maeway file for another computer or a friend.</p>' +
      '<div class="row-btns"><button class="ghost" id="mwPreview">Preview a splash</button><button class="solid" id="mwDone">Done</button></div>');
    function draw() {
      var t = applyTone();
      $("mwTones").innerHTML = A.TONES.map(function (x) {
        return '<button class="mw-tone" role="radio" aria-checked="' + (x.id === store.tone) + '" data-t="' + x.id + '" title="' + x.name + '" aria-label="' + x.name + '"><i style="background:' + x.a + '"></i></button>';
      }).join("");
      $("mwPrevArt").innerHTML = A.svg("wave");
      $("mwPrevTxt").textContent = t.name + ": every hand in the splash art uses this tone.";
      $("mwQuiet").setAttribute("aria-checked", store.quiet ? "true" : "false");
      $("mwShow").setAttribute("aria-checked", store.splash ? "true" : "false");
    }
    draw();
    $("mwTones").addEventListener("click", function (e) { var b = e.target.closest(".mw-tone"); if (b) { store.tone = b.dataset.t; save(); draw(); } });
    $("mwQuiet").addEventListener("click", function () { store.quiet = !store.quiet; save(); draw(); });
    $("mwShow").addEventListener("click", function () { store.splash = !store.splash; save(); draw(); });
    $("mwPreview").addEventListener("click", function () { closeSheet(); play(nextLine()); save(); });
    $("mwExport").addEventListener("click", exportSetup);
    $("mwImportSet").addEventListener("click", function () {
      pickFile("Import a Mae Way setup", ["maeway", "json"]).then(function (p) { if (p) confirmImport(p); });
    });
    $("mwDone").addEventListener("click", closeSheet);
  }

  // After Effects' own Open dialog (through host.jsx); the panel's dialog is the fallback.
  function pickFile(title, types) {
    return ctx.evalHost("baerista_pickFile", [title, types.join(",")]).then(function (p) {
      if (p && p !== "undefined" && p.indexOf("EvalScript error") !== 0) return p;
      try {
        var r = window.cep.fs.showOpenDialogEx(false, false, title, "", types);
        return r && r.data && r.data[0] ? r.data[0] : "";
      } catch (e) { return ""; }
    });
  }
  function saveFile(title, name) {
    return ctx.evalHost("baerista_saveFile", [title, name]).then(function (p) {
      if (p && p !== "undefined" && p.indexOf("EvalScript error") !== 0) return p;
      try { var r = window.cep.fs.showSaveDialogEx(title, "", ["maeway"], name + ".maeway"); return (r && r.data) || ""; }
      catch (e) { return ""; }
    });
  }
  function niceName(p) {
    return ctx.path.basename(p).replace(/\.(jsxbin|jsx|js)$/i, "").replace(/[_-]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/^./, function (c) { return c.toUpperCase(); }).slice(0, 24);
  }

  function openEdit(item) {
    var editing = !!item;
    var d = editing ? JSON.parse(JSON.stringify(item)) : { id: uid(), name: "", file: "", kind: "run", ico: { t: "none" } };
    var tint = (d.ico && d.ico.c) || A.TINTS[0];
    var s = sheet(
      "<h2>" + (editing ? "Edit " + esc(d.name) : "Add to Mae Way") + "</h2>" +
      '<p class="hint">A script (.jsx, .jsxbin) runs once on click; a ScriptUI panel opens docked if it\'s in After Effects\' ScriptUI Panels folder, floating if not.</p>' +
      '<button type="button" class="mw-file" id="mwFile"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><span id="mwFileName"></span></button>' +
      '<label class="f" for="mwName">Name</label><input type="text" id="mwName" maxlength="24" placeholder="What shows on the tile">' +
      '<label class="f" for="mwKind">Opens as</label><select id="mwKind"><option value="run">Run once</option><option value="panel">ScriptUI panel</option></select>' +
      '<label class="f">Icon</label><input type="text" id="mwQ" placeholder="Search icons: keyframe, render, text…" aria-label="Search icons" style="margin-bottom:6px">' +
      '<div class="mw-icons" id="mwIcons" role="radiogroup" aria-label="Icon"></div><div class="mw-tints" id="mwTints" role="radiogroup" aria-label="Icon colour"></div>' +
      (editing ? "" : '<div class="mw-trust">Your scripts run with full After Effects access. Only add ones you trust; Baerista never runs them on its own.</div>') +
      '<div class="row-btns">' + (editing ? '<button class="danger" id="mwRemove">Remove</button>' : "") +
      '<button class="ghost" id="mwCancel">Cancel</button><button class="solid" id="mwSave">' + (editing ? "Save" : "Add") + "</button></div>");
    $("mwName").value = d.name; $("mwKind").value = d.kind;
    function fileLabel() { $("mwFileName").textContent = d.file ? ctx.path.basename(d.file) + (exists(d.file) ? "" : " (not found — choose again)") : "Choose a script file…"; }
    function valid() { $("mwSave").disabled = !(d.file && exists(d.file) && $("mwName").value.trim()); }
    function drawIcons() {
      var q = $("mwQ").value.trim().toLowerCase();
      var keys = Object.keys(A.IC).filter(function (k) { return !q || k.indexOf(q) >= 0; });
      var ico = d.ico || { t: "none" };
      $("mwIcons").innerHTML =
        '<button type="button" class="mw-ib txt" role="radio" aria-checked="' + (ico.t === "none") + '" data-k="" title="Initials">' + esc(initials($("mwName").value || "Ab")) + "</button>" +
        keys.map(function (k) {
          var on = ico.t === "lib" && ico.k === k;
          return '<button type="button" class="mw-ib" role="radio" aria-checked="' + on + '" data-k="' + k + '" title="' + k + '" aria-label="' + k + '"' + (on ? ' style="color:' + tint + '"' : "") + ">" + A.icon(k) + "</button>";
        }).join("") +
        '<button type="button" class="mw-ib" id="mwImport" role="radio" aria-checked="' + (ico.t === "img") + '" title="Import your own SVG or PNG" aria-label="Import your own icon">' +
        (ico.t === "img" && iconSrc(ico.file) ? '<img alt="" src="' + iconSrc(ico.file) + '">' : '<svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg>') + "</button>";
      $("mwTints").innerHTML = A.TINTS.map(function (c) { return '<button type="button" class="mw-tint" role="radio" aria-checked="' + (c === tint) + '" data-c="' + c + '" style="background:' + c + '" aria-label="Colour ' + c + '"></button>'; }).join("");
      $("mwTints").style.visibility = ico.t === "lib" ? "visible" : "hidden";
    }
    fileLabel(); valid(); drawIcons();
    $("mwFile").addEventListener("click", function () {
      pickFile("Choose a script or ScriptUI panel", ["jsx", "jsxbin", "js"]).then(function (p) {
      if (!p) return;
      d.file = p;
      if (!$("mwName").value.trim()) $("mwName").value = niceName(p);
      if (/ScriptUI Panels/i.test(p)) $("mwKind").value = "panel";
      fileLabel(); valid(); if (d.ico.t === "none") drawIcons();
      });
    });
    $("mwName").addEventListener("input", function () { valid(); if (d.ico.t === "none") drawIcons(); });
    $("mwQ").addEventListener("input", drawIcons);
    $("mwIcons").addEventListener("click", function (e) {
      var b = e.target.closest(".mw-ib"); if (!b) return;
      if (b.id === "mwImport") {
        pickFile("Choose an icon (SVG or PNG)", ["svg", "png"]).then(function (p) {
          if (!p) return;
          try {
            ctx.fs.mkdirSync(iconDir, { recursive: true });
            var dest = ctx.path.join(iconDir, d.id + ctx.path.extname(p).toLowerCase());
            ctx.fs.copyFileSync(p, dest);
            d.ico = { t: "img", file: dest };
          } catch (err) { ctx.toast("Couldn't use that icon: " + err.message); return; }
          drawIcons();
        });
        return;
      }
      d.ico = b.dataset.k ? { t: "lib", k: b.dataset.k, c: tint } : { t: "none" };
      drawIcons();
    });
    $("mwTints").addEventListener("click", function (e) { var b = e.target.closest(".mw-tint"); if (!b) return; tint = b.dataset.c; if (d.ico.t === "lib") d.ico.c = tint; drawIcons(); });
    $("mwCancel").addEventListener("click", closeSheet);
    if (editing) $("mwRemove").addEventListener("click", function () {
      store.items = store.items.filter(function (x) { return x.id !== d.id; });
      if (d.ico && d.ico.t === "img") { try { ctx.fs.unlinkSync(d.ico.file); } catch (e) {} }
      save(); closeSheet(); ctx.render(); ctx.toast(d.name + " removed from your off-menu. The script file itself is untouched.");
    });
    $("mwSave").addEventListener("click", function () {
      if ($("mwSave").disabled) return;
      d.name = $("mwName").value.trim(); d.kind = $("mwKind").value;
      if (editing) store.items = store.items.map(function (x) { return x.id === d.id ? d : x; });
      else store.items.push(d);
      save(); closeSheet(); ctx.render();
      ctx.toast(editing ? d.name + " saved." : d.name + " added to your off-menu.");
      if (!editing) { var g = $("grid"); if (g) g.scrollTo({ top: g.scrollHeight, behavior: "smooth" }); }
    });
  }

  // ── what's new (once per bar version) ───────────────────────────
  function mountNews(footer) {
    var v = WHATS_NEW.version;
    if (!footer || store.seen[v]) return;     // shown once, to anyone on 0.4.0 or later
    var season = document.querySelector(".dp-season"), more = document.querySelector(".dp-season-more");
    if (season) season.hidden = true;
    var strip = document.createElement("div");
    strip.className = "mw-new"; strip.setAttribute("role", "button"); strip.tabIndex = 0;
    strip.innerHTML = "<i>" + A.svg("bell") + "</i><b></b><small>What's new</small><button aria-label=\"Dismiss\" title=\"Dismiss\">✕</button>";
    strip.querySelector("b").textContent = WHATS_NEW.strip;
    footer.parentNode.insertBefore(strip, season || footer);
    function done() {
      store.seen[v] = true; save();
      if (strip.parentNode) strip.parentNode.removeChild(strip);
      if (season) season.hidden = false;
    }
    strip.querySelector("button").addEventListener("click", function (e) { e.stopPropagation(); done(); });
    function open() {
      sheet("<h2>" + esc(WHATS_NEW.title) + "</h2><p>" + esc(WHATS_NEW.body) + "</p><ul>" + WHATS_NEW.points.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" +
        '<div class="row-btns"><button class="ghost" id="mwLater">Close</button><button class="solid" id="mwTry">Try it</button></div>', "mw-newsheet");
      done();
      $("mwLater").addEventListener("click", closeSheet);
      $("mwTry").addEventListener("click", function () { closeSheet(); if (!store.on) setOn(true); else play(nextLine()); });
    }
    strip.addEventListener("click", open);
    strip.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  }

  // ── export / import a setup (.maeway = JSON with each tool's script and icon inside) ──
  var B64 = function (p) { return ctx.fs.readFileSync(p).toString("base64"); };
  function exportSetup() {
    if (!store.items.length) { ctx.toast("Add a tool first: there's nothing to export yet."); return; }
    saveFile("Export your Mae Way setup", "My Mae Way").then(function (out) { writeExport(out); });
  }
  function writeExport(out) {
    if (!out) return;
    if (!/\.maeway$/i.test(out)) out += ".maeway";
    var tools = [], skipped = [];
    store.items.forEach(function (it) {
      if (!exists(it.file)) { skipped.push(it.name); return; }
      var t = { name: it.name, kind: it.kind, fileName: ctx.path.basename(it.file), script: B64(it.file), ico: { t: it.ico ? it.ico.t : "none" } };
      if (it.ico && it.ico.t === "lib") { t.ico.k = it.ico.k; t.ico.c = it.ico.c; }
      if (it.ico && it.ico.t === "img") { if (exists(it.ico.file)) { t.ico.ext = ctx.path.extname(it.ico.file).toLowerCase(); t.ico.data = B64(it.ico.file); } else t.ico = { t: "none" }; }
      tools.push(t);
    });
    try {
      ctx.fs.writeFileSync(out, JSON.stringify({ format: "maeway", version: 1, bar: ctx.BAR_VERSION, exported: new Date().toISOString(), tools: tools }, null, 1));
      ctx.toast("Exported " + tools.length + " tool" + (tools.length === 1 ? "" : "s") + " to " + ctx.path.basename(out) + (skipped.length ? ". Skipped (file missing): " + skipped.join(", ") : "."), 6000);
    } catch (e) { ctx.toast("Couldn't export: " + e.message, 5000); }
  }
  function readSetup(p) {
    var d = JSON.parse(ctx.fs.readFileSync(p, "utf8"));
    if (!d || d.format !== "maeway" || !Array.isArray(d.tools)) throw new Error("that isn't a Mae Way setup file");
    return d;
  }
  function confirmImport(p) {
    var d;
    try { d = readSetup(p); } catch (e) { ctx.toast("Couldn't import: " + e.message, 5000); return; }
    var names = d.tools.map(function (t) { return esc(t.name); });
    sheet("<h2>Import " + d.tools.length + " tool" + (d.tools.length === 1 ? "" : "s") + "?</h2>" +
      '<p class="hint">From ' + esc(ctx.path.basename(p)) + ": " + names.join(", ") + ".</p>" +
      '<div class="mw-trust">These scripts will run with full After Effects access when you click them. Only import setups from people you trust.</div>' +
      '<div class="row-btns"><button class="ghost" id="mwImpNo">Cancel</button><button class="solid" id="mwImpYes">Import</button></div>');
    $("mwImpNo").addEventListener("click", closeSheet);
    $("mwImpYes").addEventListener("click", function () {
      var n = importSetup(d);
      closeSheet(); ctx.render();
      ctx.toast(n.added + " tool" + (n.added === 1 ? "" : "s") + " added to your off-menu" + (n.same ? " (" + n.same + " you already had)" : "") + ".", 5000);
    });
  }
  function importSetup(d) {
    var dir = ctx.path.join(ctx.HOME, "maeway", "scripts"), added = 0, same = 0;
    ctx.fs.mkdirSync(dir, { recursive: true });
    d.tools.forEach(function (t) {
      var safe = String(t.fileName || "script.jsx").replace(/[\\\/:*?"<>|]/g, "_");
      if (!/\.(jsx|jsxbin|js)$/i.test(safe)) safe += ".jsx";
      var buf = Buffer.from(t.script || "", "base64");
      var dup = store.items.some(function (x) {
        if (x.name !== t.name || !exists(x.file)) return false;
        try { return ctx.fs.readFileSync(x.file).toString("base64") === buf.toString("base64"); } catch (e) { return false; }
      });
      if (dup) { same++; return; }
      var id = uid(), dest = ctx.path.join(dir, id + "-" + safe);
      ctx.fs.writeFileSync(dest, buf);
      var ico = { t: "none" };
      if (t.ico && t.ico.t === "lib" && A.IC[t.ico.k]) ico = { t: "lib", k: t.ico.k, c: t.ico.c || A.TINTS[0] };
      if (t.ico && t.ico.t === "img" && t.ico.data) {
        ctx.fs.mkdirSync(iconDir, { recursive: true });
        var ext = /^\.(svg|png)$/.test(t.ico.ext) ? t.ico.ext : ".png";
        var ip = ctx.path.join(iconDir, id + ext);
        ctx.fs.writeFileSync(ip, Buffer.from(t.ico.data, "base64"));
        ico = { t: "img", file: ip };
      }
      store.items.push({ id: id, name: String(t.name || safe).slice(0, 24), file: dest, kind: t.kind === "panel" ? "panel" : "run", ico: ico });
      added++;
    });
    save();
    return { added: added, same: same };
  }

  // ── init ────────────────────────────────────────────────────────
  function init(c) {
    ctx = c;
    file = ctx.path.join(ctx.HOME, "maeway", "custom.json");
    iconDir = ctx.path.join(ctx.HOME, "maeway", "icons");
    store = load();
    if (c.markSVG) A.setMark((c.markSVG.match(/<svg[^>]*>([\s\S]*)<\/svg>/) || [])[1] || "");
    var st = document.createElement("style"); st.textContent = A.CSS + ".mw-prev *,.mw-new i *{transform-box:view-box}"; document.head.appendChild(st);
    applyTone();
    var mw = $("mw"), tip = $("mwTip"), tipT;
    mw.setAttribute("aria-checked", store.on ? "true" : "false");
    mw.addEventListener("click", function () { setOn(!store.on); });
    mw.addEventListener("mouseenter", function () { tipT = setTimeout(function () { tip.classList.add("on"); }, 350); });
    mw.addEventListener("mouseleave", function () { clearTimeout(tipT); tip.classList.remove("on"); });
    mw.addEventListener("focus", function () { tip.classList.add("on"); });
    mw.addEventListener("blur", function () { tip.classList.remove("on"); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeSheet(); hideSplash(); } });
  }

  window.MaeWay = { init: init, decorate: decorate, mountNews: mountNews, play: play, nextLine: nextLine, _state: function () { return store; }, _setOn: setOn, _import: function (p) { return importSetup(readSetup(p)); } };
})();
