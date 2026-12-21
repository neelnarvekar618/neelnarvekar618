"""Run against a disposable loopback demo with ADMIN_KEY set."""
from playwright.sync_api import sync_playwright
import os

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--disable-gpu"])
    for width in (390,1440):
        page=browser.new_page(viewport={"width":width,"height":920},
            geolocation={"latitude":19.034,"longitude":73.019},permissions=["geolocation"])
        page.set_default_timeout(9000)
        page.goto("http://127.0.0.1:3000/")
        page.wait_for_selector("article")
        page.click(".place")
        page.click("#nearby")
        page.wait_for_selector("text=Nearest first",state="visible")
        assert "Nerul" in page.locator(".storeCard").first.inner_text()
        page.fill("#areaPin","400703")
        assert page.locator(".storeCard").count()==1
        page.fill("#areaPin","400706")
        page.click(".storeCard button:last-child")
        page.wait_for_selector("dialog",state="hidden")
        page.fill("#q","fresh milk")
        page.click("article .add")
        page.click("header .basket")
        assert "₹105" in page.inner_text("dialog")
        page.click("dialog .pill")
        page.fill("#mobile","9876543210")
        page.click("#phoneForm .pill")
        page.fill("#otp","1234")
        page.click("#otpForm .pill")
        page.fill("#address","Sample apartment 42")
        page.select_option("#slots",index=2)
        page.click("dialog .pill")
        page.check("input[value=store]")
        page.click("#confirmPay")
        page.wait_for_selector("text=Delivery confirmed")
        code=page.locator("dialog .info h2").inner_text()
        assert page.evaluate("document.body.scrollWidth<=innerWidth")
        page.goto("http://127.0.0.1:3000/admin")
        page.fill("#key",os.environ["ADMIN_KEY"])
        page.click("#login button")
        page.select_option("#branch","nerul")
        page.wait_for_selector("text=Sample apartment 42")
        page.fill("#search",code)
        for stage in ["Packing","Ready","Dispatch","Delivered"]:
            if stage=="Dispatch":
                page.once("dialog",lambda d:d.accept("runner"))
            elif stage=="Delivered":
                page.once("dialog",lambda d:d.accept())
            page.click('button[data-status="'+stage+'"]')
        page.wait_for_selector("text="+code+" · Delivered")
        page.goto("http://127.0.0.1:3000/")
        page.wait_for_selector("article")
        page.click('.bottom button:text("Order history")')
        page.wait_for_selector("text="+code+" · Delivered")
        page.close()
        print(width,"delivery passed",flush=True)
    browser.close()
