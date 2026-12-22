# Hover notes test: every tile in the bar explains its tool on hover.
# Serve cep/Baerista on :8766 (python3 -m http.server 8766), then python3 tests/panel/hover_notes_test.py
import asyncio, json, os
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
EXT = ROOT + "/cep/Baerista"
SHOTS = os.path.join(os.path.dirname(__file__), "shots", "hover"); os.makedirs(SHOTS, exist_ok=True)
HOME = "/Users/test/Library/Application Support/DesignPraise/Baerista"
REG = json.load(open(ROOT + "/registry.json"))
TOOLS = [t for t in REG["tools"] if not t.get("hidden") or t.get("kind") in ("plugin", "addon")]   # same rule as bar.js
BY_NAME = {t["name"]: t for t in TOOLS}

def seed(installed=None, maeway=None):
    s = {
      "/ext/Baerista/img/mark.svg": open(EXT + "/img/mark.svg").read(),
      "/ext/Baerista/img/wordmark.svg": open(EXT + "/img/wordmark.svg").read(),
      "/Users/test/Scripts/layer_renamer.jsx": "alert(1)",
    }
    if installed is not None: s[HOME + "/installed.json"] = json.dumps(installed)
    if maeway is not None: s[HOME + "/maeway/custom.json"] = json.dumps(maeway)
    return "window.__SEED__=" + json.dumps(s) + ";\n" + open(os.path.join(os.path.dirname(__file__), "mock.js")).read()

passed, failed = 0, []
def check(name, cond, extra=""):
    global passed
    if cond: passed += 1
    else: failed.append(name + (" — " + str(extra) if extra else ""))

CARD = """(()=>{const c=document.getElementById('tt'); if(!c) return null; const r=c.getBoundingClientRect();
  return {on:c.classList.contains('on'), name:(c.querySelector('.tt-head b')||{}).textContent||'',
    badge:(c.querySelector('.tt-head i')||{}).textContent||'', tag:(c.querySelector('.tt-tag')||{}).textContent||'',
    tip:(c.querySelector('p')||{}).textContent||'', foot:[...c.querySelectorAll('small')].map(s=>s.textContent),
    top:r.top, bottom:r.bottom, left:r.left, right:r.right, H:innerHeight, W:innerWidth}})()"""

async def page(b, w, h, theme="night", **kw):
    cx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, reduced_motion="no-preference")
    await cx.add_init_script(seed(**kw) + f";try{{localStorage.setItem('baerista.theme','{theme}')}}catch(e){{}}")
    async def reg(route):
        rel = route.request.url.split("?")[0].split("/main/", 1)[-1]
        if rel == "registry.json":
            await route.fulfill(status=200, content_type="application/json", body=json.dumps(REG))
        else:
            await route.fulfill(status=200, body=open(os.path.join(ROOT, rel), "rb").read())
    await cx.route("https://raw.githubusercontent.com/**", reg)
    await cx.route("https://designpraiseeric.pages.dev/**", lambda r: r.fulfill(status=404, body=""))
    pg = await cx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto("http://localhost:8766/index.html"); await pg.wait_for_timeout(1200)
    return cx, pg, errs

