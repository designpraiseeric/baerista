import re
#!/usr/bin/env python3
"""Build shipping tools from src/ and refresh registry.json checksums.

For each src/<id>/<File>.jsx: replaces the //@@DP_CORE@@ line with lib/dp-core.jsxinc,
embeds the PNG marks, writes tools/<id>/<File>.jsx, then updates that tool's sha256
in registry.json. Bump "version" in registry.json by hand when you release.
"""
import hashlib, json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))

def png_literal(name):
    data = open(os.path.join(ROOT, "assets", name), "rb").read()
    return '"' + "".join("\\x%02X" % b for b in data) + '"'

def build_core():
    core = open(os.path.join(ROOT, "lib", "dp-core.jsxinc"), encoding="utf-8").read()
    seasons = open(os.path.join(ROOT, "lib", "dp-seasons.js"), encoding="utf-8").read()
    seasons = seasons.split("var DPSeasons", 1)[1].rsplit("if (typeof module", 1)[0]   # drop the header comment and the Node export
    core = core.replace("//@@DP_SEASONS@@", "var DPSeasons" + seasons.rstrip())
    return re.sub(r'"@@PNG:([^@]+)@@"', lambda m: png_literal(m.group(1)), core)

CEP_SKIP = {".debug", "README.md", ".DS_Store"}   # must match what the signing workflow strips

def build_cep(reg):
    """Copy cep/_shared into each extension's dp/ folder, then list every file with its checksum."""
    shared = os.path.join(ROOT, "cep", "_shared")
    wordmark = open(os.path.join(ROOT, "cep", "Baerista", "img", "wordmark.svg"), encoding="utf-8").read()
    wordmark = wordmark.replace("\\", "\\\\").replace('"', '\\"').replace("\n", "")
    # Tool icons for the bar, from the same source as the website (site/icons.py).
    sys.path.insert(0, os.path.join(ROOT, "site")); import icons as ICONS
    idir = os.path.join(ROOT, "cep", "Baerista", "img", "icons"); os.makedirs(idir, exist_ok=True)
    for k in ICONS.ORDER:
        open(os.path.join(idir, k + ".svg"), "w", encoding="utf-8", newline="\n").write(ICONS.tile(k))
    entries = [t for t in reg["tools"] if t.get("kind") == "cep"]
    if reg.get("bar", {}).get("dir"):
        entries.append(reg["bar"])
    for entry in entries:
        ext_dir = os.path.join(ROOT, entry["dir"])
        dp = os.path.join(ext_dir, "dp")
        os.makedirs(os.path.join(dp, "fonts"), exist_ok=True)
        # dp-season.js = the shared calendar (lib/dp-seasons.js) + the greeting strip.
        season_js = b"\n".join(open(os.path.join(ROOT, *p), "rb").read() for p in
                               (("lib", "dp-seasons.js"), ("lib", "dp-seasons-art.js"), ("cep", "_shared", "dp-season-ui.js")))
        open(os.path.join(dp, "dp-season.js"), "wb").write(season_js)
        for rel in ["dp-brand.css", "dp-brand.js", "fonts/DesignPraiseSans.woff2", "fonts/GoogleSansCode.woff2", "LICENSE.txt"]:
            data = open(os.path.join(shared, rel), "rb").read()
            if rel == "dp-brand.js":
                data = data.decode("utf-8").replace("@@WORDMARK@@", wordmark).encode("utf-8")
            open(os.path.join(dp, rel), "wb").write(data)
        files = []
        name = os.path.basename(entry["dir"])
        prefix = "SELF" if entry is reg.get("bar") else "CEP/" + name
        for folder, _, names in sorted(os.walk(ext_dir)):
            for n in sorted(names):
                if n in CEP_SKIP:
                    continue
                full = os.path.join(folder, n)
                rel = os.path.relpath(full, ext_dir).replace(os.sep, "/")
                files.append({"path": entry["dir"] + "/" + rel, "installAs": prefix + "/" + rel,
                              "sha256": hashlib.sha256(open(full, "rb").read()).hexdigest()})
        # Platform signatures from the signing workflow (cep/_signed/<Ext>/<mac|win>/signatures.xml).
        for plat in ("mac", "win"):
            sig = os.path.join(ROOT, "cep", "_signed", name, plat, "signatures.xml")
            if os.path.exists(sig):
                files.append({"path": f"cep/_signed/{name}/{plat}/signatures.xml", "installAs": prefix + "/META-INF/signatures.xml",
                              "platform": plat, "sha256": hashlib.sha256(open(sig, "rb").read()).hexdigest()})
        entry["files"] = files
        print(f"built {entry['dir']}  {entry['version']}  {len(files)} files")

def check_dup_functions():
    """Two functions with the same name at the same level: ExtendScript keeps the last one, silently."""
    import glob, collections
    bad = []
    for f in glob.glob("src/*/*.jsx") + glob.glob("src/*/*.js") + ["lib/dp-core.jsxinc"]:
        for indent in ("", "    "):
            names = collections.Counter(re.findall(r"^" + indent + r"function (\w+)\(", open(f, encoding="utf-8").read(), re.M))
            dup = [n for n, c in names.items() if c > 1]
            if dup: bad.append("%s: %s" % (f, ", ".join(dup)))
    if bad:
        raise SystemExit("Duplicate function names (the later one wins silently):\n  " + "\n  ".join(bad))


