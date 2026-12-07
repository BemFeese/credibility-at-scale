import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Container } from "@/components/ui/Container";
import { PageHeader } from "@/components/ui/PageHeader";
import { Section } from "@/components/ui/Section";
import { ShareLinks } from "@/components/public/ShareLinks";
import { JsonLd } from "@/components/seo/JsonLd";
import { site } from "@/lib/config/site";
import { getPublishedInsightBySlugSync } from "@/lib/content/repository";
import {
  articleJsonLd,
  breadcrumbJsonLd,
  pageMetadata,
} from "@/lib/seo";

/**
 * Individual insight route.
 *
 * Published-only and rendered per request, so a draft slug can never be served
 * from a static fallback. An unknown or unpublished slug returns 404.
 */

export const dynamic = "force-dynamic";
export const dynamicParams = true;

function paragraphs(value: string | null): string[] {
  if (!value) return [];
  return value
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const insight = getPublishedInsightBySlugSync(slug);
  if (!insight) {
    return {
      title: "Insight not found",
      robots: { index: false, follow: false },
    };
  }
  return pageMetadata({
    title: insight.seoTitle ?? insight.title,
    description:
      insight.seoDescription ??
      insight.summary ??
      `An insight from ${site.name}: ${site.subtitle}.`,
    path: `/insights/${insight.slug}`,
    type: "article",
    absoluteTitle: Boolean(insight.seoTitle),
  });
}

export default async function InsightPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const insight = getPublishedInsightBySlugSync(slug);
  if (!insight) notFound();

  return (
    <>
      <JsonLd
        data={[
          articleJsonLd({
            headline: insight.seoTitle ?? insight.title,
            description: insight.seoDescription ?? insight.summary,
            datePublished: insight.publishedAt,
            dateModified: insight.publishedAt,
            path: `/insights/${insight.slug}`,
          }),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Insights & Media", path: "/insights" },
            { name: insight.title, path: `/insights/${insight.slug}` },
          ]),
        ]}
      />
      <PageHeader
        eyebrow={insight.category.replace(/-/g, " ")}
        title={insight.title}
        lead={insight.summary ?? undefined}
      />

      <Container>
        <ShareLinks
          path={`/insights/${insight.slug}`}
          title={insight.title}
        />
      </Container>

      <Section labelledBy="insight-body-h2">
        <Container>
          <p className="eyebrow">
            <Link href="/insights">Insights &amp; Media</Link>
          </p>
          <h2 id="insight-body-h2" className="visually-hidden">
            {insight.title}
          </h2>

          {insight.publishedAt ? (
            <p className="caption">
              Published{" "}
              <time dateTime={insight.publishedAt}>
                {new Date(insight.publishedAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </time>
            </p>
          ) : null}

          {insight.bodyMd ? (
            <div className="prose">
              {paragraphs(insight.bodyMd).map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          ) : null}

          {insight.externalUrl ? (
            <p className="measure mt-6">
              <a
                className="link-arrow"
                href={insight.externalUrl}
                rel="noopener noreferrer"
              >
                Read the full item at its original source
              </a>
            </p>
          ) : null}
        </Container>
      </Section>
    </>
  );
}
