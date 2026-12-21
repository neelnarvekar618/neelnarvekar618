"""Local staff panel test. Run only against a disposable demo database."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for w in (390,1440):
        a=b.new_page(viewport={'width':w,'height':900})
        a.set_default_timeout(4000)
        a.goto('http://127.0.0.1:3000/admin')
        a.fill('#key',os.environ['ADMIN_KEY'])
        a.click('#login button')
        a.wait_for_selector('#dash')
        a.click('text=Inventory')
        a.locator('article input').nth(1).fill('27')
        a.locator('article button').first.click()
        a.wait_for_selector('text=Saved.')
        a.reload()
        a.click('text=Inventory')
        assert a.locator('article input').nth(1).input_value()=='27'
        assert a.evaluate('document.body.scrollWidth<=innerWidth')
        a.fill('#search','MR-001')
        assert a.locator('article').count()==1
        a.once('dialog',lambda d:d.accept('4'))
        a.click('.receive')
        assert a.locator('article input').nth(1).input_value()=='31'
        with a.expect_download() as download:
            a.click('#export')
        assert 'Vine Tomatoes' in download.value.path().read_text()
        assert 'Bananas' not in download.value.path().read_text()
        a.fill('#search','')
        a.select_option('#stockFilter','out')
        assert a.locator('article.product').count()==0
        a.select_option('#stockFilter','all')
        a.select_option('#category','1')
        assert a.locator('article.product').count()==40
        a.select_option("#category","34")
        assert a.locator("article.product").count()==50
        a.click("#nextStock")
        assert "Page 2 of 4" in a.inner_text("#stockPage")
        a.fill("#search","MR-4600")
        assert "Premium Trail Mix" in a.inner_text("#panel")
        a.fill("#search","")
        a.select_option('#category','')
        if os.getenv('CAPTURE'):a.screenshot(path='/tmp/mart'+str(w)+'.png')
        a.click('text=Activity')
        a.wait_for_selector('article')
        a.click('#out')
        a.wait_for_selector('#login')
        print(w,'admin passed')
        a.close()
    b.close()
