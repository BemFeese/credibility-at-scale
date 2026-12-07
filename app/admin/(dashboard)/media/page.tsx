import Image from "next/image";
import { desc } from "drizzle-orm";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import { mediaAssets } from "@/lib/db/schema";
import { deleteMedia, saveMediaMeta } from "@/app/admin/actions/content";
import { uploadMedia } from "@/app/admin/actions/media";

export const dynamic = "force-dynamic";

const KINDS = ["cover", "author", "synopsis", "insight", "og", "press"] as const;

function humanBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default async function AdminMediaPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rows = await db
    .select()
    .from(mediaAssets)
    .orderBy(desc(mediaAssets.createdAt))
    .limit(200);

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Media library</p>
        <h1>Media library</h1>
        <p>
          JPEG, PNG, WebP and PDF up to 8 MB. Each upload is checked for its
          declared type and magic bytes, stored under a generated filename, and
          given alternative text for screen readers. Files uploaded as
          <strong> press</strong> appear in the public press kit and download as
          attachments.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      <section className="admin-card">
        <h2>Upload a file</h2>
        <form action={uploadMedia} className="admin-form" encType="multipart/form-data">
          <div className="admin-form-row">
            <label className="admin-field">
              <span>File</span>
              <input
                name="file"
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                required
              />
            </label>
            <label className="admin-field">
              <span>Media type</span>
              <select name="kind" defaultValue="press">
                {KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {kind}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="admin-field">
            <span>Alternative text (required for images)</span>
            <input name="alt" maxLength={300} />
          </label>
          <div className="admin-form-actions">
            <button className="admin-button admin-button--primary">Upload</button>
          </div>
        </form>
      </section>

      <section className="admin-card">
        <h2>Files ({rows.length})</h2>
        {rows.length === 0 ? (
          <div className="admin-empty">
            <strong>No media yet.</strong> Uploads appear here after validation.
          </div>
        ) : (
          rows.map((row) => (
            <details key={row.id} className="admin-card">
              <summary>
                <strong>{row.filename}</strong> · {row.kind} · {humanBytes(row.bytes)}
              </summary>
              <div className="admin-grid admin-grid--two">
                <div>
                  {row.mime.startsWith("image/") ? (
                    <div className="admin-media-preview">
                      <Image
                        src={`/api/media/${row.id}`}
                        alt={row.alt || "Uploaded image"}
                        fill
                        unoptimized
                        sizes="320px"
                        style={{ objectFit: "cover" }}
                      />
                    </div>
                  ) : (
                    <p className="admin-hint">{row.mime} document</p>
                  )}
                </div>
                <div>
                  <form action={saveMediaMeta} className="admin-form">
                    <input type="hidden" name="id" value={row.id} />
                    <label className="admin-field">
                      <span>Alternative text</span>
                      <input name="alt" defaultValue={row.alt} maxLength={300} />
                    </label>
                    <div className="admin-form-actions">
                      <button className="admin-button admin-button--primary admin-button--small">
                        Save alt text
                      </button>
                    </div>
                  </form>
                  <p className="admin-hint">
                    {row.storedPath} · {row.mime} · checksum {row.checksumSha256.slice(0, 12)}…
                  </p>
                  {row.kind === "press" ? (
                    <p>
                      <a className="admin-button admin-button--small" href={`/downloads/${row.id}`}>
                        Download as press file
                      </a>
                    </p>
                  ) : null}
                  <form action={deleteMedia}>
                    <input type="hidden" name="id" value={row.id} />
                    <button className="admin-button admin-button--danger admin-button--small">
                      Delete file
                    </button>
                  </form>
                </div>
              </div>
            </details>
          ))
        )}
      </section>
    </>
  );
}
