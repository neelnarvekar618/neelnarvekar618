# MR MART multi-branch release

## Run the demo

Use Node 24.14 or later in the 24.x line. Run `npm ci --ignore-scripts`, `npm test` and `npm run demo`. Open the URL printed in the terminal. The staff key printed by the local launcher is private. On Render the staff key is the service's ADMIN_KEY secret.

1. Open the branch picker and enter 400706 or use location. Distance sorting runs on the device. The two sample stores use approximate coordinates. The service area is a single matching PIN per branch. Delivery adds ₹39 in Nerul or ₹29 in Vashi. These are sample prices.
2. Browse without a login. Add milk, open the basket, then check out. Use sample data only. Demo OTP is 1234. Select a time, enter a sample delivery address and choose a simulated payment or cash at handover.
3. Open /admin in another tab. Select Nerul. Match the code, pack, mark ready, dispatch with a driver username and confirm delivery. Use My orders on the storefront to see the new status. For pickup, confirm collection after Ready.
4. Test changing a stock count separately in each store. The revision guard rejects a stale update. Cancelling an eligible order adds stock back only to its own branch.

## Deployment

Use separate demo and commercial databases. On a dedicated Supabase project, apply 001, 002 and 003 in order as the database owner. If 001 already exists, take a tested backup, stop old writers and apply only missing migrations. Migration 003 requires the draft UUID inventory table to be empty. It switches the active inventory to stable store codes and integer product IDs. The first launch copies legacy availability, prices and revisions to vashi once. Other production locations start with zero available units. The original products table remains the SKU reference. Do not run older writers against the upgraded database. For rollback restore the pre-upgrade snapshot and old build together after reconciling any later orders.

See SUPABASE.md for restricted mart_runtime access. PostgreSQL is authoritative. Redis holds sessions, rate limits and cached catalogs. Demo SQLite on Render is temporary and gets reset on restart or deployment. Set MODE, PUBLIC_ORIGIN or RENDER_EXTERNAL_URL, ADMIN_KEY, DATABASE_URL, REDIS_URL and the verification provider secrets before operating the hosted commercial configuration. A new production catalog needs verified prices and stock. Never reuse demo sessions or customer data.

Production requires BRANCHES_JSON, an array of records like the sample below. The first branch code must remain vashi for legacy orders. Keep codes stable. Replace examples with confirmed addresses, coordinates, fees and PIN coverage. The database tables branches and branch_staff from the foundation draft are inactive. Configuration is loaded from server environment variables.

```json
[{"id":"vashi","name":"Vashi","address":"Sample location","pin":"400703","lat":19.076,"lng":72.998,"fee":29}]
```

ADMIN_KEY has central access. STAFF_JSON is an array of objects with name, role, branch and key. Names are unique and use letters, digits, underscores or hyphens. Generate a separate private random key of at least 32 characters per staff member. Rotate credentials on removal. Managers control one branch, pickers advance packing and readiness, and drivers can see and complete their assigned orders. Use a configured driver name when dispatching outside demo mode. Restrict staff access to trusted staff and protect the admin route with an identity-aware proxy and MFA before launch.

## Razorpay test checkout

Only MODE=demo accepts the test gateway. Configure RAZORPAY_KEY_ID with a test key, RAZORPAY_KEY_SECRET and a distinct RAZORPAY_WEBHOOK_SECRET. Set the test webhook URL to the service origin followed by /api/payments/webhook. Subscribe to payment.captured. Enable automatic capture in the test account. Leave all three unset for the offline simulator. The production path only supports payment at handover.

The customer starts a test payment for an owned order. The server creates the INR order in paise. It verifies the checkout signature and fetches the captured payment, or processes a signed raw webhook. A pending hold blocks packing. A sweep every 30 seconds releases unpaid holds older than 15 minutes while the service runs. Repeat captures are idempotent. A capture after cancellation or expiry requires staff review. Review is a manual reconciliation state. No money is refunded automatically. Monitor review records and compare them against the gateway before closing an incident.

## Release checks

- Run npm test on a disposable database. The provider fixtures simulate Twilio, Textbelt and Razorpay. Set TEST_DATABASE_URL for tests/api.test.mjs and BRANCH_TEST_DATABASE_URL for tests/branches.test.mjs to fresh migrated PostgreSQL test databases. TEST_REDIS_URL enables shared state. Keep test URLs separate from live systems.
- With a disposable demo on port 3000 and the same ADMIN_KEY exported, run python test.py, python tests/admin.py and python tests/delivery.py with Playwright and Chromium installed. CHROMIUM can specify the executable.
- Before accepting public orders verify actual branch information, PIN coverage, store hours, catalog, staff identity and delivery handover procedures. Test real SMS delivery, provider sandbox payments, webhook retries, cancellation and refunds. Configure retention and purge for addresses, monitoring, backup restoration, alerts, and incident handling. Establish a verified live payment integration separately.
- Capacity remains unverified. Run concurrent mixed checkout, branch, stock and cancellation workloads against provisioned staging with an agreed peak and latency target. A million session keys alone do not measure shopper capacity. The dashboard displays up to 200 orders per branch. Test queue pagination needs and failover before expanding.

