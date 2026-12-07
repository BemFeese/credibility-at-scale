import "server-only";

import path from "node:path";
import { z } from "zod";

/**
 * Server-side environment parsing.
 *
 * Every value is read once at module load and validated. A missing or malformed
 * production secret stops the process instead of failing later on a request.
 * Only values explicitly prefixed `NEXT_PUBLIC_` may ever reach the client; this
 * module must never be imported by a Client Component.
 */

const booleanString = z
  .enum(["true", "false"])
  .default("false")
  .transform((value) => value === "true");

const optionalString = z
  .string()
  .trim()
  .transform((value) => (value.length === 0 ? undefined : value))
  .optional();

// Vercel exposes the deployment host without a scheme. Using it as the default
// keeps canonical URLs correct on a free preview without hard-coding a name.
const vercelHost =
  process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
const defaultSiteUrl = vercelHost
  ? `https://${vercelHost}`
  : "http://localhost:3100";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  SITE_URL: z
    .url()
    .transform((value) => value.replace(/\/+$/, ""))
    .default(defaultSiteUrl),
  SITE_ENV: z.enum(["development", "production"]).optional(),
  SITE_INDEXABLE: booleanString,
  // Read-only demo mode for free hosts without a persistent disk. It uses an
  // in-memory database, disables the enquiry form and blocks the admin area.
  PREVIEW_READ_ONLY: booleanString,
  DATABASE_PATH: z.string().min(1).default("./storage/dev.db"),
  MEDIA_DIR: z.string().min(1).default("./storage/media"),
  SESSION_SECRET: optionalString,
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  SMTP_HOST: optionalString,
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(587),
  SMTP_USER: optionalString,
  SMTP_PASS: optionalString,
  SMTP_FROM: optionalString,
  ENQUIRY_TO: optionalString,
  ANALYTICS_PROVIDER: z
    .enum(["none", "plausible", "umami", "ga4"])
    .default("none"),
  ANALYTICS_ID: optionalString,
  GOOGLE_SITE_VERIFICATION: optionalString,
  BING_SITE_VERIFICATION: optionalString,
  TURNSTILE_SITE_KEY: optionalString,
  TURNSTILE_SECRET: optionalString,
  BACKUP_TARGET: optionalString,
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const detail = parsed.error.issues
    .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
    .join("; ");
  throw new Error(`Invalid environment configuration — ${detail}`);
}

const raw = parsed.data;
const siteEnv = raw.SITE_ENV ?? (raw.NODE_ENV === "production" ? "production" : "development");

if (siteEnv === "production") {
  if (!raw.SESSION_SECRET || raw.SESSION_SECRET.length < 32) {
    throw new Error(
      "Invalid environment configuration — SESSION_SECRET must be at least 32 characters in production.",
    );
  }
  if (raw.SESSION_SECRET.startsWith("replace-with-")) {
    throw new Error(
      "Invalid environment configuration — SESSION_SECRET still contains the template placeholder.",
    );
  }
  if (!raw.SITE_URL.startsWith("https://")) {
    throw new Error(
      "Invalid environment configuration — SITE_URL must use https in production.",
    );
  }
}

if (raw.ANALYTICS_PROVIDER !== "none" && !raw.ANALYTICS_ID) {
  throw new Error(
    "Invalid environment configuration — ANALYTICS_ID is required when ANALYTICS_PROVIDER is not 'none'.",
  );
}

const resolveFromRoot = (value: string) =>
  path.isAbsolute(value) ? value : path.resolve(process.cwd(), value);

export const env = {
  nodeEnv: raw.NODE_ENV,
  siteEnv,
  siteUrl: raw.SITE_URL,
  siteIndexable: raw.SITE_INDEXABLE,
  previewReadOnly: raw.PREVIEW_READ_ONLY,
  databasePath: resolveFromRoot(raw.DATABASE_PATH),
  mediaDir: resolveFromRoot(raw.MEDIA_DIR),
  sessionSecret: raw.SESSION_SECRET,
  logLevel: raw.LOG_LEVEL,
  smtp: {
    host: raw.SMTP_HOST,
    port: raw.SMTP_PORT,
    user: raw.SMTP_USER,
    pass: raw.SMTP_PASS,
    from: raw.SMTP_FROM,
  },
  enquiryTo: raw.ENQUIRY_TO,
  analytics: {
    provider: raw.ANALYTICS_PROVIDER,
    id: raw.ANALYTICS_ID,
  },
  verification: {
    google: raw.GOOGLE_SITE_VERIFICATION,
    bing: raw.BING_SITE_VERIFICATION,
  },
  turnstile: {
    siteKey: raw.TURNSTILE_SITE_KEY,
    secret: raw.TURNSTILE_SECRET,
  },
  backupTarget: raw.BACKUP_TARGET,
} as const;

export const isProduction = env.siteEnv === "production";
export const isIndexable = env.siteIndexable && isProduction;
