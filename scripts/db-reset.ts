import fs from "node:fs";
import path from "node:path";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Optional; deployment supplies real environment variables.
}

if (!process.argv.includes("--yes")) {
  console.error(
    "Refusing to delete the database without --yes. Usage: npm run db:reset -- --yes",
  );
  process.exit(1);
}

if (process.env.SITE_ENV === "production") {
  console.error("Refusing to reset a production database (SITE_ENV=production).");
  process.exit(1);
}

const databasePath = path.resolve(
  process.env.DATABASE_PATH ?? "./storage/dev.db",
);

for (const suffix of ["", "-wal", "-shm"]) {
  const target = `${databasePath}${suffix}`;
  if (fs.existsSync(target)) {
    fs.unlinkSync(target);
    console.log(`Removed ${target}`);
  }
}

console.log("Database reset. Run `npm run db:migrate` and `npm run db:seed`.");
