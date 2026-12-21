# Registry freshness test (0.4.8): a panel left open with an old tool list must still install
# the current files. Serve cep/Baerista on :8766, then python3 tests/panel/freshness_test.py
import asyncio, json, os, copy
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
EXT = ROOT + "/cep/Baerista"
HOME = "/Users/test/Library/Application Support/DesignPraise/Baerista"
BASE = json.load(open(ROOT + "/registry.json"))
BAR_V = [l for l in open(EXT + "/js/bar.js") if "BAR_VERSION =" in l][0].split('"')[1]

def with_sha(reg, sha):
    r = copy.deepcopy(reg)
    for t in [r["bar"]] + r["tools"]:
        for f in t.get("files", []): f["sha256"] = sha
    return r

passed, failed = 0, []
def check(name, cond, extra=""):
    global passed
    if cond: passed += 1
    else: failed.append(name + (" — " + str(extra) if extra else ""))

async def page(b, serve):
    seed = {"/ext/Baerista/img/mark.svg": open(EXT + "/img/mark.svg").read(),
            "/ext/Baerista/img/wordmark.svg": open(EXT + "/img/wordmark.svg").read()}
    init = "window.__SEED__=" + json.dumps(seed) + ";window.__shaOK='good';\n" + open(os.path.join(os.path.dirname(__file__), "mock.js")).read()
    init += "\n;(function(){var off=0;var D=Date.now;Date.now=function(){return D()+off};window.__skip=function(ms){off+=ms}})();"
    cx = await b.new_context(viewport={"width": 300, "height": 520})
    await cx.add_init_script(init)
    async def reg(route):
        rel = route.request.url.split("?")[0].split("/main/", 1)[-1]
        if rel == "registry.json":
            serve["hits"] += 1
            await route.fulfill(status=200, content_type="application/json", body=json.dumps(serve["next"]()))
        else:
            await route.fulfill(status=200, body=open(os.path.join(ROOT, rel), "rb").read())
    await cx.route("https://raw.githubusercontent.com/**", reg)
    await cx.route("https://designpraiseeric.pages.dev/**", lambda r: r.fulfill(status=404, body=""))
    pg = await cx.new_page()
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto("http://localhost:8766/index.html"); await pg.wait_for_timeout(900)
    return cx, pg, errs

