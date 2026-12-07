import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { db } from "@/lib/db/client";
import { retailerClicks } from "@/lib/db/schema";
import { getActiveRetailerUrl } from "@/lib/content/repository";
import { hashToken } from "@/lib/auth/tokens";
import { getClientIp, hashIp } from "@/lib/auth/rate-limit";
import { env } from "@/lib/config/env";
import { logger } from "@/lib/logger";

/**
 * Tracked purchase-link redirect.
 *
 * Only an active, verified retailer link resolves. The click is recorded first,
 * then the visitor is redirected to the stored destination. The raw IP address
 * and user-agent string are never stored; both are reduced to HMAC hashes.
 */

function notFound() {
  return new NextResponse("This purchase link is not available.", {
    status: 404,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numeric = Number.parseInt(id, 10);
  if (!Number.isInteger(numeric) || numeric < 1) return notFound();

  const destination = await getActiveRetailerUrl(numeric);
  if (!destination) return notFound();

  try {
    const headerList = await headers();
    const userAgent = headerList.get("user-agent") ?? "";
    await db.insert(retailerClicks).values({
      retailerId: numeric,
      referrer: headerList.get("referer")?.slice(0, 500) ?? null,
      ipHash: hashIp(getClientIp(headerList)),
      userAgentHash: hashToken(userAgent.slice(0, 400), `ua:${env.sessionSecret ?? "development"}`),
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    logger.warn({ event: "retailer.click.record_failed" }, error);
    // A tracking failure must not block a verified purchase destination.
  }

  const response = NextResponse.redirect(destination, 302);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
