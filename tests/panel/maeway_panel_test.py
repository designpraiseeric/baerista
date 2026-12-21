# Mae Way panel test: serve cep/Baerista on :8766 (python3 -m http.server 8766), then python3 tests/panel/maeway_panel_test.py
import asyncio, json, os, sys
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
EXT = ROOT + "/cep/Baerista"
SHOTS = os.path.join(os.path.dirname(__file__), "shots"); os.makedirs(SHOTS, exist_ok=True)
seed = {
  "/ext/Baerista/img/mark.svg": open(EXT + "/img/mark.svg").read(),
  "/ext/Baerista/img/wordmark.svg": open(EXT + "/img/wordmark.svg").read(),
  "/Users/test/Scripts/layer_renamer.jsx": "alert(1)",
  "/Users/test/Scripts/RenderPrep.jsxbin": "x",
  "/Users/test/Icons/star.svg": '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="#ffa800"/></svg>',
}
INIT = "window.__SEED__=" + json.dumps(seed) + ";\n" + open(os.path.join(os.path.dirname(__file__), "mock.js")).read()
HOME = "/Users/test/Library/Application Support/DesignPraise/Baerista"
STORE = HOME + "/maeway/custom.json"

passed, failed = 0, []
def check(name, cond, extra=""):
    global passed
    if cond: passed += 1
    else: failed.append(name + (" — " + str(extra) if extra else ""))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        cx = await b.new_context(viewport={"width": 300, "height": 520}, device_scale_factor=2, reduced_motion="no-preference")
        await cx.add_init_script(INIT)
        offline = {"on": False}
        barbump = {"on": False}
        async def reg(route):
            url = route.request.url.split("?")[0]
            rel = url.split("/main/", 1)[-1]
            if offline["on"]: await route.fulfill(status=404, body=""); return
            if rel == "registry.json":
                r = json.load(open(ROOT + "/registry.json"))
                if barbump["on"]:
                    r["bar"]["version"] = "9.9.9"
                    for f in r["bar"]["files"]: f.pop("sha256", None)
                await route.fulfill(status=200, content_type="application/json", body=json.dumps(r))
            else:
                await route.fulfill(status=200, body=open(os.path.join(ROOT, rel), "rb").read())
        await cx.route("https://raw.githubusercontent.com/**", reg)
        await cx.route("https://designpraiseeric.pages.dev/**", lambda r: r.fulfill(status=404, body=""))
        pg = await cx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and "404" not in m.text and errs.append(m.text))
        store = lambda: pg.evaluate(f"JSON.parse(window.cep_node.require('fs').readFileSync({json.dumps(STORE)},'utf8'))")
        async def shot(n): await pg.screenshot(path=f"{SHOTS}/{n}.png")

        await pg.goto("http://localhost:8766/index.html"); await pg.wait_for_timeout(900)
        ntools = len([t for t in json.load(open(ROOT + "/registry.json"))["tools"] if not t.get("hidden") or t.get("kind") in ("plugin", "addon")])
        check("host script reloaded at start", any(c.startswith('$.evalFile("/ext/Baerista/host/host.jsx")') for c in await pg.evaluate("window.__calls")), await pg.evaluate("window.__calls.slice(0,3)"))
        check("loads, every listed tool", await pg.locator(".tile").count() == ntools, (await pg.locator(".tile").count(), ntools))
        check("switch starts off", await pg.get_attribute("#mw", "aria-checked") == "false")
        check("no off-menu while off", await pg.locator(".offhead").count() == 0)
        check("what's new strip shows on 0.4.0", await pg.locator(".mw-new").count() == 1)
        hdr = await pg.evaluate("(()=>{const t=document.querySelector('.top');return [t.scrollWidth,t.clientWidth]})()")
        check("header fits at 300px", hdr[0] <= hdr[1], hdr)
        await shot("01_off")

        await pg.hover("#mw"); await pg.wait_for_timeout(700)
        check("hover shows explainer", await pg.locator("#mwTip.on").count() == 1)
        await shot("02_tip")
        await pg.mouse.move(150, 400)

        await pg.click("#mw"); await pg.wait_for_timeout(900)
        check("switch on", await pg.get_attribute("#mw", "aria-checked") == "true")
        check("splash shows", await pg.locator("#mwSplash:not([hidden])").count() == 1)
        first = await pg.inner_text("#mwSplash .line")
        await shot("03_splash")
        await pg.wait_for_timeout(1700)
        check("splash hides by itself", await pg.locator("#mwSplash[hidden]").count() == 1)
        check("off-menu header + add tile", await pg.locator(".offhead").count() == 1 and await pg.locator(".tile.add").count() == 1)
        check("store says on", (await store())["on"] is True)
        await shot("04_on_empty")

        # shuffle bag: 18 switch-ons show all 18 lines, no immediate repeats, over 36 ons
        seen = [first]
        for i in range(35):
            await pg.evaluate("MaeWay._setOn(false)"); await pg.evaluate("MaeWay._setOn(true)")
            seen.append(await pg.inner_text("#mwSplash .line"))
        check("first 18 switch-ons cover all 18 lines", len(set(seen[:18])) == 18, len(set(seen[:18])))
        check("next 18 cover all 18 again", len(set(seen[18:36])) == 18, len(set(seen[18:36])))
        check("never the same line twice in a row", all(seen[i] != seen[i + 1] for i in range(len(seen) - 1)))
        await pg.click("#mwSplash"); await pg.wait_for_timeout(500)
        check("click dismisses splash", await pg.locator("#mwSplash[hidden]").count() == 1)

        # add a script
        await pg.evaluate("window.__dialog.push('/Users/test/Scripts/layer_renamer.jsx')")
        await pg.dispatch_event(".tile.add button","click"); await pg.wait_for_timeout(400)
        check("add sheet opens", await pg.locator("#mwModal").count() == 1)
        check("add disabled before a file", await pg.is_disabled("#mwSave"))
        await pg.click("#mwFile"); await pg.wait_for_timeout(200)
        check("file picker uses After Effects' own dialog", any(c.startswith("baerista_pickFile(") for c in await pg.evaluate("window.__calls")))
        check("name filled from file", await pg.input_value("#mwName") == "Layer renamer", await pg.input_value("#mwName"))
        await pg.fill("#mwQ", "rend"); await pg.wait_for_timeout(100)
        check("icon search filters", await pg.locator("#mwIcons .mw-ib[data-k]").count() == 2, await pg.locator("#mwIcons .mw-ib[data-k]").count())
        await pg.click('#mwIcons .mw-ib[data-k="render"]'); await pg.click('#mwTints .mw-tint[data-c="#ffa800"]')
        await shot("05_add_sheet")
        await pg.click("#mwSave"); await pg.wait_for_timeout(500)
        s = await store()
        check("item saved", len(s["items"]) == 1 and s["items"][0]["ico"] == {"t": "lib", "k": "render", "c": "#ffa800"}, s["items"])
        check("tile appears", await pg.locator(".tile.off").count() == 1)

        # second: panel with imported icon
        await pg.evaluate("window.__dialog.push('/Users/test/Scripts/RenderPrep.jsxbin','/Users/test/Icons/star.svg')")
        await pg.dispatch_event(".tile.add button","click"); await pg.wait_for_timeout(300)
        await pg.click("#mwFile"); await pg.select_option("#mwKind", "panel"); await pg.click("#mwImport"); await pg.wait_for_timeout(200)
        check("imported icon previews", await pg.locator("#mwImport img").count() == 1)
        await pg.click("#mwSave"); await pg.wait_for_timeout(500)
        s = await store()
        check("imported icon copied into Mae Way's folder", s["items"][1]["ico"]["t"] == "img" and s["items"][1]["ico"]["file"].startswith(HOME + "/maeway/icons/"), s["items"][1]["ico"])
        check("panel kind saved", s["items"][1]["kind"] == "panel")
        # third: no icon -> initials
        await pg.evaluate("window.__dialog.push('/Users/test/Scripts/layer_renamer.jsx')")
        await pg.dispatch_event(".tile.add button","click"); await pg.wait_for_timeout(300)
        await pg.click("#mwFile"); await pg.fill("#mwName", "grid maker"); await pg.click("#mwSave"); await pg.wait_for_timeout(500)
        mono = await pg.locator(".tile.off").nth(2).locator(".mono").inner_text()
        check("initials fallback", mono == "Gm", mono)
        await pg.evaluate("document.getElementById('grid').scrollTo(0,9999)"); await pg.wait_for_timeout(300)
        await shot("06_three_tools")

        # run
        await pg.evaluate("window.__calls.length=0")
        await pg.locator(".tile.off").nth(0).locator("button").dispatch_event("click"); await pg.wait_for_timeout(200)
        calls = await pg.evaluate("window.__calls")
        check("run calls host with path", any(c.startswith('baerista_runUser("/Users/test/Scripts/layer_renamer.jsx",""') for c in calls), calls)
        await pg.locator(".tile.off").nth(1).locator("button").dispatch_event("click"); await pg.wait_for_timeout(200)
        calls = await pg.evaluate("window.__calls")
        check("panel passes its menu name", any('"RenderPrep.jsxbin")' in c for c in calls), calls)

        # off hides, on restores; reload persists
        await pg.evaluate("MaeWay._setOn(false)"); await pg.wait_for_timeout(500)
        check("off hides your tools", await pg.locator(".tile.off").count() == 0)
        await pg.reload(); await pg.wait_for_timeout(900)
        check("stays off after reload", await pg.get_attribute("#mw", "aria-checked") == "false" and await pg.locator(".tile.off").count() == 0)
        await pg.click("#mw"); await pg.wait_for_timeout(300); await pg.click("#mwSplash"); await pg.wait_for_timeout(500)
        check("tools come back after reload", await pg.locator(".tile.off").count() == 3)

        # missing file
        await pg.evaluate("window.cep_node.require('fs').unlinkSync('/Users/test/Scripts/RenderPrep.jsxbin')")
        await pg.evaluate("MaeWay._setOn(true, true)"); await pg.wait_for_timeout(300)
        t = pg.locator(".tile.off").nth(1)
        check("missing file flagged", "missing" in (await t.get_attribute("class")) and await t.locator(".verb").inner_text() == "Find file")

        # edit + remove via right-click
        await pg.locator(".tile.off").nth(0).click(button="right", force=True); await pg.wait_for_timeout(300)
        check("right-click opens edit", await pg.locator("#mwRemove").count() == 1)
        await pg.fill("#mwName", "Renamer"); await pg.click("#mwSave"); await pg.wait_for_timeout(400)
        check("rename saved", (await store())["items"][0]["name"] == "Renamer")
        await pg.locator(".tile.off").nth(1).click(button="right", force=True); await pg.wait_for_timeout(300)
        icon_file = (await store())["items"][1]["ico"]["file"]
        await pg.click("#mwRemove"); await pg.wait_for_timeout(400)
        s = await store()
        check("remove drops item", len(s["items"]) == 2 and all(i["name"] != "Render Prep" for i in s["items"]), [i["name"] for i in s["items"]])
        check("remove deletes its copied icon", not await pg.evaluate(f"window.cep_node.require('fs').existsSync({json.dumps(icon_file)})"))

        # settings
        await pg.click("#mwGear"); await pg.wait_for_timeout(300)
        await pg.click('.mw-tone[data-t="t4"]')
        skin = await pg.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--skin').trim()")
        check("skin tone applies", skin == "#8f5a37", skin)
        await shot("07_settings")
        await pg.click("#mwShow"); await pg.click("#mwDone")
        await pg.evaluate("MaeWay._setOn(false)"); await pg.evaluate("MaeWay._setOn(true)"); await pg.wait_for_timeout(200)
        check("splash off means no splash", await pg.locator("#mwSplash:not([hidden])").count() == 0)
        s = await store()
        check("settings persist", s["tone"] == "t4" and s["splash"] is False)

        # export / import a setup
        await pg.evaluate("MaeWay._setOn(true, true)"); await pg.wait_for_timeout(300)
        await pg.locator(".tile.off").nth(1).click(button="right", force=True); await pg.wait_for_timeout(200)
        await pg.evaluate("window.__dialog.push('/Users/test/Icons/star.svg')"); await pg.click("#mwImport"); await pg.click("#mwSave"); await pg.wait_for_timeout(300)
        await pg.click("#mwGear"); await pg.wait_for_timeout(200)
        await shot("12_settings_setup")
        await pg.evaluate("window.__dialog.length=0; window.__dialog.push('/Users/test/Desktop/My setup')"); await pg.evaluate('window.__calls.length=0')
        await pg.click("#mwExport"); await pg.wait_for_timeout(300)
        exp = await pg.evaluate("JSON.parse(window.cep_node.require('fs').readFileSync('/Users/test/Desktop/My setup.maeway','utf8'))")
        check("save dialog suggests a name without a doubled extension", any('baerista_saveFile("Export your Mae Way setup","My Mae Way")' in c for c in await pg.evaluate("window.__calls")))
        check("export writes a .maeway with both tools", exp["format"] == "maeway" and len(exp["tools"]) == 2, [t["name"] for t in exp.get("tools", [])])
        check("export carries script content", exp["tools"][0]["script"] != "" and exp["tools"][0]["fileName"] == "layer_renamer.jsx")
        check("export carries the imported icon", exp["tools"][1]["ico"]["t"] == "img" and exp["tools"][1]["ico"]["data"])
        await pg.click("#mwDone")
        # import into an empty setup
        await pg.evaluate(f"(()=>{{const fs=window.cep_node.require('fs');const s=JSON.parse(fs.readFileSync({json.dumps(STORE)},'utf8'));s.items=[];fs.writeFileSync({json.dumps(STORE)},JSON.stringify(s))}})()")
        await pg.reload(); await pg.wait_for_timeout(900)
        check("emptied", await pg.locator(".tile.off").count() == 0)
        await pg.click("#mwGear"); await pg.evaluate("window.__dialog.push('/Users/test/Desktop/My setup.maeway')"); await pg.click("#mwImportSet"); await pg.wait_for_timeout(300)
        check("import asks first with a trust note", await pg.locator("#mwImpYes").count() == 1 and await pg.locator(".mw-trust").count() == 1)
        await shot("13_import_confirm")
        await pg.click("#mwImpYes"); await pg.wait_for_timeout(400)
        s = await store()
        check("import adds both tools", len(s["items"]) == 2 and await pg.locator(".tile.off").count() == 2, len(s["items"]))
        check("imported scripts written into Mae Way's folder", all(i["file"].startswith(HOME + "/maeway/scripts/") for i in s["items"]))
        same = await pg.evaluate(f"window.cep_node.require('fs').readFileSync({json.dumps(s['items'][0]['file'])},'utf8')")
        check("imported script content intact", same == "alert(1)", same)
        check("imported icons restored", s["items"][0]["ico"]["t"] == "lib" and s["items"][1]["ico"]["t"] == "img")
        r = await pg.evaluate("MaeWay._import('/Users/test/Desktop/My setup.maeway')")
        check("importing again skips duplicates", r == {"added": 0, "same": 2}, r)
        await pg.evaluate("window.cep_node.require('fs').writeFileSync('/Users/test/Desktop/bad.maeway','{\"x\":1}')")
        await pg.click("#mwGear"); await pg.evaluate("window.__dialog.push('/Users/test/Desktop/bad.maeway')"); await pg.click("#mwImportSet"); await pg.wait_for_timeout(300)
        check("bad file is refused politely", "isn't a Mae Way setup" in (await pg.inner_text("#toast")))
        await pg.keyboard.press("Escape")

        # what's new: open -> try it, gone after reload
        await pg.evaluate(f"(()=>{{const fs=window.cep_node.require('fs');const s=JSON.parse(fs.readFileSync({json.dumps(STORE)},'utf8'));s.seen={{}};s.on=false;s.splash=true;fs.writeFileSync({json.dumps(STORE)},JSON.stringify(s))}})()")
        await pg.reload(); await pg.wait_for_timeout(900)
        check("strip back when unseen", await pg.locator(".mw-new").count() == 1)
        await shot("08_whatsnew")
        await pg.click(".mw-new"); await pg.wait_for_timeout(300)
        await shot("09_whatsnew_sheet")
        await pg.click("#mwTry"); await pg.wait_for_timeout(500)
        check("Try it switches Mae Way on with a splash", await pg.get_attribute("#mw", "aria-checked") == "true" and await pg.locator("#mwSplash:not([hidden])").count() == 1)
        await pg.reload(); await pg.wait_for_timeout(900)
        check("strip gone once seen", await pg.locator(".mw-new").count() == 0)

        # offline with no cache: your tools still show
        offline["on"] = True
        await pg.reload(); await pg.wait_for_timeout(900)
        check("offline: your tools still show", await pg.locator(".tile.off").count() == 2, await pg.locator(".tile.off").count())
        offline["on"] = False

        # day theme look
        await pg.reload(); await pg.wait_for_timeout(900)
        await pg.click("#theme"); await pg.wait_for_timeout(500)
        await pg.evaluate("document.getElementById('grid').scrollTo(0,9999)"); await pg.wait_for_timeout(300)
        await shot("10_day")
        await pg.evaluate("MaeWay.play(5)"); await pg.wait_for_timeout(1700)
        check("brew splash draws the dp mark", await pg.locator("#mwSplash .a-unfurl path").count() >= 1)
        await shot("11_brew")
        check("header mark inlined", await pg.locator("#mark svg").count() == 1)
        await pg.evaluate("window.__calls.length=0"); await pg.click("#mwSplash"); await pg.wait_for_timeout(500)
        await pg.click("#wordmark"); await pg.wait_for_timeout(200)
        calls = await pg.evaluate("window.__calls")
        check("wordmark opens the main site", "open:https://designpraiseeric.pages.dev/" in calls, calls)
        # self-update when the bar's own folder is read-only (system-wide install): goes to the user's folder
        barbump["on"] = True
        await pg.evaluate("window.__readonly='/ext/Baerista'")
        await pg.reload(); await pg.wait_for_timeout(1200)
        await pg.evaluate("window.__readonly='/ext/Baerista'")
        await pg.click("#barver a"); await pg.wait_for_timeout(1500)
        user = "/Users/test/Library/Application Support/Adobe/CEP/extensions/Baerista"
        got = await pg.evaluate(f"Object.keys(window.__FILES).filter(k=>k.indexOf({json.dumps(user)})===0).length")
        check("read-only install: update written to the user's extensions folder", got >= 30, got)
        check("read-only install: says restart", "Restart After Effects" in await pg.inner_text("#toast"), await pg.inner_text("#toast"))
        check("read-only install: own folder untouched", "9.9.9" not in await pg.evaluate("window.__FILES['/ext/Baerista/js/bar.js']||''"))
        barbump["on"] = False
        check("no page errors", not errs, errs)
        await b.close()
    print(f"Mae Way panel tests: {passed} passed, {len(failed)} failed")
    for f in failed: print("  FAIL", f)
    sys.exit(1 if failed else 0)

asyncio.run(main())
