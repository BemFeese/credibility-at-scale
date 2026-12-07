import "server-only";

import { cookies } from "next/headers";
import { and, eq, lt } from "drizzle-orm";

import { env } from "@/lib/config/env";
import { db } from "@/lib/db/client";
import { adminUsers, sessions } from "@/lib/db/schema";
import { hashToken, randomToken } from "@/lib/auth/tokens";

/**
 * Opaque server-side sessions.
 *
 * The browser holds a random 32-byte token; the database stores only an
 * HMAC-SHA-256 hash keyed by SESSION_SECRET. A stolen database therefore cannot
 * be replayed as a valid session without the pepper.
 *
 * Cookie: `__Host-cas_session` in production (Secure, no Domain) and
 * `cas_session` in development so plain-HTTP localhost works. Both are
 * HttpOnly, SameSite=Lax and Path=/. The `__Host-` prefix requires HTTPS, so it
 * cannot be used on http://localhost.
 */

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function pepper(): string {
  return env.sessionSecret ?? "development-only-session-pepper";
}

export function sessionCookieName(): string {
  return env.siteEnv === "production" ? "__Host-cas_session" : "cas_session";
}

export type SessionUser = {
  id: number;
  email: string;
  role: "admin" | "editor";
  isActive: boolean;
};

export type SessionContext = {
  user: SessionUser;
  tokenHash: string;
};

export async function createSession(
  userId: number,
  meta: { ipHash?: string; userAgent?: string } = {},
): Promise<string> {
  const token = randomToken(32);
  const tokenHash = hashToken(token, pepper());
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS).toISOString();

  await db.insert(sessions).values({
    tokenHash,
    userId,
    expiresAt,
    createdAt: now.toISOString(),
    ipHash: meta.ipHash ?? null,
    userAgent: meta.userAgent?.slice(0, 400) ?? null,
  });

  const store = await cookies();
  store.set({
    name: sessionCookieName(),
    value: token,
    httpOnly: true,
    secure: env.siteEnv === "production",
    sameSite: "lax",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });

  return token;
}

export async function getSessionUser(): Promise<SessionContext | null> {
  const store = await cookies();
  const token = store.get(sessionCookieName())?.value;
  if (!token) return null;

  const tokenHash = hashToken(token, pepper());
  const rows = await db
    .select({
      id: adminUsers.id,
      email: adminUsers.email,
      role: adminUsers.role,
      isActive: adminUsers.isActive,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(adminUsers, eq(sessions.userId, adminUsers.id))
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1);

  const row = rows[0];
  if (!row) return null;
  if (new Date(row.expiresAt).getTime() <= Date.now()) {
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
    return null;
  }
  if (row.isActive !== 1) return null;

  return {
    tokenHash,
    user: {
      id: row.id,
      email: row.email,
      role: row.role === "admin" ? "admin" : "editor",
      isActive: row.isActive === 1,
    },
  };
}

export async function destroyCurrentSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(sessionCookieName())?.value;
  if (token) {
    await db
      .delete(sessions)
      .where(eq(sessions.tokenHash, hashToken(token, pepper())));
  }
  store.delete(sessionCookieName());
}

export async function revokeAllSessions(userId: number): Promise<void> {
  await db.delete(sessions).where(eq(sessions.userId, userId));
}

export async function revokeOtherSessions(
  userId: number,
  keepTokenHash: string,
): Promise<void> {
  await db
    .delete(sessions)
    .where(and(eq(sessions.userId, userId), eq(sessions.tokenHash, keepTokenHash)));
}

export async function pruneExpiredSessions(): Promise<void> {
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date().toISOString()));
}

export async function markLogin(userId: number): Promise<void> {
  await db
    .update(adminUsers)
    .set({ lastLoginAt: new Date().toISOString() })
    .where(eq(adminUsers.id, userId));
}
