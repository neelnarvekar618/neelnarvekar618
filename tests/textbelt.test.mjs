import test from "node:test";
import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { randomUUID } from "node:crypto";
test(
  "free Textbelt authentication, replay, attempt limit and provider failures",
  { timeout: 12000 },
  async (t) => {
    const dir = mkdtempSync(tmpdir() + "/mart-free-"),
      origin = "https://test.example";
    const child = fork("server.mjs", [], {
      silent: true,
      execArgv: ["--import", "./tests/mock-textbelt.mjs"],
      env: {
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
        SMS_PROVIDER: "textbelt",
        HOST: "127.0.0.1",
        PORT: "38479",
        DB_PATH: dir + "/test.db",
        PUBLIC_ORIGIN: origin,
        ADMIN_KEY: randomUUID(),
        PHONE_KEY: randomUUID(),
      },
    });
    t.after(async () => {
      if (child.exitCode === null) {
        child.kill();
        await once(child, "exit");
      }
      rmSync(dir, { recursive: true, force: true });
    });
    await once(child.stdout, "data");
    async function call(path, body, status) {
      const r = await fetch("http://127.0.0.1:38479/api/" + path, {
        method: "POST",
        headers: { origin, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      assert.equal(r.status, status);
      if (path === "login" && status === 200)
        assert.match(r.headers.get("set-cookie"), /HttpOnly/);
      return r.json();
    }
    async function issue() {
      const incoming = once(child, "message");
      const data = await call("otp", { phone: "9876543210" }, 200);
      assert.deepEqual(Object.keys(data), ["id"]);
      const [code] = await incoming;
      assert.match(code, /^[0-9]{6}$/);
      return { id: data.id, code };
    }
    const a = await issue();
    await call("login", { id: a.id, code: "1234" }, 400);
    await call("login", a, 200);
    await call("login", a, 400);
    const b = await issue();
    for (let i = 0; i < 5; i++)
      await call("login", { id: b.id, code: "000000" }, 400);
    await call("login", b, 400);
    await call("otp", { phone: "9876543211" }, 429);
    await call("otp", { phone: "9876543212" }, 503);
  },
);