## Multi-page catalog

The demo includes 4,600 SKUs across 35 departments. The first 600 come from catalog.json. The additional 4,000 in assortment.mjs cover 800 product lines with five package, size or colour options per line. These are illustrative MR MART products with sample prices and quantities. No branch stock or prices have been imported from another retailer. Keep range and variant order stable to preserve existing order lines. Check product data, labels and imagery against actual inventory before sale. Existing product IDs stay fixed. The server verifies the original catalog prefix, then records a separate fingerprint for the expanded list. Restart the service after upgrading and reload old browser tabs to use the extended order format.

Open /shop for 24 items per page, /shop?page=192 for the final 16, /categories for departments, /offers for discounts, /recipes for bundles and /saved for favourites. Each category and product gets a direct URL. The basket, branch and favourites follow the browser between pages. Run tests/catalog.py on the disposable preview to check page navigation and the final SKU.

## Weekly market web app

Weekly list starts with three sample staples. The list editor saves item IDs and an optional rupee budget in local storage. Restock adds one available pack per missing item, keeps existing quantities and skips unavailable items. The basket compares its total including delivery fees with the chosen budget. The budget is advisory. Sign-out clears the server session while local shopping preferences remain on this browser.

The manifest and service worker support installation in compatible browsers over HTTPS. The worker caches only the offline message. Live prices, checkout, admin and order history require connectivity. The store serves its artwork, icons and type locally. No external AI or photo service is required. Run tests/weekly.py alongside the catalog and delivery browser tests using the disposable loopback demo.

## Walkable supermarket

Open /3d in a WebGL 2 browser. Use Find to move between three aisle layouts. Each loads 200 entries from the selected branch, with five departments and 40 products per department. Drag to look, hold the arrows to move, and tap the shelf to add one unit. Desktop controls include WASD, Q/E to rotate, R/F to tilt, Space to pick and C for the cart. Choose Review & checkout to return to the regular order and sign-in flow. Without WebGL, the list view at /shop uses the same basket.

The 3D renderer uses Three.js (MIT, /three-license.txt), local geometry and generated package illustrations. The display shows up to 12 packs in the trolley. Open the cart for every quantity and line total. Prices and stock reflect the catalog at entry. Checkout rechecks quantities and prices on the server. Reload after a branch inventory edit. New SKUs in production start at zero stock.

For a disposable local demo at http://127.0.0.1:3000, run `python tests/market.py` with Playwright and Chromium installed. Set CHROMIUM to an alternate Chromium executable if needed. This tests narrow and wide screens, jumping across all three aisle layouts, selecting a product directly, removing a unit and opening the login step.

## Roam from the customer homepage

Admin inventory pages contain up to 50 rows. Search and filtering run over all inventory records, and CSV export includes all filtered rows. The customer URL stays at / during the walk and checkout. Choose Roam the store from the hero or navigation, or select one of the three numbered entrances below the hero. Switch aisles with 01–03 or use Find for every department. Exit restores the homepage basket. Review & checkout opens the regular basket and login on the parent page. The separate /3d shortcut remains available.

Only /roam is frameable by this same origin. The parent checks the child window and origin before accepting exit, list or checkout actions. The child does not submit payment or order data to the parent. Run `python tests/roam.py` against a local disposable demo to check aisle switching, search and same-URL checkout.

## Continuous walkthrough

The default 600 SKUs occupy a shared MR MART floor. In Find, search all 4,600 SKUs or select a department. Locate swaps 40 items at a time into the rear right shelf in aisle 02 for extended ranges. Locating a Nuts & seeds item restores its original shelf. Cart quantities and the separate picking animation use independent labels to survive shelf changes. Walk across the front or back of the shelving to change aisles. Entry includes a brief automatic approach unless the device requests reduced motion. Auto walk starts the guided route. Pause walk holds the current position. Dragging, using manual movement, opening Find or picking a product returns control to the shopper. Turn toward the entrance near the numbered billing counters for the basket shortcut. The layout is illustrative and does not reproduce an actual branch floor plan.

Run `npm test` to sample all three tour paths and check shelf and counter clearances. Run `python tests/roam.py` on the disposable preview for the guided controls and shared checkout.

### Graphics

Aisle 02 puts produce at the front. The renderer uses instanced fruit and vegetable shapes, wooden crates, curved bottle labels, glass doors, a shadow under the trolley and a floor shader that approximates the overhead strip lights. Shelves facing away from the camera and displays hidden behind an aisle divider are culled. These are illustrative models and labels. Actual packaging and branch layouts can differ.
