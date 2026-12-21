CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS products (
 id INTEGER PRIMARY KEY, name TEXT NOT NULL, unit TEXT NOT NULL,
 price INTEGER NOT NULL CHECK(price>0), stock INTEGER NOT NULL CHECK(stock>=0),
 revision INTEGER NOT NULL DEFAULT 0
) STRICT;
CREATE TABLE IF NOT EXISTS sessions (
 token TEXT PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS orders (
 code TEXT PRIMARY KEY, owner TEXT NOT NULL, request TEXT NOT NULL,
 slot INTEGER NOT NULL, created INTEGER NOT NULL, amount INTEGER NOT NULL CHECK(amount>0),
 method TEXT NOT NULL CHECK(method IN ('store','upi','card')),
 status TEXT NOT NULL CHECK(status IN ('Scheduled','Packing','Ready','Collected','Cancelled')),
 UNIQUE(owner,request)
) STRICT;
CREATE INDEX IF NOT EXISTS by_customer ON orders(owner,created DESC);
CREATE INDEX IF NOT EXISTS by_slot ON orders(slot,status);
CREATE TABLE IF NOT EXISTS lines (
 code TEXT REFERENCES orders(code), product INTEGER REFERENCES products(id),
 qty INTEGER NOT NULL CHECK(qty BETWEEN 1 AND 99), price INTEGER NOT NULL,
 PRIMARY KEY(code,product)
) STRICT;
CREATE TABLE IF NOT EXISTS events (
 id INTEGER PRIMARY KEY, at INTEGER NOT NULL, actor TEXT NOT NULL, action TEXT NOT NULL, detail TEXT NOT NULL
) STRICT;
CREATE TABLE IF NOT EXISTS branch_inventory (
 branch_id TEXT NOT NULL, sku INTEGER NOT NULL REFERENCES products(id),
 quantity INTEGER NOT NULL CHECK(quantity>=0), price_paise INTEGER NOT NULL CHECK(price_paise>0),
 revision INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(branch_id,sku)
) STRICT;
