import "server-only";

import { and, asc, desc, eq, isNotNull } from "drizzle-orm";

import { db } from "@/lib/db/client";
import {
  authors,
  book,
  chapters,
  excerpts,
  insights,
  mediaAssets,
  publishers,
  retailerLinks,
  siteSettings,
  socialLinks,
} from "@/lib/db/schema";
import {
  authorBiography,
  chapters as staticChapters,
  excerpts as staticExcerpts,
  synopsis as staticSynopsis,
} from "@/lib/content/public";

/**
 * Published-only content repository.
 *
 * Every public page reads from here. A record appears only when its own status
 * is `published`; the book and author singletons additionally require their
 * parent status to be `published`. Any database error degrades to the approved
 * Stage 4 static copy, so the site never renders an empty or broken page.
 *
 * The queries are intentionally small and indexed. Public pages that call this
 * module are marked `force-dynamic`, so `next build` never touches the database.
 */

function splitParagraphs(value: string | null | undefined): string[] {
  if (!value) return [];
  return value
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export type PublicBookView = {
  title: string;
  subtitle: string;
  synopsis: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  source: "database" | "fallback";
};

export async function getBookView(): Promise<PublicBookView> {
  try {
    const [row] = await db.select().from(book).where(eq(book.id, 1)).limit(1);
    if (row && row.status === "published") {
      const synopsis = splitParagraphs(row.synopsisFullMd);
      return {
        title: row.title,
        subtitle: row.subtitle,
        synopsis: synopsis.length > 0 ? synopsis : staticSynopsis,
        seoTitle: row.seoTitle,
        seoDescription: row.seoDescription,
        source: "database",
      };
    }
  } catch {
    // Fall through to the approved static copy.
  }
  return {
    title: "Credibility at Scale",
    subtitle: "The Institutional Foundations of Development Finance",
    synopsis: staticSynopsis,
    seoTitle: null,
    seoDescription: null,
    source: "fallback",
  };
}

/**
 * Published chapter titles. Returns `null` when the book is not published (or
 * the database is unavailable), which tells the page to show the approved full
 * outline. Otherwise the page filters the outline so a chapter moved back to
 * draft disappears from the public site.
 */
export async function getPublishedChapterTitles(): Promise<Set<string> | null> {
  try {
    const [bookRow] = await db
      .select({ status: book.status })
      .from(book)
      .where(eq(book.id, 1))
      .limit(1);
    if (!bookRow || bookRow.status !== "published") return null;

    const rows = await db
      .select({ title: chapters.title })
      .from(chapters)
      .where(eq(chapters.status, "published"));
    if (rows.length === 0) return null;
    return new Set(rows.map((row) => row.title));
  } catch {
    return null;
  }
}

export type PublicExcerpt = { title: string; paragraphs: string[] };

export async function getExcerptsView(): Promise<PublicExcerpt[]> {
  try {
    const rows = await db
      .select()
      .from(excerpts)
      .where(eq(excerpts.status, "published"))
      .orderBy(asc(excerpts.sortOrder), asc(excerpts.id));
    if (rows.length === 0) return staticExcerpts.map((item) => ({ ...item }));
    return rows.map((row) => ({
      title: row.title,
      paragraphs: splitParagraphs(row.bodyMd),
    }));
  } catch {
    return staticExcerpts.map((item) => ({ ...item }));
  }
}

export type PublicAuthorView = {
  name: string;
  biography: string[];
  seoTitle: string | null;
  seoDescription: string | null;
  source: "database" | "fallback";
};

export async function getAuthorView(): Promise<PublicAuthorView> {
  try {
    const [row] = await db.select().from(authors).where(eq(authors.id, 1)).limit(1);
    if (row && row.status === "published") {
      const biography = splitParagraphs(row.biographyMd);
      return {
        name: row.name,
        biography: biography.length > 0 ? biography : authorBiography,
        seoTitle: row.seoTitle,
        seoDescription: row.seoDescription,
        source: "database",
      };
    }
  } catch {
    // Fall through to the approved static copy.
  }
  return {
    name: "Barth T. Feese",
    biography: authorBiography,
    seoTitle: null,
    seoDescription: null,
    source: "fallback",
  };
}

export type PublicInsight = {
  id: number;
  slug: string;
  title: string;
  summary: string | null;
  bodyMd: string | null;
  externalUrl: string | null;
  category: string;
  publishedAt: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
};

export async function getPublishedInsights(limit?: number): Promise<PublicInsight[]> {
  try {
    const query = db
      .select({
        id: insights.id,
        slug: insights.slug,
        title: insights.title,
        summary: insights.summary,
        bodyMd: insights.bodyMd,
        externalUrl: insights.externalUrl,
        category: insights.category,
        publishedAt: insights.publishedAt,
        seoTitle: insights.seoTitle,
        seoDescription: insights.seoDescription,
      })
      .from(insights)
      .where(eq(insights.status, "published"))
      .orderBy(desc(insights.publishedAt), desc(insights.id));
    const rows = limit ? await query.limit(limit) : await query;
    return rows;
  } catch {
    return [];
  }
}

export async function getPublishedInsightBySlug(
  slug: string,
): Promise<PublicInsight | null> {
  try {
    const [row] = await db
      .select({
        id: insights.id,
        slug: insights.slug,
        title: insights.title,
        summary: insights.summary,
        bodyMd: insights.bodyMd,
        externalUrl: insights.externalUrl,
        category: insights.category,
        publishedAt: insights.publishedAt,
        seoTitle: insights.seoTitle,
        seoDescription: insights.seoDescription,
      })
      .from(insights)
      .where(and(eq(insights.slug, slug), eq(insights.status, "published")))
      .limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}

/**
 * Synchronous variant used by the insight detail page.
 *
 * better-sqlite3 executes synchronously, so this resolves in the same render
 * pass. That lets `notFound()` run before any streaming shell is flushed, which
 * is what produces a true 404 response rather than a streamed 200.
 */
export function getPublishedInsightBySlugSync(
  slug: string,
): PublicInsight | null {
  try {
    const row = db
      .select({
        id: insights.id,
        slug: insights.slug,
        title: insights.title,
        summary: insights.summary,
        bodyMd: insights.bodyMd,
        externalUrl: insights.externalUrl,
        category: insights.category,
        publishedAt: insights.publishedAt,
        seoTitle: insights.seoTitle,
        seoDescription: insights.seoDescription,
      })
      .from(insights)
      .where(and(eq(insights.slug, slug), eq(insights.status, "published")))
      .limit(1)
      .get();
    return row ?? null;
  } catch {
    return null;
  }
}

export type PublicRetailer = {
  id: number;
  platform: string;
  label: string;
  url: string;
  format: string;
  region: string | null;
};

/** Only verified, active links. The database constraint also enforces this. */
export async function getActiveRetailers(): Promise<PublicRetailer[]> {
  try {
    return await db
      .select({
        id: retailerLinks.id,
        platform: retailerLinks.platform,
        label: retailerLinks.label,
        url: retailerLinks.url,
        format: retailerLinks.format,
        region: retailerLinks.region,
      })
      .from(retailerLinks)
      // verified_at is guaranteed non-null by the invariant when active.
      .where(eq(retailerLinks.isActive, 1))
      .orderBy(asc(retailerLinks.priority), asc(retailerLinks.id));
  } catch {
    return [];
  }
}

export type PublicPublisher = {
  id: number;
  name: string;
  pageUrl: string;
};

export async function getActivePublisher(): Promise<PublicPublisher | null> {
  try {
    const rows = await db
      .select({
        id: publishers.id,
        name: publishers.name,
        pageUrl: publishers.pageUrl,
      })
      .from(publishers)
      .where(eq(publishers.isActive, 1))
      .orderBy(asc(publishers.id))
      .limit(1);
    const row = rows[0];
    if (!row || !row.pageUrl) return null;
    return { id: row.id, name: row.name, pageUrl: row.pageUrl };
  } catch {
    return null;
  }
}

export type PublicSocialLink = {
  id: number;
  platform: string;
  url: string;
  kind: string;
};

export async function getActiveSocialLinks(): Promise<PublicSocialLink[]> {
  try {
    return await db
      .select({
        id: socialLinks.id,
        platform: socialLinks.platform,
        url: socialLinks.url,
        kind: socialLinks.kind,
      })
      .from(socialLinks)
      .where(eq(socialLinks.isActive, 1))
      .orderBy(asc(socialLinks.sortOrder), asc(socialLinks.id));
  } catch {
    return [];
  }
}

export type PublicSettings = {
  contactEmail: string | null;
  pressEmail: string | null;
  institutionalEmail: string | null;
  newsletterEnabled: boolean;
  analyticsProvider: string;
  analyticsId: string | null;
  analyticsScriptUrl: string | null;
};

export async function getSiteSettings(): Promise<PublicSettings | null> {
  try {
    const [row] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1);
    if (!row) return null;
    return {
      contactEmail: row.contactEmail,
      pressEmail: row.pressEmail,
      institutionalEmail: row.institutionalEmail,
      newsletterEnabled: row.newsletterEnabled === 1,
      analyticsProvider: row.analyticsProvider,
      analyticsId: row.analyticsId,
      analyticsScriptUrl: row.analyticsScriptUrl,
    };
  } catch {
    return null;
  }
}

export type PublicPressAsset = {
  id: number;
  filename: string;
  mime: string;
  bytes: number;
  alt: string;
};

/** Press-kit files that an administrator has uploaded to the media library. */
export async function getPressAssets(): Promise<PublicPressAsset[]> {
  try {
    return await db
      .select({
        id: mediaAssets.id,
        filename: mediaAssets.filename,
        mime: mediaAssets.mime,
        bytes: mediaAssets.bytes,
        alt: mediaAssets.alt,
      })
      .from(mediaAssets)
      .where(eq(mediaAssets.kind, "press"))
      .orderBy(desc(mediaAssets.createdAt), desc(mediaAssets.id));
  } catch {
    return [];
  }
}

/** Resolve a public buy link only when it is active and verified. */
export async function getActiveRetailerUrl(id: number): Promise<string | null> {
  try {
    const [row] = await db
      .select({ url: retailerLinks.url })
      .from(retailerLinks)
      .where(
        and(
          eq(retailerLinks.id, id),
          eq(retailerLinks.isActive, 1),
          isNotNull(retailerLinks.verifiedAt),
        ),
      )
      .limit(1);
    return row?.url ?? null;
  } catch {
    return null;
  }
}

/** All approved chapter titles, used to render the fallback outline. */
export function allChapterTitles(): string[] {
  return staticChapters.flatMap((part) => [...part.items]);
}
