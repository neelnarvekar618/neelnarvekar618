"""Run on a disposable loopback demo with Playwright and WebGL 2."""
import os
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"),
        args=["--enable-unsafe-swiftshader", "--use-gl=angle", "--use-angle=swiftshader"])
    for w, h in [(390, 844), (1280, 800)]:
        page = browser.new_page(viewport=dict(width=w, height=h), has_touch=w < 500,
                                reduced_motion="reduce" if w < 500 else "no-preference")
        page.set_default_timeout(60000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda msg: print(msg.text[:200]) if msg.type == "error" else None)
        page.goto("http://127.0.0.1:3000/3d")
        page.wait_for_selector("#find:enabled")
        print(w, "scene ready")
        for item in ["Premium Trail Mix (500 g)", "Everyday Basmati (500 g)", "Mixed Seeds", "Vine Tomatoes", "Fresh Milk"]:
            page.click("#find")
            page.fill("#panel input", item)
            page.click("#results .line:first-child button")
            expect(page.locator("#name")).to_have_text(item, timeout=15000)
            if item == "Fresh Milk":
                if w < 500:
                    page.touchscreen.tap(w // 2, h // 2)
                else:
                    page.mouse.click(w // 2, h // 2)
            else:
                page.click("#add")
            print(item, page.inner_text("#count"))
        expect(page.locator("#count")).to_have_text("5")
        if os.getenv("CAPTURE"):
            page.screenshot(path=f"../milk{w}.png")
        page.click("#cart")
        page.click('[aria-label="Remove Vine Tomatoes"]')
        expect(page.locator("#count")).to_have_text("4")
        page.click("#contents a.cta")
        page.wait_for_selector("dialog[open] .item")
        assert "Fresh Milk" in page.inner_text("dialog")
        assert "Premium Trail Mix (500 g)" in page.inner_text("dialog")
        assert "Mixed Seeds" in page.inner_text("dialog")
        page.click("dialog .pill")
        page.wait_for_selector("#mobile")
        assert not errors, errors
        print(w, "shared checkout login passed")
        page.close()
    browser.close()
