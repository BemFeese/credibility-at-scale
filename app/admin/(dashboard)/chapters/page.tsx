import { asc } from "drizzle-orm";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import { chapters } from "@/lib/db/schema";
import { deleteChapter, saveChapter } from "@/app/admin/actions/content";
import { STATUS_OPTIONS } from "@/lib/admin/forms";

export const dynamic = "force-dynamic";

export default async function AdminChaptersPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rows = await db
    .select()
    .from(chapters)
    .orderBy(asc(chapters.number), asc(chapters.sortOrder));

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Chapters</p>
        <h1>Chapter outline</h1>
        <p>
          The Book page shows published chapters only. Moving a chapter back to
          draft removes it from the public outline without deleting the record.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      <section className="admin-card">
        <h2>All chapters ({rows.length})</h2>
        {rows.length === 0 ? (
          <div className="admin-empty">
            <strong>No chapters yet.</strong> Add the first chapter below.
          </div>
        ) : (
          rows.map((chapter) => (
            <details key={chapter.id} className="admin-card">
              <summary>
                <strong>
                  {String(chapter.number).padStart(2, "0")} · {chapter.title}
                </strong>{" "}
                · {chapter.status}
              </summary>
              <form action={saveChapter} className="admin-form">
                <input type="hidden" name="id" value={chapter.id} />
                <div className="admin-form-row">
                  <label className="admin-field">
                    <span>Number</span>
                    <input
                      name="number"
                      type="number"
                      min={1}
                      defaultValue={chapter.number}
                      required
                    />
                  </label>
                  <label className="admin-field">
                    <span>Sort order</span>
                    <input
                      name="sortOrder"
                      type="number"
                      defaultValue={chapter.sortOrder}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Status</span>
                    <select name="status" defaultValue={chapter.status}>
                      {STATUS_OPTIONS.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="admin-field">
                  <span>Title</span>
                  <input name="title" defaultValue={chapter.title} required />
                </label>
                <label className="admin-field">
                  <span>Summary (only if supplied)</span>
                  <textarea name="summary" defaultValue={chapter.summary ?? ""} rows={3} />
                </label>
                <div className="admin-form-actions">
                  <button className="admin-button admin-button--primary">
                    Save chapter
                  </button>
                </div>
              </form>
              <form action={deleteChapter}>
                <input type="hidden" name="id" value={chapter.id} />
                <button className="admin-button admin-button--danger admin-button--small">
                  Delete chapter
                </button>
              </form>
            </details>
          ))
        )}
      </section>

      <section className="admin-card">
        <h2>Add a chapter</h2>
        <form action={saveChapter} className="admin-form">
          <div className="admin-form-row">
            <label className="admin-field">
              <span>Number</span>
              <input name="number" type="number" min={1} required />
            </label>
            <label className="admin-field">
              <span>Sort order</span>
              <input name="sortOrder" type="number" defaultValue={0} />
            </label>
            <label className="admin-field">
              <span>Status</span>
              <select name="status" defaultValue="draft">
                {STATUS_OPTIONS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="admin-field">
            <span>Title</span>
            <input name="title" required maxLength={240} />
          </label>
          <label className="admin-field">
            <span>Summary (only if supplied)</span>
            <textarea name="summary" rows={3} />
          </label>
          <div className="admin-form-actions">
            <button className="admin-button admin-button--primary">Add chapter</button>
          </div>
        </form>
      </section>
    </>
  );
}
