import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { env } from "@/lib/config/env";
import { db } from "@/lib/db/client";
import { auditLog } from "@/lib/db/schema";
import { AppError } from "@/lib/errors";
import {
  getSessionUser,
  type SessionContext,
  type SessionUser,
} from "@/lib/auth/session";

/**
 * Authorisation helpers.
 *
 * Rules are enforced server-side in every page loader and every action. Hiding
 * a button is never treated as a control. The editor role may draft and triage;
 * only the admin role may publish, verify links, change settings, manage users,
 * export subscribers or read the audit log.
 */

export type Capability =
  | "content"
  | "media"
  | "enquiries"
  | "publish"
  | "verify"
  | "settings"
  | "users"
  | "subscribers"
  | "audit";

const EDITOR_CAPABILITIES: ReadonlySet<Capability> = new Set<Capability>([
  "content",
  "media",
  "enquiries",
]);

export function can(user: SessionUser, capability: Capability): boolean {
  if (user.role === "admin") return true;
  return EDITOR_CAPABILITIES.has(capability);
}

export async function requireAdminPage(): Promise<SessionContext> {
  const context = await getSessionUser();
  if (!context) {
    redirect("/admin/login");
  }
  return context;
}

export async function requireUser(): Promise<SessionContext> {
  const context = await getSessionUser();
  if (!context) {
    throw new AppError("Please sign in again.", {
      status: 401,
      code: "NOT_AUTHENTICATED",
    });
  }
  return context;
}

export async function requireCapability(
  capability: Capability,
): Promise<SessionContext> {
  const context = await requireUser();
  if (!can(context.user, capability)) {
    throw new AppError("You do not have permission for that action.", {
      status: 403,
      code: "FORBIDDEN",
    });
  }
  return context;
}

/**
 * Defence-in-depth origin check for state-changing actions. Next.js already
 * rejects cross-origin Server Action submissions, but an explicit check keeps
 * the rule visible and testable.
 */
export async function assertSameOrigin(): Promise<void> {
  const headerList = await headers();
  const origin = headerList.get("origin");
  if (!origin) return;

  const expectedHost =
    headerList.get("x-forwarded-host") ??
    headerList.get("host") ??
    new URL(env.siteUrl).host;

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    throw new AppError("Invalid request origin.", {
      status: 403,
      code: "BAD_ORIGIN",
    });
  }

  if (originHost !== expectedHost && origin !== new URL(env.siteUrl).origin) {
    throw new AppError("Cross-origin request rejected.", {
      status: 403,
      code: "BAD_ORIGIN",
    });
  }
}

export async function logAudit(entry: {
  actorId: number | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  detail?: Record<string, unknown>;
}): Promise<void> {
  await db.insert(auditLog).values({
    actorId: entry.actorId,
    action: entry.action,
    entityType: entry.entityType,
    entityId:
      entry.entityId === undefined || entry.entityId === null
        ? null
        : String(entry.entityId),
    detailJson: JSON.stringify(entry.detail ?? {}),
    createdAt: new Date().toISOString(),
  });
}

/** Only allow post-login redirects inside the admin area. */
export function safeNextPath(value: unknown): string {
  if (typeof value !== "string") return "/admin";
  if (!value.startsWith("/admin")) return "/admin";
  if (value.startsWith("//")) return "/admin";
  if (value.includes("\\") || value.includes(":")) return "/admin";
  return value;
}
