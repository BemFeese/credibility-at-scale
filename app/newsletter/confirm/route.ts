import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { env } from "@/lib/config/env";
import { db } from "@/lib/db/client";
import { subscribers } from "@/lib/db/schema";
import { hashToken } from "@/lib/auth/tokens";

/**
 * Newsletter confirmation link.
 *
 * The raw token exists only in the email. The database stores its HMAC hash, so
 * a stolen database cannot be used to confirm an address. Tokens older than
 * seven days are refused. The response is always a redirect to a human-readable
 * status page, never a JSON body.
 */

function pepper(): string {
  return `newsletter:${env.sessionSecret ?? "development"}`;
}

function status(state: string) {
  return NextResponse.redirect(
    new URL(`/newsletter/status?state=${state}`, env.siteUrl),
    303,
  );
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!token) return status("invalid");

  try {
    const tokenHash = hashToken(token, pepper());
    const [row] = await db
      .select({
        id: subscribers.id,
        createdAt: subscribers.createdAt,
        unsubscribedAt: subscribers.unsubscribedAt,
      })
      .from(subscribers)
      .where(eq(subscribers.confirmTokenHash, tokenHash))
      .limit(1);

    if (!row || row.unsubscribedAt) return status("invalid");

    const ageMs = Date.now() - new Date(row.createdAt).getTime();
    if (!Number.isFinite(ageMs) || ageMs > 7 * 24 * 60 * 60 * 1000) {
      return status("expired");
    }

    await db
      .update(subscribers)
      .set({
        confirmedAt: new Date().toISOString(),
        confirmTokenHash: null,
      })
      .where(eq(subscribers.id, row.id));

    return status("confirmed");
  } catch {
    return status("invalid");
  }
}
