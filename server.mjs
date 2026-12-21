import { branches, branchFor, staff } from "./branches.mjs";
import {
  createTestOrder,
  verifyCapturedPayment,
  verifyWebhook,
} from "./razorpay.mjs";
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
import baseCatalog from "./catalog.json" with { type: "json" };
import { additions, departments } from "./assortment.mjs";
const seed = [...baseCatalog, ...additions];
const env = process.env,
  demo = env.MODE === "demo",
  port = Number(env.PORT || 3000),
  origin = env.PUBLIC_ORIGIN || env.RENDER_EXTERNAL_URL;
if (!demo && env.RENDER === "true" && (!cache.shared || !postgres))
  throw Error("Configure hosted PostgreSQL and Redis");
const gateway = !!env.RAZORPAY_KEY_ID;
if (
  gateway &&
  (!demo ||
    !env.RAZORPAY_KEY_ID.startsWith("rzp_test_") ||
    !env.RAZORPAY_KEY_SECRET ||
    !env.RAZORPAY_WEBHOOK_SECRET)
)
  throw Error("Use complete test credentials in demo only");
const access = new Map(
  staff.map((x) => [
    "staff-" + createHash("sha256").update(JSON.stringify(x)).digest("hex"),
    x,
  ]),
);
access.set("admin", { name: "admin", role: "central" });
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
    catalog: hash(JSON.stringify(seed.slice(0, 24))),
    catalog250: hash(JSON.stringify(seed.slice(0, 250))),
    catalog600: hash(JSON.stringify(baseCatalog)),
    catalog4600: hash(JSON.stringify(seed)),
    identity: demo ? "local" : hash(env.PHONE_KEY),
  };
  for (const [k, v] of Object.entries(markers)) {
    await run("INSERT INTO settings VALUES(?,?) ON CONFLICT DO NOTHING", k, v);
    if ((await one("SELECT value FROM settings WHERE key=?", k)).value !== v)
      throw Error("Database mismatch: " + k);
  }
  for (let offset = 0; offset < seed.length; offset += 150) {
    const batch = seed.slice(offset, offset + 150);
    await run(
      "INSERT INTO products(id,name,unit,price,stock) VALUES " +
        batch.map(() => "(?,?,?,?,?)").join(",") +
        " ON CONFLICT DO NOTHING",
      ...batch.flatMap(([name, unit, price], i) => [
        offset + i,
        name,
        unit,
        price,
        demo ? 50 : 0,
      ]),
    );
  }
  for (const b of branches)
    await run(
      "INSERT INTO branch_inventory(branch_id,sku,quantity,price_paise,revision) SELECT ?,id," +
        (b.id === "vashi" ? "stock" : demo ? "35" : "0") +
        ",price*100,revision FROM products WHERE 1=1 ON CONFLICT DO NOTHING",
      b.id,
    );
  if (!cache.shared)
    await run(
      "DELETE FROM sessions WHERE owner='admin' OR owner LIKE 'staff-%'",
    );
});
await cache.invalidate();
const products = async (branch) =>
  (
    await all(
      "SELECT sku AS id,quantity AS stock,price_paise,revision FROM branch_inventory WHERE branch_id=? ORDER BY sku",
      branch,
    )
  ).map(({ id, stock, price_paise, revision }) => ({
    id,
    stock,
    revision,
    name: seed[id][0],
    unit: seed[id][1],
    price: price_paise / 100,
    category: seed[id][4],
    listPrice: seed[id][3],
  }));
const catalogs = async () =>
  Object.fromEntries(
    await Promise.all(branches.map(async (b) => [b.id, await products(b.id)])),
  );
