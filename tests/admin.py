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
        a.click('text=Activity')
        a.wait_for_selector('article')
        a.click('#out')
        a.wait_for_selector('#login')
        print(w,'admin passed')
        a.close()
    b.close()
