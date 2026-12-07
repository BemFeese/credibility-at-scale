import fs from "node:fs";

import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/lib/db/client";
import { mediaAssets } from "@/lib/db/schema";
import { resolveStoredMediaPath } from "@/lib/media/storage";

/**
 * Press-kit download.
 *
 * Only media rows marked `press` are served here, always as an attachment. The
 * stored path comes from the database and is confined to `MEDIA_DIR`.
 */

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const numeric = Number.parseInt(id, 10);
  if (!Number.isInteger(numeric) || numeric < 1) {
    return new NextResponse("Not found", { status: 404 });
  }

  try {
    const [row] = await db
      .select()
      .from(mediaAssets)
      .where(and(eq(mediaAssets.id, numeric), eq(mediaAssets.kind, "press")))
      .limit(1);
    if (!row) return new NextResponse("Not found", { status: 404 });

    const absolute = resolveStoredMediaPath(row.storedPath);
    if (!absolute || !fs.existsSync(absolute)) {
      return new NextResponse("Not found", { status: 404 });
    }

    const buffer = fs.readFileSync(absolute);
    const filename = row.filename.replace(/["\\\r\n]/g, "").slice(0, 180) || "press-kit";
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": row.mime,
        "Content-Length": String(buffer.length),
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "public, max-age=3600",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
