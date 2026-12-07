import { asc, count } from "drizzle-orm";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import { retailerClicks, retailerLinks } from "@/lib/db/schema";
import {
  deactivateRetailer,
  deleteRetailer,
  saveRetailer,
  verifyRetailer,
} from "@/app/admin/actions/content";

export const dynamic = "force-dynamic";

const FORMATS = ["hardback", "paperback", "ebook", "audiobook", "other"] as const;

export default async function AdminRetailersPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const params = await searchParams;
  const [rows, clickRows] = await Promise.all([
    db
      .select()
      .from(retailerLinks)
      .orderBy(asc(retailerLinks.priority), asc(retailerLinks.id)),
    db
      .select({
        retailerId: retailerClicks.retailerId,
        clicks: count(),
      })
      .from(retailerClicks)
      .groupBy(retailerClicks.retailerId),
  ]);
  const clicks = new Map(
    clickRows.map((row) => [row.retailerId, Number(row.clicks)]),
  );

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Buy links</p>
        <h1>Where readers can buy</h1>
        <p>
          A link is published only when an administrator has verified it and it
          is active. The database refuses to activate an unverified link. New
          links start inactive.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      <section className="admin-card">
        <h2>Buy links ({rows.length})</h2>
        {rows.length === 0 ? (
          <div className="admin-empty">
            <strong>No buy links.</strong> No purchase link is shown publicly until
            one is added, verified and activated.
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Platform</th>
                  <th scope="col">Destination</th>
                  <th scope="col">State</th>
                  <th scope="col">Clicks</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.platform}</strong>
                      <p>{row.label}</p>
                      <p>
                        {row.format}
                        {row.region ? ` · ${row.region}` : ""} · priority {row.priority}
                      </p>
                    </td>
                    <td>
                      <span className="admin-pre">{row.url}</span>
                    </td>
                    <td>
                      <span
                        className={`admin-badge admin-badge--${row.isActive === 1 ? "active" : "draft"}`}
                      >
                        {row.isActive === 1 ? "active" : "inactive"}
                      </span>
                      <p>
                        {row.verifiedAt
                          ? `Verified ${new Date(row.verifiedAt).toLocaleDateString("en-GB")}`
                          : "Not verified"}
                      </p>
                    </td>
                    <td>{clicks.get(row.id) ?? 0}</td>
                    <td>
                      <div className="admin-table__actions">
                        {row.isActive === 1 ? (
                          <form action={deactivateRetailer}>
                            <input type="hidden" name="id" value={row.id} />
                            <button className="admin-button admin-button--small">
                              Deactivate
                            </button>
                          </form>
                        ) : (
                          <form action={verifyRetailer}>
                            <input type="hidden" name="id" value={row.id} />
                            <button className="admin-button admin-button--primary admin-button--small">
                              Verify &amp; activate
                            </button>
                          </form>
                        )}
                        <form action={deleteRetailer}>
                          <input type="hidden" name="id" value={row.id} />
                          <button className="admin-button admin-button--danger admin-button--small">
                            Delete
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {rows.map((row) => (
        <details key={row.id} className="admin-card">
          <summary>
            <strong>Edit {row.platform}</strong> · {row.label}
          </summary>
          <form action={saveRetailer} className="admin-form">
            <input type="hidden" name="id" value={row.id} />
            <div className="admin-form-row">
              <label className="admin-field">
                <span>Platform</span>
                <input name="platform" defaultValue={row.platform} required />
              </label>
              <label className="admin-field">
                <span>Label</span>
                <input name="label" defaultValue={row.label} required />
              </label>
            </div>
            <label className="admin-field">
              <span>Destination URL</span>
              <input name="url" type="url" defaultValue={row.url} required />
            </label>
            <div className="admin-form-row">
              <label className="admin-field">
                <span>Format</span>
                <select name="format" defaultValue={row.format}>
                  {FORMATS.map((format) => (
                    <option key={format} value={format}>
                      {format}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                <span>Region</span>
                <input name="region" defaultValue={row.region ?? ""} />
              </label>
              <label className="admin-field">
                <span>Priority</span>
                <input
                  name="priority"
                  type="number"
                  defaultValue={row.priority}
                />
              </label>
            </div>
            <label className="admin-field">
              <span>Notes</span>
              <textarea name="notes" defaultValue={row.notes ?? ""} rows={2} />
            </label>
            <div className="admin-form-actions">
              <button className="admin-button admin-button--primary">Save link</button>
            </div>
          </form>
        </details>
      ))}

      <section className="admin-card">
        <h2>Add a buy link</h2>
        <p className="admin-hint">
          Only add a destination you have checked. The link is saved inactive and
          must then be verified and activated.
        </p>
        <form action={saveRetailer} className="admin-form">
          <div className="admin-form-row">
            <label className="admin-field">
              <span>Platform</span>
              <input name="platform" required maxLength={80} />
            </label>
            <label className="admin-field">
              <span>Label</span>
              <input name="label" required maxLength={120} />
            </label>
          </div>
          <label className="admin-field">
            <span>Destination URL</span>
            <input name="url" type="url" placeholder="https://" required />
          </label>
          <div className="admin-form-row">
            <label className="admin-field">
              <span>Format</span>
              <select name="format" defaultValue="other">
                {FORMATS.map((format) => (
                  <option key={format} value={format}>
                    {format}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Region</span>
              <input name="region" maxLength={80} />
            </label>
            <label className="admin-field">
              <span>Priority</span>
              <input name="priority" type="number" defaultValue={100} />
            </label>
          </div>
          <label className="admin-field">
            <span>Notes</span>
            <textarea name="notes" rows={2} />
          </label>
          <div className="admin-form-actions">
            <button className="admin-button admin-button--primary">Add buy link</button>
          </div>
        </form>
      </section>
    </>
  );
}
