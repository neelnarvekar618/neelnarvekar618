# Redis and PostgreSQL capacity notes

## Connection and consistency

Set REDIS_URL on the server only. Use a dedicated Redis 7+ or compatible Valkey service with TLS (rediss://), a standalone endpoint, an isolated network and a noeviction memory policy. The app also accepts plain Redis on loopback or the private Render red-* hostname on port 6379 inside Render. Use the same workspace and region. Never expose an unauthenticated Redis endpoint publicly. Keep REDIS_URL, MODE, origin and key configuration consistent on all workers.

Set DATABASE_URL for Supabase PostgreSQL. Without it, the preview can use temporary SQLite via DB_PATH. Never scale SQLite horizontally. Without REDIS_URL the local fallback uses database sessions and process-local OTP and rate-limit state. npm run demo intentionally strips both connection URLs.

- GET /api/store checks Redis before querying products. A miss loads the database once per worker for overlapping requests. Catalog entries expire after ten seconds. A generation counter prevents an old read from repopulating the cache after invalidation.
- Inventory edits, checkout, cancellation and rescheduling commit in the database before invalidation. PostgreSQL checks ownership, stock, total, idempotency and slot capacity. A stale preview cannot override the final checkout checks.
- Customer sessions live for 24 hours and staff sessions for one hour. The shared cache also stores OTP challenges for five minutes, including a phone number and code digest for Textbelt. Restrict network access and avoid sensitive logs. Rotating ADMIN_KEY changes the namespace and invalidates all sessions. Redis loss requires signing in again.
- If configured Redis fails, anonymous catalog reads can use the database. Authenticated operations and throttled writes fail closed. Health becomes unavailable. Alert on cache errors, latency, rejected connections, used memory, miss rate, database saturation and queue age.
- PostgreSQL uses five connections per process. Size the total connection budget across replicas against the pooler's limits. Transactions lock a request identifier, pickup slot and purchased product rows. Unrelated baskets can proceed independently. Hot items and popular slots can still cause contention.

## Measured local experiment

The bundled tests/session-benchmark.mjs was run on disposable loopback Redis 7.4.2, PostgreSQL and Node 24. The script created 1,000,000 synthetic session keys with 24-hour expiry. Redis reported a memory increase of 267.8 MiB. The script then issued 10,000 authenticated GET /api/store requests with 50 concurrent clients, returning all 24 products. One local run produced 6,094 requests/s, 15.34 ms p95, 24.70 ms p99 and zero failures.

This is a catalog microbenchmark. It excludes public network latency, TLS, mobile rendering, real registration, SMS, payments and sustained order writes. One million stored keys do not represent a million concurrent users. Free hosting is for demonstration only. Do not use the measured memory delta as a production allocation.

For reproduction, use an empty temporary local PostgreSQL database with the migration applied and dedicated empty Redis. Start the server with MODE=demo, PUBLIC_ORIGIN=http://127.0.0.1:3000, HOST=127.0.0.1, PORT=3000, a random ADMIN_KEY and loopback DATABASE_URL and REDIS_URL using 127.0.0.1. In another terminal with identical variables run node tests/session-benchmark.mjs. Reserve at least 1 GiB free and destroy the disposable services afterwards. Never run against shared data.

## Before high-volume launch

1. Establish peak concurrent shoppers, browse-to-order ratio, basket size, store count and acceptable response time. The business rule of 20 orders per half hour across 24 daily slots limits one shop to 480 pickup orders per day.
2. Provision appropriately sized PostgreSQL, connection pooling and Redis availability. Use trusted edge IP forwarding, bot controls, CDN-hosted static assets and monitored SMS capacity. Textbelt free mode is unsuitable for sustained customer sign-ins.
3. Exercise a staging environment with realistic catalog reads, stock contention, booking, cancellations, staff workflows, failover and long-running traffic. Monitor latency percentiles, errors, lock waits, memory and billing. Verify no overselling or duplicate orders.
4. Add store-level partitions, operational capacity and paginated order management as volume grows. Use a provider-backed payment workflow before online settlement. No ten-lakh concurrent checkout claim is supported.
