/**
 * Runs once when the Node.js server starts. Logs a single structured record so
 * deployment checks can confirm the environment without exposing secrets.
 *
 * This file is bundled for both the Node.js and Edge runtimes, so it must not
 * import `node:path` or any server-only module that does.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const record = {
    timestamp: new Date().toISOString(),
    level: "info",
    service: "credibility-at-scale",
    event: "app.start",
    siteEnv: process.env.SITE_ENV ?? process.env.NODE_ENV,
    indexable:
      process.env.SITE_INDEXABLE === "true" &&
      process.env.SITE_ENV === "production",
  };

  console.log(JSON.stringify(record));
}
