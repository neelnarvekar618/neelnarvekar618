import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { randomUUID, randomBytes } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
const origin = "http://127.0.0.1:38477",
  key = randomBytes(32).toString("hex");
const root = mkdtempSync(tmpdir() + "/mr-test-");
function start(extra = {}) {
  return spawn(process.execPath, ["server.mjs"], {
    env: {
      ...process.env,
      RENDER: "false",
      STAFF_JSON: "[]",
      BRANCHES_JSON: "",
      RAZORPAY_KEY_ID: "",
      REDIS_URL: process.env.TEST_REDIS_URL || "",
      DATABASE_URL: process.env.TEST_DATABASE_URL || "",
      HOST: "127.0.0.1",
      MODE: "demo",
      PORT: "38477",
      DB_PATH: root + "/mart.db",
      PUBLIC_ORIGIN: origin,
      ADMIN_KEY: key,
      ...extra,
    },
  });
}
async function call(path, body, cookie = "", status = 200, site = origin) {
  const r = await fetch(origin + "/api/" + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", origin: site, cookie },
    body: JSON.stringify(body),
  });
  const data = await r.json();
  assert.equal(r.status, status, path + " " + JSON.stringify(data.error));
  return { data, cookie: r.headers.get("set-cookie")?.split(";")[0] };
}
async function customer() {
  const { id } = (await call("otp", { phone: "9876543210" })).data;
  await call("login", { id, code: "2222" }, "", 400);
  const { cookie } = await call("login", { id, code: "1234" });
  await call("login", { id, code: "1234" }, "", 400);
  return cookie;
}
test("MR MART integration", async (t) => {
  const prod = start({ MODE: "production", PHONE_KEY: "" });
  assert.notEqual((await once(prod, "exit"))[0], 0);
  let proc = start();
  t.after(async () => {
    if (proc.exitCode === null) {
      proc.kill();
      await once(proc, "exit");
    }
    rmSync(root, { recursive: true, force: true });
  });
  await once(proc.stdout, "data");
  const alice = await customer(),
    bob = await customer();
  await t.test("no customer access to staff API or other origins", async () => {
    await call("admin/dashboard", undefined, alice, 401);
    await call("orders", {}, alice, 403, "https://elsewhere.invalid");
    await call("orders", {}, "", 401);
    await call("admin/login", { key: "bad" }, "", 401);
  });
  const staff = (await call("admin/login", { key })).cookie;
  const inventory = async () => (await call("store")).data.products;
  await t.test(
    "4600 products, 35 departments and standalone pages",
    async () => {
      for (const path of ["/", "/admin", "/3d", "/roam?zone=1"]) {
        const page = await fetch(origin + path);
        assert.equal(page.status, 200);
        const expected = path.startsWith("/roam") ? "self" : "none";
        assert.ok(
          page.headers
            .get("content-security-policy")
            .includes("frame-ancestors '" + expected + "'"),
        );
        const html = await page.text();
        if (path === "/") assert.match(html, /id="walkRows"/);
      }
      const list = await inventory();
      assert.equal(list.length, 4600);
      for (let category = 0; category < 35; category++) {
        assert.equal(
          list.filter((p) => p.category === category).length,
          category < 15 ? 40 : 200,
        );
      }
      for (const asset of [
        "3d",
        "market.js",
        "labels.js",
        "aisle.js",
        "floor.js",
        "market.css",
        "three.js",
        "three.core.min.js",
      ]) {
        const response = await fetch(origin + "/" + asset);
        assert.equal(response.status, 200);
        assert.match(
          response.headers.get("content-type"),
          asset === "3d"
            ? /html/
            : asset.endsWith("css")
              ? /css/
              : /javascript/,
        );
        await response.arrayBuffer();
      }
      assert.equal(new Set(list.map((x) => x.name)).size, 4600);
      assert.equal(new Set(list.map((x) => x.category)).size, 35);
      for (const path of [
        "shop?page=192",
        "category/14",
        "product/4599",
        "offers",
        "saved",
        "recipes",
        "categories",
      ]) {
        const response = await fetch(origin + "/" + path);
        assert.equal(response.status, 200);
        assert.match(await response.text(), /class="pageHead"/);
      }
      assert.equal((await fetch(origin + "/product/4600")).status, 404);
    },
  );
  const edit = { id: 0, revision: 0, stock: 1, price: 35 };
  await call("admin/stock", edit, staff);
  await call("admin/stock", edit, staff, 409);
  let time = Math.ceil((Date.now() + 3600000) / 1800000) * 1800000;
  while (
    ![10, 11, 12, 13, 14, 15, 16, 17, 18, 19].includes(
      new Date(time + 19800000).getUTCHours(),
    )
  )
    time += 1800000;
  const items = Array(4600).fill(0);
  items[0] = 1;
  const order = {
    time,
    items,
    amount: 35,
    request: randomUUID(),
    method: "store",
  };
  await t.test(
    "invalid prices, quantity and slots rejected, stock unchanged on partial failure",
    async () => {
      await call("orders", { ...order, amount: 1 }, alice, 409);
      await call(
        "orders",
        { ...order, items: [-1, ...items.slice(1)] },
        alice,
        400,
      );
      await call("orders", { ...order, time: 0 }, alice, 409);
      await call(
        "orders",
        { ...order, items: [1, 51, ...items.slice(2)], amount: 35 + 51 * 48 },
        alice,
        409,
      );
      assert.equal((await inventory())[0].stock, 1);
    },
  );
  const results = await Promise.all(
    [alice, bob].map((cookie) =>
      fetch(origin + "/api/orders", {
        method: "POST",
        headers: { origin, cookie, "Content-Type": "application/json" },
        body: JSON.stringify(order),
      }),
    ),
  );
  const [buyer, other] = results[0].ok ? [alice, bob] : [bob, alice];
  const { code } = await results.find((r) => r.ok).json();
  await t.test(
    "only one buyer wins, replay returns the same order",
    async () => {
      assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
      assert.equal((await call("orders", order, buyer)).data.code, code);
      assert.equal((await inventory())[0].stock, 0);
      assert.equal((await call("orders", undefined, other)).data.length, 0);
      await call("orders/change", { code, status: "Cancelled" }, other, 404);
    },
  );
  await t.test(
    "restart keeps orders, checks staff session and restores stock exactly once",
    async () => {
      proc.kill();
      await once(proc, "exit");
      proc = start();
      await once(proc.stdout, "data");
      assert.equal((await call("orders", undefined, buyer)).data[0].code, code);
      await call(
        "admin/dashboard",
        undefined,
        staff,
        process.env.TEST_REDIS_URL ? 200 : 401,
      );
      await call("orders/change", { code, status: "Cancelled" }, buyer);
      await call("orders/change", { code, status: "Cancelled" }, buyer, 409);
      assert.equal((await inventory())[0].stock, 1);
    },
  );
  await t.test("staff order state machine and logout", async () => {
    const admin = (await call("admin/login", { key })).cookie;
    const { code } = (
      await call("orders", { ...order, request: randomUUID() }, buyer)
    ).data;
    await call("admin/change", { code, status: "Collected" }, admin, 409);
    for (const status of ["Packing", "Ready", "Collected"])
      await call("admin/change", { code, status }, admin);
    await call("admin/change", { code, status: "Cancelled" }, admin, 409);
    await call("logout", {}, buyer);
    await call("orders", undefined, buyer, 401);
  });
});
