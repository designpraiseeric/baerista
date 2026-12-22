/* Baerista — the DesignPraise After Effects toolbar.
 * Reads registry.json from GitHub, installs/updates tools with checksum checks,
 * and launches them (docked if a ScriptUI Panels copy exists, floating otherwise). */
(function () {
  "use strict";

  var BAR_VERSION = "0.4.14";
  var ICON_BASE = "https://designpraiseeric.pages.dev/img/icons/";
  var REPO_RAW = "https://raw.githubusercontent.com/designpraiseeric/baerista/main/";
  var SITE = "https://designpraiseeric.pages.dev/";
  var PAID_API = "https://designpraiseeric.pages.dev/api/paid";

  var cs = new CSInterface();
  var nodeRequire = (window.cep_node && window.cep_node.require) || window.require;
  var fs = nodeRequire("fs"), path = nodeRequire("path"), os = nodeRequire("os"), crypto = nodeRequire("crypto");

  var HOME = process.platform === "win32"
    ? path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "DesignPraise", "Baerista")
    : path.join(os.homedir(), "Library", "Application Support", "DesignPraise", "Baerista");
  var TOOLS_DIR = path.join(HOME, "tools");
  var STATE_FILE = path.join(HOME, "installed.json");
  var CACHE_FILE = path.join(HOME, "registry-cache.json");
  // User-level CEP extensions folder (no admin rights needed).
  var CEP_EXT = process.platform === "win32"
    ? path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "Adobe", "CEP", "extensions")
    : path.join(os.homedir(), "Library", "Application Support", "Adobe", "CEP", "extensions");
  var SELF_DIR = cs.getSystemPath(SystemPath.EXTENSION);
  // Native effect plugins (e.g. Sinew Skin): After Effects also loads them from the user's own MediaCore folder (macOS).
  var PLUGIN_DIR = process.platform === "win32" ? "" :
    path.join(os.homedir(), "Library", "Application Support", "Adobe", "Common", "Plug-ins", "7.0", "MediaCore");
  // Helper data a tool reads (e.g. Rhubarb for Sinew's lip sync): the same folder ExtendScript calls Folder.userData + /DesignPraise.
  var DATA_DIR = process.platform === "win32"
    ? path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "DesignPraise")
    : path.join(os.homedir(), "Library", "Application Support", "DesignPraise");
  // A ZXP installer often puts the bar in the system-wide extensions folder, which the bar may not write to.
  // Then its update goes into the user's own extensions folder instead: CEP loads whichever copy has the
  // higher version, so the new one takes over at the next restart of After Effects.
  var USER_COPY = path.join(CEP_EXT, "Baerista");
  function canWrite(dir) {
    try { var t = path.join(dir, ".baerista-write-test"); fs.writeFileSync(t, ""); fs.unlinkSync(t); return true; }
    catch (e) { return false; }
  }

  var $ = function (id) { return document.getElementById(id); };
  var state = readJSON(STATE_FILE, {});      // { id: { version, files: [localPath] } }
  var registry = null;
  var panelsFolder = "";

  // ── small helpers ───────────────────────────────────────────────
  function readJSON(file, fallback) {
    try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { return fallback; }
  }
  function writeJSON(file, obj) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(obj, null, 2));
  }
  function evalHost(fn, args) {
    var call = fn + "(" + (args || []).map(function (a) { return JSON.stringify(a); }).join(",") + ")";
    return new Promise(function (resolve) { cs.evalScript(call, resolve); });
  }
  function cmp(a, b) {
    var x = String(a).split("."), y = String(b).split(".");
    for (var i = 0; i < Math.max(x.length, y.length); i++) {
      var p = +(x[i] || 0), q = +(y[i] || 0);
      if (p !== q) return p > q ? 1 : -1;
    }
    return 0;
  }
  var toastTimer;
  function toast(msg, ms) {
    var t = $("toast");
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, ms || 3500);
  }
  function monogram(name) {
    var parts = name.replace(/[^A-Za-z ]/g, "").split(" ");
    return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).replace(/^(.)(.)/, function (m, a, b) { return a.toUpperCase() + b.toLowerCase(); });
  }
  // Tool icon: bundled copy first, then the site's copy (for tools newer than this bar), then the monogram.
  function setIcon(slot, tool) {
    var img = document.createElement("img"), tries = [];
    tries.push("img/icons/" + tool.id + ".svg");
    if (tool.icon) tries.push(tool.icon);
    tries.push(ICON_BASE + tool.id + ".svg");
    img.className = "ico"; img.alt = "";
    img.onerror = function () {
      if (tries.length) { img.src = tries.shift(); return; }
      slot.classList.remove("has-ico"); slot.innerHTML = ""; slot.textContent = monogram(tool.name);
    };
    slot.classList.add("has-ico");
    slot.appendChild(img);
    img.src = tries.shift();
  }
  function openURL(url) { cs.openURLInDefaultBrowser(url); }

  // ── theme: auto follows After Effects' panel colour ──────────────
  var THEMES = ["auto", "day", "night"];
  var themePref = localStorage.getItem("baerista.theme") || "auto";
  function hostIsDark() {
    try {
      var c = cs.getHostEnvironment().appSkinInfo.panelBackgroundColor.color;
      return (0.299 * c.red + 0.587 * c.green + 0.114 * c.blue) < 128;
    } catch (e) { return true; }
  }
  function applyTheme() {
    var t = themePref === "auto" ? (hostIsDark() ? "night" : "day") : themePref;
    document.documentElement.setAttribute("data-theme", t);
    $("theme").title = "Theme: " + themePref;
    // ScriptUI tools can't see the bar's theme, so leave it where they look (Notaeble follows it).
    try { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(path.join(DATA_DIR, "theme.txt"), t); } catch (e) { /* read-only home */ }
  }
  $("theme").addEventListener("click", function () {
    themePref = THEMES[(THEMES.indexOf(themePref) + 1) % THEMES.length];
    localStorage.setItem("baerista.theme", themePref);
    applyTheme();
    toast("Theme: " + themePref);
  });
  cs.addEventListener("com.adobe.csxs.events.ThemeColorChanged", applyTheme);

  // ── brand marks ──────────────────────────────────────────────────
  function inlineSVG(file, target) {
    try { $(target).innerHTML = fs.readFileSync(path.join(cs.getSystemPath(SystemPath.EXTENSION), "img", file), "utf8"); }
    catch (e) {}
  }
  $("wordmark").addEventListener("click", function (e) { e.preventDefault(); openURL(SITE); });

  // ── registry ─────────────────────────────────────────────────────
  function loadRegistry() {
    return fetch(REPO_RAW + "registry.json?t=" + Date.now(), { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (json) { writeJSON(CACHE_FILE, json); return { json: json, offline: false }; })
      .catch(function () { return { json: readJSON(CACHE_FILE, null), offline: true }; });
  }

  // The list must be current before anything is installed: a panel left open for hours would
  // otherwise offer an old version whose files on GitHub have since changed (checksum mismatch).
  var lastChecked = 0, checking = null;
  function fetchLatest() {
    if (checking) return checking;
    checking = loadRegistry().then(function (res) {
      checking = null;
      if (!res.offline && res.json) { registry = res.json; lastChecked = Date.now(); }
      return res;
    }, function (e) { checking = null; throw e; });
    return checking;
  }
  function entryFor(tool) {
    if (!registry) return tool;
    if (!tool.id) return registry.bar || tool;                 // the bar itself
    for (var i = 0; i < registry.tools.length; i++) if (registry.tools[i].id === tool.id) return registry.tools[i];
    return tool;
  }
  // Install the newest listed version of a tool (or the bar). If the files changed between reading
  // the list and downloading them, read the list again and try once more.
  function installLatest(tool) {
    return fetchLatest().then(function () {
      var t = entryFor(tool);
      return installTool(t).catch(function (e) {
        if (!/Checksum mismatch/.test(e.message)) throw e;
        return fetchLatest().then(function () { return installTool(entryFor(tool)); });
      }).then(function (res) { res = res || {}; res.entry = entryFor(tool); return res; });
    });
  }

  var licences = readJSON(path.join(HOME, "licences.json"), {});   // { toolId: key } — stays on this computer
  function statusOf(tool) {
    var have = state[tool.id];
    if (tool.tier === "paid" && !have) return licences[tool.id] ? "available" : "locked";
    if (!have) return "available";
    return cmp(tool.version, have.version) > 0 ? "update" : "current";
  }

  // ── install / update ─────────────────────────────────────────────
  function sha256(buf) { return crypto.createHash("sha256").update(buf).digest("hex"); }

  function installTool(tool) {
    var written = [];
    var selfDest = SELF_DIR, moved = false;
    if (!tool.id && !canWrite(SELF_DIR)) { selfDest = USER_COPY; moved = true; }
    var docked = false;
    var plat = process.platform === "win32" ? "win" : "mac";
    var files = tool.files.filter(function (f) { return !f.platform || f.platform === plat; });
    if (!files.length) return Promise.reject(new Error("not available on " + (plat === "win" ? "Windows" : "macOS") + " yet"));
    return files.reduce(function (p, f) {
      return p.then(function () {
        var req = f.path.indexOf("paid/") === 0
          ? fetch(PAID_API, { method: "POST", cache: "no-store", headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ license: licences[tool.id] || "", product: tool.product || "", path: f.path }) })
          : fetch(REPO_RAW + f.path + "?t=" + Date.now(), { cache: "no-store" });
        return req
          .then(function (r) {
            if (r.ok) return r.arrayBuffer();
            return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(j.error || ("Download failed (" + r.status + ")")); });
          })
          .then(function (ab) {
            var buf = Buffer.from(ab);
            if (f.sha256 && sha256(buf) !== f.sha256) throw new Error("Checksum mismatch — nothing was changed");
            var as = f.installAs || f.path;
            var name = path.basename(as);
            var local;
            if (as.indexOf("CEP/") === 0) local = path.join(CEP_EXT, as.slice(4));          // panel extension
            else if (as.indexOf("SELF/") === 0) local = path.join(selfDest, as.slice(5));   // the bar itself
            else if (as.indexOf("PLUGIN/") === 0) {                                         // native effect plugin
              if (!PLUGIN_DIR) throw new Error("not available on this system yet");
              local = path.join(PLUGIN_DIR, as.slice(7));
            }
            else if (as.indexOf("DATA/") === 0) local = path.join(DATA_DIR, as.slice(5));   // helper add-on
            else local = path.join(TOOLS_DIR, name);                                       // ScriptUI script
            fs.mkdirSync(path.dirname(local), { recursive: true });
            fs.writeFileSync(local, buf);
            if (f.exec) { try { fs.chmodSync(local, 493); } catch (e) { /* 0755 */ } }
            written.push(local);
            // Dockable copy, if After Effects' panels folder is writable. A file of the same name the bar didn't
            // put there (the person's own copy) is left alone.
            if (panelsFolder && /ScriptUI Panels\//.test(f.installAs || "")) {
              var dock = path.join(panelsFolder, name);
              if (ownsOrFree(dock, tool)) {
                try { fs.writeFileSync(dock, buf); docked = true; written.push(dock); } catch (e) { /* needs admin rights */ }
              }
            }
          });
      });
    }, Promise.resolve()).then(function () {
      // Files a renamed tool leaves behind (Notable.jsx → Notaeble.jsx), so the Window menu has no stale copy.
      (tool.removes || []).forEach(function (as) {
        var name = path.basename(as);
        [path.join(TOOLS_DIR, name), panelsFolder ? path.join(panelsFolder, name) : ""].forEach(function (p) {
          if (!p || written.indexOf(p) >= 0) return;
          if (p.indexOf(TOOLS_DIR) !== 0 && !barWrote(p)) return;   // never the person's own copy in ScriptUI Panels
          try { fs.unlinkSync(p); } catch (e) { /* not there, or needs admin rights */ }
        });
      });
      if (!tool.id) return { docked: false, wasInstalled: true, moved: moved };      // the bar updating itself
      var wasInstalled = !!state[tool.id];
      state[tool.id] = { version: tool.version, files: written, docked: docked, at: new Date().toISOString() };
      writeJSON(STATE_FILE, state);
      return { docked: docked, wasInstalled: wasInstalled };
    });
  }

  // Did an earlier install of the bar write this file?
  function barWrote(p) {
    var lp = p.toLowerCase();
    for (var id in state) {
      if (!state.hasOwnProperty(id) || !state[id] || !state[id].files) continue;
      for (var i = 0; i < state[id].files.length; i++) if (String(state[id].files[i]).toLowerCase() === lp) return true;
    }
    return false;
  }
  function ownsOrFree(p, tool) { try { if (!fs.existsSync(p)) return true; } catch (e) { return false; } return barWrote(p); }

  // Tools installed before the bar knew the user's ScriptUI Panels folder only had a floating copy: give each
  // a dockable one (After Effects lists it from its next start). Never over a file the person put there.
  function dockInstalled() {
    if (!panelsFolder || !registry || !registry.tools) return;
    var changed = false;
    registry.tools.forEach(function (tool) {
      var have = state[tool.id];
      if (!have || !have.files || tool.kind !== "scriptui-panel") return;
      (tool.files || []).forEach(function (f) {
        if (!/ScriptUI Panels\//.test(f.installAs || "")) return;
        var name = path.basename(f.installAs), src = path.join(TOOLS_DIR, name), dock = path.join(panelsFolder, name);
        try {
          if (!fs.existsSync(src) || fs.existsSync(dock)) return;
          fs.writeFileSync(dock, fs.readFileSync(src));
          have.files.push(dock); have.docked = true; changed = true;
        } catch (e) { /* not writable */ }
      });
    });
    if (changed) { writeJSON(STATE_FILE, state); toast("Your Baerista panels can now dock: restart After Effects once and open them from here or the Window menu.", 7000); }
  }

  function runInstall(tool, tile) {
    tile.classList.add("busy");
    return installLatest(tool).then(function (res) {
      tool = res.entry || tool;
      if (tool.kind === "plugin") toast(tool.name + (res.wasInstalled ? " updated." : " installed.") + " Restart After Effects, then find it under Effect › " + (tool.menu || "Sinew") + ".", 6500);
      else if (tool.kind === "addon") toast(tool.name + (res.wasInstalled ? " updated." : " installed.") + " " + (tool.after || ""), 6500);
      else if (tool.kind === "cep") toast(tool.name + (res.wasInstalled ? " updated. Close and reopen its panel." : " installed. Restart After Effects once, then open it here or from Window › Extensions."), 6000);
      else if (res.wasInstalled) toast(tool.name + " updated to " + tool.version + ". Reopen its panel to load it.");
      else if (res.docked) toast(tool.name + " installed. Restart After Effects to dock it; until then it opens floating.", 5500);
      else toast(tool.name + " installed. It opens as a floating panel.", 4500);
    }).catch(function (e) {
      toast(tool.name + ": " + e.message, 5000);
    }).then(function () { render(); });
  }

  function launch(tool) {
    var have = state[tool.id];
    if (!have || !have.files.length) return;
    if (tool.kind === "addon") { toast(tool.name + " is installed. " + (tool.after || "")); return; }
    if (tool.kind === "plugin") { toast(tool.name + " is an effect: select a layer and apply it from Effect › " + (tool.menu || "Sinew") + "."); return; }
    if (tool.kind === "cep") {
      try { cs.requestOpenExtension(tool.extensionId, ""); }
      catch (e) { toast("Open it from Window › Extensions › " + tool.name + "."); }
      return;
    }
    var file = have.files[0];
    evalHost("baerista_launch", [path.basename(file), file]).then(function (res) {
      if (res === "missing") { toast("The file is missing — reinstalling."); delete state[tool.id]; writeJSON(STATE_FILE, state); render(); }
      else if (res && res.indexOf("error:") === 0) toast(tool.name + " couldn't open: " + res.slice(6), 5000);
      else if (res === "open") toast(tool.name + " is already open.", 2500);
      else if (res === "floating" && have.docked) toast(tool.name + " opened floating for now: restart After Effects once and it docks.", 5500);
    });
  }

  // ── licences for paid tools ──────────────────────────────────────
  function askLicence(tool, tile) {
    $("licenceTitle").textContent = "Unlock " + tool.name;
    $("licenceKey").value = "";
    $("licence").hidden = false;
    $("licenceKey").focus();
    $("licenceBuy").onclick = function () { openURL(tool.gumroad || "https://designpraiseeric.gumroad.com"); };
    $("licenceCancel").onclick = function () { $("licence").hidden = true; };
    $("licenceForm").onsubmit = function (e) {
      e.preventDefault();
      var key = $("licenceKey").value.trim();
      if (!key) return;
      licences[tool.id] = key;
      $("licence").hidden = true;
      runInstall(tool, tile).then(function () {
        if (!state[tool.id]) { delete licences[tool.id]; }     // rejected: don't keep a bad key
        writeJSON(path.join(HOME, "licences.json"), licences);
        render();
      });
    };
  }

  // ── hover notes ──────────────────────────────────────────────────
  // One card, shared by every tile: what the tool does, in a line and a short paragraph.
  // Shown after a short hover (straight away on keyboard focus), placed below the tile,
  // or above it when there's no room. Mae Way uses it too, through window.BaeristaTip.
  var Tip = (function () {
    var el = null, timer = 0, owner = null;
    function card() {
      if (!el) {
        el = document.createElement("div");
        el.className = "tt"; el.id = "tt"; el.setAttribute("role", "tooltip");
        document.body.appendChild(el);
      }
      return el;
    }
    function line(tag, cls, text) {
      if (!text) return;
      var n = document.createElement(tag); if (cls) n.className = cls; n.textContent = text; el.appendChild(n);
    }
    function show(tile, note) {
      var c = card(), n = typeof note === "function" ? note() : note;
      if (!n) return;
      c.innerHTML = "";
      var head = document.createElement("div"); head.className = "tt-head"; c.appendChild(head);
      var b = document.createElement("b"); b.textContent = n.name || ""; head.appendChild(b);
      if (n.badge) { var i = document.createElement("i"); i.textContent = n.badge; head.appendChild(i); }
      line("span", "tt-tag", n.tag);
      line("p", "", n.tip);
      (n.foot || []).forEach(function (f) { line("small", f.cls || "", f.text || f); });
      owner = tile;
      c.classList.remove("up");
      c.classList.add("on");
      place(tile);
    }
    function place(tile) {
      var r = tile.getBoundingClientRect(), h = el.offsetHeight, H = window.innerHeight;
      var top = r.bottom + 6;
      if (top + h > H - 8) { top = r.top - 6 - h; el.classList.add("up"); }
      if (top < 8) top = 8;
      el.style.top = Math.round(top) + "px";
    }
    function hide() { clearTimeout(timer); owner = null; if (el) el.classList.remove("on"); }
    function attach(tile, note) {
      tile.addEventListener("mouseenter", function () {
        clearTimeout(timer);
        timer = setTimeout(function () { show(tile, note); }, 420);
      });
      tile.addEventListener("mouseleave", hide);
      tile.addEventListener("contextmenu", hide);
      var btn = tile.querySelector("button");
      if (btn) {
        btn.removeAttribute("title");
        btn.setAttribute("aria-describedby", "tt");
        btn.addEventListener("focus", function () { show(tile, note); });
        btn.addEventListener("blur", hide);
        btn.addEventListener("click", hide);
      }
    }
    window.addEventListener("blur", hide);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
    return { attach: attach, hide: hide, isOn: function () { return !!owner; } };
  })();
  window.BaeristaTip = Tip;

  var KIND_LABEL = { "scriptui-panel": "ScriptUI panel", "scriptui": "Script", "cep": "Extension panel" };
  function toolNote(tool, st, have) {
    var foot = [];
    var bits = [KIND_LABEL[tool.kind] || "Tool", "v" + tool.version, tool.tier === "paid" ? "paid" : "free"];
    foot.push(bits.join(" · "));
    if (st === "update" && tool.changelog) foot.push({ cls: "tt-new", text: "New in " + tool.version + ": " + tool.changelog });
    var hint = {
      available: "Click to install.",
      update: "Click to update from " + (have && have.version) + ".",
      current: "Click to open.",
      locked: "Click to enter your Gumroad licence."
    }[st];
    if (hint) foot.push({ cls: "tt-hint", text: hint });
    return {
      name: tool.name,
      badge: st === "update" ? "update" : (st === "locked" ? "paid" : ""),
      tag: tool.tag || "",
      tip: tool.tip || (tool.tag ? "" : tool.changelog || ""),
      foot: foot
    };
  }

  // ── rendering ────────────────────────────────────────────────────
  function render() {
    var grid = $("grid");
    Tip.hide();
    grid.innerHTML = "";
    if (!registry) {
      grid.innerHTML = '<p class="meta">Couldn\'t reach the tool list. Check your connection.</p>';
      if (window.MaeWay) { try { MaeWay.decorate(grid); } catch (e) {} }
      return;
    }

    var updates = [];
    registry.tools.filter(function (t) { return !t.hidden || t.kind === "plugin" || t.kind === "addon"; }).forEach(function (tool, i) {
      var st = statusOf(tool);
      if (st === "update") updates.push(tool);
      var have = state[tool.id];

      var verb = { available: "Install", update: "Update", current: "Open", locked: "Unlock" }[st];
      var sub = {
        available: "v" + tool.version + " · free",
        update: (have && have.version) + " → " + tool.version,
        current: "v" + tool.version + (tool.kind === "plugin" ? " · effect" : tool.kind === "addon" ? " · add-on" : tool.kind === "cep" ? " · panel" : (have && have.docked ? " · docks" : " · floating")),
        locked: "Paid · enter your licence"
      }[st];
      var dot = { available: "none", update: "", current: "ok", locked: "none" }[st];

      var tile = document.createElement("div");
      tile.className = "tile" + (st === "locked" ? " locked" : "");
      tile.style.animationDelay = (i * 45) + "ms";
      tile.innerHTML =
        '<div class="cube">' +
          '<div class="face front">' +
            '<div class="row"><span class="mono"></span><span class="name"></span></div>' +
            '<div class="meta"><span class="dot ' + dot + '"></span><span class="ver"></span></div>' +
          '</div>' +
          '<div class="face action">' +
            '<span class="verb"></span><span class="sub"></span><button></button>' +
          '</div>' +
        '</div>';
      setIcon(tile.querySelector(".mono"), tool);
      tile.querySelector(".name").textContent = tool.name;
      tile.querySelector(".ver").textContent = have ? "v" + have.version + (st === "update" ? " · update" : "") : (st === "locked" ? "paid" : "not installed");
      tile.querySelector(".verb").textContent = verb;
      tile.querySelector(".sub").textContent = sub;
      var btn = tile.querySelector("button");
      btn.setAttribute("aria-label", verb + " " + tool.name);
      btn.addEventListener("click", function () {
        if (st === "current") launch(tool);
        else if (st === "locked") askLicence(tool, tile);
        else runInstall(tool, tile);
      });
      Tip.attach(tile, toolNote(tool, st, have));
      grid.appendChild(tile);
    });
    if (window.MaeWay) { try { MaeWay.decorate(grid); } catch (e) { toast("Mae Way: " + e.message, 5000); } }

    var pill = $("status");
    pill.classList.toggle("has-updates", updates.length > 0);
    pill.textContent = updates.length ? updates.length + " update" + (updates.length > 1 ? "s" : "") : "Up to date";
    $("banner").hidden = updates.length < 2;
    $("bannerText").textContent = updates.length + " tools have updates";
    $("updateAll").onclick = function () {
      updates.reduce(function (p, t) { return p.then(function () { return installLatest(t); }); }, Promise.resolve())
        .then(function () { toast("All tools updated. Reopen their panels to load the new versions."); })
        .catch(function (e) { toast(e.message, 5000); })
        .then(render);
    };

    var bv = $("barver");
    bv.textContent = "Baerista " + BAR_VERSION;
    if (registry.bar && cmp(registry.bar.version, BAR_VERSION) > 0) {
      bv.innerHTML = 'Baerista ' + BAR_VERSION + ' · <a href="#">update to ' + registry.bar.version + '</a>';
      bv.querySelector("a").onclick = function (e) {
        e.preventDefault();
        if (!registry.bar.files || !registry.bar.files.length) { openURL("https://github.com/designpraiseeric/baerista"); return; }
        toast("Updating Baerista…");
        fetchLatest().then(function () {
          if (cmp(registry.bar.version, BAR_VERSION) <= 0) { toast("Baerista is already up to date."); render(); return; }
          return installLatest(registry.bar).then(function (res) {
            var v = (res.entry && res.entry.version) || registry.bar.version;
            if (res && res.moved) {
              bv.textContent = "Baerista " + v + " installed · restart After Effects";
              toast("Baerista " + v + " is installed. Restart After Effects once to switch to it.", 9000);
            } else location.reload();
          });
        })
          .catch(function (err) { toast("Baerista update failed: " + err.message, 5000); });
      };
    }
  }

  // ── start ────────────────────────────────────────────────────────
  applyTheme();
  $("grid").addEventListener("scroll", Tip.hide, { passive: true });
  inlineSVG("mark.svg", "mark");
  inlineSVG("wordmark.svg", "wordmark");
  if (window.DPSeasonUI) { try { DPSeasonUI.mount(document.querySelector(".foot")); } catch (e) {} }
  if (window.MaeWay) {
    try {
      var markSVG = ""; try { markSVG = fs.readFileSync(path.join(SELF_DIR, "img", "mark.svg"), "utf8"); } catch (e) {}
      MaeWay.init({ fs: fs, path: path, HOME: HOME, BAR_VERSION: BAR_VERSION, toast: toast, evalHost: evalHost, openURL: openURL, markSVG: markSVG, render: function () { render(); } });
      MaeWay.mountNews(document.querySelector(".foot"));
    } catch (e) { toast("Mae Way couldn't start: " + e.message, 5000); }
  }
  // Load this copy's host.jsx again: After Effects keeps the host script from when the panel first
  // started, so after a self-update the new host functions would otherwise wait for a restart.
  var hostFile = path.join(SELF_DIR, "host", "host.jsx").replace(/\\/g, "/");
  new Promise(function (resolve) { cs.evalScript("$.evalFile(" + JSON.stringify(hostFile) + ")", resolve); })
    .then(function () { return evalHost("baerista_panelsFolder"); })
    .then(function (p) { panelsFolder = p || ""; dockInstalled(); });

  function refresh() {
    return fetchLatest().then(function (res) {
      if (!registry) registry = res.json;                      // offline at start: show the cached list
      render();
      dockInstalled();
      if (res.offline && registry) toast("Offline — showing the last tool list.");
    });
  }
  refresh();
  setInterval(refresh, 60 * 60 * 1000);                        // re-check every hour while AE is open
  // Coming back to the panel after a while: check again, so the footer never offers an old version.
  function refreshIfStale() { if (Date.now() - lastChecked > 15 * 60 * 1000) refresh(); }
  window.addEventListener("focus", refreshIfStale);
  document.addEventListener("visibilitychange", function () { if (!document.hidden) refreshIfStale(); });
})();
