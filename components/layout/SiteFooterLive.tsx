import { SiteFooter } from "@/components/layout/SiteFooter";
import { getActiveSocialLinks, getSiteSettings } from "@/lib/content/repository";

/**
 * Footer for the public route group. It reads confirmed social profiles and the
 * current contact address. The root not-found page uses the static footer so a
 * production build never needs a database connection.
 */
export async function SiteFooterLive() {
  const [social, settings] = await Promise.all([
    getActiveSocialLinks(),
    getSiteSettings(),
  ]);
  return (
    <SiteFooter
      social={social}
      contactEmail={settings?.contactEmail ?? undefined}
    />
  );
}
