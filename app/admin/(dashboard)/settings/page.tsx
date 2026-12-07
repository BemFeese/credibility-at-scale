import { redirect } from "next/navigation";

import { AdminFlash } from "@/components/admin/Flash";
import { db } from "@/lib/db/client";
import { siteSettings } from "@/lib/db/schema";
import { saveSettings } from "@/app/admin/actions/content";
import { can, requireAdminPage } from "@/lib/auth/guard";
import { mailConfigured } from "@/lib/email/mailer";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const { user } = await requireAdminPage();
  if (!can(user, "settings")) {
    redirect("/admin?error=Only%20an%20administrator%20can%20change%20settings.");
  }

  const params = await searchParams;
  const rows = await db.select().from(siteSettings).limit(1);
  const row = rows[0];
  const mailReady = mailConfigured();

  return (
    <>
      <header className="admin-page-head">
        <p className="admin-eyebrow">SEO &amp; settings</p>
        <h1>Site settings</h1>
        <p>
          Contact addresses, analytics and default metadata. Analytics stays off
          until a provider and identifier are set. The newsletter form appears
          only when it is enabled and SMTP is configured.
        </p>
      </header>

      <AdminFlash ok={params.ok} error={params.error} />

      <div className={`admin-alert ${mailReady ? "admin-alert--info" : "admin-alert--info"}`}>
        {mailReady
          ? "SMTP is configured in the environment. Enquiries are emailed and newsletter confirmation can be sent."
          : "SMTP is not configured. Enquiries are stored in the admin area but no email is sent, and the public newsletter form stays hidden."}
      </div>

      {row ? (
        <section className="admin-card">
          <form action={saveSettings} className="admin-form">
            <label className="admin-field">
              <span>Central message</span>
              <textarea
                name="centralMessage"
                defaultValue={row.centralMessage}
                rows={3}
              />
            </label>
            <div className="admin-form-row">
              <label className="admin-field">
                <span>Hero question</span>
                <input name="heroQuestion" defaultValue={row.heroQuestion ?? ""} />
              </label>
              <label className="admin-field">
                <span>Hero description</span>
                <input
                  name="heroDescription"
                  defaultValue={row.heroDescription ?? ""}
                />
              </label>
            </div>

            <div className="admin-form-row">
              <label className="admin-field">
                <span>Contact email</span>
                <input
                  name="contactEmail"
                  type="email"
                  defaultValue={row.contactEmail ?? ""}
                />
              </label>
              <label className="admin-field">
                <span>Press email</span>
                <input
                  name="pressEmail"
                  type="email"
                  defaultValue={row.pressEmail ?? ""}
                />
              </label>
              <label className="admin-field">
                <span>Institutional email</span>
                <input
                  name="institutionalEmail"
                  type="email"
                  defaultValue={row.institutionalEmail ?? ""}
                />
              </label>
            </div>

            <label className="admin-check">
              <input
                type="checkbox"
                name="newsletterEnabled"
                defaultChecked={row.newsletterEnabled === 1}
              />
              <span>
                Enable newsletter sign-up (double opt-in; requires SMTP and
                approved privacy text)
              </span>
            </label>

            <div className="admin-form-row">
              <label className="admin-field">
                <span>Analytics provider</span>
                <select name="analyticsProvider" defaultValue={row.analyticsProvider}>
                  <option value="none">None</option>
                  <option value="plausible">Plausible</option>
                  <option value="umami">Umami</option>
                  <option value="ga4">Google Analytics 4</option>
                </select>
              </label>
              <label className="admin-field">
                <span>Analytics identifier</span>
                <input name="analyticsId" defaultValue={row.analyticsId ?? ""} />
              </label>
            </div>
            <label className="admin-field">
              <span>Umami script URL (optional)</span>
              <input
                name="analyticsScriptUrl"
                type="url"
                placeholder="https://cloud.umami.is/script.js"
                defaultValue={row.analyticsScriptUrl ?? ""}
              />
            </label>
            <p className="admin-hint">
              Plausible uses the domain (for example, credibilityatscale.com).
              GA4 uses a measurement ID beginning G-. Umami uses the website ID
              and, if self-hosted, the full script URL. Leave the provider as
              None to render no analytics at all.
            </p>

            <label className="admin-field">
              <span>Search Console verification token</span>
              <input
                name="searchConsoleToken"
                defaultValue={row.searchConsoleToken ?? ""}
              />
            </label>

            <div className="admin-form-row">
              <label className="admin-field">
                <span>Default SEO title</span>
                <input
                  name="defaultSeoTitle"
                  defaultValue={row.defaultSeoTitle ?? ""}
                  maxLength={70}
                />
              </label>
              <label className="admin-field">
                <span>Default SEO description</span>
                <textarea
                  name="defaultSeoDescription"
                  defaultValue={row.defaultSeoDescription ?? ""}
                  rows={2}
                  maxLength={180}
                />
              </label>
            </div>

            <div className="admin-form-actions">
              <button className="admin-button admin-button--primary">Save settings</button>
            </div>
          </form>
        </section>
      ) : (
        <div className="admin-empty">
          <strong>No settings row.</strong> Run the seed command first.
        </div>
      )}
    </>
  );
}
