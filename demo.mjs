import { randomBytes } from "node:crypto";
delete process.env.DATABASE_URL;
process.env.MODE = "demo";
process.env.HOST = "127.0.0.1";
process.env.DB_PATH = "./data/demo.sqlite";
process.env.PUBLIC_ORIGIN = "http://127.0.0.1:" + (process.env.PORT || 3000);
process.env.ADMIN_KEY = randomBytes(24).toString("hex");
console.log("Local admin key for this run:", process.env.ADMIN_KEY);
await import("./server.mjs");
