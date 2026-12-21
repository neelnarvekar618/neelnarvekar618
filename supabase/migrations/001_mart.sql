-- Apply once as the database owner in a dedicated MR MART project.
CREATE ROLE mart_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS;
CREATE SCHEMA mart;
REVOKE ALL ON SCHEMA mart FROM PUBLIC;
GRANT USAGE ON SCHEMA mart TO mart_runtime;
CREATE TABLE mart.settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE mart.products (
 id INTEGER PRIMARY KEY, name TEXT NOT NULL, unit TEXT NOT NULL,
 price INTEGER NOT NULL CHECK(price>0), stock INTEGER NOT NULL CHECK(stock>=0),
 revision INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE mart.sessions (
 token TEXT PRIMARY KEY, owner TEXT NOT NULL, expires BIGINT NOT NULL
);
CREATE TABLE mart.orders (
 code TEXT PRIMARY KEY, owner TEXT NOT NULL, request TEXT NOT NULL,
 slot BIGINT NOT NULL, created BIGINT NOT NULL, amount INTEGER NOT NULL CHECK(amount>0),
 method TEXT NOT NULL CHECK(method IN ('store','upi','card')),
 status TEXT NOT NULL CHECK(status IN ('Scheduled','Packing','Ready','Collected','Cancelled')),
 UNIQUE(owner,request)
);
CREATE INDEX IF NOT EXISTS by_customer ON mart.orders(owner,created DESC);
CREATE INDEX IF NOT EXISTS by_slot ON mart.orders(slot,status);
CREATE TABLE mart.lines (
 code TEXT REFERENCES mart.orders(code), product INTEGER REFERENCES mart.products(id),
 qty INTEGER NOT NULL CHECK(qty BETWEEN 1 AND 99), price INTEGER NOT NULL,
 PRIMARY KEY(code,product)
);
CREATE TABLE mart.events (
 id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, at BIGINT NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL
);

GRANT SELECT, INSERT ON mart.settings, mart.lines, mart.events TO mart_runtime;
GRANT SELECT, INSERT, UPDATE ON mart.products, mart.orders TO mart_runtime;
GRANT SELECT, INSERT, DELETE ON mart.sessions TO mart_runtime;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA mart TO mart_runtime;
ALTER TABLE mart.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY backend_only ON mart.products FOR ALL TO mart_runtime USING (true) WITH CHECK (true);
ALTER TABLE mart.events ENABLE ROW LEVEL SECURITY;
CREATE POLICY backend_only ON mart.events FOR ALL TO mart_runtime USING (true) WITH CHECK (true);
ALTER TABLE mart.settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY backend_only ON mart.settings FOR ALL TO mart_runtime USING (true) WITH CHECK (true);
ALTER TABLE mart.lines ENABLE ROW LEVEL SECURITY;
CREATE POLICY backend_only ON mart.lines FOR ALL TO mart_runtime USING (true) WITH CHECK (true);
ALTER TABLE mart.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY backend_only ON mart.orders FOR ALL TO mart_runtime USING (true) WITH CHECK (true);
ALTER TABLE mart.sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY backend_only ON mart.sessions FOR ALL TO mart_runtime USING (true) WITH CHECK (true);
