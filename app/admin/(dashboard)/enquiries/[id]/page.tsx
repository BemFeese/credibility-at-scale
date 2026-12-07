import Link from "next/link";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import { enquiries } from "@/lib/db/schema";
import { deleteEnquiry, updateEnquiry } from "@/app/admin/actions/content";

export const dynamic = "force-dynamic";

export default async function AdminEnquiryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { id } = await params;
  const flashParams = await searchParams;
  const numeric = Number.parseInt(id, 10);
  if (!Number.isInteger(numeric)) notFound();

  const rows = await db
    .select()
    .from(enquiries)
    .where(eq(enquiries.id, numeric))
    .limit(1);
  const row = rows[0];
  if (!row) notFound();

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">
          <Link href="/admin/enquiries">Enquiries</Link> / {row.category}
        </p>
        <h1>{row.subject}</h1>
        <p>
          From {row.name}
          {row.organisation ? `, ${row.organisation}` : ""} · {row.email}
        </p>
      </header>

      <AdminFlash ok={flashParams.ok} error={flashParams.error} />

      <section className="admin-card">
        <h2>Message</h2>
        <p className="admin-hint">
          Received{" "}
          {new Date(row.createdAt).toLocaleString("en-GB", {
            day: "2-digit",
            month: "long",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}{" "}
          · consent recorded · delivery {row.deliveryStatus}
        </p>
        <div className="admin-pre">{row.message}</div>
      </section>

      <section className="admin-card">
        <h2>Triage</h2>
        <form action={updateEnquiry} className="admin-form">
          <input type="hidden" name="id" value={row.id} />
          <label className="admin-check">
            <input
              type="checkbox"
              name="handled"
              defaultChecked={Boolean(row.handledAt)}
            />
            <span>Marked as handled</span>
          </label>
          <label className="admin-field">
            <span>Internal notes</span>
            <textarea name="notes" defaultValue={row.notes ?? ""} rows={4} />
          </label>
          <div className="admin-form-actions">
            <button className="admin-button admin-button--primary">Save triage</button>
          </div>
        </form>
      </section>

      <section className="admin-card">
        <h2>Delete</h2>
        <p className="admin-hint">
          Deleting an enquiry is permanent. Only an administrator can do this.
        </p>
        <form action={deleteEnquiry}>
          <input type="hidden" name="id" value={row.id} />
          <button className="admin-button admin-button--danger">
            Delete enquiry
          </button>
        </form>
      </section>
    </>
  );
}