const token = () => randomBytes(32).toString("hex");
function check(ok, status = 400, message = "Invalid request") {
  if (!ok) throw Object.assign(Error(message), { http: status });
}
async function log(actor, action, detail) {
  await run(
    "INSERT INTO events(branch,at,actor,action,detail) VALUES(?,?,?,?,?)",
    detail.branch || "vashi",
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
async function validSlot(t, branch, except = "") {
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
        "SELECT count(*) n FROM orders WHERE branch=? AND slot=? AND status!='Cancelled' AND code!=?",
        branch,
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
    branch: o.branch,
    location: branchFor(o.branch)?.name || o.branch,
    delivery: o.delivery,
    driver: o.driver,
    fee: o.fee,
    payment: o.payment,
    time: o.slot,
    method: o.payment === "offline" ? o.method : "razorpay",
    status:
      o.status === "Cancelled"
        ? o.status
        : o.payment === "pending"
          ? "Awaiting payment"
          : o.delivery && o.status === "Collected"
            ? "Delivered"
            : o.delivery && o.driver && o.status === "Ready"
              ? "Out for delivery"
              : o.status,
    cancelled: o.status === "Cancelled",
    amount: o.amount,
    items,
    prices,
    created: o.created,
  };
}
async function place(owner, b) {
  const branch = b.branch ?? "vashi",
    shop = branchFor(branch);
  check(shop);
  const delivery = b.delivery ?? "";
  check(
    typeof delivery === "string" &&
      (!delivery ||
        (delivery.trim().length >= 8 &&
          delivery.length <= 200 &&
          b.pin === shop.pin)),
    400,
    "Enter a full address in the branch PIN code.",
  );
  const fee = delivery ? shop.fee : 0,
    online = b.method === "razorpay";
  check(!online || gateway);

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
      branch === prev.branch &&
        delivery === prev.delivery &&
        b.time === prev.time &&
        b.method === prev.method &&
        b.amount === prev.amount &&
        JSON.stringify(b.items) === JSON.stringify(prev.items),
      409,
      "Request already used.",
    );
    return prev;
  }
  check(
    online || (demo ? ["upi", "card", "store"] : ["store"]).includes(b.method),
  );
  check(
    Array.isArray(b.items) &&
      b.items.length === seed.length &&
      b.items.every((v) => Number.isInteger(v) && v >= 0 && v <= 99) &&
      b.items.some(Boolean),
  );
  await validSlot(b.time, branch);
  if (postgres) {
    const chosen = seed.map((_, i) => i).filter((i) => b.items[i]);
    await all(
      "SELECT sku FROM branch_inventory WHERE branch_id=? AND sku IN (" +
        chosen.map(() => "?").join(",") +
        ") ORDER BY sku FOR UPDATE",
      branch,
      ...chosen,
    );
  }
  const list = await products(branch),
    amount = fee + list.reduce((sum, p) => sum + p.price * b.items[p.id], 0);
  check(b.amount === amount, 409, "Prices changed. Refresh your basket.");
  const code = randomBytes(6).toString("hex").toUpperCase();
  await run(
    "INSERT INTO orders(branch,delivery,fee,payment,code,owner,request,slot,created,amount,method,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,'Scheduled')",
    branch,
    delivery,
    fee,
    online ? "pending" : "offline",
    code,
    owner,
    b.request,
    b.time,
    Date.now(),
    amount,
    online ? "upi" : b.method,
  );
  for (const p of list) {
    const q = b.items[p.id];
    if (!q) continue;
    check(
      await run(
        "UPDATE branch_inventory SET quantity=quantity-?, revision=revision+1 WHERE branch_id=? AND sku=? AND quantity>=?",
        q,
        branch,
        p.id,
        q,
      ),
      409,
      p.name + " has insufficient stock.",
    );
    await run("INSERT INTO lines VALUES(?,?,?,?)", code, p.id, q, p.price);
  }
  await log("customer", "placed", {
    branch,
    code,
    amount,
    movement: b.items.flatMap((q, id) => (q ? [{ id, delta: -q }] : [])),
  });
  return await details(await one("SELECT * FROM orders WHERE code=?", code));
}
async function transition(owner, b, admin, agent, branch) {
  check(typeof b.code === "string");
  const o = await one(
    "SELECT * FROM orders WHERE code=?" + (postgres ? " FOR UPDATE" : ""),
    b.code,
  );
  check(o && (admin || o.owner === owner), 404, "Order unavailable.");
  if (admin) {
    check(o.branch === branch, 403);
    check(
      agent.role !== "picker" || ["Packing", "Ready"].includes(b.status),
      403,
    );
    check(
      agent.role !== "driver" ||
        (o.driver === agent.name && b.status === "Delivered"),
      403,
    );
  }
  check(
    o.payment !== "pending" || b.status === "Cancelled",
    409,
    "Payment pending",
  );
  const next = { Scheduled: "Packing", Packing: "Ready", Ready: "Collected" };
  if (o.delivery) next.Ready = o.driver ? "Delivered" : "Dispatch";
  if (!admin)
    check(
      o.status === "Scheduled" && o.slot > Date.now(),
      409,
      "Order can no longer be changed.",
    );
  const movement = [];
  if (b.status === "Reschedule") {
    check(!admin);
    await validSlot(b.time, o.branch, o.code);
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
          "UPDATE branch_inventory SET quantity=quantity+?,revision=revision+1 WHERE branch_id=? AND sku=?",
          l.qty,
          o.branch,
          l.product,
        );
      }
    if (b.status === "Dispatch") {
      check(
        typeof b.driver === "string" &&
          /^[a-zA-Z0-9_-]{2,32}$/.test(b.driver) &&
          (demo ||
            staff.some(
              (x) =>
                x.branch === branch &&
                x.role === "driver" &&
                x.name === b.driver,
            )),
        400,
        "Select an assigned driver",
      );
      await run("UPDATE orders SET driver=? WHERE code=?", b.driver, o.code);
    } else {
      if (b.status === "Cancelled" && o.payment !== "offline")
        await run(
          "UPDATE orders SET payment=? WHERE code=?",
          o.payment === "paid" ? "review" : "expired",
          o.code,
        );
      await run(
        "UPDATE orders SET status=? WHERE code=?",
        b.status === "Delivered" ? "Collected" : b.status,
        o.code,
      );
    }
  }
  await log(admin ? agent.name : "customer", b.status, {
    branch: o.branch,
    driver: b.driver && b.status === "Dispatch" ? b.driver : undefined,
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
const hold = 15 * 60 * 1000;
async function prepare(code, owner) {
  const order = await one(
    "SELECT * FROM orders WHERE code=? AND owner=?",
    code,
    owner,
  );
  check(
    gateway &&
      order?.payment === "pending" &&
      Date.now() < order.created + hold,
    409,
    "Reservation has ended",
  );
  let id = order.gateway;
  if (!id) {
    const created = await createTestOrder(order.amount * 100, order.code);
    await run(
      "UPDATE orders SET gateway=? WHERE code=? AND gateway IS NULL AND payment='pending'",
      created.orderId,
      code,
    );
    id = (
      await one(
        "SELECT gateway FROM orders WHERE code=? AND payment='pending'",
        code,
      )
    )?.gateway;
  }
  check(id, 409);
  return {
    order_id: id,
    amount: order.amount * 100,
    currency: "INR",
    key: env.RAZORPAY_KEY_ID,
  };
}
async function recordCapture(id, paymentId, amount) {
  return mutate(async () => {
    const o = await one(
      "SELECT * FROM orders WHERE gateway=?" + (postgres ? " FOR UPDATE" : ""),
      id,
    );
    check(o && o.amount * 100 === amount, 409);
    if (o.capture) {
      check(o.capture === paymentId, 409);
      return details(o);
    }
    if (o.payment === "pending" && o.created + hold <= Date.now()) {
      await transition(
        null,
        { code: o.code, status: "Cancelled" },
        true,
        { name: "expiry", role: "central" },
        o.branch,
      );
      o.status = "Cancelled";
    }
    const payment = o.status === "Cancelled" ? "review" : "paid";
    await run(
      "UPDATE orders SET capture=?, payment=? WHERE code=?",
      paymentId,
      payment,
      o.code,
    );
    await log("gateway", payment, { branch: o.branch, code: o.code });
    return details({ ...o, payment });
  });
}
async function webhook(req) {
  let size = 0,
    chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    check(size <= 65536, 413);
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks);
  check(
    gateway && verifyWebhook(raw, req.headers["x-razorpay-signature"]),
    403,
  );
  const event = JSON.parse(raw.toString());
  if (event.event === "payment.captured") {
    const p = event.payload?.payment?.entity;
    check(
      p?.status === "captured" &&
        p.currency === "INR" &&
        /^pay_[a-zA-Z0-9]+$/.test(p.id) &&
        /^order_[a-zA-Z0-9]+$/.test(p.order_id),
    );
    await recordCapture(p.order_id, p.id, p.amount);
  }
  return { ok: true };
}
async function expire() {
  for (const item of await all(
    "SELECT code FROM orders WHERE payment='pending' AND created<? LIMIT 100",
    Date.now() - hold,
  )) {
    await mutate(async () => {
      const o = await one(
        "SELECT * FROM orders WHERE code=?" + (postgres ? " FOR UPDATE" : ""),
        item.code,
      );
      if (o.payment === "pending")
        await transition(
          null,
          { code: o.code, status: "Cancelled" },
          true,
          { name: "expiry", role: "central" },
          o.branch,
        );
    });
  }
}
const sweeper = setInterval(
  () => expire().catch(() => console.error("Reservation expiry failed")),
  30000,
);
sweeper.unref();

async function api(req, res, path) {
  const ip =
    env.TRUST_PROXY === "1"
      ? req.headers["x-forwarded-for"]?.split(",").at(-1).trim() ||
        req.socket.remoteAddress
      : req.socket.remoteAddress;
  const post = req.method === "POST";
  if (post && path === "/api/payments/webhook") return webhook(req);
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
  const agent = access.get(owner);
  const logged = admin
    ? !!agent
    : !!owner && !owner.startsWith("staff-") && owner !== "admin";
  async function session(id) {
    const raw = token(),
      ttl = admin ? 3600 : 86400;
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
    let chunks = [],
      size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      check(size <= (path === "/api/orders" ? 24576 : 8192), 413);
      chunks.push(chunk);
    }
    try {
      b = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      check(false);
    }
    check(b && typeof b === "object" && !Array.isArray(b));
  }
  const branch =
    (post ? b.branch : new URL(req.url, origin).searchParams.get("branch")) ??
    ((admin && agent?.branch) || "vashi");
  check(branchFor(branch));
  if (admin && agent?.branch) check(agent.branch === branch, 403);
  const key = req.method + " " + path;
  if (key === "GET /api/store")
    return {
      demo,
      logged,
      branches,
      branch,
      gateway,
      products: (await cache.catalog(catalogs))[branch],
    };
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
    check(typeof b.key === "string", 401);
    const who = [...access].find(([id, a]) =>
      timingSafeEqual(
        Buffer.from(hash(id === "admin" ? env.ADMIN_KEY : a.key)),
        Buffer.from(hash(b.key)),
      ),
    );
    check(who, 401, "Invalid staff key.");
    return session(who[0]);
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
  if (key === "POST /api/payments/start") {
    check(typeof b.code === "string");
    return prepare(b.code, owner);
  }
  if (key === "POST /api/payments/verify") {
    check(
      gateway &&
        typeof b.razorpay_order_id === "string" &&
        typeof b.razorpay_payment_id === "string",
    );
    const o = await one(
      "SELECT * FROM orders WHERE gateway=? AND owner=?",
      b.razorpay_order_id,
      owner,
    );
    check(
      o &&
        (await verifyCapturedPayment({
          orderId: o.gateway,
          paymentId: b.razorpay_payment_id,
          signature: b.razorpay_signature,
          amountPaise: o.amount * 100,
        })),
      409,
      "Payment has not been verified.",
    );
    return recordCapture(o.gateway, b.razorpay_payment_id, o.amount * 100);
  }
  if (key === "POST /api/orders/change" || key === "POST /api/admin/change")
    return mutate(() => transition(owner, b, admin, agent, branch));
  if (key === "GET /api/admin/dashboard")
    return {
      demo,
      cache: cache.shared ? "Redis" : "Local",
      database: postgres ? "PostgreSQL" : "SQLite",
      branch,
      role: agent.role,
      branches: branches.filter((x) => !agent.branch || agent.branch === x.id),
      products: await products(branch),
      orders: await detailedOrders(
        await all(
          "SELECT * FROM orders WHERE branch=? " +
            (agent.role === "driver" ? "AND driver=? " : "") +
            "ORDER BY (status IN ('Collected','Cancelled')), CASE WHEN status IN ('Collected','Cancelled') THEN -created ELSE slot END ASC LIMIT 200",
          branch,
          ...(agent.role === "driver" ? [agent.name] : []),
        ),
      ),
      events: ["central", "manager"].includes(agent.role)
        ? await all(
            "SELECT * FROM events WHERE branch=? ORDER BY id DESC LIMIT 100",
            branch,
          )
        : [],
    };
  if (key === "POST /api/admin/stock")
    return mutate(async () => {
      check(["central", "manager"].includes(agent.role), 403);
      check(
        [b.stock, b.id, b.revision, b.price].every(Number.isSafeInteger) &&
          b.stock >= 0 &&
          b.stock <= 100000 &&
          b.price >= 1 &&
          b.price <= 100000,
      );
      const old = await one(
        "SELECT quantity AS stock,price_paise/100 AS price FROM branch_inventory WHERE branch_id=? AND sku=?",
        branch,
        b.id,
      );
      check(old, 404, "Unknown product");
      check(
        await run(
          "UPDATE branch_inventory SET price_paise=?,quantity=?,revision=revision+1 WHERE branch_id=? AND sku=? AND revision=?",
          b.price * 100,
          b.stock,
          branch,
          b.id,
          b.revision,
        ),
        409,
        "Stock changed. Refresh before editing.",
      );
      await log(agent.name, "stock", {
        branch,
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
  svg: "image/svg+xml",
  png: "image/png",
  webmanifest: "application/manifest+json",
};
const files = new Map(
  [
    "index.html",
    "market.html",
    "market.css",
    "market.js",
    "aisle.js",
    "floor.js",
    "labels.js",
    "app.js",
    "pack.js",
    "store.js",
    "store.css",
    "mark.svg",
    "app.webmanifest",
    "sw.js",
    "offline.html",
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
files.set(
  "/aisle-preview.webp",
  Buffer.from(read("public/aisle-preview.txt").toString(), "base64"),
);
files.set("/three.js", read("node_modules/three/build/three.module.min.js"));
files.set(
  "/three.core.min.js",
  read("node_modules/three/build/three.core.min.js"),
);
files.set("/three-license.txt", read("node_modules/three/LICENSE"));
for (const size of [192, 512])
  files.set(
    "/icon" + size + ".png",
    Buffer.from(read("public/icon" + size + ".txt").toString(), "base64"),
  );
import categories from "./categories.json" with { type: "json" };
const routes = new Map([
  ["/shop", "All products"],
  ["/offers", "Offers"],
  ["/saved", "Saved items"],
  ["/recipes", "Shop a recipe"],
  ["/categories", "Departments"],
]);
[...categories, ...departments].forEach((name, id) =>
  routes.set("/category/" + id, name),
);
seed.forEach(([name], id) => routes.set("/product/" + id, name));
const layout = files.get("/index.html").toString();
function renderRoute(route) {
  const title = routes.get(route);
  let html = layout
    .replace("<body>", '<body data-page="' + route.split("/")[1] + '">')
    .replace(/<title>.*?<\/title>/, "<title>" + title + " · MR MART</title>")
    .replace(
      /<section class="hero">[\s\S]*?<\/section>/,
      '<section class="pageHead"><a href="/">MR MART</a> / <a href="/shop">Shop</a><h1>' +
        title +
        '</h1><div id="feature"></div></section>',
    );
  if (route !== "/recipes")
    html = html.replace(/<section id="bundles">[\s\S]*?<\/section>/, "");
  return Buffer.from(html);
}
const server = createServer(async (req, res) => {
  const embedded = req.url.split("?")[0] === "/roam";
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Robots-Tag", "noindex");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'" +
      (gateway
        ? " https://checkout.razorpay.com; frame-src 'self' https://*.razorpay.com; connect-src 'self' https://*.razorpay.com; img-src 'self' data: https://*.razorpay.com"
        : "; img-src 'self'") +
      "; script-src-attr 'unsafe-inline'; style-src 'self' 'unsafe-inline'; frame-ancestors " +
      (embedded ? "'self'" : "'none'") +
      "; base-uri 'none'; form-action 'self'; object-src 'none'",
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
    if (path === "/3d" || embedded) path = "/market.html";
    if (path === "/admin") path = "/admin.html";
    if (req.method === "GET" && routes.has(path)) {
      res.setHeader("Content-Type", mime.html);
      return res.end(renderRoute(path));
    }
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
