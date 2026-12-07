import type { MetadataRoute } from "next";

import { env, isIndexable } from "@/lib/config/env";

export const revalidate = 3600;

/**
 * Pre-launch the whole site is disallowed and every page also carries a
 * noindex meta tag and X-Robots-Tag header. Launch approval flips
 * SITE_INDEXABLE=true; admin and API routes stay disallowed.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isIndexable) {
    return {
      rules: [{ userAgent: "*", disallow: "/" }],
      sitemap: `${env.siteUrl}/sitemap.xml`,
      host: env.siteUrl,
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/api/",
          "/go/",
          "/downloads/",
          "/newsletter/",
        ],
      },
    ],
    sitemap: `${env.siteUrl}/sitemap.xml`,
    host: env.siteUrl,
  };
}
