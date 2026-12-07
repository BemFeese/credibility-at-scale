import { redirect } from "next/navigation";
import { asc } from "drizzle-orm";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import { adminUsers } from "@/lib/db/schema";
import { saveUser, toggleUser } from "@/app/admin/actions/content";
import { can, requireAdminPage } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { user } = await requireAdminPage();
  if (!can(user, "users")) {
    redirect("/admin?error=Only%20an%20administrator%20can%20manage%20accounts.");
  }

  const params = await searchParams;
  const rows = await db.select().from(adminUsers).orderBy(asc(adminUsers.email));

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Accounts</p>
        <h1>Administrators and editors</h1>
        <p>
          Editors may draft, upload media and triage enquiries. Only
          administrators may publish, verify links, change settings, manage
          accounts or export subscribers.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      <section className="admin-card">
        <h2>Accounts ({rows.length})</h2>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">Email</th>
                <th scope="col">Role</th>
                <th scope="col">State</th>
                <th scope="col">Last sign-in</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.email}</td>
                  <td>{row.role}</td>
                  <td>
                    <span
                      className={`admin-badge admin-badge--${row.isActive === 1 ? "active" : "inactive"}`}
                    >
                      {row.isActive === 1 ? "active" : "inactive"}
                    </span>
                  </td>
                  <td>
                    {row.lastLoginAt
                      ? new Date(row.lastLoginAt).toLocaleString("en-GB")
                      : "Never"}
                  </td>
                  <td>
                    {row.id === user.id ? (
                      <span className="admin-hint">This is you</span>
                    ) : (
                      <form action={toggleUser}>
                        <input type="hidden" name="id" value={row.id} />
                        <button className="admin-button admin-button--small">
                          {row.isActive === 1 ? "Deactivate" : "Activate"}
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {rows.map((row) => (
        <details key={row.id} className="admin-card">
          <summary>
            <strong>Edit {row.email}</strong>
          </summary>
          <form action={saveUser} className="admin-form">
            <input type="hidden" name="id" value={row.id} />
            <div className="admin-form-row">
              <label className="admin-field">
                <span>Email</span>
                <input name="email" type="email" defaultValue={row.email} required />
              </label>
              <label className="admin-field">
                <span>Role</span>
                <select name="role" defaultValue={row.role}>
                  <option value="editor">Editor</option>
                  <option value="admin">Administrator</option>
                </select>
              </label>
            </div>
            <label className="admin-field">
              <span>New password (leave blank to keep the current one)</span>
              <input name="password" type="password" autoComplete="new-password" />
              <small>At least 12 characters, with three character classes.</small>
            </label>
            <label className="admin-check">
              <input
                type="checkbox"
                name="isActive"
                defaultChecked={row.isActive === 1}
              />
              <span>Account active</span>
            </label>
            <div className="admin-form-actions">
              <button className="admin-button admin-button--primary">Save account</button>
            </div>
          </form>
        </details>
      ))}

      <section className="admin-card">
        <h2>Add an account</h2>
        <form action={saveUser} className="admin-form">
          <div className="admin-form-row">
            <label className="admin-field">
              <span>Email</span>
              <input name="email" type="email" required />
            </label>
            <label className="admin-field">
              <span>Role</span>
              <select name="role" defaultValue="editor">
                <option value="editor">Editor</option>
                <option value="admin">Administrator</option>
              </select>
            </label>
          </div>
          <label className="admin-field">
            <span>Password</span>
            <input name="password" type="password" autoComplete="new-password" required />
            <small>At least 12 characters, with three character classes.</small>
          </label>
          <label className="admin-check">
            <input type="checkbox" name="isActive" defaultChecked />
            <span>Account active</span>
          </label>
          <div className="admin-form-actions">
            <button className="admin-button admin-button--primary">Create account</button>
          </div>
        </form>
      </section>
    </>
  );
}
