import Link from "next/link";
import { desc } from "drizzle-orm";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import { siteSettings, subscribers } from "@/lib/db/schema";
import { deleteSubscriber } from "@/app/admin/actions/content";
import { mailConfigured } from "@/lib/email/mailer";

export const dynamic = "force-dynamic";

export default async function AdminSubscribersPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const params = await searchParams;
  const [rows, settingsRows] = await Promise.all([
    db.select().from(subscribers).orderBy(desc(subscribers.createdAt)).limit(500),
    db.select().from(siteSettings).limit(1),
  ]);
  const newsletterEnabled = settingsRows[0]?.newsletterEnabled === 1;
  const mailReady = mailConfigured();

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Subscribers</p>
        <h1>Newsletter subscribers</h1>
        <p>
          Only confirmed, opted-in addresses may be exported. Sign-up uses double
          opt-in: an address becomes active only after the recipient follows the
          confirmation link.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      {!newsletterEnabled ? (
        <div className="admin-alert admin-alert--info">
          Newsletter sign-up is currently disabled. No address is collected from
          the public site.
        </div>
      ) : !mailReady ? (
        <div className="admin-alert admin-alert--info">
          Newsletter sign-up is enabled, but SMTP is not configured. The public
          form stays hidden and no confirmation email can be sent.
        </div>
      ) : null}

      <section className="admin-card">
        <h2>Subscribers ({rows.length})</h2>
        <div className="admin-actions">
          <Link className="admin-button" href="/admin/subscribers/export">
            Export confirmed subscribers (CSV)
          </Link>
        </div>
        {rows.length === 0 ? (
          <div className="admin-empty">
            <strong>No subscribers yet.</strong> Nothing is shown publicly.
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Email</th>
                  <th scope="col">Consent</th>
                  <th scope="col">Confirmed</th>
                  <th scope="col">Unsubscribed</th>
                  <th scope="col">Remove</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.email}</td>
                    <td>
                      {new Date(row.consentAt).toLocaleDateString("en-GB")}
                    </td>
                    <td>{row.confirmedAt ? "Yes" : "No"}</td>
                    <td>{row.unsubscribedAt ? "Yes" : "No"}</td>
                    <td>
                      <form action={deleteSubscriber}>
                        <input type="hidden" name="id" value={row.id} />
                        <button className="admin-button admin-button--danger admin-button--small">
                          Delete
                        </button>
                      </form>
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
