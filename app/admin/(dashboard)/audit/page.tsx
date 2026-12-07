import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";

import { db } from "@/lib/db/client";
import { auditLog } from "@/lib/db/schema";
import { can, requireAdminPage } from "@/lib/auth/guard";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage() {
  const { user } = await requireAdminPage();
  if (!can(user, "audit")) {
    redirect("/admin?error=Only%20an%20administrator%20can%20read%20the%20audit%20log.");
  }

  const rows = await db
    .select()
    .from(auditLog)
    .orderBy(desc(auditLog.createdAt))
    .limit(300);

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Audit log</p>
        <h1>Recorded activity</h1>
        <p>
          Sign-ins, saves, publications, verifications and account changes. No
          message body, password or session token is recorded here.
        </p>
      </header>

      <section className="admin-card">
        {rows.length === 0 ? (
          <div className="admin-empty">
            <strong>No activity recorded yet.</strong>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Actor</th>
                  <th scope="col">Action</th>
                  <th scope="col">Entity</th>
                  <th scope="col">Detail</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{new Date(row.createdAt).toLocaleString("en-GB")}</td>
                    <td>{row.actorId ?? "system"}</td>
                    <td>{row.action}</td>
                    <td>
                      {row.entityType}
                      {row.entityId ? ` #${row.entityId}` : ""}
                    </td>
                    <td>
                      <span className="admin-pre">{row.detailJson}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
