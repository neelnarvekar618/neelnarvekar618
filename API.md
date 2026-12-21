# API and data reference

Use the same origin as the storefront. All browser POST requests require application/json and a matching Origin header. Request bodies are limited to 8 KiB. Browser cookies use HttpOnly, SameSite Strict and Secure on HTTPS. Keep credentials out of client-side code. All monetary values are integer INR, quantities are packs and times are UTC epoch milliseconds. The UI shows Indian Standard Time.

| Method and path | Access | Request or response |
| --- | --- | --- |
| GET /healthz | Public | Database and cache liveness, ok flag |
| GET /api/store | Public | demo, logged and product list with price, category, stock and revision |
| POST /api/otp | Public | phone as a 10-digit Indian mobile string. Returns challenge id. |
| POST /api/login | Challenge | id and code strings. Sets a 24-hour customer cookie. |
| POST /api/logout | Customer | Empty object. Removes session. |
| GET /api/orders | Customer | Last 30 orders, newest first. Each includes prices and quantities at checkout. |
| POST /api/orders | Customer | request UUID, time, amount, method, items. Returns the order with code. |
| POST /api/orders/change | Customer | code and status Cancelled, or code, status Reschedule and time. Only future Scheduled orders owned by the caller can change. |
| POST /api/admin/login | Staff | key string. Sets a separate one-hour admin cookie. |
| POST /api/admin/logout | Staff | Empty object. Invalidates staff session. |
| GET /api/admin/dashboard | Staff | Up to 200 orders, active first, all products and latest 100 events. Refresh for changes. |
| POST /api/admin/stock | Staff | id, revision, stock and price. Rejects a stale revision. |
| POST /api/admin/change | Staff | code and status. Valid next state or cancellation before collection. |

## Multi-branch contracts

Pass branch as a query parameter for store and dashboard reads, and as a JSON field for orders, staff changes and inventory edits. Default is vashi or the authenticated staff branch. A delivery order adds delivery (street address string) and pin (matching six-digit string). The server checks the total including the branch fee. For pickup omit delivery. Dispatch a Ready delivery with status Dispatch and a driver name. The next state is Out for delivery, then Delivered.

In gateway-enabled demo mode submit method razorpay, then POST /api/payments/start with code. Pass the response to Checkout. POST the returned razorpay_order_id, razorpay_payment_id and razorpay_signature to /api/payments/verify. The signed server webhook is exempt from browser Origin rules and accepts up to 64 KiB. See [RELEASE.md](RELEASE.md).

## Contracts

For a new order use the current store response. Create one request UUID per checkout. Retain it across retries. Example browser-side payload for two packs of milk at the original price, using a selected slot and catalog returned by the store API.

```js
const payload = {
  request: crypto.randomUUID(),
  time: Number(selectedSlot),
  amount: 2 * products[2].price,
  method: "store",
  items: products.map(product => product.id === 2 ? 2 : 0)
}
```

A basket must contain all 4,600 indexed quantities, each from 0 to 99, with at least one positive. Methods upi and card are restricted to demo mode. The server checks totals and reduces stock in one immediate transaction. Retrying the same request and details returns the existing order. On a network failure check My orders before creating a new request.

Pickup times start every half hour from 09:00 through 20:30 IST. The minimum lead time is 30 minutes and the window is less than 48 hours. Each slot admits 20 noncancelled orders. The server verifies availability at submission.

Scheduled → Packing → Ready → Collected. Staff confirm collection and counter payment together. A cancellation before collection restores stock inside the same transaction. Customers can only cancel or reschedule before packing and before the slot starts. Staff may also cancel during Packing or Ready. No live refund is issued.

Errors carry a JSON error string. Handle 400 validation, 401 missing or expired session, 403 origin or content type, 404 unavailable order, 409 stale stock, price, slot or state, 413 body size, 429 throttling, 503 SMS outage and 500 unexpected failure. A challenge expires after five minutes or five attempts. With Redis, session tokens, challenges and throttles persist across API restarts until expiry or Redis data loss. With the local fallback, restarting clears challenges and throttles.

## Storage

| Table | Role |
| --- | --- |
| settings | Mode, schema marker, catalog and identity fingerprints |
| products | Stable ID, name, unit and legacy seed data |
| branch_inventory | Branch SKU, price in paise, available quantity and edit revision |
| sessions | Hashed cookie token, owner key and expiry |
| orders | Unique pickup code, owner, request key, slot, creation time, amount, method and state |
| lines | One row per order and product with quantity and unit price snapshot |
| events | Timestamp, actor role, action and details for inventory and order changes |

In production the server derives the customer ID with a keyed HMAC of the normalized phone number. The verification provider receives the number. The application holds it briefly for the pending challenge. Demo logins use random identities. Admin sessions without Redis are invalidated at process start. See supabase/migrations/001_mart.sql for PostgreSQL and schema.sql for constraints and indexes.

### Textbelt mode

The server sends a random six-digit code to the validated +91 number. Only the challenge ID is returned to the browser. A keyed digest binds the code to that challenge in process memory. Codes expire after five minutes, allow five attempts and are consumed on success. On a restart, pending challenges expire. The demo code is invalid in production. Textbelt quota failures return HTTP 429, without switching providers.
