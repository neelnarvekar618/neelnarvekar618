"""Run with Python Playwright and Chromium."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    for w in [390,1440,320,768,1024]:
        a = b.new_page(viewport=dict(width=w,height=900))
        a.set_default_timeout(2500)
        errors = []
        a.on('pageerror',lambda e: errors.append(str(e)))
        a.goto((Path(__file__).resolve().parent/'public/index.html').as_uri())
        a.evaluate('document.fonts.ready')
        assert a.evaluate('document.body.scrollWidth')==w
        if os.getenv('CAPTURE'):
            a.screenshot(path=f'{w}.png')
        assert a.locator('article').count()==24,errors
        a.click('nav button:text("Offers")')
        assert a.locator('article').count()==a.locator('.discount').count()
        a.click('.tile:text("Fruits")')
        assert a.locator('article').count()==6
        a.select_option('#sort','asc')
        assert 'Watermelon' in a.locator('article').first.inner_text()
        a.fill('#q','milk')
        a.click('.heart')
        a.click('.detail')
        a.click('dialog .add')
        a.click('dialog .step button:last-child')
        a.click('dialog .pill')
        assert '₹132' in a.inner_text('dialog')
        a.click('dialog .pill')
        a.select_option('#slots',index=2)
        a.click('dialog .pill')
        assert 'confirmed' in a.inner_text('dialog')
        a.reload()
        a.click('#fav')
        assert a.locator('article').count()==1
        a.click('nav button:text("My pickups")')
        a.click('text=Reschedule')
        a.select_option('#slots',index=3)
        a.click('text=Save new time')
        a.click('text=Cancel pickup')
        a.click('text=Confirm cancellation')
        assert 'Cancelled' in a.inner_text('dialog')
        a.click('text=Add to basket again')
        assert '₹132' in a.inner_text('dialog')
        a.keyboard.press('Escape')
        a.locator('.kit button').first.click()
        assert '₹316' in a.inner_text('dialog')
        assert not errors,errors
        print(w,'passed')
        a.close()
    b.close()
