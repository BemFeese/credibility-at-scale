import Link from "next/link";
import { desc } from "drizzle-orm";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import { enquiries } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const params = await searchParams;
  const rows = await db
    .select()
    .from(enquiries)
    .orderBy(desc(enquiries.createdAt))
    .limit(200);

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Enquiries</p>
        <h1>Enquiries</h1>
        <p>
          Messages submitted through the public form. They are stored on this
          site and, when email is configured, also sent to the enquiry inbox.
          Mark one handled when you have dealt with it.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      <section className="admin-card">
        <h2>All enquiries ({rows.length})</h2>
        {rows.length === 0 ? (
          <div className="admin-empty">
            <strong>No enquiries yet.</strong> Submissions appear here immediately.
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Received</th>
                  <th scope="col">From</th>
                  <th scope="col">Category</th>
                  <th scope="col">Delivery</th>
                  <th scope="col">Handled</th>
                  <th scope="col">Open</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      {new Date(row.createdAt).toLocaleString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td>
                      <strong>{row.name}</strong>
                      <p>{row.email}</p>
                    </td>
                    <td>{row.category}</td>
                    <td>
                      <span className={`admin-badge admin-badge--${row.deliveryStatus}`}>
                        {row.deliveryStatus}
                      </span>
                    </td>
                    <td>{row.handledAt ? "Yes" : "No"}</td>
                    <td>
                      <Link
                        className="admin-button admin-button--small"
                        href={`/admin/enquiries/${row.id}`}
                      >
                        View
                      </Link>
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
