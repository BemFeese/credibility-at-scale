import fs from "node:fs";
import path from "node:path";

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

try {
  process.loadEnvFile(".env.local");
} catch {
  // .env.local is optional; deployment supplies real environment variables.
}

const databasePath = path.resolve(
  process.env.DATABASE_PATH ?? "./storage/dev.db",
);
const migrationsFolder = path.resolve("lib/db/migrations");

fs.mkdirSync(path.dirname(databasePath), { recursive: true });

const sqlite = new Database(databasePath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
sqlite.pragma("busy_timeout = 5000");

const db = drizzle(sqlite);

try {
  migrate(db, { migrationsFolder });
  const tables = sqlite
    .prepare(
      "select count(*) as count from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%'",
    )
    .get() as { count: number };

  console.log(`Migrations applied to ${databasePath}`);
  console.log(`Application tables present: ${tables.count}`);
} finally {
  sqlite.close();
}
