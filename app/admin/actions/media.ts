"use server";

import { createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { redirect } from "next/navigation";

import { db } from "@/lib/db/client";
import { mediaAssets } from "@/lib/db/schema";
import { env } from "@/lib/config/env";
import { assertSameOrigin, logAudit, requireCapability } from "@/lib/auth/guard";
import { flash, text } from "@/lib/admin/forms";
import { storedMediaPath } from "@/lib/media/storage";

/**
 * Media upload.
 *
 * Validation is layered: a size ceiling, an allow-list of MIME types, a matching
 * extension, and a magic-byte signature check. The stored filename is generated
 * server-side, so the original name can never influence the path. SVG and HTML
 * are rejected because they can execute script when served.
 */

const MAX_BYTES = 8 * 1024 * 1024;

const ALLOWED: Record<string, { ext: string; kind: string[]; magic: number[][] }> = {
  "image/jpeg": {
    ext: "jpg",
    kind: ["cover", "author", "synopsis", "insight", "og", "press"],
    magic: [[0xff, 0xd8, 0xff]],
  },
  "image/png": {
    ext: "png",
    kind: ["cover", "author", "synopsis", "insight", "og", "press"],
    magic: [[0x89, 0x50, 0x4e, 0x47]],
  },
  "image/webp": {
    ext: "webp",
    kind: ["cover", "author", "synopsis", "insight", "og", "press"],
    magic: [[0x52, 0x49, 0x46, 0x46]],
  },
  "application/pdf": {
    ext: "pdf",
    kind: ["press"],
    magic: [[0x25, 0x50, 0x44, 0x46]],
  },
};

function signatureMatches(bytes: Buffer, patterns: number[][]): boolean {
  return patterns.some((pattern) =>
    pattern.every((byte, index) => bytes[index] === byte),
  );
}

export async function uploadMedia(formData: FormData): Promise<void> {
  const { user } = await requireCapability("media");
  await assertSameOrigin();

  const file = formData.get("file");
  const kind = text(formData, "kind");
  const alt = text(formData, "alt");

  if (!(file instanceof File) || file.size === 0) {
    redirect(flash("/admin/media", undefined, "Choose a file to upload."));
  }
  if (file.size > MAX_BYTES) {
    redirect(flash("/admin/media", undefined, "Files must be 8 MB or smaller."));
  }

  const type = ALLOWED[file.type];
  if (!type) {
    redirect(
      flash(
        "/admin/media",
        undefined,
        "Only JPEG, PNG, WebP and PDF files are accepted.",
      ),
    );
  }
  if (!type.kind.includes(kind)) {
    redirect(flash("/admin/media", undefined, "Choose a valid media type for this file."));
  }
  if (file.type !== "application/pdf" && alt.length < 3) {
    redirect(flash("/admin/media", undefined, "Describe the image for screen readers."));
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!signatureMatches(bytes, type.magic)) {
      throw new Error("The file contents do not match its declared type.");
    }

    const now = new Date();
    const folder = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
    const filename = `${randomBytes(16).toString("hex")}.${type.ext}`;
    const relative = storedMediaPath(folder, filename);
    const absolute = path.join(env.mediaDir, folder, filename);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, bytes);

    await db.insert(mediaAssets).values({
      filename: file.name.slice(0, 200) || filename,
      storedPath: relative,
      mime: file.type,
      bytes: bytes.length,
      width: null,
      height: null,
      alt: file.type === "application/pdf" ? alt.slice(0, 300) : alt.slice(0, 300),
      kind,
      variantsJson: "{}",
      checksumSha256: createHash("sha256").update(bytes).digest("hex"),
      createdAt: now.toISOString(),
    });

    await logAudit({
      actorId: user.id,
      action: "media.upload",
      entityType: "media_asset",
      entityId: filename,
      detail: { mime: file.type, bytes: bytes.length, kind },
    });
  } catch (error) {
    redirect(
      flash(
        "/admin/media",
        undefined,
        error instanceof Error ? error.message : "The upload failed.",
      ),
    );
  }

  redirect(flash("/admin/media", "File uploaded and validated."));
}
