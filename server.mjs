import * as cache from "./cache.mjs";
import { sendCode, matches } from "./textbelt.mjs";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";

import {
  randomBytes,
  createHash,
  createHmac,
  timingSafeEqual,
} from "node:crypto";
import { one, all, run, atomic, close, postgres } from "./database.mjs";
import seed from "./catalog.json" with { type: "json" };
const env = process.env,
  demo = env.MODE === "demo",
  port = Number(env.PORT || 3000),
  origin = env.PUBLIC_ORIGIN || env.RENDER_EXTERNAL_URL;
const read = (name) => readFileSync(new URL(name, import.meta.url));
const provider = demo ? "demo" : (env.SMS_PROVIDER ?? "twilio");
if (!demo && !["textbelt", "twilio"].includes(provider))
  throw Error("Invalid SMS_PROVIDER");
const required = [
  "ADMIN_KEY",
  ...(demo ? [] : ["PHONE_KEY"]),
  ...(provider === "twilio"
    ? ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_VERIFY_SID"]
    : []),
];
for (const k of required) if (!env[k]?.trim()) throw Error("Missing " + k);
if (
  !["production", "demo"].includes(env.MODE) ||
  env.ADMIN_KEY.length < 32 ||
  (!demo && (env.PHONE_KEY.length < 32 || env.PHONE_KEY === env.ADMIN_KEY))
)
  throw Error("Check MODE and independent key lengths");
if (
  !origin ||
  new URL(origin).origin !== origin ||
  (!origin.startsWith("https://") &&
    !(demo && /^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)))
)
  throw Error("Use a canonical HTTPS origin or loopback demo URL");
const hash = (x) => createHash("sha256").update(x).digest("hex");
await atomic(async () => {
  const markers = {
    mode: env.MODE,
    version: "1",
    catalog: hash(JSON.stringify(seed)),
    identity: demo ? "local" : hash(env.PHONE_KEY),
  };
  for (const [k, v] of Object.entries(markers)) {
    await run("INSERT INTO settings VALUES(?,?) ON CONFLICT DO NOTHING", k, v);
    if ((await one("SELECT value FROM settings WHERE key=?", k)).value !== v)
      throw Error("Database mismatch: " + k);
  }
  for (const [id, [name, unit, price]] of seed.entries()) {
    await run(
      "INSERT INTO products(id,name,unit,price,stock) VALUES(?,?,?,?,?) ON CONFLICT DO NOTHING",
      id,
      name,
      unit,
      price,
      demo ? 50 : 0,
    );
  }
  if (!cache.shared) await run("DELETE FROM sessions WHERE owner='admin'");
});
await cache.invalidate();
const products = async () =>
  (await all("SELECT * FROM products ORDER BY id")).map((p) => ({
    ...p,
    category: seed[p.id][4],
    listPrice: seed[p.id][3],
  }));
const token = () => randomBytes(32).toString("hex");
function check(ok, status = 400, message = "Invalid request") {
  if (!ok) throw Object.assign(Error(message), { http: status });
}
async function log(actor, action, detail) {
  await run(
    "INSERT INTO events(at,actor,action,detail) VALUES(?,?,?,?)",
    Date.now(),
    actor,
    action,
    JSON.stringify(detail),
  );
}
const limits = new Map(),
  challenges = new Map();