installed = lambda pg: pg.evaluate(f"(()=>{{try{{return JSON.parse(window.__FILES[{json.dumps(HOME + '/installed.json')}]||'{{}}')}}catch(e){{return {{}}}}}})()")
toast = lambda pg: pg.evaluate("document.getElementById('toast').hidden?'':document.getElementById('toast').textContent")

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        tool = next(t for t in BASE["tools"] if not t.get("hidden") and t["kind"] != "cep")

        # 1. Opened on an old list (stale checksums); the list then moves on with a newer version.
        stale = with_sha(BASE, "stale")
        fresh = with_sha(BASE, "good")
        nt = next(t for t in fresh["tools"] if t["id"] == tool["id"]); nt["version"] = "99.0.0"
        state = {"phase": "stale"}
        serve = {"hits": 0, "next": lambda: stale if state["phase"] == "stale" else fresh}
        cx, pg, errs = await page(b, serve)
        h0 = serve["hits"]
        state["phase"] = "fresh"
        await pg.locator(".grid > .tile").first.locator("button").evaluate("b => b.click()"); await pg.wait_for_timeout(900)
        inst = await installed(pg)
        check("install re-reads the list first", serve["hits"] > h0, (h0, serve["hits"]))
        check("installs the newest version, not the one on the old tile", inst.get(tool["id"], {}).get("version") == "99.0.0", inst.get(tool["id"]))
        check("no checksum error shown", "Checksum" not in await toast(pg), await toast(pg))
        check("toast names the version installed", "99.0.0" in await toast(pg) or "installed" in await toast(pg), await toast(pg))
        check("tile now shows the new version", "99.0.0" in await pg.locator(".grid > .tile").first.inner_text())
        check("no page errors (1)", not errs, errs)
        await cx.close()

        # 2. Files change mid-install: the first fresh read is still stale, the retry gets it.
        seq = [with_sha(BASE, "good"), with_sha(BASE, "stale"), with_sha(BASE, "good")]
        serve = {"hits": 0, "next": lambda: seq.pop(0) if len(seq) > 1 else seq[0]}
        cx, pg, errs = await page(b, serve)
        await pg.locator(".grid > .tile").first.locator("button").evaluate("b => b.click()"); await pg.wait_for_timeout(900)
        inst = await installed(pg)
        check("checksum mismatch → re-read and retry once → installed", tool["id"] in inst, (inst.keys(), await toast(pg)))
        check("retry used a third read of the list", serve["hits"] >= 3, serve["hits"])
        await cx.close()

        # 3. Genuinely bad files: retry once, then report it (no loop).
        serve = {"hits": 0, "next": lambda: with_sha(BASE, "bad")}
        cx, pg, errs = await page(b, serve)
        h0 = serve["hits"]
        await pg.locator(".grid > .tile").first.locator("button").evaluate("b => b.click()"); await pg.wait_for_timeout(900)
        check("bad files: error is shown", "Checksum mismatch" in await toast(pg), await toast(pg))
        check("bad files: only one retry (2 extra reads)", serve["hits"] - h0 == 2, serve["hits"] - h0)
        check("bad files: nothing recorded as installed", tool["id"] not in await installed(pg))
        await cx.close()

        # 4. Coming back to the panel: re-check only when the last check is over 15 minutes old.
        serve = {"hits": 0, "next": lambda: with_sha(BASE, "good")}
        cx, pg, errs = await page(b, serve)
        h0 = serve["hits"]
        await pg.evaluate("window.dispatchEvent(new Event('focus'))"); await pg.wait_for_timeout(300)
        check("focus soon after a check: no new read", serve["hits"] == h0, (h0, serve["hits"]))
        await pg.evaluate("window.__skip(16*60*1000); window.dispatchEvent(new Event('focus'))"); await pg.wait_for_timeout(500)
        check("focus after 16 minutes: list re-read", serve["hits"] == h0 + 1, (h0, serve["hits"]))
        await cx.close()

        # 5. The scenario from 21 Dec: the panel opened when the bar update offered was N, later
        #    N+1 is out. The footer link must install N+1 (and pass its checksums).
        old = with_sha(BASE, "stale"); old["bar"]["version"] = "9.0.0"
        new = with_sha(BASE, "good"); new["bar"]["version"] = "9.0.1"
        state = {"phase": "old"}
        serve = {"hits": 0, "next": lambda: old if state["phase"] == "old" else new}
        cx, pg, errs = await page(b, serve)
        check("footer offers the old update", "update to 9.0.0" in await pg.inner_text("#barver"), await pg.inner_text("#barver"))
        state["phase"] = "new"
        await pg.click("#barver a"); await pg.wait_for_timeout(1500)
        files = await pg.evaluate("Object.keys(window.__FILES).filter(k=>k.indexOf('/ext/Baerista/')===0&&!/img\\//.test(k)).length")
        check("bar update installs the current files (no checksum error)", "failed" not in (await toast(pg)).lower() and files > 5, (await toast(pg), files))
        await cx.close()

        # 6. Footer link when nothing newer exists any more: says so, installs nothing.
        cur = with_sha(BASE, "good"); cur["bar"]["version"] = BAR_V
        old = copy.deepcopy(cur); old["bar"]["version"] = "9.9.9"
        state = {"phase": "old"}
        serve = {"hits": 0, "next": lambda: old if state["phase"] == "old" else cur}
        cx, pg, errs = await page(b, serve)
        state["phase"] = "cur"
        await pg.click("#barver a"); await pg.wait_for_timeout(800)
        check("no newer bar: 'already up to date'", "up to date" in (await toast(pg)).lower(), await toast(pg))
        check("footer link gone after re-read", await pg.locator("#barver a").count() == 0)
        check("no page errors (6)", not errs, errs)
        await cx.close()
        await b.close()
    print(f"Freshness tests: {passed} passed, {len(failed)} failed")
    for f in failed: print("  FAIL", f)

asyncio.run(main())
