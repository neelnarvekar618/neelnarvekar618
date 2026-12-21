import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
test("production settings with stubbed SMS service", async (t) => {
  const dir = mkdtempSync(tmpdir() + "/mr-production-");
  const origin = "https://store.example",
    key = randomUUID();
  const child = spawn(
    process.execPath,
    ["--import", "./tests/mock-provider.mjs", "server.mjs"],
    {
      env: {
        ...process.env,
        RENDER: "false",
        STAFF_JSON: "[]",
        BRANCHES_JSON: "",
        RAZORPAY_KEY_ID: "",
        REDIS_URL: "",
        DATABASE_URL: "",
        MODE: "production",
        BRANCHES_JSON: JSON.stringify([
          {
            id: "vashi",
            name: "Vashi",
            address: "Sample store",
            lat: 19,
            lng: 73,
            fee: 29,
            pin: "400703",
          },
        ]),
        SMS_PROVIDER: "twilio",
        DB_PATH: dir + "/prod.sqlite",
        PORT: "38478",
        HOST: "127.0.0.1",
        PUBLIC_ORIGIN: origin,
        ADMIN_KEY: key,
        PHONE_KEY: randomUUID(),
        TWILIO_ACCOUNT_SID: "AC_test",
        TWILIO_AUTH_TOKEN: "test",
        TWILIO_VERIFY_SID: "VA_test",
      },
    },
  );
  t.after(async () => {
    if (child.exitCode === null) {
      child.kill();
      await once(child, "exit");
    }
    rmSync(dir, { recursive: true, force: true });
  });
  await once(child.stdout, "data");
  async function call(path, body, cookie = "", expected = 200) {
    const r = await fetch("http://127.0.0.1:38478/api/" + path, {
      method: body ? "POST" : "GET",
      headers: { origin, cookie, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    assert.equal(r.status, expected);
    const raw = r.headers.get("set-cookie");
    if (raw) assert.match(raw, /Secure/);
    return { body: await r.json(), cookie: raw?.split(";")[0] };
  }
  const store = (await call("store")).body;
  assert.equal(store.demo, false);
  assert.equal(store.products[0].stock, 0);
  const admin = (await call("admin/login", { key })).cookie;
  await call("admin/stock", { id: 0, price: 32, stock: 5, revision: 0 }, admin);
  const phone = "9876543210";
  const { id } = (await call("otp", { phone })).body;
  await call("login", { id, code: "1234" }, "", 400);
  const user = (await call("login", { id, code: "605713" })).cookie;
  let time = Math.ceil((Date.now() + 3600000) / 1800000) * 1800000;
  while (new Date(time + 19800000).getUTCHours() !== 11) time += 1800000;
  const body = {
    request: randomUUID(),
    items: [1, ...Array(4599).fill(0)],
    amount: 32,
    time,
  };
  for (const method of ["card", "upi"])
    await call("orders", { ...body, method }, user, 400);
  await call("orders", { ...body, method: "store" }, user);
  const second = (await call("otp", { phone })).body.id;
  const again = (await call("login", { id: second, code: "605713" })).cookie;
  assert.equal((await call("orders", undefined, again)).body.length, 1);
});