async function limit(key, max, period = 60000) {
  if (cache.shared)
    return check(
      !(await cache.throttled(hash(key), max, period)),
      429,
      "Too many requests. Please wait and try again.",
    );
  const now = Date.now();
  let b = limits.get(key);
  if (!b || b.until <= now) {
    b = { until: now + period, count: 0 };
    limits.set(key, b);
  }
  check(++b.count <= max, 429, "Too many requests. Please wait and try again.");
}
function purge() {
  void run("DELETE FROM sessions WHERE expires<=?", Date.now()).catch(() =>
    console.error("Session cleanup failed"),
  );
}
setInterval(() => {
  for (const map of [limits, challenges])
    for (const [k, b] of map) if (b.until <= Date.now()) map.delete(k);
  if (!cache.shared) purge();
}, 60000).unref();
async function twilio(phone, code) {
  const op = code ? "VerificationCheck" : "Verifications";
  let result;
  try {
    const r = await fetch(
      "https://verify.twilio.com/v2/Services/" +
        encodeURIComponent(env.TWILIO_VERIFY_SID) +
        "/" +
        op,
      {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(9000),
        headers: {
          Authorization:
            "Basic " +
            Buffer.from(
              env.TWILIO_ACCOUNT_SID + ":" + env.TWILIO_AUTH_TOKEN,
            ).toString("base64"),
        },
        body: new URLSearchParams({
          To: "+91" + phone,
          ...(code ? { Code: code } : { Channel: "sms" }),
        }),
      },
    );
    if (code && r.status === 404) return false;
    if (!r.ok) throw Error();
    result = await r.json();
  } catch {
    check(false, 503, "SMS verification unavailable. Try again later.");
  }
  return result.status === (code ? "approved" : "pending");
}
async function validSlot(t, except = "") {
  const now = Date.now(),
    hour = new Date(t + 19800000).getUTCHours();
  check(
    Number.isSafeInteger(t) &&
      t % 1800000 === 0 &&
      t >= now + 1800000 &&
      t < now + 172800000 &&
      hour >= 9 &&
      hour < 21,
    409,
    "Choose another pickup time.",
  );
  if (postgres) await one("SELECT pg_advisory_xact_lock(202,?)", t / 1800000);
  check(
    (
      await one(
        "SELECT count(*) n FROM orders WHERE slot=? AND status!='Cancelled' AND code!=?",
        t,
        except,
      )
    ).n < 20,
    409,
    "Slot full. Choose another time.",
  );
}
async function detailedOrders(rows) {
  if (!rows.length) return [];
  const lines = await all(
    "SELECT * FROM lines WHERE code IN (" + rows.map(() => "?").join(",") + ")",
    ...rows.map((o) => o.code),
  );
  const groups = Map.groupBy(lines, (l) => l.code);
  return Promise.all(rows.map((o) => details(o, groups.get(o.code) || [])));
}
async function details(o, lines) {
  const items = seed.map(() => 0),
    prices = seed.map(() => 0);
  for (const l of lines ||
    (await all("SELECT * FROM lines WHERE code=?", o.code))) {
    items[l.product] = l.qty;
    prices[l.product] = l.price;
  }
  return {
    code: o.code,
    time: o.slot,
    method: o.method,
    status: o.status,
    cancelled: o.status === "Cancelled",
    amount: o.amount,
    items,
    prices,
    created: o.created,
  };
}
async function place(owner, b) {
  check(typeof b.request === "string" && /^[a-z0-9-]{16,64}$/i.test(b.request));
  if (postgres)
    await one(
      "SELECT pg_advisory_xact_lock(201,hashtext(?))",
      owner + b.request,
    );
  const prior = await one(
    "SELECT * FROM orders WHERE owner=? AND request=?",
    owner,
    b.request,
  );
  if (prior) {
    const prev = await details(prior);
    check(
      b.time === prev.time &&
        b.method === prev.method &&
        b.amount === prev.amount &&
        JSON.stringify(b.items) === JSON.stringify(prev.items),
      409,
      "Request already used.",
    );
    return prev;
  }
  check((demo ? ["upi", "card", "store"] : ["store"]).includes(b.method));
  check(
    Array.isArray(b.items) &&
      b.items.length === seed.length &&
      b.items.every((v) => Number.isInteger(v) && v >= 0 && v <= 99) &&
      b.items.some(Boolean),
  );
  await validSlot(b.time);
  if (postgres) {
    const chosen = seed.map((_, i) => i).filter((i) => b.items[i]);
    await all(
      "SELECT id FROM products WHERE id IN (" +
        chosen.map(() => "?").join(",") +
        ") ORDER BY id FOR UPDATE",
      ...chosen,
    );
  }
  const list = await products(),
    amount = list.reduce((sum, p) => sum + p.price * b.items[p.id], 0);
  check(b.amount === amount, 409, "Prices changed. Refresh your basket.");
  const code = randomBytes(6).toString("hex").toUpperCase();
  await run(
    "INSERT INTO orders VALUES(?,?,?,?,?,?,?,'Scheduled')",
    code,
    owner,
    b.request,
    b.time,
    Date.now(),
    amount,
    b.method,
  );
  for (const p of list) {
    const q = b.items[p.id];
    if (!q) continue;
    check(
      await run(
        "UPDATE products SET stock=stock-?, revision=revision+1 WHERE id=? AND stock>=?",
        q,
        p.id,
        q,
      ),
      409,
      p.name + " has insufficient stock.",
    );
    await run("INSERT INTO lines VALUES(?,?,?,?)", code, p.id, q, p.price);
  }
  await log("customer", "placed", {
    code,
    amount,
    movement: b.items.flatMap((q, id) => (q ? [{ id, delta: -q }] : [])),
  });
  return await details(await one("SELECT * FROM orders WHERE code=?", code));
}
async function transition(owner, b, admin) {
  check(typeof b.code === "string");
  const o = await one(
    "SELECT * FROM orders WHERE code=?" + (postgres ? " FOR UPDATE" : ""),
    b.code,
  );
  check(o && (admin || o.owner === owner), 404, "Order unavailable.");
  const next = { Scheduled: "Packing", Packing: "Ready", Ready: "Collected" };
  if (!admin)
    check(
      o.status === "Scheduled" && o.slot > Date.now(),
      409,
      "Order can no longer be changed.",
    );
  const movement = [];
  if (b.status === "Reschedule") {
    check(!admin);
    await validSlot(b.time, o.code);
    await run("UPDATE orders SET slot=? WHERE code=?", b.time, o.code);
  } else {
    check(
      typeof b.status === "string" &&
        ((admin && next[o.status] === b.status) ||
          (b.status === "Cancelled" && next[o.status])),
      409,
      "Invalid order transition.",
    );
    if (b.status === "Cancelled")
      for (const l of await all(
        "SELECT * FROM lines WHERE code=? ORDER BY product",
        o.code,
      )) {
        movement.push({ id: l.product, delta: l.qty });
        await run(
          "UPDATE products SET stock=stock+?,revision=revision+1 WHERE id=?",
          l.qty,
          l.product,
        );
      }
    await run("UPDATE orders SET status=? WHERE code=?", b.status, o.code);
  }
  await log(admin ? "admin" : "customer", b.status, {
    code: o.code,
    from: o.status,
    movement,
    slot: b.status === "Reschedule" ? b.time : o.slot,
  });
  return { ok: true };
}
async function mutate(fn) {
  const value = await atomic(fn);
  await cache.invalidate();
  return value;
}
async function api(req, res, path) {
  const ip =
    env.TRUST_PROXY === "1"
      ? req.headers["x-forwarded-for"]?.split(",").at(-1).trim() ||
        req.socket.remoteAddress
      : req.socket.remoteAddress;
  const post = req.method === "POST";
  const admin = path.startsWith("/api/admin/");
  const cookie = admin ? "mart_admin" : "mart_user";
  const sid = hash(
    (req.headers.cookie || "")
      .split(";")
      .map((x) => x.trim())
      .find((x) => x.startsWith(cookie + "="))
      ?.slice(cookie.length + 1) || "",
  );
  const owner =
    sid === hash("")
      ? null
      : cache.shared
        ? await cache.lookup(sid)
        : (
            await one(
              "SELECT owner FROM sessions WHERE token=? AND expires>?",
              sid,
              Date.now(),
            )
          )?.owner;
  const logged = admin ? owner === "admin" : !!owner && owner !== "admin";
  async function session(id) {
    const raw = token(),
      ttl = id === "admin" ? 3600 : 86400;
    if (cache.shared) await cache.rotate(sid, hash(raw), id, ttl);
    else {
      await run("DELETE FROM sessions WHERE token=?", sid);
      if (id)
        await run(
          "INSERT INTO sessions VALUES(?,?,?)",
          hash(raw),
          id,
          Date.now() + ttl * 1000,
        );
    }
    res.setHeader(
      "Set-Cookie",
      cookie +
        "=" +
        (id ? raw : "") +
        "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
        (id ? ttl : 0) +
        (origin.startsWith("https:") ? "; Secure" : ""),
    );
    return { ok: true };
  }
  let b = {};
  if (post) {
    check(
      req.headers.origin === origin &&
        req.headers["content-type"]?.split(";")[0] === "application/json",
      403,
      "Origin or media type rejected.",
    );
    await limit("write" + ip, 160);
    let data = "",
      size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      check(size <= 8192, 413);
      data += chunk;
    }
    try {
      b = JSON.parse(data);
    } catch {
      check(false);
    }
    check(b && typeof b === "object" && !Array.isArray(b));
  }
  const key = req.method + " " + path;
  if (key === "GET /api/store")
    return { demo, logged, products: await cache.catalog(products) };
  if (key === "POST /api/otp") {
    await limit("sms" + ip, demo ? 60 : 5, 600000);
    check(typeof b.phone === "string" && /^[6-9]\d{9}$/.test(b.phone));
    const id = token();
    let expected;
    if (!demo) {
      await limit("phone" + hash(b.phone), 3, 600000);
      await limit("sms-global", 100, 3600000);
      if (provider === "textbelt") expected = await sendCode(id, b.phone);
      else check(await twilio(b.phone), 503, "SMS unavailable.");
    }
    const pending = {
      expected,
      phone: b.phone,
      until: Date.now() + 300000,
      attempts: 0,
    };
    if (cache.shared) await cache.saveOTP(id, pending);
    else challenges.set(id, pending);
    return { id };
  }
  if (key === "POST /api/login") {
    check(typeof b.id === "string" && /^[0-9a-f]{64}$/.test(b.id));
    const x = cache.shared ? await cache.takeOTP(b.id) : challenges.get(b.id);
    check(
      x &&
        (cache.shared || (x.until > Date.now() && x.attempts < 5 && !x.busy)),
      400,
      "Request another OTP.",
    );
    let consumed = false;
    if (!cache.shared) x.attempts++;
    x.busy = true;
    try {
      const valid =
        typeof b.code === "string" &&
        /^\d{4,10}$/.test(b.code) &&
        (demo
          ? b.code === "1234"
          : provider === "textbelt"
            ? matches(b.id, b.code, x.expected)
            : await twilio(x.phone, b.code));
      check(
        valid,
        400,
        demo
          ? "Incorrect OTP. Use 1234 for this demo."
          : "Incorrect or expired OTP.",
      );
      if (cache.shared) {
        check(
          await cache.releaseOTP(b.id, x.lock, true),
          400,
          "Request another OTP.",
        );
        consumed = true;
      } else challenges.delete(b.id);
      return session(
        demo
          ? "demo-" + token()
          : createHmac("sha256", env.PHONE_KEY).update(x.phone).digest("hex"),
      );
    } finally {
      if (cache.shared && !consumed)
        await cache.releaseOTP(b.id, x.lock, false);
      x.busy = false;
    }
  }
  if (key === "POST /api/admin/login") {
    await limit("admin" + ip, 6, 900000);
    check(
      typeof b.key === "string" &&
        timingSafeEqual(
          Buffer.from(hash(env.ADMIN_KEY)),
          Buffer.from(hash(b.key)),
        ),
      401,
      "Invalid staff key.",
    );
    return session("admin");
  }
  if (post && (path === "/api/logout" || path === "/api/admin/logout"))
    return session(null);
  check(logged, 401, "Log in to continue.");
  if (key === "GET /api/orders")
    return detailedOrders(
      await all(
        "SELECT * FROM orders WHERE owner=? ORDER BY created DESC LIMIT 30",
        owner,
      ),
    );
  if (key === "POST /api/orders") return mutate(() => place(owner, b));
  if (key === "POST /api/orders/change" || key === "POST /api/admin/change")
    return mutate(() => transition(owner, b, admin));
  if (key === "GET /api/admin/dashboard")
    return {
      demo,
      cache: cache.shared ? "Redis" : "Local",
      database: postgres ? "PostgreSQL" : "SQLite",
      products: await products(),
      orders: await detailedOrders(
        await all(
          "SELECT * FROM orders ORDER BY (status IN ('Collected','Cancelled')), CASE WHEN status IN ('Collected','Cancelled') THEN -created ELSE slot END ASC LIMIT 200",
        ),
      ),
      events: await all("SELECT * FROM events ORDER BY id DESC LIMIT 100"),
    };
  if (key === "POST /api/admin/stock")
    return mutate(async () => {
      check(
        [b.stock, b.id, b.revision, b.price].every(Number.isSafeInteger) &&
          b.stock >= 0 &&
          b.stock <= 100000 &&
          b.price >= 1 &&
          b.price <= 100000,
      );
      const old = await one(
        "SELECT stock,price FROM products WHERE id=?",
        b.id,
      );
      check(old, 404, "Unknown product");
      check(
        await run(
          "UPDATE products SET price=?,stock=?,revision=revision+1 WHERE id=? AND revision=?",
          b.price,
          b.stock,
          b.id,
          b.revision,
        ),
        409,
        "Stock changed. Refresh before editing.",
      );
      await log("admin", "stock", {
        id: b.id,
        stock: b.stock,
        price: b.price,
        before: old.stock,
        previousPrice: old.price,
        movement: [{ id: b.id, delta: b.stock - old.stock }],
      });
      return { ok: true };
    });
  check(false, 404);
}
const mime = {
  html: "text/html; charset=utf-8",
  js: "text/javascript",
  css: "text/css",
  webp: "image/webp",
  woff2: "font/woff2",
  txt: "text/plain",
};
const files = new Map(
  [
    "index.html",
    "app.js",
    "styles.css",
    "mart.webp",
    "more.webp",
    "dm.woff2",
    "FONT-LICENSE.txt",
    "admin.html",
    "admin.js",
    "admin.css",
  ].map((name) => ["/" + name, read("public/" + name)]),
);
const server = createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Robots-Tag", "noindex");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; script-src-attr 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'",
  );
  res.setHeader("Content-Type", "application/json");
  try {
    let path = new URL(req.url, origin).pathname;
    if (path === "/healthz") {
      check(cache.ready(), 503, "Cache unavailable.");
      await one("SELECT 1");
      return res.end('{"ok":true}');
    }
    if (path.startsWith("/api/"))
      return res.end(JSON.stringify(await api(req, res, path)));
    if (path === "/") path = "/index.html";
    if (path === "/admin") path = "/admin.html";
    check(req.method === "GET" && files.has(path), 404);
    res.setHeader("Content-Type", mime[path.split(".").pop()]);
    res.end(files.get(path));
  } catch (e) {
    res.statusCode = e.http || (cache.ready() ? 500 : 503);
    if (!e.http) console.error("Unhandled request error", e.code || e.name);
    res.end(
      JSON.stringify({ error: e.http ? e.message : "Service unavailable." }),
    );
  }
});
server.requestTimeout = 15000;
server.listen(port, env.HOST || "0.0.0.0", () =>
  console.log("MR MART", env.MODE, origin),
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.once(signal, () =>
    server.close(() => {
      cache.disconnect();
      close();
    }),
  );
