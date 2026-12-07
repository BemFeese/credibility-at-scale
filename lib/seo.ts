import type { Metadata } from "next";

import { env } from "@/lib/config/env";
import { site } from "@/lib/config/site";

/**
 * Shared SEO metadata and JSON-LD builders.
 *
 * The site is an independent book platform. Nothing here asserts an ISBN,
 * publisher, price, publication date, endorsement or retailer relationship;
 * those values appear only after the author supplies and verifies them.
 */

export type OgImage = {
  url: string;
  width: number;
  height: number;
  alt: string;
};

export const defaultOgImage: OgImage = {
  url: "/images/book-cover-3d.jpg",
  width: 512,
  height: 768,
  alt: `Cover of ${site.name}: ${site.subtitle} by ${site.author}.`,
};

export const authorOgImage: OgImage = {
  url: "/images/barth-t-feese.jpeg",
  width: 974,
  height: 649,
  alt: `Portrait of ${site.author}.`,
};

type PageMetadataInput = {
  title: string;
  description: string;
  path: string;
  image?: OgImage;
  type?: "website" | "article" | "profile" | "book";
  absoluteTitle?: boolean;
  noindex?: boolean;
};

export function pageMetadata({
  title,
  description,
  path,
  image = defaultOgImage,
  type = "website",
  absoluteTitle = false,
  noindex = false,
}: PageMetadataInput): Metadata {
  const url = `${env.siteUrl}${path}`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type,
      locale: "en_GB",
      siteName: site.name,
      title,
      description,
      url,
      images: [
        {
          url: image.url,
          width: image.width,
          height: image.height,
          alt: image.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image.url],
    },
  };
}

export function websiteJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: site.name,
    alternateName: site.subtitle,
    url: env.siteUrl,
    description: site.description,
    inLanguage: site.locale,
  };
}

export function personJsonLd({
  name,
  description,
  image = authorOgImage.url,
  path = "/author",
  sameAs = [],
}: {
  name: string;
  description: string;
  image?: string;
  path?: string;
  sameAs?: string[];
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    description,
    image: `${env.siteUrl}${image}`,
    url: `${env.siteUrl}${path}`,
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function bookJsonLd({
  title,
  subtitle,
  description,
  image = defaultOgImage.url,
  path = "/book",
  author = site.author,
}: {
  title: string;
  subtitle: string;
  description: string;
  image?: string;
  path?: string;
  author?: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Book",
    name: title,
    alternateName: subtitle,
    description,
    image: `${env.siteUrl}${image}`,
    url: `${env.siteUrl}${path}`,
    inLanguage: site.locale,
    author: {
      "@type": "Person",
      name: author,
      url: `${env.siteUrl}/author`,
    },
  };
}

export function articleJsonLd({
  headline,
  description,
  datePublished,
  dateModified,
  path,
  image = defaultOgImage.url,
}: {
  headline: string;
  description?: string | null;
  datePublished?: string | null;
  dateModified?: string | null;
  path: string;
  image?: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline,
    ...(description ? { description } : {}),
    ...(datePublished ? { datePublished } : {}),
    ...(dateModified ?? datePublished
      ? { dateModified: dateModified ?? datePublished }
      : {}),
    mainEntityOfPage: `${env.siteUrl}${path}`,
    author: {
      "@type": "Person",
      name: site.author,
      url: `${env.siteUrl}/author`,
    },
    image: `${env.siteUrl}${image}`,
    inLanguage: site.locale,
  };
}

export function breadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${env.siteUrl}${item.path}`,
    })),
  };
}
