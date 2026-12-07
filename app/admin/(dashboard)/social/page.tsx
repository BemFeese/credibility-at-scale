import { asc } from "drizzle-orm";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import { socialLinks } from "@/lib/db/schema";
import { deleteSocial, saveSocial } from "@/app/admin/actions/content";

export const dynamic = "force-dynamic";

const KINDS = ["professional", "video", "academic", "other"] as const;

export default async function AdminSocialPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rows = await db
    .select()
    .from(socialLinks)
    .orderBy(asc(socialLinks.sortOrder), asc(socialLinks.id));

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Social links</p>
        <h1>Author profiles</h1>
        <p>
          Add only profiles that exist and belong to the author. A link is shown
          publicly only when it is active. None is invented by the site.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      <section className="admin-card">
        <h2>Links ({rows.length})</h2>
        {rows.length === 0 ? (
          <div className="admin-empty">
            <strong>No social links recorded.</strong> Nothing is shown publicly.
          </div>
        ) : (
          rows.map((row) => (
            <details key={row.id} className="admin-card">
              <summary>
                <strong>{row.platform}</strong> ·{" "}
                <span
                  className={`admin-badge admin-badge--${row.isActive === 1 ? "active" : "draft"}`}
                >
                  {row.isActive === 1 ? "active" : "inactive"}
                </span>
              </summary>
              <form action={saveSocial} className="admin-form">
                <input type="hidden" name="id" value={row.id} />
                <div className="admin-form-row">
                  <label className="admin-field">
                    <span>Platform</span>
                    <input name="platform" defaultValue={row.platform} required />
                  </label>
                  <label className="admin-field">
                    <span>Type</span>
                    <select name="kind" defaultValue={row.kind}>
                      {KINDS.map((kind) => (
                        <option key={kind} value={kind}>
                          {kind}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="admin-field">
                    <span>Sort order</span>
                    <input name="sortOrder" type="number" defaultValue={row.sortOrder} />
                  </label>
                </div>
                <label className="admin-field">
                  <span>URL</span>
                  <input name="url" type="url" defaultValue={row.url} required />
                </label>
                <label className="admin-check">
                  <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={row.isActive === 1}
                  />
                  <span>Show this link publicly</span>
                </label>
                <div className="admin-form-actions">
                  <button className="admin-button admin-button--primary">Save link</button>
                </div>
              </form>
              <form action={deleteSocial}>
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
        <h2>Add a link</h2>
        <form action={saveSocial} className="admin-form">
          <div className="admin-form-row">
            <label className="admin-field">
              <span>Platform</span>
              <input name="platform" required maxLength={80} />
            </label>
            <label className="admin-field">
              <span>Type</span>
              <select name="kind" defaultValue="professional">
                {KINDS.map((kind) => (
                  <option key={kind} value={kind}>
                    {kind}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Sort order</span>
              <input name="sortOrder" type="number" defaultValue={0} />
            </label>
          </div>
          <label className="admin-field">
            <span>URL</span>
            <input name="url" type="url" placeholder="https://" required />
          </label>
          <label className="admin-check">
            <input type="checkbox" name="isActive" />
            <span>Show this link publicly</span>
          </label>
          <div className="admin-form-actions">
            <button className="admin-button admin-button--primary">Add link</button>
          </div>
        </form>
      </section>
    </>
  );
}
