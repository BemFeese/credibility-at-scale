import { getSiteSettings } from "@/lib/content/repository";

/**
 * Analytics loader.
 *
 * The provider and identifier come from the CMS settings row, so analytics is
 * silent until an administrator deliberately configures it. Identifiers are
 * re-validated here as a defence against a malformed value reaching the page.
 * No analytics script is rendered in the admin area or when the provider is
 * `none`.
 */

const PLAUSIBLE_DOMAIN = /^[a-z0-9.-]+$/i;
const UMAMI_ID = /^[a-z0-9-]+$/i;
const GA4_ID = /^G-[A-Z0-9]+$/i;

export async function Analytics() {
  const settings = await getSiteSettings();
  if (!settings) return null;

  const provider = settings.analyticsProvider;
  const id = settings.analyticsId?.trim();
  if (!id || provider === "none") return null;

  if (provider === "plausible") {
    if (!PLAUSIBLE_DOMAIN.test(id)) return null;
    return (
      <script
        defer
        data-domain={id}
        src="https://plausible.io/js/script.js"
      />
    );
  }

  if (provider === "umami") {
    if (!UMAMI_ID.test(id)) return null;
    const source = settings.analyticsScriptUrl?.trim();
    const src =
      source && /^https:\/\//i.test(source)
        ? source
        : "https://cloud.umami.is/script.js";
    return <script async data-website-id={id} src={src} />;
  }

  if (provider === "ga4") {
    if (!GA4_ID.test(id)) return null;
    return (
      <>
        <script
          async
          src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config',${JSON.stringify(id)});`,
          }}
        />
      </>
    );
  }

  return null;
}