async def hover_tile(pg, i, wait=650):
    t = pg.locator(".grid > .tile").nth(i)
    await t.scroll_into_view_if_needed(); await pg.wait_for_timeout(80)
    await pg.mouse.move(2, 2); await pg.wait_for_timeout(60)
    await t.hover(); await pg.wait_for_timeout(wait)
    return await pg.evaluate(CARD)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")

        # 1. Fresh install, 300 × 520: every tile, its note, and where the card sits.
        cx, pg, errs = await page(b, 300, 520)
        n = await pg.locator(".grid > .tile").count()
        check("every listed tool has a tile", n == len(TOOLS), (n, len(TOOLS)))
        check("no native title on tool buttons", await pg.evaluate("[...document.querySelectorAll('.grid .tile button')].filter(b=>b.title).length") == 0)
        check("buttons point at the note", await pg.evaluate("[...document.querySelectorAll('.grid .tile button')].every(b=>b.getAttribute('aria-describedby')==='tt')"))
        early = None
        for i in range(n):
            if i == 0:
                t = pg.locator(".grid > .tile").first
                await pg.mouse.move(2, 2); await pg.wait_for_timeout(60)
                await t.hover(); await pg.wait_for_timeout(150)
                early = await pg.evaluate(CARD) or {"on": False}
                await pg.wait_for_timeout(500)
                c = await pg.evaluate(CARD)
            else:
                c = await hover_tile(pg, i)
            name = await pg.locator(".grid > .tile .name").nth(i).inner_text()
            tool = BY_NAME.get(name)
            ok = c and c["on"] and tool and c["name"] == name and c["tag"] == tool["tag"] and c["tip"] == tool["tip"]
            check(f"{name}: note matches registry", ok, c and (c["name"], c["tag"][:30]))
            check(f"{name}: card inside the panel", c and c["top"] >= 0 and c["bottom"] <= c["H"] and c["left"] >= 0 and c["right"] <= c["W"], c and (round(c["top"]), round(c["bottom"]), c["H"]))
            check(f"{name}: footer says kind, version, free and what a click does",
                  c and c["foot"] and tool["version"] in c["foot"][0] and "free" in c["foot"][0] and c["foot"][-1] == "Click to install.", c and c["foot"])
            tile = await pg.locator(".grid > .tile").nth(i).bounding_box()
            check(f"{name}: card doesn't cover its own tile", c and (c["top"] >= tile["y"] + tile["height"] - 1 or c["bottom"] <= tile["y"] + 1), (c and round(c["top"]), tile))
            if i in (0, n - 1): await pg.screenshot(path=f"{SHOTS}/night_{i:02d}_{name.replace(' ', '_')}.png")
        check("not shown on a passing hover (delay)", early and not early["on"], early and early["on"])
        words = [len(t["tip"].split()) for t in TOOLS]
        check("notes stay concise (≤ 45 words, tag ≤ 9 words)", max(words) <= 45 and max(len(t["tag"].split()) for t in TOOLS) <= 9, max(words))

        await pg.mouse.move(150, 5); await pg.wait_for_timeout(400)
        check("leaving the tile hides it", not (await pg.evaluate(CARD))["on"])
        await hover_tile(pg, 3)
        await pg.evaluate("document.getElementById('grid').scrollTop += 60"); await pg.wait_for_timeout(200)
        check("scrolling hides it", not (await pg.evaluate(CARD))["on"])
        await hover_tile(pg, 2)
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(150)
        check("Escape hides it", not (await pg.evaluate(CARD))["on"])
        await pg.mouse.move(150, 5)
        await pg.evaluate("document.getElementById('grid').scrollTop = 0"); await pg.wait_for_timeout(200)
        await pg.focus(".grid > .tile:nth-child(2) button"); await pg.wait_for_timeout(120)
        c = await pg.evaluate(CARD)
        check("keyboard focus shows it straight away", c["on"] and c["name"] == TOOLS[1]["name"], c["name"])
        await pg.keyboard.press("Tab"); await pg.wait_for_timeout(120)
        c = await pg.evaluate(CARD)
        check("Tab moves the note to the next tool", c["on"] and c["name"] == TOOLS[2]["name"], c["name"])
        await pg.evaluate("document.activeElement.blur()"); await pg.wait_for_timeout(100)
        check("blur hides it", not (await pg.evaluate(CARD))["on"])
        check("no page errors", not errs, errs)
        await cx.close()

        # 2. Installed tools: one up to date, one with an update.
        inst = {TOOLS[0]["id"]: {"version": TOOLS[0]["version"], "files": ["/x/a.jsx"], "docked": True},
                TOOLS[1]["id"]: {"version": "0.0.1", "files": ["/x/b.jsx"]}}
        cx, pg, errs = await page(b, 300, 520, theme="day", installed=inst)
        c = await hover_tile(pg, 0)
        check("installed tool: 'Click to open.'", c["foot"][-1] == "Click to open." and not c["badge"], c["foot"])
        c = await hover_tile(pg, 1)
        check("update: badge + what's new + from version",
              c["badge"] == "update" and any(f.startswith("New in " + TOOLS[1]["version"]) for f in c["foot"]) and "from 0.0.1" in c["foot"][-1], (c["badge"], c["foot"]))
        await pg.screenshot(path=f"{SHOTS}/day_update.png")
        check("no page errors (installed)", not errs, errs)
        await cx.close()

        # 3. Mae Way on: your own tool, a moved one, and the Add tile.
        mw = {"on": True, "splash": False, "seen": {"0.4.0": 1, "0.4.7": 1}, "items": [
            {"id": "a", "name": "Layer Renamer", "file": "/Users/test/Scripts/layer_renamer.jsx", "kind": "run", "ico": {"t": "none"}},
            {"id": "b", "name": "Old Thing", "file": "/Users/test/Scripts/gone.jsx", "kind": "panel", "ico": {"t": "none"}}]}
        cx, pg, errs = await page(b, 300, 620, maeway=mw)
        offs = pg.locator(".grid > .tile.off")
        check("Mae Way tiles render", await offs.count() == 2, await offs.count())
        check("no native title on Mae Way tiles", await pg.evaluate("[...document.querySelectorAll('.tile.off')].filter(t=>t.title).length") == 0)
        base = n
        c = await hover_tile(pg, base)
        check("your script: note", c["on"] and c["name"] == "Layer Renamer" and c["badge"] == "yours" and "runs once" in c["tag"] and "/Users/test/Scripts/layer_renamer.jsx" in c["foot"], c)
        await pg.screenshot(path=f"{SHOTS}/maeway_yours.png")
        c = await hover_tile(pg, base + 1)
        check("moved file: note says so", c["badge"] == "moved" and "Can't find" in c["tag"], (c["badge"], c["tag"]))
        c = await hover_tile(pg, base + 2)
        check("Add tile: note", c["name"] == "Add a script or tool" and ".jsxbin" in c["tip"], c["name"])
        check("card inside panel at the bottom", c["bottom"] <= c["H"] and c["top"] >= 0, (c["top"], c["bottom"], c["H"]))
        await pg.screenshot(path=f"{SHOTS}/maeway_add.png")
        await pg.locator(".grid > .tile.off").first.click(button="right"); await pg.wait_for_timeout(200)
        check("right-click (edit) hides the note", not (await pg.evaluate(CARD))["on"])
        check("no page errors (Mae Way)", not errs, errs)
        await cx.close()

        # 4. Very narrow and short dock: still inside.
        cx, pg, errs = await page(b, 200, 300)
        cnt = await pg.locator(".grid > .tile").count(); bad = []
        for i in range(cnt):
            c = await hover_tile(pg, i, wait=560)
            if not (c["on"] and c["top"] >= 0 and c["bottom"] <= c["H"] and c["right"] <= c["W"]): bad.append((i, round(c["top"]), round(c["bottom"])))
        check("200 × 300 dock: every card fits", not bad, bad)
        await pg.screenshot(path=f"{SHOTS}/narrow.png")
        await cx.close()

        # 5. Older registry entry with no note still shows something useful.
        REG2 = json.loads(json.dumps(REG)); t0 = next(t for t in REG2["tools"] if not t.get("hidden"))
        t0.pop("tag"); t0.pop("tip")
        globals()["REG"], keep = REG2, REG
        cx, pg, errs = await page(b, 300, 520)
        c = await hover_tile(pg, 0)
        check("no note in registry: falls back to the changelog", c["on"] and c["tip"] == t0.get("changelog", ""), c["tip"])
        globals()["REG"] = keep
        await cx.close()
        await b.close()

    print(f"Hover notes tests: {passed} passed, {len(failed)} failed")
    for f in failed: print("  FAIL", f)

if __name__ == "__main__": asyncio.run(main())
