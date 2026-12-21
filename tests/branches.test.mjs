import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { randomUUID, randomBytes } from "node:crypto";
const origin = "http://127.0.0.1:38480",
  key = randomBytes(32).toString("hex");
const root = mkdtempSync(tmpdir() + "/mr-test-");
function start(extra = {}) {
  return spawn(
    process.execPath,
    ["--import", "./tests/mock-razorpay.mjs", "server.mjs"],
    {
      env: {
        ...process.env,
        RENDER: "false",
        STAFF_JSON: "[]",
        BRANCHES_JSON: "",
        RAZORPAY_KEY_ID: "",
        REDIS_URL: process.env.TEST_REDIS_URL || "",
        DATABASE_URL: process.env.BRANCH_TEST_DATABASE_URL || "",
        HOST: "127.0.0.1",
        MODE: "demo",
        PORT: "38480",
        DB_PATH: root + "/mart.db",
        PUBLIC_ORIGIN: origin,
        ADMIN_KEY: key,
        ...extra,
      },
    },
  );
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
import { createHmac } from "node:crypto";
test("Branch checkout and test gateway", { timeout: 25000 }, async (t) => {
  const secret = randomUUID(),
    hook = randomUUID(),
    manager = randomUUID(),
    driver = randomUUID(),
    picker = randomUUID();
  const server = start({
    STAFF_JSON: JSON.stringify([
      { name: "m1", role: "manager", branch: "nerul", key: manager },
      { name: "d1", role: "driver", branch: "nerul", key: driver },
      { name: "p1", role: "picker", branch: "nerul", key: picker },
    ]),
    RAZORPAY_KEY_ID: "rzp_test_fixture",
    RAZORPAY_KEY_SECRET: secret,
    RAZORPAY_WEBHOOK_SECRET: hook,
  });
  server.stderr.pipe(process.stderr);
  t.after(async () => {
    if (server.exitCode === null) {
      server.kill();
      await once(server, "exit");
    }
    rmSync(root, { recursive: true, force: true });
  });
  await once(server.stdout, "data");
  const alice = await customer(),
    bob = await customer();
  const login = async (key) => (await call("admin/login", { key })).cookie;
  const staff = await login(manager),
    courier = await login(driver),
    pack = await login(picker);
  const stock = async (branch) =>
    (await call("store?branch=" + branch)).data.products[0];
  const original = await stock("vashi"),
    nerul = await stock("nerul");
  const branch = "nerul";
  await t.test("Store access scoped to role and branch", async () => {
    await call("admin/dashboard?branch=vashi", undefined, staff, 403);
    const edit = {
      branch,
      id: 0,
      price: 40,
      stock: 9,
      revision: nerul.revision,
    };
    await call("admin/stock", edit, pack, 403);
    await call("admin/stock", edit, staff);
    assert.deepEqual(await stock("vashi"), original);
    assert.equal((await stock(branch)).price, 40);
  });
  let time = Math.ceil((Date.now() + 3600000) / 1800000) * 1800000;
  while (new Date(time + 19800000).getUTCHours() !== 12) time += 1800000;
  const body = {
    branch,
    request: randomUUID(),
    time,
    delivery: "Sample flat 14",
    pin: "400706",
    amount: 79,
    method: "store",
    items: [1, ...Array(4599).fill(0)],
  };
  await t.test("Delivery PIN, server fees and driver handover", async () => {
    await call("orders", { ...body, pin: "400703" }, alice, 400);
    await call("orders", { ...body, amount: 40 }, alice, 409);
    const { code } = (await call("orders", body, alice)).data;
    assert.equal((await stock(branch)).stock, 8);
    await call("admin/change", { code, status: "Packing" }, courier, 403);
    for (const status of ["Packing", "Ready"])
      await call("admin/change", { code, status }, pack);
    await call("admin/change", { code, status: "Delivered" }, staff, 409);
    await call(
      "admin/change",
      { code, status: "Dispatch", driver: "d1" },
      staff,
    );
    assert.equal(
      (await call("admin/dashboard", undefined, courier)).data.orders[0].status,
      "Out for delivery",
    );
    await call("admin/change", { code, status: "Delivered" }, courier);
    assert.equal(
      (await call("orders", undefined, alice)).data[0].status,
      "Delivered",
    );
  });
  await t.test("Last SKU reserves and restores stock at Nerul", async () => {
    const readLast = async () =>
      (await call("store?branch=nerul")).data.products.at(-1);
    const last = await readLast();
    const { code } = (
      await call(
        "orders",
        {
          ...body,
          request: randomUUID(),
          amount: last.price + 39,
          items: [...Array(4599).fill(0), 1],
        },
        alice,
      )
    ).data;
    assert.equal((await readLast()).stock, last.stock - 1);
    await call("orders/change", { code, status: "Cancelled" }, alice);
    assert.equal((await readLast()).stock, last.stock);
  });
  const sign = (k, x) => createHmac("sha256", k).update(x).digest("hex");
  const prepare = async () => {
    const { code } = (
      await call(
        "orders",
        { ...body, request: randomUUID(), method: "razorpay" },
        alice,
      )
    ).data;
    await call("admin/change", { code, status: "Packing" }, staff, 409);
    await call("payments/start", { code }, bob, 409);
    const { order_id, amount } = (await call("payments/start", { code }, alice))
      .data;
    assert.equal(amount, 7900);
    assert.equal(
      (await call("payments/start", { code }, alice)).data.order_id,
      order_id,
    );
    return {
      code,
      order_id,
      id: order_id.replace("order_", "pay_"),
      amount,
      currency: "INR",
      status: "captured",
    };
  };
  await t.test("Captured checkout bound to shopper and amount", async () => {
    const { order_id, id } = await prepare();
    const payload = {
      razorpay_order_id: order_id,
      razorpay_payment_id: id,
      razorpay_signature: sign(secret, order_id + "|" + id),
    };
    await call("payments/verify", payload, bob, 409);
    await call(
      "payments/verify",
      { ...payload, razorpay_signature: "wrong" },
      alice,
      409,
    );
    assert.equal(
      (await call("payments/verify", payload, alice)).data.payment,
      "paid",
    );
  });
  await t.test(
    "Webhook rejects incorrect amounts and flags late captures without re-selling stock",
    async () => {
      const p = await prepare();
      const webhook = async (entity, k = hook) => {
        const raw = JSON.stringify({
          event: "payment.captured",
          payload: { payment: { entity } },
        });
        return (
          await fetch(origin + "/api/payments/webhook", {
            method: "POST",
            headers: { "x-razorpay-signature": sign(k, raw) },
            body: raw,
          })
        ).status;
      };
      await call("orders/change", { code: p.code, status: "Cancelled" }, alice);
      assert.equal(await webhook(p, "invalid"), 403);
      assert.equal(await webhook({ ...p, amount: 10 }), 409);
      assert.equal(await webhook(p), 200);
      assert.equal(await webhook(p), 200);
      assert.equal((await stock(branch)).stock, 7);
      assert.equal(
        (await call("orders", undefined, alice)).data.find(
          (x) => x.code === p.code,
        ).payment,
        "review",
      );
    },
  );
});
