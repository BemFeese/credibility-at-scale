import Link from "next/link";
import { eq } from "drizzle-orm";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import { authors } from "@/lib/db/schema";
import { saveAuthor } from "@/app/admin/actions/content";
import { STATUS_OPTIONS } from "@/lib/admin/forms";

export const dynamic = "force-dynamic";

export default async function AdminAuthorPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rows = await db.select().from(authors).where(eq(authors.id, 1)).limit(1);
  const row = rows[0];

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Author profile</p>
        <h1>The author</h1>
        <p>
          The biography, experience and links shown on the Author page. No
          credential is added unless it is supplied and approved.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      {row ? (
        <section className="admin-card">
          <form action={saveAuthor} className="admin-form">
            <div className="admin-form-row">
              <label className="admin-field">
                <span>Name</span>
                <input name="name" defaultValue={row.name} required maxLength={160} />
              </label>
              <label className="admin-field">
                <span>Role</span>
                <input name="role" defaultValue={row.role ?? ""} maxLength={160} />
              </label>
            </div>

            <label className="admin-field">
              <span>Short biography</span>
              <textarea name="shortBio" defaultValue={row.shortBio ?? ""} rows={3} />
            </label>

            <label className="admin-field">
              <span>Biography (paragraphs separated by a blank line)</span>
              <textarea
                name="biographyMd"
                defaultValue={row.biographyMd ?? ""}
                rows={12}
              />
            </label>

            <label className="admin-field">
              <span>Experience (JSON array of objects)</span>
              <textarea
                name="experienceJson"
                defaultValue={row.experienceJson}
                rows={8}
                spellCheck={false}
              />
              <small>
                Each item uses the keys <code>period</code>, <code>organisation</code>{" "}
                and <code>detail</code>.
              </small>
            </label>

            <label className="admin-field">
              <span>Interests (JSON array of strings)</span>
              <textarea
                name="interestsJson"
                defaultValue={row.interestsJson}
                rows={4}
                spellCheck={false}
              />
            </label>

            <label className="admin-field">
              <span>Research</span>
              <textarea name="researchMd" defaultValue={row.researchMd ?? ""} rows={4} />
            </label>

            <label className="admin-field">
              <span>Speaking</span>
              <textarea name="speakingMd" defaultValue={row.speakingMd ?? ""} rows={4} />
            </label>

            <div className="admin-form-row">
              <label className="admin-field">
                <span>Status</span>
                <select name="status" defaultValue={row.status}>
                  {STATUS_OPTIONS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                <span>SEO title</span>
                <input name="seoTitle" defaultValue={row.seoTitle ?? ""} maxLength={70} />
              </label>
            </div>

            <label className="admin-field">
              <span>SEO description</span>
              <textarea
                name="seoDescription"
                defaultValue={row.seoDescription ?? ""}
                rows={2}
                maxLength={180}
              />
            </label>

            <div className="admin-form-actions">
              <button className="admin-button admin-button--primary">
                Save author profile
              </button>
              <Link className="admin-button" href="/author" target="_blank">
                View public page
              </Link>
            </div>
          </form>
        </section>
      ) : (
        <div className="admin-empty">
          <strong>No author record yet.</strong> Run the seed command first.
        </div>
      )}
    </>
  );
}
