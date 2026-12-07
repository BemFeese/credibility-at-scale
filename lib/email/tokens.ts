import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { env } from "@/lib/config/env";

/**
 * Stateless, signed links for email actions.
 *
 * The token carries the subscriber id, the purpose and an expiry, then an
 * HMAC-SHA-256 signature keyed by the server secret. Nothing secret is stored
 * in the token and no database column is needed. A token is accepted only for
 * the purpose it was issued for and only before it expires.
 */

export type EmailTokenPurpose = "unsubscribe";

function signingKey(): string {
  return env.sessionSecret ?? "development-only-email-token-key";
}

function sign(payload: string): string {
  return createHmac("sha256", signingKey()).update(payload, "utf8").digest("base64url");
}

export function createEmailToken(
  subscriberId: number,
  purpose: EmailTokenPurpose,
  ttlSeconds = 60 * 60 * 24 * 365,
): string {
  const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${subscriberId}.${purpose}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

export function verifyEmailToken(
  token: string,
  purpose: EmailTokenPurpose,
): { subscriberId: number } | null {
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [rawId, rawPurpose, rawExpiry, signature] = parts;
  if (!rawId || !rawPurpose || !rawExpiry || !signature) return null;
  if (rawPurpose !== purpose) return null;

  const id = Number.parseInt(rawId, 10);
  const expiry = Number.parseInt(rawExpiry, 10);
  if (!Number.isInteger(id) || id < 1) return null;
  if (!Number.isInteger(expiry)) return null;
  if (expiry < Math.floor(Date.now() / 1000)) return null;

  const expected = sign(`${rawId}.${rawPurpose}.${rawExpiry}`);
  const provided = Buffer.from(signature, "utf8");
  const wanted = Buffer.from(expected, "utf8");
  if (provided.length !== wanted.length) return null;
  if (!timingSafeEqual(provided, wanted)) return null;

  return { subscriberId: id };
}
