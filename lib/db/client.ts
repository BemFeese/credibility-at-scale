import "server-only";

import fs from "node:fs";
import path from "node:path";

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";

import { env } from "@/lib/config/env";
import * as schema from "./schema";

/**
 * Singleton SQLite connection.
 *
 * WAL keeps readers non-blocking while the author saves content; foreign keys
 * are enforced per connection; a busy timeout avoids transient SQLITE_BUSY
 * errors during short write bursts. The connection is cached on globalThis so
 * Next.js hot reload does not leak file handles in development.
 */

type DatabaseConnection = InstanceType<typeof Database>;

const globalForDb = globalThis as unknown as {
  __casSqlite?: DatabaseConnection;
};

function createConnection(): DatabaseConnection {
  // A free preview host has no persistent disk. An in-memory database lets the
  // public repository queries fail safely into the approved static copy without
  // touching the read-only deployment filesystem.
  if (env.previewReadOnly) {
    const connection = new Database(":memory:");
    connection.pragma("foreign_keys = ON");
    connection.pragma("busy_timeout = 5000");
    return connection;
  }

  fs.mkdirSync(path.dirname(env.databasePath), { recursive: true });

  const connection = new Database(env.databasePath);
  connection.pragma("journal_mode = WAL");
  connection.pragma("foreign_keys = ON");
  connection.pragma("synchronous = NORMAL");
  connection.pragma("busy_timeout = 5000");

  return connection;
}

export const sqlite = globalForDb.__casSqlite ?? createConnection();

if (env.nodeEnv !== "production") {
  globalForDb.__casSqlite = sqlite;
}

export const db = drizzle(sqlite, { schema });

export type Database = typeof db;
