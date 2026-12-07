"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { db } from "@/lib/db/client";
import { adminUsers } from "@/lib/db/schema";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import {
  assertSameOrigin,
  logAudit,
  safeNextPath,
} from "@/lib/auth/guard";
import { verifyPassword } from "@/lib/auth/password";
import {
  getClientIp,
  hashIdentifier,
  hashIp,
  isLoginBlocked,
  pruneLoginAttempts,
  recordLoginAttempt,
} from "@/lib/auth/rate-limit";
import {
  createSession,
  destroyCurrentSession,
  getSessionUser,
  markLogin,
  pruneExpiredSessions,
} from "@/lib/auth/session";

export type LoginState = { error?: string };

export async function loginAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(formData.get("next"));

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  try {
    await assertSameOrigin();

    const headerList = await headers();
    const ipHash = hashIp(getClientIp(headerList));
    const identifierHash = hashIdentifier(email);

    if (await isLoginBlocked(identifierHash, ipHash)) {
      return { error: "Too many attempts. Try again in a few minutes." };
    }

    const [account] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, email))
      .limit(1);

    const valid =
      account !== undefined &&
      account.isActive === 1 &&
      verifyPassword(password, account.passwordHash);

    await recordLoginAttempt(identifierHash, ipHash, valid);

    if (!account || !valid) {
      return { error: "Email or password is incorrect." };
    }

    await pruneExpiredSessions();
    await pruneLoginAttempts();
    await createSession(account.id, {
      ipHash,
      userAgent: headerList.get("user-agent") ?? undefined,
    });
    await markLogin(account.id);
    await logAudit({
      actorId: account.id,
      action: "login",
      entityType: "admin_user",
      entityId: account.id,
    });
  } catch (error) {
    if (error instanceof AppError && error.status < 500) {
      return { error: error.message };
    }
    logger.error({ event: "admin.login.failed" }, error);
    return { error: "Sign-in could not be completed. Please try again." };
  }

  redirect(next);
}

export async function logoutAction(): Promise<void> {
  try {
    await assertSameOrigin();
    const context = await getSessionUser();
    if (context) {
      await logAudit({
        actorId: context.user.id,
        action: "logout",
        entityType: "admin_user",
        entityId: context.user.id,
      });
    }
    await destroyCurrentSession();
  } catch (error) {
    logger.warn({ event: "admin.logout.failed" }, error);
  }
  redirect("/admin/login?ok=Signed%20out.");
}
