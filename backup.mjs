import { DatabaseSync, backup } from "node:sqlite";
import { existsSync } from "node:fs";
const src = process.env.DB_PATH,
  dest = process.argv[2];
if (!src || !dest || existsSync(dest))
  throw Error("Set DB_PATH and pass a new backup filename");
process.umask(0o077);
const db = new DatabaseSync(src, { readOnly: true });
await backup(db, dest);
db.close();
const copy = new DatabaseSync(dest, { readOnly: true });
if (copy.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
  throw Error("Backup failed integrity check");
copy.close();
console.log("Snapshot verified.");
