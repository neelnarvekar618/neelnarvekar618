# Supabase setup for MR MART

The admin panel and checkout share the same Node API. The database connection belongs only on the server. No Supabase credentials go into public files, browser storage, Git, screenshots or chat.

## Provision a fresh store

1. Use an empty Supabase project dedicated to MR MART. Separate demo and production projects. Run all three SQL files under supabase/migrations in numerical order once through the SQL editor as the project owner. The migrations create tables in a private mart schema and a restricted mart_runtime login with no initial password. Leave the schema out of the Data API exposed schemas list. Row-level security permits only the backend role. Staff and customer access checks are enforced by the API.
2. From a trusted psql connection as the project owner use the interactive command `\password mart_runtime` to set a strong unique password. Keep it in a secret manager. Avoid pasting passwords into SQL history.
3. Copy the Session pooler URI from Supabase Connect. For the username, change postgres.PROJECT_REF to mart_runtime.PROJECT_REF. Use the assigned host and port 5432. Example template only:

```text
postgresql://mart_runtime.PROJECT_REF:URL_ENCODED_PASSWORD@SESSION_POOLER_HOST:5432/postgres
```

4. In Render Environment set DATABASE_URL to the resulting URI with no query string. Remove DB_PATH for a hosted installation. The server verifies TLS certificates for remote databases. If necessary, supply the base64-encoded database CA certificate as PG_CA_BASE64. Do not disable verification. Direct connections can use mart_runtime at the project's direct host if IPv6 is available.
5. Set NODE_VERSION to 24, ADMIN_KEY to a unique random secret of at least 32 characters, and MODE to demo for a preview or production for a real installation. Follow RELEASE.md for BRANCHES_JSON, Redis and staff access. For production set PHONE_KEY and SMS_PROVIDER as described in OPERATIONS.md. The first start binds the database to that mode and catalog. It seeds 600 products with 50 units each in Vashi and 35 in Nerul in demo mode or zero units in production. Subsequent starts preserve edits. No existing SQLite orders are imported.
6. Open /admin, enter the private staff key and confirm the header shows PostgreSQL. Use Inventory to set an available quantity and price, then Save. Reload and verify the storefront value. Confirm an order decreases stock, a cancellation reverses it and a stale edit returns a conflict. Recheck the database after redeployment.

## Staff workflow

- Filter by SKU, category or stock level. Low stock in the filter means 1–5 units. The dashboard alert includes sold-out products.
- Receive adds incoming packs to the displayed count. Review and Save before switching views. Each save checks the revision. Refresh on a conflict. CSV export uses saved values for the current filters.
- Orders shows the first 200 orders, prioritizing open slots. Activity shows the latest 100 changes, including stock movements and price changes. Refresh to pull new data.
- Staff sessions end after one hour or a server restart. Use the Environment page to rotate ADMIN_KEY and restart. Never share the key with customers.

## Verification

Run npm ci --ignore-scripts and npm test for local SQLite and SMS stub tests. Run the migration on a fresh disposable PostgreSQL database and set TEST_DATABASE_URL only for node --test tests/api.test.mjs to run the purchase and concurrency suite there. This test writes demo orders and changes stock. Do not use a live project. The normal test suite does not use DATABASE_URL. The local npm run demo command always selects SQLite.

The backend uses parameterized queries, a five-connection pool and transaction-scoped locks by checkout request and pickup slot plus row locks for order changes and inventory. Configure REDIS_URL for shared OTP challenges, sessions, rate limits and catalog caching. Read SCALE.md for test scope and throughput constraints. Use database backups before upgrades. The SQLite backup script cannot back up PostgreSQL.

[Supabase connection documentation](https://supabase.com/docs/guides/database/connecting-to-postgres)
