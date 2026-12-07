import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

import packageJson from "@/package.json";
import { checkDatabase } from "@/lib/db/health";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Health probe for the uptime monitor.
 *
 * Returns only status, database readiness and the application version. It never
 * exposes a path, stack trace or SQLite error.
 */
export async function GET() {
  const requestId = randomUUID();
  const health = checkDatabase();

  if (!health.ok) {
    logger.error({
      event: "health.check_failed",
      route: "/api/health",
      requestId,
      errorCode: health.detail,
    });
  }

  return NextResponse.json(
    {
      status: health.ok ? "ok" : "degraded",
      db: health.ok ? "ok" : "error",
      version: packageJson.version,
    },
    {
      status: health.ok ? 200 : 503,
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "x-request-id": requestId,
      },
    },
  );
}
