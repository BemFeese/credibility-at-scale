import { defineConfig } from "drizzle-kit";

/**
 * Drizzle Kit configuration.
 *
 * `db:generate` writes versioned SQL into lib/db/migrations. `db:migrate`
 * applies them through scripts/db-migrate.ts. The database path is read from
 * the environment at command time; it is never committed.
 */
export default defineConfig({
  dialect: "sqlite",
  schema: "./lib/db/schema.ts",
  out: "./lib/db/migrations",
  strict: true,
  verbose: true,
  dbCredentials: {
    url: process.env.DATABASE_PATH ?? "./storage/dev.db",
  },
});
