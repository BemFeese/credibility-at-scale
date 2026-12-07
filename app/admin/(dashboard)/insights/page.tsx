import { asc, desc } from "drizzle-orm";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import { excerpts, insights } from "@/lib/db/schema";
import {
  deleteExcerpt,
  deleteInsight,
  publishInsight,
  saveExcerpt,
  saveInsight,
  unpublishInsight,
} from "@/app/admin/actions/content";
import { STATUS_OPTIONS } from "@/lib/admin/forms";

export const dynamic = "force-dynamic";

const CATEGORIES = [
  "announcement",
  "article",
  "interview",
  "review",
  "endorsement",
  "event",
  "press",
] as const;

function dateValue(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
}

export default async function AdminInsightsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const [insightRows, excerptRows] = await Promise.all([
    db.select().from(insights).orderBy(desc(insights.updatedAt)),
    db.select().from(excerpts).orderBy(asc(excerpts.sortOrder), asc(excerpts.id)),
  ]);

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">Insights &amp; media</p>
        <h1>Insights, media and excerpts</h1>
        <p>
          A published insight appears on Insights &amp; Media, the homepage and
          its own page. A draft never does. Publishing is restricted to
          administrators.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      <section className="admin-card">
        <h2>Published and draft insights ({insightRows.length})</h2>
        {insightRows.length === 0 ? (
          <div className="admin-empty">
            <strong>No insights yet.</strong> Nothing is shown publicly until one
            is published.
          </div>
        ) : (
          insightRows.map((item) => (
            <details key={item.id} className="admin-card">
              <summary>
                <strong>{item.title}</strong> · {item.category} ·{" "}
                <span className={`admin-badge admin-badge--${item.status}`}>
                  {item.status}
                </span>
              </summary>
              <form action={saveInsight} className="admin-form">
                <input type="hidden" name="id" value={item.id} />
                <div className="admin-form-row">
                  <label className="admin-field">
                    <span>Title</span>
                    <input name="title" defaultValue={item.title} required />
                  </label>
                  <label className="admin-field">
                    <span>Slug</span>
                    <input name="slug" defaultValue={item.slug} required />
                  </label>
                </div>
                <div className="admin-form-row">
                  <label className="admin-field">
                    <span>Category</span>
                    <select name="category" defaultValue={item.category}>
                      {CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="admin-field">
                    <span>Publication date</span>
                    <input
                      name="publishedAt"
                      type="date"
                      defaultValue={dateValue(item.publishedAt)}
                    />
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
                <label className="admin-field">
                  <span>Summary</span>
                  <textarea name="summary" defaultValue={item.summary ?? ""} rows={2} />
                </label>
                <label className="admin-field">
                  <span>Body (paragraphs separated by a blank line)</span>
                  <textarea name="bodyMd" defaultValue={item.bodyMd ?? ""} rows={8} />
                </label>
                <label className="admin-field">
                  <span>External URL (optional, https only)</span>
                  <input
                    name="externalUrl"
                    defaultValue={item.externalUrl ?? ""}
                    placeholder="https://"
                  />
                </label>
                <div className="admin-form-row">
                  <label className="admin-field">
                    <span>SEO title</span>
                    <input name="seoTitle" defaultValue={item.seoTitle ?? ""} />
                  </label>
                  <label className="admin-field">
                    <span>SEO description</span>
                    <textarea
                      name="seoDescription"
                      defaultValue={item.seoDescription ?? ""}
                      rows={2}
                    />
                  </label>
                </div>
                <div className="admin-form-actions">
                  <button className="admin-button admin-button--primary">
                    Save insight
                  </button>
                </div>
              </form>
              <div className="admin-actions">
                {item.status === "published" ? (
                  <form action={unpublishInsight}>
                    <input type="hidden" name="id" value={item.id} />
                    <button className="admin-button admin-button--small">
                      Unpublish
                    </button>
                  </form>
                ) : (
                  <form action={publishInsight}>
                    <input type="hidden" name="id" value={item.id} />
                    <button className="admin-button admin-button--primary admin-button--small">
                      Publish
                    </button>
                  </form>
                )}
                <form action={deleteInsight}>
                  <input type="hidden" name="id" value={item.id} />
                  <button className="admin-button admin-button--danger admin-button--small">
                    Delete
                  </button>
                </form>
              </div>
            </details>
          ))
        )}
      </section>

      <section className="admin-card">
        <h2>Add an insight</h2>
        <form action={saveInsight} className="admin-form">
          <div className="admin-form-row">
            <label className="admin-field">
              <span>Title</span>
              <input name="title" required maxLength={200} />
            </label>
            <label className="admin-field">
              <span>Slug (optional)</span>
              <input name="slug" placeholder="generated from the title" />
            </label>
          </div>
          <div className="admin-form-row">
            <label className="admin-field">
              <span>Category</span>
              <select name="category" defaultValue="announcement">
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>
            <label className="admin-field">
              <span>Publication date</span>
              <input name="publishedAt" type="date" />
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
          <label className="admin-field">
            <span>Summary</span>
            <textarea name="summary" rows={2} />
          </label>
          <label className="admin-field">
            <span>Body</span>
            <textarea name="bodyMd" rows={6} />
          </label>
          <label className="admin-field">
            <span>External URL (optional, https only)</span>
            <input name="externalUrl" placeholder="https://" />
          </label>
          <div className="admin-form-actions">
            <button className="admin-button admin-button--primary">Add insight</button>
          </div>
        </form>
      </section>

      <section className="admin-card" id="excerpts">
        <h2>Selected reading excerpts</h2>
        <p>
          The four promotional adaptations shown on Insights &amp; Media. They are
          labelled as not manuscript-verified.
        </p>
        {excerptRows.map((excerpt) => (
          <details key={excerpt.id} className="admin-card">
            <summary>
              <strong>{excerpt.title}</strong> · {excerpt.status}
            </summary>
            <form action={saveExcerpt} className="admin-form">
              <input type="hidden" name="id" value={excerpt.id} />
              <label className="admin-field">
                <span>Title</span>
                <input name="title" defaultValue={excerpt.title} required />
              </label>
              <label className="admin-field">
                <span>Body</span>
                <textarea name="bodyMd" defaultValue={excerpt.bodyMd} rows={6} />
              </label>
              <div className="admin-form-row">
                <label className="admin-field">
                  <span>Sort order</span>
                  <input name="sortOrder" type="number" defaultValue={excerpt.sortOrder} />
                </label>
                <label className="admin-field">
                  <span>Status</span>
                  <select name="status" defaultValue={excerpt.status}>
                    {STATUS_OPTIONS.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="admin-field">
                <span>Source note</span>
                <input name="sourceNote" defaultValue={excerpt.sourceNote ?? ""} />
              </label>
              <label className="admin-field">
                <span>Permission note</span>
                <input
                  name="permissionNote"
                  defaultValue={excerpt.permissionNote ?? ""}
                />
              </label>
              <div className="admin-form-actions">
                <button className="admin-button admin-button--primary">
                  Save excerpt
                </button>
              </div>
            </form>
            <form action={deleteExcerpt}>
              <input type="hidden" name="id" value={excerpt.id} />
              <button className="admin-button admin-button--danger admin-button--small">
                Delete
              </button>
            </form>
          </details>
        ))}

        <details className="admin-card">
          <summary>
            <strong>Add an excerpt</strong>
          </summary>
          <form action={saveExcerpt} className="admin-form">
            <label className="admin-field">
              <span>Title</span>
              <input name="title" required />
            </label>
            <label className="admin-field">
              <span>Body</span>
              <textarea name="bodyMd" rows={5} required />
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
              <button className="admin-button admin-button--primary">Add excerpt</button>
            </div>
          </form>
        </details>
      </section>
    </>
  );
}
