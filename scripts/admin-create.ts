import fs from "node:fs";
import path from "node:path";

import Database from "better-sqlite3";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";

import { hashPassword, validatePasswordPolicy } from "../lib/auth/password";
import { adminUsers } from "../lib/db/schema";

/**
 * Create or update an administrator account.
 *
 * Accounts are never created through a public route. Uses explicit flags or the
 * ADMIN_EMAIL / ADMIN_PASSWORD environment values:
 *
 *   npm run admin:create -- --email you@example.com --password "…" --role admin
 *
 * Never commit the password. The script prints only the account email and id.
 */

try {
  process.loadEnvFile(".env.local");
} catch {
  // Optional; deployment supplies real environment variables.
}

function arg(name: string): string | undefined {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return undefined;
  return process.argv[index + 1];
}

const email = (arg("email") ?? process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
const password = arg("password") ?? process.env.ADMIN_PASSWORD ?? "";
const role = (arg("role") ?? "admin").trim().toLowerCase();
const force = process.argv.includes("--force");

if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Provide a valid --email (or ADMIN_EMAIL).");
  process.exit(1);
}
if (role !== "admin" && role !== "editor") {
  console.error("--role must be 'admin' or 'editor'.");
  process.exit(1);
}
const policyError = validatePasswordPolicy(password);
if (policyError) {
  console.error(`Password rejected: ${policyError}`);
  process.exit(1);
}

const databasePath = path.resolve(
  process.env.DATABASE_PATH ?? "./storage/dev.db",
);
if (!fs.existsSync(databasePath)) {
  console.error(`Database not found at ${databasePath}. Run "npm run db:migrate" first.`);
  process.exit(1);
}

const sqlite = new Database(databasePath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite, { schema: { adminUsers } });
const now = new Date().toISOString();
const passwordHash = hashPassword(password);

const existing = db
  .select({ id: adminUsers.id })
  .from(adminUsers)
  .where(eq(adminUsers.email, email))
  .get();

if (existing && !force) {
  console.error(
    `An account for ${email} already exists (id ${existing.id}). Use --force to reset its password.`,
  );
  sqlite.close();
  process.exit(1);
}

if (existing) {
  db.update(adminUsers)
    .set({ passwordHash, role, isActive: 1, updatedAt: now })
    .where(eq(adminUsers.id, existing.id))
    .run();
  console.log(`Updated admin account ${email} (id ${existing.id}, role ${role}).`);
} else {
  const inserted = db
    .insert(adminUsers)
    .values({
      email,
      passwordHash,
      role,
      isActive: 1,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: adminUsers.id })
    .get();
  console.log(`Created admin account ${email} (id ${inserted?.id}, role ${role}).`);
}

console.log("Password stored as a scrypt hash. Change it after first sign-in.");
sqlite.close();
