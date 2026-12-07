import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { env } from "@/lib/config/env";
import { db } from "@/lib/db/client";
import { subscribers } from "@/lib/db/schema";
import { verifyEmailToken } from "@/lib/email/tokens";

/**
 * Newsletter unsubscribe link.
 *
 * The token is signed and carries the subscriber id, so no raw address appears
 * in the URL. Unsubscribing clears any pending confirmation and records the
 * time. The link works without signing in.
 */

function status(state: string) {
  return NextResponse.redirect(
    new URL(`/newsletter/status?state=${state}`, env.siteUrl),
    303,
  );
}

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const verified = verifyEmailToken(token, "unsubscribe");
  if (!verified) return status("invalid");

  try {
    const [row] = await db
      .select({ id: subscribers.id })
      .from(subscribers)
      .where(eq(subscribers.id, verified.subscriberId))
      .limit(1);
    if (!row) return status("invalid");

    await db
      .update(subscribers)
      .set({
        unsubscribedAt: new Date().toISOString(),
        confirmedAt: null,
        confirmTokenHash: null,
      })
      .where(eq(subscribers.id, row.id));

    return status("unsubscribed");
  } catch {
    return status("invalid");
  }
}
