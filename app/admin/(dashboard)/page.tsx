import Link from "next/link";
import { desc } from "drizzle-orm";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import {
  auditLog,
  authors,
  book,
  chapters,
  enquiries,
  insights,
  retailerLinks,
  siteSettings,
} from "@/lib/db/schema";

export const dynamic = "force-dynamic";

function statusCounts(rows: Array<{ status: string }>) {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    counts[row.status] = (counts[row.status] ?? 0) + 1;
  }
  return counts;
}

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const params = await searchParams;

  const [
    settingsRows,
    bookRows,
    authorRows,
    chapterRows,
    insightRows,
    retailerRows,
    enquiryRows,
    auditRows,
  ] = await Promise.all([
    db.select().from(siteSettings).limit(1),
    db.select().from(book).limit(1),
    db.select().from(authors).limit(1),
    db.select().from(chapters),
    db.select().from(insights),
    db.select().from(retailerLinks),
    db.select().from(enquiries).orderBy(desc(enquiries.createdAt)).limit(5),
    db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(8),
  ]);

  const settings = settingsRows[0];
  const bookRow = bookRows[0];
  const authorRow = authorRows[0];
  const chapterCounts = statusCounts(chapterRows);
  const verifiedActive = retailerRows.filter(
    (row) => row.isActive === 1 && row.verifiedAt,
  ).length;
  const publishedInsights = insightRows.filter(
    (row) => row.status === "published",
  ).length;

  const readiness = [
    {
      label: "Book record exists",
      pass: Boolean(bookRow),
      hint: bookRow ? "The single book record is present." : "Seed or create the book record.",
    },
    {
      label: "Synopsis present",
      pass: Boolean(bookRow?.synopsisFullMd),
      hint: "Full synopsis is required before publication.",
    },
    {
      label: "Book published",
      pass: bookRow?.status === "published",
      hint: "The public Book page reads the published record.",
    },
    {
      label: "Author profile published",
      pass: authorRow?.status === "published",
      hint: "The public Author page reads the published profile.",
    },
    {
      label: "At least one verified active buy link",
      pass: verifiedActive > 0,
      hint: "Optional before launch; no link is safer than an unverified one.",
    },
  ];

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Dashboard</p>
        <h1>Editorial administration</h1>
        <p>
          What needs attention now, and whether the site is safe to publish. All
          numbers below come from the database; nothing is mocked.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      <section className="admin-card" aria-labelledby="readiness-h2">
        <h2 id="readiness-h2">Publish readiness</h2>
        <ul className="admin-stat-list">
          {readiness.map((item) => (
            <li key={item.label}>
              <span>
                <strong>{item.pass ? "Ready" : "Needs attention"}</strong> ·{" "}
                {item.label}
                <br />
                <span className="admin-hint">{item.hint}</span>
              </span>
              <span
                className={`admin-badge admin-badge--${item.pass ? "active" : "draft"}`}
              >
                {item.pass ? "pass" : "open"}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="admin-grid">
        <section className="admin-card" aria-labelledby="content-h2">
          <h2 id="content-h2">Content status</h2>
          <ul className="admin-stat-list">
            <li>
              <span>Book</span>
              <span className={`admin-badge admin-badge--${bookRow?.status ?? "draft"}`}>
                {bookRow?.status ?? "missing"}
              </span>
            </li>
            <li>
              <span>Author</span>
              <span className={`admin-badge admin-badge--${authorRow?.status ?? "draft"}`}>
                {authorRow?.status ?? "missing"}
              </span>
            </li>
            <li>
              <span>Chapters</span>
              <span>{chapterRows.length} total</span>
            </li>
            <li>
              <span>Published chapters</span>
              <span>{chapterCounts.published ?? 0}</span>
            </li>
            <li>
              <span>Insights &amp; media</span>
              <span>{insightRows.length} total</span>
            </li>
            <li>
              <span>Published insights</span>
              <span>{publishedInsights}</span>
            </li>
          </ul>
          <div className="admin-actions">
            <Link className="admin-button admin-button--small" href="/admin/book">
              Edit book
            </Link>
            <Link className="admin-button admin-button--small" href="/admin/insights">
              Add insight
            </Link>
            <Link className="admin-button admin-button--small" href="/admin/retailers">
              Verify a buy link
            </Link>
          </div>
        </section>

        <section className="admin-card" aria-labelledby="links-h2">
          <h2 id="links-h2">Outbound links</h2>
          <ul className="admin-stat-list">
            <li>
              <span>Retailer records</span>
              <span>{retailerRows.length}</span>
            </li>
            <li>
              <span>Verified and active</span>
              <span>{verifiedActive}</span>
            </li>
            <li>
              <span>Publisher configured</span>
              <span>{settings ? "see publisher page" : "no settings row"}</span>
            </li>
          </ul>
          <p className="admin-hint">
            A link appears publicly only when it is both verified and active. An
            unverified link cannot be activated by the database constraint.
          </p>
          <Link className="admin-button admin-button--small" href="/admin/retailers">
            Manage buy links
          </Link>
        </section>
      </div>

      <section className="admin-card" aria-labelledby="enquiries-h2">
        <h2 id="enquiries-h2">Recent enquiries</h2>
        {enquiryRows.length === 0 ? (
          <div className="admin-empty">
            <strong>No enquiries yet.</strong> Messages submitted through the
            public form will appear here.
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
                  <th scope="col">Open</th>
                </tr>
              </thead>
              <tbody>
                {enquiryRows.map((row) => (
                  <tr key={row.id}>
                    <td>{formatDate(row.createdAt)}</td>
                    <td>
                      {row.name}
                      <p>{row.subject}</p>
                    </td>
                    <td>{row.category}</td>
                    <td>
                      <span className={`admin-badge admin-badge--${row.deliveryStatus}`}>
                        {row.deliveryStatus}
                      </span>
                    </td>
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
        <Link className="admin-button admin-button--small" href="/admin/enquiries">
          All enquiries
        </Link>
      </section>

      <section className="admin-card" aria-labelledby="activity-h2">
        <h2 id="activity-h2">Recent activity</h2>
        {auditRows.length === 0 ? (
          <div className="admin-empty">
            <strong>No recorded activity yet.</strong> Sign-ins, saves and
            publications are recorded here.
          </div>
        ) : (
          <ul className="admin-list-plain">
            {auditRows.map((row) => (
              <li key={row.id}>
                <strong>{row.action}</strong> · {row.entityType}
                {row.entityId ? ` #${row.entityId}` : ""} —{" "}
                {formatDate(row.createdAt)}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
