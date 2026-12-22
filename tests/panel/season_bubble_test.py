# Season bubble: on special days a small glowing dot sits in the panel's corner instead of a strip; hover shows
# the day, click pins the verse, ✕ hides it for this panel instance. Serve cep/Baerista on :8766 first.
import asyncio, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from hover_notes_test import page, check, failed, SHOTS
import hover_notes_test as H
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for date, w, h in [("2026-12-25", 320, 560), ("2026-12-21", 220, 420)]:
            cx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2)
            await cx.add_init_script(H.seed(maeway={"seen": {"0.4.0": True}}) + f";try{{localStorage.setItem('dp.seasonDate','{date}')}}catch(e){{}}")
            await cx.route("https://raw.githubusercontent.com/**", lambda r: r.fulfill(status=200, content_type="application/json", body=open(H.ROOT + "/registry.json").read()))
            pg = await cx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto("http://localhost:8766/index.html"); await pg.wait_for_timeout(1300)
            tag = f"{date} {w}x{h}"
            check(f"{tag}: no strip row any more", await pg.evaluate("!document.querySelector('.dp-season-more')"))
            info = await pg.evaluate("""(()=>{const d=document.querySelector('.dp-season'), f=document.querySelector('.foot');
              if(!d) return null; const r=d.getBoundingClientRect(), fr=f.getBoundingClientRect();
              return {w:r.width,h:r.height,right:innerWidth-r.right,gap:fr.top-r.bottom,pos:getComputedStyle(d).position}})()""")
            check(f"{tag}: a small dot", info and info["w"] <= 16 and info["h"] <= 16, info)
            check(f"{tag}: floats in the bottom-right corner just above the footer", info and info["pos"] == "fixed" and info["right"] < 14 and 0 <= info["gap"] < 16, info)
            # the footer sits where it did with no season (nothing was inserted above it)
            check(f"{tag}: the grid keeps its room", await pg.evaluate("document.querySelector('.foot').previousElementSibling.className.indexOf('dp-season')<0"))
            await pg.screenshot(path=os.path.join(SHOTS, f"season-{date}-{w}.png"))
            await pg.hover(".dp-season"); await pg.wait_for_timeout(300)
            card = await pg.evaluate("""(()=>{const c=document.querySelector('.dp-season-card'); const r=c.getBoundingClientRect();
              return {show:c.classList.contains('show'), open:c.classList.contains('open'), title:c.querySelector('b').textContent,
                verseVisible:getComputedStyle(c.querySelector('.more')).display!=='none', left:r.left, right:innerWidth-r.right, top:r.top}})()""")
            check(f"{tag}: hover shows the day", card["show"] and card["title"] and not card["verseVisible"], card)
            check(f"{tag}: the card fits in the panel", card["left"] >= 0 and card["right"] >= 0 and card["top"] >= 0, card)
            await pg.screenshot(path=os.path.join(SHOTS, f"season-{date}-{w}-hover.png"))
            await pg.click(".dp-season"); await pg.wait_for_timeout(250)
            await pg.mouse.move(5, 5); await pg.wait_for_timeout(400)
            pinned = await pg.evaluate("(()=>{const c=document.querySelector('.dp-season-card');return c.classList.contains('show')&&getComputedStyle(c.querySelector('.more')).display!=='none'})()")
            check(f"{tag}: click pins it open with the verse", pinned)
            await pg.screenshot(path=os.path.join(SHOTS, f"season-{date}-{w}-open.png"))
            await pg.click(".dp-season-card .x"); await pg.wait_for_timeout(200)
            check(f"{tag}: ✕ hides it", await pg.evaluate("!document.querySelector('.dp-season')&&!document.querySelector('.dp-season-card')"))
            await pg.reload(); await pg.wait_for_timeout(1200)
            check(f"{tag}: back when the panel opens again", await pg.evaluate("!!document.querySelector('.dp-season')"))
            check(f"{tag}: no page errors", not errs, errs)
            await cx.close()
        # no special day: no dot
        cx = await b.new_context(viewport={"width": 320, "height": 560})
        await cx.add_init_script(H.seed() + ";try{localStorage.setItem('dp.seasonDate','2026-08-12')}catch(e){}")
        pg = await cx.new_page(); await pg.goto("http://localhost:8766/index.html"); await pg.wait_for_timeout(1000)
        check("ordinary day: no dot", await pg.evaluate("!document.querySelector('.dp-season')"))
        await b.close()
    print(f"Season bubble tests: {H.passed} passed, {len(failed)} failed")
    for f in failed: print("  ✗", f)

asyncio.run(main())
