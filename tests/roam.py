"""Check the homepage flow in a disposable local demo."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=[
        "--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"])
    for w,h in [(390,844),(1280,800)]:
        page=browser.new_page(viewport=dict(width=w,height=h),reduced_motion="reduce")
        page.set_default_timeout(90000)
        page.on("pageerror",lambda e: print(e))
        page.on("console",lambda e: print(e.text[:180]) if e.type=="error" else None)
        url="http://127.0.0.1:3000/"
        page.goto(url)
        page.wait_for_selector("#weekly button")
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        if os.getenv("CAPTURE"):
            page.screenshot(path=f"../homewalk{w}.png")
        page.click('#walkRows [data-roam="1"]')
        scene=page.frame_locator("#walk iframe")
        scene.locator("#find:enabled").wait_for()
        print(w,"ready",flush=True)
        expect(scene.locator("#tour")).to_have_text("Auto walk")
        scene.locator("#tour").click()
        expect(scene.locator("#tour")).to_have_text("Pause walk")
        scene.locator("#tour").click()
        expect(scene.locator("#tour")).to_have_text("Auto walk")
        expect(scene.locator('#zones [aria-pressed=true]')).to_have_text("02")
        assert page.url==url
        scene.locator("#zones button").last.click()
        expect(scene.locator('#zones [aria-pressed=true]')).to_have_text("03")
        scene.locator("#find").click()
        scene.locator("input").fill("Fresh Milk")
        scene.locator("#results button").first.click()
        expect(scene.locator('#zones [aria-pressed=true]')).to_have_text("01")
        scene.locator("#add").click()
        if os.getenv("CAPTURE"):
            page.screenshot(path=f"../walk{w}.png")
        scene.locator("#cart").click()
        scene.locator("#contents a").click()
        page.wait_for_selector('#modal[open] .item')
        assert page.url==url and "Fresh Milk" in page.inner_text("#modal")
        assert page.inner_text("#count")=="1"
        page.click("#modal .pill")
        page.wait_for_selector("#mobile")
        print(w,"homepage checkout passed",flush=True)
        page.close()
    browser.close()
