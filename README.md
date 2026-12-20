# MR MART Vashi | Full-stack pickup store

Responsive storefront, Node.js HTTP API, Supabase PostgreSQL backend with a local SQLite fallback and staff dashboard for one grocery store. The public interview URL serves the earlier frontend. Run this branch to demonstrate the database and admin features.

## Start the local demo

Use Node.js 24.14 or newer in the 24.x series. Install the locked dependencies first. Open a terminal in the extracted project directory.

```sh
npm ci --ignore-scripts
npm test
npm run demo
```

1. Open http://127.0.0.1:3000/ and http://127.0.0.1:3000/admin in two tabs. Use the same host spelling. The server checks the browser origin.
2. Enter the randomly generated staff key printed in the terminal. Keep the terminal and key out of a screen share. Restarting the demo rotates this key and closes staff sessions.
3. Browse as a guest. Add two packs of milk and check the ₹132 basket on a fresh database. Enter a sample number such as 9876543210. Use 1234 only in demo mode. Pick a time, simulate a payment decline, then retry.
4. In the dashboard, refresh Pickups and match the code. Inventory shows two fewer milk packs. Mark Packing, then Ready. Confirm collection only after a simulated handover.
5. Place a second order. Before packing begins, demonstrate a customer reschedule or cancellation. Check stock and the activity log. Refresh the browser or restart Node to show persistence.

To reset, stop the local server and move the entire data directory to a safe location. The next demo starts with 50 packs per product. The demo gives each login a new anonymous customer identity. Reopening the same session retains orders. Signing out ends access to that customer's demo history.

## System boundaries

- The browser handles filters, product details, favourites, recipes, basket and dialogs. Basket and favourites stay on the device. Order and stock records live on the server.
- The API calculates totals using integer rupees, enforces ownership, reserves stock, and stores prices at purchase time. Checkout does not accept an arbitrary paid flag.
- Demo mode permits simulated UPI/card approvals, declines, retries and refunds. Production enforces SMS verification through Textbelt or Twilio Verify and accepts counter payment only. There is no live acquiring bank, online gateway or automatic refund integration.
- This is a single-instance web release. It has no native mobile apps or demonstrated capacity for ten lakh users.

For hosted inventory see [SUPABASE.md](SUPABASE.md). See [OPERATIONS.md](OPERATIONS.md) for deployment, restore and release checks. See [API.md](API.md) for contracts, data and order states.

## Free SMS option

The supplied Render blueprint and .env.example select **SMS_PROVIDER=textbelt**. This uses the free Textbelt key for a low-volume trial with Indian mobile numbers. The provider offers one free text per day. Delivery and shared-host quota are not guaranteed. For hosted inventory see [SUPABASE.md](SUPABASE.md). See [OPERATIONS.md](OPERATIONS.md) before enabling real traffic. The local demo always uses 1234 without sending SMS.

See [SCALE.md](SCALE.md) for the Redis-first catalog and local session benchmark.
