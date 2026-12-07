import { asc } from "drizzle-orm";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import { publishers } from "@/lib/db/schema";
import { deletePublisher, savePublisher } from "@/app/admin/actions/content";

export const dynamic = "force-dynamic";

export default async function AdminPublishersPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rows = await db.select().from(publishers).orderBy(asc(publishers.name));

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Publisher</p>
        <h1>Publisher and distributor</h1>
        <p>
          Nothing is asserted publicly until a publisher is recorded with a
          verified https page and marked active. Leave this empty until the
          publisher is confirmed.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      <section className="admin-card">
        <h2>Publisher records ({rows.length})</h2>
        {rows.length === 0 ? (
          <div className="admin-empty">
            <strong>No publisher recorded.</strong> The public site states that
            publisher confirmation is awaited.
          </div>
        ) : (
          rows.map((row) => (
            <details key={row.id} className="admin-card">
              <summary>
                <strong>{row.name}</strong> ·{" "}
                <span
                  className={`admin-badge admin-badge--${row.isActive === 1 ? "active" : "draft"}`}
                >
                  {row.isActive === 1 ? "active" : "inactive"}
                </span>
              </summary>
              <form action={savePublisher} className="admin-form">
                <input type="hidden" name="id" value={row.id} />
                <div className="admin-form-row">
                  <label className="admin-field">
                    <span>Name</span>
                    <input name="name" defaultValue={row.name} required />
                  </label>
                  <label className="admin-field">
                    <span>Page URL</span>
                    <input
                      name="pageUrl"
                      type="url"
                      defaultValue={row.pageUrl ?? ""}
                      placeholder="https://"
                    />
                  </label>
                </div>
                <label className="admin-field">
                  <span>Notes</span>
                  <textarea name="notes" defaultValue={row.notes ?? ""} rows={2} />
                </label>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={row.isActive === 1}
                  />
                  <span>Active and visible on the public site</span>
                </label>
                <div className="admin-form-actions">
                  <button className="admin-button admin-button--primary">
                    Save publisher
                  </button>
                </div>
              </form>
              <form action={deletePublisher}>
                <input type="hidden" name="id" value={row.id} />
                <button className="admin-button admin-button--danger admin-button--small">
                  Delete
                </button>
              </form>
            </details>
          ))
        )}
      </section>

      <section className="admin-card">
        <h2>Add a publisher</h2>
        <form action={savePublisher} className="admin-form">
          <div className="admin-form-row">
            <label className="admin-field">
              <span>Name</span>
              <input name="name" required maxLength={160} />
            </label>
            <label className="admin-field">
              <span>Page URL</span>
              <input name="pageUrl" type="url" placeholder="https://" />
            </label>
          </div>
          <label className="admin-field">
            <span>Notes</span>
            <textarea name="notes" rows={2} />
          </label>
          <label className="admin-check">
            <input type="checkbox" name="isActive" />
            <span>Active and visible on the public site</span>
          </label>
          <div className="admin-form-actions">
            <button className="admin-button admin-button--primary">Add publisher</button>
          </div>
        </form>
      </section>
    </>
  );
}
