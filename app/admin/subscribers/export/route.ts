import { and, isNotNull, isNull } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { subscribers } from "@/lib/db/schema";
import { can } from "@/lib/auth/guard";
import { getSessionUser } from "@/lib/auth/session";

/**
 * Confirmed-subscriber export. Only administrators may download it. The CSV
 * contains confirmed, still-subscribed addresses and nothing else.
 */

export const dynamic = "force-dynamic";

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export async function GET() {
  const session = await getSessionUser();
  if (!session || !can(session.user, "subscribers")) {
    return new Response("Forbidden", { status: 403 });
  }

  const rows = await db
    .select({
      email: subscribers.email,
      confirmedAt: subscribers.confirmedAt,
      source: subscribers.source,
    })
    .from(subscribers)
    .where(
      and(
        isNotNull(subscribers.confirmedAt),
        isNull(subscribers.unsubscribedAt),
      ),
    );

  const lines = [
    "email,confirmed_at,source",
    ...rows.map((row) =>
      [csvCell(row.email), csvCell(row.confirmedAt ?? ""), csvCell(row.source ?? "")].join(
        ",",
      ),
    ),
  ];

  return new Response(`${lines.join("\r\n")}\r\n`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="confirmed-subscribers.csv"',
      "Cache-Control": "no-store",
    },
  });
}
