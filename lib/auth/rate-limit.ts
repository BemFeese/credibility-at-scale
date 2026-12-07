import "server-only";

import { and, eq, gte, lt } from "drizzle-orm";

import { env } from "@/lib/config/env";
import { db } from "@/lib/db/client";
import { loginAttempts } from "@/lib/db/schema";
import { hashToken } from "@/lib/auth/tokens";

/**
 * Login throttling.
 *
 * Failures are counted per (hashed email, hashed IP) over a rolling 15-minute
 * window. Raw emails and IP addresses are never stored; only HMAC hashes keyed
 * by SESSION_SECRET. The thresholds are intentionally conservative for a
 * single-author site with no self-registration.
 */

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES_PER_IDENTITY = 5;
const MAX_FAILURES_PER_IP = 12;

function pepper(): string {
  return env.sessionSecret ?? "development-only-session-pepper";
}

export function hashIdentifier(email: string): string {
  return hashToken(email.trim().toLowerCase(), `id:${pepper()}`);
}

export function hashIp(ip: string | undefined | null): string {
  return hashToken((ip ?? "").trim() || "unknown", `ip:${pepper()}`);
}

export function getClientIp(headerList: Headers): string | undefined {
  const forwarded = headerList.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim();
  return (
    headerList.get("x-real-ip") ??
    headerList.get("cf-connecting-ip") ??
    undefined
  );
}

function windowStart(): string {
  return new Date(Date.now() - WINDOW_MS).toISOString();
}

export async function isLoginBlocked(
  identifierHash: string,
  ipHash: string,
): Promise<boolean> {
  const since = windowStart();
  const perIdentity = await db
    .select({ id: loginAttempts.id })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.identifierHash, identifierHash),
        eq(loginAttempts.ipHash, ipHash),
        eq(loginAttempts.success, 0),
        gte(loginAttempts.createdAt, since),
      ),
    );
  if (perIdentity.length >= MAX_FAILURES_PER_IDENTITY) return true;

  const perIp = await db
    .select({ id: loginAttempts.id })
    .from(loginAttempts)
    .where(
      and(
        eq(loginAttempts.ipHash, ipHash),
        eq(loginAttempts.success, 0),
        gte(loginAttempts.createdAt, since),
      ),
    );
  return perIp.length >= MAX_FAILURES_PER_IP;
}

export async function recordLoginAttempt(
  identifierHash: string,
  ipHash: string,
  success: boolean,
): Promise<void> {
  await db.insert(loginAttempts).values({
    identifierHash,
    ipHash,
    success: success ? 1 : 0,
    createdAt: new Date().toISOString(),
  });
}

export async function pruneLoginAttempts(): Promise<void> {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  await db.delete(loginAttempts).where(lt(loginAttempts.createdAt, cutoff));
}
