import { createClient } from "redis";
import { createHash, randomUUID } from "node:crypto";
const env = process.env;
export const shared = Boolean(env.REDIS_URL);
const namespace = createHash("sha256")
  .update(
    [
      env.MODE,
      env.PUBLIC_ORIGIN || env.RENDER_EXTERNAL_URL,
      env.ADMIN_KEY,
      env.PHONE_KEY,
    ].join("|"),
  )
  .digest("hex")
  .slice(0, 24);
const key = (k) => "mart:" + namespace + ":" + k;
let client;
if (shared) {
  const url = new URL(env.REDIS_URL);
  const internal =
    env.RENDER === "true" &&
    /^red-[a-z0-9]+$/.test(url.hostname) &&
    url.port === "6379";
  if (
    url.protocol !== "rediss:" &&
    !(
      url.protocol === "redis:" &&
      (internal || ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))
    )
  )
    throw Error("Use a TLS rediss:// URL for remote Redis");
  client = createClient({
    url: env.REDIS_URL,
    disableOfflineQueue: true,
    commandsQueueMaxLength: 5000,
    socket: { connectTimeout: 4000 },
  });
  client.on("error", (e) =>
    console.warn("Redis unavailable", e.code || e.name),
  );
  await Promise.race([
    client.connect(),
    new Promise((_, reject) =>
      setTimeout(
        () => reject(Error("Redis connection timed out")),
        18000,
      ).unref(),
    ),
  ]);
}
export const disconnect = () => client?.destroy();
export const ready = () => !shared || client.isReady;
export async function throttled(id, max, ms) {
  const count = await client.eval(
    "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('PEXPIRE',KEYS[1],ARGV[1]) end; return n",
    { keys: [key("limit:" + id)], arguments: [String(ms)] },
  );
  return count > max;
}
export const lookup = (sid) => client.get(key("session:" + sid));
export async function rotate(sid, newSid, owner, ttl) {
  const tx = client.multi().del(key("session:" + sid));
  if (owner) tx.set(key("session:" + newSid), owner, { EX: ttl });
  await tx.exec();
}
export async function saveOTP(id, x) {
  const k = key("otp:" + id);
  await client
    .multi()
    .hSet(k, {
      phone: x.phone,
      expected: x.expected?.toString("hex") || "",
      attempts: "0",
    })
    .expire(k, 300)
    .exec();
}
export async function takeOTP(id) {
  const lock = randomUUID();
  const payload = await client.eval(
    `
 if redis.call('EXISTS',KEYS[1])==0 or redis.call('HEXISTS',KEYS[1],'lock')==1 then return nil end
 if redis.call('HINCRBY',KEYS[1],'attempts',1)>5 then return nil end
 redis.call('HSET',KEYS[1],'lock',ARGV[1])
 return redis.call('HMGET',KEYS[1],'phone','expected')`,
    { keys: [key("otp:" + id)], arguments: [lock] },
  );
  if (!payload) return null;
  return { phone: payload[0], expected: Buffer.from(payload[1], "hex"), lock };
}
export async function releaseOTP(id, lock, success) {
  return client.eval(
    `
 if redis.call('HGET',KEYS[1],'lock')~=ARGV[1] then return 0 end
 if ARGV[2]=='1' then return redis.call('DEL',KEYS[1]) end
 return redis.call('HDEL',KEYS[1],'lock')`,
    { keys: [key("otp:" + id)], arguments: [lock, success ? "1" : "0"] },
  );
}
let inFlight;
const catalogKey = key("catalog"),
  versionKey = key("generation");
export async function invalidate() {
  inFlight = undefined;
  if (shared)
    try {
      await client.multi().incr(versionKey).del(catalogKey).exec();
    } catch {
      console.warn("Catalog invalidation missed; TTL active");
    }
}
async function fill(load) {
  let generation;
  if (client.isReady)
    try {
      const [raw, g] = await client.mGet([catalogKey, versionKey]);
      if (raw) return JSON.parse(raw);
      generation = g || "0";
    } catch {}
  const rows = await load();
  if (generation !== undefined)
    try {
      await client.eval(
        "if (redis.call('GET',KEYS[2]) or '0')==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2],'EX',10) end return 1",
        {
          keys: [catalogKey, versionKey],
          arguments: [generation, JSON.stringify(rows)],
        },
      );
    } catch {}
  return rows;
}
export async function catalog(load) {
  if (!shared) return load();
  const current = (inFlight ??= fill(load));
  try {
    return await current;
  } finally {
    if (current === inFlight) inFlight = undefined;
  }
}
