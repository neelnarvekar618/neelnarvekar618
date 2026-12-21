# Deployment and operations

## Configuration

Run one Node 24 process. Use DATABASE_URL for Supabase, or DB_PATH for a standalone SQLite instance. The server reads environment variables at startup. It refuses mismatched database mode, identity key or catalog fingerprint. Keep all real secrets outside Git. Use the platform's secret store. Generate two independent keys with a password manager or run this command twice.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

| Setting | Meaning |
| --- | --- |
| MODE | Set production for real orders. Use demo only for isolated previews. |
| PUBLIC_ORIGIN | Exact HTTPS URL without a trailing slash. Defaults to RENDER_EXTERNAL_URL. Set explicitly for a custom domain. Redirect all other hosts to it. |
| HOST, PORT | Defaults to 0.0.0.0 and 3000. Render supplies PORT. |
| DATABASE_URL | Server-only PostgreSQL URI with the mart_runtime role. Takes precedence over DB_PATH. See SUPABASE.md. |
| DB_PATH | Absolute file path in persistent storage, e.g. /var/data/mart.sqlite. Never reuse a demo database. |
| ADMIN_KEY | High-entropy staff secret, at least 32 characters. Rotate by replacing the secret and restarting. |
| PHONE_KEY | Independent, stable secret of at least 32 characters. Protect it alongside backups. Changing it breaks identity continuity. |
| SMS_PROVIDER | Set textbelt for the free trial or twilio for Twilio Verify. Existing production installs without this variable retain Twilio. |
| TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SID | Server credentials and Verify service SID. Required only with Twilio. Configure SMS routing, sender approval and spend controls with the provider. |
| TRUST_PROXY | Default 0. Use 1 only behind a trusted edge that sets the rightmost forwarded IP and blocks direct traffic. Otherwise limits may be shared by all users behind the proxy. |

## Textbelt trial

Set `MODE=production` and `SMS_PROVIDER=textbelt` in the **web service** environment. Keep a database connection, ADMIN_KEY, PHONE_KEY and HTTPS configured as above. The static frontend cannot deliver SMS. Restart the service. The shared free key is built in and the server never switches to a paid key. For local testing without real SMS use `npm run demo`.

- Textbelt advertises one free SMS daily. Shared egress addresses, provider filtering and carrier restrictions can prevent delivery. Use a consenting recipient. The provider receives the phone number and message, including the short-lived code.
- An accepted request does not prove handset delivery. A quota rejection returns 429. A service error returns 503. There is no alternate login or paid retry. Avoid requesting a second code during the trial.
- To switch back, configure all three Twilio secrets and set SMS_PROVIDER to twilio before restarting. Do not rely on the trial for customer traffic.

[Textbelt API](https://docs.textbelt.com/) · [Country coverage](https://textbelt.com/faq/) · [Free allowance](https://textbelt.com/)

## Render

1. Follow SUPABASE.md to apply the migration in a dedicated project. Configure DATABASE_URL and REDIS_URL as server secrets. See SCALE.md. The blueprint uses a free Node web service with external PostgreSQL. No Render disk is required.
2. Deploy the mr-mart-fullstack branch. Run npm ci --ignore-scripts && npm test for build and node server.mjs for start. Confirm the /healthz check and the HTTPS origin. The blueprint generates staff and phone keys. Keep these private. Verify service costs before provisioning. 
3. Confirm HTTPS and the canonical origin. Verify SMS using an approved phone and check both valid and invalid codes. Verify the admin key privately. Do not share credentials with reviewers.
4. The initial production catalog has zero available stock. Verify branding, product information, price, pickup hours and business policies before publishing. Enter the correct stock through Inventory. Submit a controlled counter-payment order and reconcile inventory. Only open traffic after review.

## Docker alternative

Copy .env.example to a private .env and fill it. Keep a TLS reverse proxy in front of the app. The container runs as the node user. Ensure the data mount is writable by that user.

```sh
docker build -t mr-mart:1 .
docker volume create mr-mart-data
docker run -d --name mart --env-file .env --restart unless-stopped -p 127.0.0.1:3000:3000 -v mr-mart-data:/var/data mr-mart:1
```

## Monitoring and recovery

Monitor HTTP errors, latency, disk space, SMS costs, oldest unfulfilled pickup and backup age. GET /healthz verifies that SQLite responds. It does not verify delivery of SMS. A disk-backed single instance can have downtime during a release.

For Supabase use PostgreSQL backups and recovery, including tests on a separate staging project. The following SQLite steps apply only when DATABASE_URL is unset. Set DB_PATH to the running database file. Use a fresh destination for each snapshot.

```sh
DB_PATH=/var/data/mart.sqlite node backup.mjs /var/data/backup-001.sqlite
```

The backup utility checks SQLite integrity. Encrypt snapshots and copy them off-host regularly with separate access controls. A snapshot on the same disk alone cannot protect against disk loss.

For restoration, stop writes and stop the app. Preserve the original database directory, including WAL and SHM files. Restore the verified snapshot to a clean directory and update DB_PATH. Restore the original PHONE_KEY and matching catalog. Invalidate sessions on the restored copy with DELETE FROM sessions before restarting. Check counts, recent orders and inventory against the last known state. Reconcile any orders accepted after the backup before resuming trade. Roll back code with a matching snapshot only when schema changes require it.

## Release checks and limits

- npm test runs isolated API tests, including a production configuration with a stubbed SMS endpoint. No SMS is sent. The tests use loopback ports 38477, 38478 and 38479.
- For browser tests, install Python Playwright and Chromium. Start a disposable local demo, then run python test.py. Set CHROMIUM if using an existing executable. Run python tests/admin.py with ADMIN_KEY set to the temporary demo key. The staff test writes sample inventory. Never run either test against a real store.
- Before a commercial launch, verify provider delivery and spending limits, perform independent security and concurrency testing, configure a trusted edge and restrict staff access with an identity-aware proxy and MFA. The app uses a single shared staff key. Activity events distinguish roles, not individual employees.
- Review privacy disclosures, retention and customer support procedures. The server keeps purchase records until the operator removes them. Phone identifiers are pseudonymous. Browser baskets persist on shared devices.
- Use database migrations for future catalog or schema changes. Stable product IDs currently correspond to array positions. Test restore on staging. Move to a managed transactional database, shared rate limiting and centralized session management before multi-instance scaling.
- The existing demo payment flow is not a payment processor. For online settlement add provider checkout, signed webhooks, server-side amount verification, settlement reconciliation and refund testing before enabling live transactions.

[Render persistent disks](https://render.com/docs/disks) · [Twilio Verify send](https://www.twilio.com/docs/verify/api/verification) · [Twilio Verify check](https://www.twilio.com/docs/verify/api/verification-check)
