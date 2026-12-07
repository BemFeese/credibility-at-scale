import type { MetadataRoute } from "next";

import { env } from "@/lib/config/env";
import { getPublishedInsights } from "@/lib/content/repository";

/**
 * Public sitemap.
 *
 * Only indexable pages are listed. `/privacy` is `noindex` until the approved
 * notice exists, and the newsletter status/redirect routes are never indexed.
 * Published insights are read at request time; `force-dynamic` keeps the
 * database out of `next build`.
 */
export const dynamic = "force-dynamic";

const staticRoutes = [
  { path: "/", changeFrequency: "monthly", priority: 1 },
  { path: "/book", changeFrequency: "monthly", priority: 0.9 },
  { path: "/author", changeFrequency: "yearly", priority: 0.7 },
  { path: "/insights", changeFrequency: "weekly", priority: 0.8 },
  { path: "/buy-contact", changeFrequency: "monthly", priority: 0.8 },
] as const;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const insights = await getPublishedInsights();

  return [
    ...staticRoutes.map((route) => ({
      url: `${env.siteUrl}${route.path}`,
      lastModified: now,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    })),
    ...insights.map((insight) => ({
      url: `${env.siteUrl}/insights/${insight.slug}`,
      lastModified: insight.publishedAt ? new Date(insight.publishedAt) : now,
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
