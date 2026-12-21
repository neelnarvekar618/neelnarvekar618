// Only for a dedicated, disposable loopback database and Redis process.
import { createClient } from "redis";
import { createHash } from "node:crypto";
const e = process.env;
if (
  e.MODE !== "demo" ||
  e.PUBLIC_ORIGIN !== "http://127.0.0.1:3000" ||
  !/^redis:\/\/127\.0\.0\.1:\d+$/.test(e.REDIS_URL) ||
  !e.ADMIN_KEY ||
  new URL(e.DATABASE_URL).hostname !== "127.0.0.1"
)
  throw Error("Use disposable loopback services only");
const client = createClient({ url: e.REDIS_URL });
await client.connect();
const hash = (x) => createHash("sha256").update(x).digest("hex");
const prefix =
  "mart:" +
  hash([e.MODE, e.PUBLIC_ORIGIN, e.ADMIN_KEY, e.PHONE_KEY].join("|")).slice(
    0,
    24,
  ) +
  ":session:";
const count = 1000000;
const memory = async () =>
  Number((await client.info("memory")).match(/used_memory:(\d+)/)[1]);
const startMem = await memory();
const start = performance.now();
for (let i = 0; i < count; i += 1000) {
  const tx = client.multi();
  for (let j = i; j < i + 1000; j++)
    tx.set(prefix + hash(hash("visitor" + j)), hash("account" + j), {
      EX: 86400,
    });
  await tx.execAsPipeline();
}
console.log(
  "sessions",
  count,
  "seconds",
  ((performance.now() - start) / 1000).toFixed(2),
  "memory delta MiB",
  (((await memory()) - startMem) / 1048576).toFixed(1),
);
const times = [];
let index = 0,
  errors = 0;
const begin = performance.now();
await Promise.all(
  Array.from({ length: 50 }, async () => {
    while (index < 10000) {
      const i = index++,
        t = performance.now();
      try {
        const r = await fetch(e.PUBLIC_ORIGIN + "/api/store", {
          headers: { cookie: "mart_user=" + hash("visitor" + i * 97) },
        });
        const json = await r.json();
        if (!r.ok || !json.logged || json.products.length !== 4600) errors++;
      } catch {
        errors++;
      }
      times.push(performance.now() - t);
    }
  }),
);
times.sort((a, b) => a - b);
console.log({
  requests: times.length,
  errors,
  rps: Math.round((times.length * 1000) / (performance.now() - begin)),
  p95ms: times[9499],
  p99ms: times[9899],
});
client.destroy();
if (errors) process.exitCode = 1;
