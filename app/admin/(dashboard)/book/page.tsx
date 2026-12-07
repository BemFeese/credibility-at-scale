import Link from "next/link";
import { asc, eq } from "drizzle-orm";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import {
  book,
  contributions,
  frameworks,
  publishers,
} from "@/lib/db/schema";
import {
  deleteContribution,
  saveBook,
  saveContribution,
  saveFramework,
} from "@/app/admin/actions/content";
import { STATUS_OPTIONS } from "@/lib/admin/forms";

export const dynamic = "force-dynamic";

export default async function AdminBookPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; editContribution?: string }>;
}) {
  const params = await searchParams;
  const [bookRows, publisherRows, contributionRows, frameworkRows] =
    await Promise.all([
      db.select().from(book).where(eq(book.id, 1)).limit(1),
      db.select().from(publishers).orderBy(asc(publishers.name)),
      db.select().from(contributions).orderBy(asc(contributions.sortOrder)),
      db.select().from(frameworks).orderBy(asc(frameworks.sortOrder)),
    ]);
  const row = bookRows[0];

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Book &amp; synopsis</p>
        <h1>The book record</h1>
        <p>
          This single record feeds the Book page. A field left blank is not
          invented or shown as fact. Publishing requires an administrator.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      <section className="admin-card">
        <h2>Book details</h2>
        {row ? (
          <form action={saveBook} className="admin-form">
            <div className="admin-form-row">
              <label className="admin-field">
                <span>Title</span>
                <input name="title" defaultValue={row.title} required maxLength={200} />
              </label>
              <label className="admin-field">
                <span>Subtitle</span>
                <input
                  name="subtitle"
                  defaultValue={row.subtitle}
                  required
                  maxLength={240}
                />
              </label>
            </div>

            <label className="admin-field">
              <span>Short description</span>
              <textarea
                name="shortDescription"
                defaultValue={row.shortDescription ?? ""}
                rows={3}
              />
            </label>

            <label className="admin-field">
              <span>Full synopsis (paragraphs separated by a blank line)</span>
              <textarea
                name="synopsisFullMd"
                defaultValue={row.synopsisFullMd ?? ""}
                rows={10}
              />
            </label>

            <label className="admin-field">
              <span>Central argument</span>
              <textarea
                name="centralArgumentMd"
                defaultValue={row.centralArgumentMd ?? ""}
                rows={5}
              />
            </label>

            <label className="admin-field">
              <span>Readership</span>
              <textarea
                name="readershipMd"
                defaultValue={row.readershipMd ?? ""}
                rows={4}
              />
            </label>

            <label className="admin-field">
              <span>System dynamics</span>
              <textarea
                name="systemDynamicsMd"
                defaultValue={row.systemDynamicsMd ?? ""}
                rows={4}
              />
            </label>

            <div className="admin-form-row">
              <label className="admin-field">
                <span>ISBN (only if confirmed)</span>
                <input name="isbn" defaultValue={row.isbn ?? ""} maxLength={32} />
              </label>
              <label className="admin-field">
                <span>Publication date (only if confirmed)</span>
                <input
                  name="publicationDate"
                  defaultValue={row.publicationDate ?? ""}
                  placeholder="YYYY-MM-DD"
                  maxLength={32}
                />
              </label>
              <label className="admin-field">
                <span>Publisher</span>
                <select
                  name="publisherId"
                  defaultValue={row.publisherId ? String(row.publisherId) : ""}
                >
                  <option value="">No confirmed publisher</option>
                  {publisherRows.map((publisher) => (
                    <option key={publisher.id} value={publisher.id}>
                      {publisher.name}
                      {publisher.isActive === 1 ? " (active)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <label className="admin-field">
                <span>Status</span>
                <select name="status" defaultValue={row.status}>
                  {STATUS_OPTIONS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="admin-form-row">
              <label className="admin-field">
                <span>SEO title</span>
                <input name="seoTitle" defaultValue={row.seoTitle ?? ""} maxLength={70} />
              </label>
              <label className="admin-field">
                <span>SEO description</span>
                <textarea
                  name="seoDescription"
                  defaultValue={row.seoDescription ?? ""}
                  rows={2}
                  maxLength={180}
                />
              </label>
            </div>

            <div className="admin-form-actions">
              <button className="admin-button admin-button--primary">Save book</button>
              <Link className="admin-button" href="/book" target="_blank">
                View public page
              </Link>
            </div>
          </form>
        ) : (
          <div className="admin-empty">
            <strong>No book record yet.</strong> Run the seed command to create the
            singleton, then edit it here.
          </div>
        )}
      </section>

      <section className="admin-card">
        <h2>Contributions</h2>
        <p>
          The four contributions are shown on the Book page. Each is stored and
          published independently.
        </p>
        {contributionRows.length === 0 ? (
          <div className="admin-empty">No contributions recorded.</div>
        ) : (
          contributionRows.map((item) => (
            <details
              key={item.id}
              className="admin-card"
              open={params.editContribution === String(item.id)}
            >
              <summary>
                <strong>{item.title}</strong> · {item.status}
              </summary>
              <form action={saveContribution} className="admin-form">
                <input type="hidden" name="id" value={item.id} />
                <label className="admin-field">
                  <span>Title</span>
                  <input name="title" defaultValue={item.title} required />
                </label>
                <label className="admin-field">
                  <span>Body</span>
                  <textarea name="bodyMd" defaultValue={item.bodyMd ?? ""} rows={3} />
                </label>
                <div className="admin-form-row">
                  <label className="admin-field">
                    <span>Sort order</span>
                    <input name="sortOrder" type="number" defaultValue={item.sortOrder} />
                  </label>
                  <label className="admin-field">
                    <span>Status</span>
                    <select name="status" defaultValue={item.status}>
                      {STATUS_OPTIONS.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="admin-form-actions">
                  <button className="admin-button admin-button--primary">
                    Save contribution
                  </button>
                </div>
              </form>
              <form action={deleteContribution}>
                <input type="hidden" name="id" value={item.id} />
                <button className="admin-button admin-button--danger admin-button--small">
                  Delete
                </button>
              </form>
            </details>
          ))
        )}

        <details className="admin-card">
          <summary>
            <strong>Add a contribution</strong>
          </summary>
          <form action={saveContribution} className="admin-form">
            <label className="admin-field">
              <span>Title</span>
              <input name="title" required maxLength={160} />
            </label>
            <label className="admin-field">
              <span>Body</span>
              <textarea name="bodyMd" rows={3} />
            </label>
            <div className="admin-form-row">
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
            <div className="admin-form-actions">
              <button className="admin-button admin-button--primary">
                Add contribution
              </button>
            </div>
          </form>
        </details>
      </section>

      <section className="admin-card">
        <h2>Frameworks</h2>
        <p>PCRG and FundMatch text and disclosures shown in Insights &amp; Media.</p>
        {frameworkRows.length === 0 ? (
          <div className="admin-empty">No framework records. Run the seed command.</div>
        ) : (
          frameworkRows.map((framework) => (
            <details key={framework.id} className="admin-card">
              <summary>
                <strong>{framework.name}</strong> · {framework.status}
              </summary>
              <form action={saveFramework} className="admin-form">
                <input type="hidden" name="key" value={framework.key} />
                <div className="admin-form-row">
                  <label className="admin-field">
                    <span>Name</span>
                    <input name="name" defaultValue={framework.name} required />
                  </label>
                  <label className="admin-field">
                    <span>Tagline</span>
                    <input name="tagline" defaultValue={framework.tagline ?? ""} />
                  </label>
                </div>
                <label className="admin-field">
                  <span>Body</span>
                  <textarea name="bodyMd" defaultValue={framework.bodyMd ?? ""} rows={5} />
                </label>
                <label className="admin-field">
                  <span>Disclosure / caveat</span>
                  <textarea
                    name="caveatMd"
                    defaultValue={framework.caveatMd ?? ""}
                    rows={3}
                  />
                </label>
                <div className="admin-form-row">
                  <label className="admin-field">
                    <span>Sort order</span>
                    <input
                      name="sortOrder"
                      type="number"
                      defaultValue={framework.sortOrder}
                    />
                  </label>
                  <label className="admin-field">
                    <span>Status</span>
                    <select name="status" defaultValue={framework.status}>
                      {STATUS_OPTIONS.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="admin-form-actions">
                  <button className="admin-button admin-button--primary">
                    Save framework
                  </button>
                </div>
              </form>
            </details>
          ))
        )}
      </section>
    </>
  );
}
