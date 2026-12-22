// Baerista host functions (ExtendScript). Called from js/bar.js through CSInterface.evalScript.

function baerista_panelsFolder() {
    // Where dockable copies go. First the user's own ScriptUI Panels folder, which After Effects also reads at
    // start and which needs no admin rights:
    //   macOS   ~/Library/Preferences/Adobe/After Effects/<major.minor>/Scripts/ScriptUI Panels
    //   Windows %APPDATA%\Adobe\After Effects\<major.minor>\Scripts\ScriptUI Panels
    // then the app-level folder next to After Effects (usually writable only by an admin).
    var candidates = [];
    try {
        var ver = (/^(\d+\.\d+)/.exec(String(app.version)) || [])[1];
        if (ver) {
            var mac = $.os.indexOf("Mac") >= 0;
            var base = mac ? Folder.userData.parent.fsName + "/Preferences/Adobe/After Effects/" + ver
                           : Folder.userData.fsName + "/Adobe/After Effects/" + ver;
            var scripts = Folder(base + "/Scripts");
            if (scripts.exists) {
                var user = Folder(scripts.fsName + "/ScriptUI Panels");
                if (!user.exists) user.create();
                if (user.exists) candidates.push(user.fsName);
            }
        }
    } catch (e) {}
    try {
        var pkg = Folder.appPackage;
        candidates.push(pkg.fsName + "/Scripts/ScriptUI Panels");          // Windows: ...\Support Files
        candidates.push(pkg.parent.fsName + "/Scripts/ScriptUI Panels");   // macOS: next to the .app
    } catch (e2) {}
    for (var i = 0; i < candidates.length; i++) {
        var f = Folder(candidates[i]);
        if (f.exists) return f.fsName;
    }
    return "";
}

function baerista_aeVersion() { return app.version; }

// Opens a tool. Prefers the docked Window-menu entry; otherwise runs the file as a floating panel.
// Is this tool's panel open right now? Each tool registers itself in $.global.__dpPanels (dp-core) by file
// name; a closed panel's object turns invalid, and a closed floating window stops being visible.
function baerista_isOpen(menuName) {
    try {
        var p = ($.global.__dpPanels || {})[decodeURI(String(menuName)).toLowerCase()];
        if (!p) return false;
        return p.visible === true;   // throws "Object is invalid" once the panel is closed
    } catch (e) { return false; }
}

function baerista_launch(menuName, path) {
    // Already open: running the Window-menu command again would close it, so leave it be (and bring a
    // floating window forward where After Effects allows).
    if (baerista_isOpen(menuName)) {
        try { var w = $.global.__dpPanels[decodeURI(String(menuName)).toLowerCase()]; if (w instanceof Window) { w.show(); w.active = true; } } catch (eA) {}
        return "open";
    }
    try {
        var id = app.findMenuCommandId(menuName);
        if (id) { app.executeCommand(id); return "docked"; }
    } catch (e) {}
    var f = File(path);
    if (!f.exists) return "missing";
    try { $.evalFile(f); return "floating"; }
    catch (e2) { return "error:" + e2.toString(); }
}

// Mae Way: runs one of the user's own scripts. A panel opens docked when After Effects lists it
// in the Window menu (it lives in ScriptUI Panels); otherwise it runs from where it is.
function baerista_runUser(path, menuName) {
    try {
        if (menuName) {
            var id = app.findMenuCommandId(menuName);
            if (id) { app.executeCommand(id); return "docked"; }
        }
    } catch (e) {}
    var f = File(path);
    if (!f.exists) return "missing";
    try { $.evalFile(f); return "ran"; }
    catch (e2) { return "error:" + e2.toString() + (e2.line ? " (line " + e2.line + ")" : ""); }
}

// Mae Way file dialogs. After Effects' own dialogs, since the panel's dialog does not show in every AE version.
function baerista_pickFile(prompt, exts) {
    var list = String(exts || "").split(",");
    var filter = function (f) {
        if (f instanceof Folder) return true;
        if (!list.length || !list[0]) return true;
        var n = String(f.name).toLowerCase();
        for (var i = 0; i < list.length; i++) {
            var e = "." + list[i].toLowerCase();
            if (n.length >= e.length && n.substring(n.length - e.length) === e) return true;
        }
        return false;
    };
    var f = File.openDialog(prompt, $.os.indexOf("Windows") >= 0 ? null : filter, false);
    return f ? f.fsName : "";
}
function baerista_saveFile(prompt, defaultName) {
    var f = new File(Folder.desktop.fsName + "/" + defaultName).saveDlg(prompt);
    return f ? f.fsName : "";
}