def check_notes(reg):
    """Every tool the bar lists needs its hover note: "tag" (one line) and "tip" (a short paragraph)."""
    bad = [t["id"] for t in reg["tools"]
           if (not t.get("hidden") or t.get("kind") in ("plugin", "addon")) and not (str(t.get("tag", "")).strip() and str(t.get("tip", "")).strip())]
    if bad:
        sys.exit("hover note missing (add \"tag\" and \"tip\" in registry.json): " + ", ".join(bad))


def build_plugins(reg):
    """Native effect plugins: list every file of each platform bundle (plugins/<id>/<mac|win>/...) with its checksum.
    installAs PLUGIN/<menu folder>/<bundle path>; the bar writes them to the user's MediaCore folder."""
    for t in reg["tools"]:
        if t.get("kind") not in ("plugin", "addon"):
            continue
        addon = t.get("kind") == "addon"
        base = os.path.join(ROOT, "plugins", t["id"])
        files = []
        for plat in ("mac", "win"):
            pdir = os.path.join(base, plat)
            if not os.path.isdir(pdir):
                continue
            for folder, _, names in sorted(os.walk(pdir)):
                for n in sorted(names):
                    if n in CEP_SKIP:
                        continue
                    full = os.path.join(folder, n)
                    rel = os.path.relpath(full, pdir).replace(os.sep, "/")
                    e = {"path": os.path.relpath(full, ROOT).replace(os.sep, "/"),
                         "installAs": ("DATA/" + t["dataDir"] if addon else "PLUGIN/" + t.get("folder", "Sinew")) + "/" + rel,
                         "platform": plat, "sha256": hashlib.sha256(open(full, "rb").read()).hexdigest()}
                    if "/Contents/MacOS/" in "/" + rel or rel in t.get("execs", []):
                        e["exec"] = True
                    files.append(e)
        t["files"] = files
        print(f"built plugin {t['id']}  {t['version']}  {len(files)} files")

# Every shipping ScriptUI tool carries its licence notice (PolyForm Shield needs the Required Notice line to travel with copies).
TOOL_HEADER = ("// {name} by DesignPraise\n"
               "// Required Notice: Copyright (c) 2026 DivinePraise Eric, trading as DesignPraise (https://designpraiseeric.pages.dev)\n"
               "// Licensed under the PolyForm Shield License 1.0.0: https://polyformproject.org/licenses/shield/1.0.0\n"
               "// Names and logos: https://designpraiseeric.pages.dev/license/\n\n")

def main():
    core = build_core()
    reg_path = os.path.join(ROOT, "registry.json")
    reg = json.load(open(reg_path))
    check_dup_functions()
    check_notes(reg)
    by_id = {t["id"]: t for t in reg["tools"]}
    for tool_id in sorted(os.listdir(os.path.join(ROOT, "src"))):
        src_dir = os.path.join(ROOT, "src", tool_id)
        for name in os.listdir(src_dir):
            if not name.endswith(".jsx"):
                continue
            src = open(os.path.join(src_dir, name), encoding="utf-8").read()
            if src.count("//@@DP_CORE@@") != 1:
                sys.exit(f"{tool_id}/{name}: needs exactly one //@@DP_CORE@@ marker")
            out = src.replace("//@@DP_CORE@@", core)
            # //@@INCLUDE:file.js@@ pulls in a shared source file from the same folder (e.g. Notaeble's tested core).
            out = re.sub(r"//@@INCLUDE:([^@]+)@@", lambda m: open(os.path.join(src_dir, m.group(1)), encoding="utf-8").read(), out)
            # //@@VARIANTS: mode=File name.jsx; …@@ builds extra panels from the same source, each with
            # its own mode on the line marked //@@NB_MODE@@ (Notaeble Note / Notaeble Sketch).
            variants = [(None, name)]
            vm = re.search(r"//@@VARIANTS:([^@]+)@@", out)
            if vm:
                for part in vm.group(1).split(";"):
                    if "=" in part:
                        mode, fname = part.split("=", 1)
                        variants.append((mode.strip(), fname.strip()))
            entry = by_id.get(tool_id)
            if not entry:
                sys.exit(f"{tool_id}: add an entry to registry.json first")
            for mode, fname in variants:
                text = out
                if mode:
                    text, n = re.subn(r'var NB_MODE = "[a-z]+";\s*//@@NB_MODE@@', 'var NB_MODE = "%s";' % mode, text)
                    if n != 1:
                        sys.exit(f"{tool_id}/{name}: a variant needs exactly one //@@NB_MODE@@ line")
                text = TOOL_HEADER.format(name=entry.get("name", tool_id)) + text
                os.makedirs(os.path.join(ROOT, "tools", tool_id), exist_ok=True)
                rel = f"tools/{tool_id}/{fname}"
                with open(os.path.join(ROOT, rel), "w", encoding="utf-8", newline="\n") as f:
                    f.write(text)
                sha = hashlib.sha256(text.encode("utf-8")).hexdigest()
                for f in entry["files"]:
                    if f["path"] == rel:
                        f["sha256"] = sha
                print(f"built {rel}  {entry['version']}  {sha[:12]}")
    build_cep(reg)
    build_plugins(reg)
    with open(reg_path, "w") as f:
        json.dump(reg, f, indent=2)
        f.write("\n")

if __name__ == "__main__":
    main()
