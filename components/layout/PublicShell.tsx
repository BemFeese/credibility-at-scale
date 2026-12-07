import { Analytics } from "@/components/analytics/Analytics";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteFooterLive } from "@/components/layout/SiteFooterLive";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SkipLink } from "@/components/layout/SkipLink";

/**
 * Shared public shell.
 *
 * The public route group passes `live`, which reads confirmed social profiles,
 * the contact address and the analytics setting from the database. The root
 * not-found page uses the static footer, so `next build` never opens the
 * database to prerender a page.
 */
export function PublicShell({
  children,
  live = false,
  preview = false,
}: {
  children: React.ReactNode;
  live?: boolean;
  preview?: boolean;
}) {
  return (
    <>
      {preview ? (
        <div className="preview-banner" role="status">
          Read-only preview. The enquiry form and administration are disabled.
        </div>
      ) : null}
      <SkipLink />
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        {children}
      </main>
      {live ? <SiteFooterLive /> : <SiteFooter />}
      {live ? <Analytics /> : null}
    </>
  );
}
