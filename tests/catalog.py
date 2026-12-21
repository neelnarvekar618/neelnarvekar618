"""Check navigation across the catalog on a disposable demo."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for width in (360,1440):
        a=b.new_page(viewport=dict(width=width,height=900))
        a.set_default_timeout(10000)
        a.goto("http://127.0.0.1:3000/shop")
        a.wait_for_selector("article")
        assert a.locator("article").count()==24
        assert a.evaluate("document.body.scrollWidth<=innerWidth")
        a.click('#pages a:text-is("192")')
        a.wait_for_selector('a[href="/product/4599"]')
        assert a.locator("article").count()==16
        a.click('a[href="/product/4599"]')
        a.wait_for_selector('#feature .add')
        assert "Premium Trail Mix" in a.title()
        a.click('#feature .add')
        a.goto('http://127.0.0.1:3000/categories')
        a.wait_for_selector(".tile")
        assert a.locator(".tile").count()==35
        assert a.evaluate("document.body.scrollWidth<=innerWidth")
        a.click('.tile[href="/category/34"]')
        a.wait_for_selector("article")
        assert a.locator("article").count()==24
        a.click('header .basket')
        assert 'Premium Trail Mix' in a.inner_text('dialog')
        print(width,"catalog passed")
        a.close()
    b.close()
