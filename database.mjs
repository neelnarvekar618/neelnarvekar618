import { AsyncLocalStorage } from "node:async_hooks";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname } from "node:path";
import pg from "pg";

const env = process.env;
export const postgres = Boolean(env.DATABASE_URL);
const context = new AsyncLocalStorage();
let pool, sqlite;
if (postgres) {
  const url = new URL(env.DATABASE_URL);
  if (
    !["postgresql:", "postgres:"].includes(url.protocol) ||
    url.search ||
    url.hash
  )
    throw Error("Use a PostgreSQL URL without query parameters");
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  const ssl = loopback
    ? false
    : {
        rejectUnauthorized: true,
        ...(env.PG_CA_BASE64
          ? { ca: Buffer.from(env.PG_CA_BASE64, "base64").toString() }
          : {}),
      };
  pg.types.setTypeParser(20, (v) => {
    const n = Number(v);
    if (!Number.isSafeInteger(n)) throw Error("Integer out of range");
    return n;
  });
  pool = new pg.Pool({
    connectionString: env.DATABASE_URL,
    ssl,
    max: 5,
    connectionTimeoutMillis: 7000,
    idleTimeoutMillis: 15000,
    statement_timeout: 12000,
  });
  pool.on("error", (err) =>
    console.error("Database connection failed", err.code),
  );
} else {
  if (!env.DB_PATH) throw Error("Missing DB_PATH or DATABASE_URL");
  process.umask(0o077);
  mkdirSync(dirname(env.DB_PATH), { recursive: true });
  sqlite = new DatabaseSync(env.DB_PATH);
  sqlite.exec(
    "PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;",
  );
  sqlite.exec(readFileSync(new URL("schema.sql", import.meta.url), "utf8"));
  sqlite.exec("BEGIN IMMEDIATE");
  for (const [table, columns] of Object.entries({
    orders: {
      branch: "TEXT NOT NULL DEFAULT 'vashi'",
      delivery: "TEXT NOT NULL DEFAULT ''",
      fee: "INTEGER NOT NULL DEFAULT 0",
      driver: "TEXT NOT NULL DEFAULT ''",
      payment: "TEXT NOT NULL DEFAULT 'offline'",
      gateway: "TEXT",
      capture: "TEXT",
    },
    events: { branch: "TEXT NOT NULL DEFAULT 'vashi'" },
  })) {
    const existing = sqlite.prepare("PRAGMA table_info(" + table + ")").all();
    for (const [name, type] of Object.entries(columns))
      if (!existing.some((c) => c.name === name))
        sqlite.exec(
          "ALTER TABLE " + table + " ADD COLUMN " + name + " " + type,
        );
  }
  for (const index of [
    "UNIQUE INDEX gateway_order ON orders(gateway)",
    "UNIQUE INDEX payment_ref ON orders(capture)",
    "INDEX branch_slot ON orders(branch,slot,status)",
    "INDEX pending_payment ON orders(payment,created)",
    "INDEX branch_log ON events(branch,id)",
  ])
    sqlite.exec("CREATE " + index.replace("INDEX ", "INDEX IF NOT EXISTS "));
  sqlite.exec("COMMIT");
}
function execute(sql, args) {
  if (!postgres) {
    const q = sqlite.prepare(sql);
    return q.columns().length
      ? { rows: q.all(...args) }
      : { rowCount: q.run(...args).changes };
  }
  let i = 0;
  const query = sql
    .replace(/\?/g, () => "$" + ++i)
    .replace(
      /\b(FROM|INTO|UPDATE) (settings|products|branch_inventory|sessions|orders|lines|events)\b/gi,
      "$1 mart.$2",
    );
  return (context.getStore() || pool).query(query, args);
}
export async function run(sql, ...args) {
  return (await execute(sql, args)).rowCount;
}
export async function all(sql, ...args) {
  return (await execute(sql, args)).rows;
}
export async function one(sql, ...args) {
  return (await all(sql, ...args))[0];
}
export async function atomic(fn) {
  if (!postgres) {
    sqlite.exec("BEGIN IMMEDIATE");
    try {
      const result = await fn();
      sqlite.exec("COMMIT");
      return result;
    } catch (e) {
      sqlite.exec("ROLLBACK");
      throw e;
    }
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const result = await context.run(client, fn);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
export const close = () => (postgres ? pool.end() : sqlite.close());
