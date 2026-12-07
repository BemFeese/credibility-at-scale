import fs from "node:fs";

import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";

import { db } from "@/lib/db/client";
import { mediaAssets } from "@/lib/db/schema";
import { resolveStoredMediaPath } from "@/lib/media/storage";

/**
 * Serves a stored media asset by database id.
 *
 * The path comes from the database, never from the request, and is confined to
 * `MEDIA_DIR`. Randomised filenames make the response safely cacheable.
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
    const rows = await db
      .select()
      .from(mediaAssets)
      .where(eq(mediaAssets.id, numeric))
      .limit(1);
    const row = rows[0];
    if (!row) return new NextResponse("Not found", { status: 404 });

    const absolute = resolveStoredMediaPath(row.storedPath);
    if (!absolute || !fs.existsSync(absolute)) {
      return new NextResponse("Not found", { status: 404 });
    }

    const buffer = fs.readFileSync(absolute);
    return new NextResponse(new Uint8Array(buffer), {
      headers: {
        "Content-Type": row.mime,
        "Content-Length": String(buffer.length),
        "Content-Disposition": `inline; filename="${row.filename.replace(/["\\\r\n]/g, "")}"`,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
