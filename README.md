# MR MART Vashi
An independent grocery pickup concept by Neel Narvekar. This branch is a standalone frontend. The profile on main is separate.

## Try the demo
Open public/index.html or run `python -m http.server 8080 --directory public`. Visit http://localhost:8080.

1. Browse 24 groceries in five categories. Search, compare prices, sort offers or save a favourite.
2. Open a product or add a recipe's ingredients. Adjust quantities to see the savings and total.
3. At checkout enter a sample Indian mobile number and use demo OTP 1234. Choose a half-hour slot in Indian Standard Time. Simulate UPI or card approval, test a decline and retry, or pay at pickup. Confirm to generate a sample pickup code.
4. Use My pickups to reschedule, cancel or rebuild a basket.

## Deployment
Use a Render static site with the mr-mart-vashi branch and public as the publish directory. The Render blueprint declares the same configuration. No application server, build dependencies, credentials or environment variables are needed.

## Checks
Install Python Playwright, run `playwright install chromium`, then `python test.py`. Set CHROMIUM to use a local executable. The suite covers widths 320, 390, 768, 1024 and 1440.

## Scope
All prices, pickup windows, recipes and product information are illustrative. Basket, favourites and the last 30 demo orders stay in browser storage when available. Clear site data to reset. No real inventory, payment, fulfilment or account integration. AI-generated grocery imagery. DM Sans is distributed with its license in public/FONT-LICENSE.txt.

This browser-only simulation uses a session flag. No SMS, real authentication or payment processing occurs. No phone number or OTP is stored. Use the logout link in a nonempty basket to repeat checkout as a guest.
