"use server";

import fs from "node:fs";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { db } from "@/lib/db/client";
import {
  adminUsers,
  authors,
  book,
  chapters,
  contributions,
  enquiries,
  excerpts,
  frameworks,
  insights,
  mediaAssets,
  publishers,
  retailerLinks,
  siteSettings,
  socialLinks,
  subscribers,
} from "@/lib/db/schema";
import { hashPassword, validatePasswordPolicy } from "@/lib/auth/password";
import {
  assertSameOrigin,
  logAudit,
  requireCapability,
  type Capability,
} from "@/lib/auth/guard";
import {
  checked,
  flash,
  integer,
  isHttpsUrl,
  optional,
  slugify,
  text,
  toIsoDate,
} from "@/lib/admin/forms";
import { resolveStoredMediaPath } from "@/lib/media/storage";

const INSIGHT_CATEGORIES = [
  "announcement",
  "article",
  "interview",
  "review",
  "endorsement",
  "event",
  "press",
] as const;

const RETAILER_FORMATS = [
  "hardback",
  "paperback",
  "ebook",
  "audiobook",
  "other",
] as const;

const SOCIAL_KINDS = ["professional", "video", "academic", "other"] as const;

async function begin(capability: Capability) {
  const context = await requireCapability(capability);
  await assertSameOrigin();
  return context;
}

/**
 * Editors may draft but never publish. They also may not edit a record that is
 * already published, because that would change public content without the
 * admin's publish decision. Throwing here is caught by the caller and turned
 * into a flash message.
 */
function assertStatusPermission(
  role: string,
  requested: string,
  current: string | null,
): void {
  if (role === "admin") return;
  if (requested === "published" || current === "published") {
    throw new Error(
      "Only an administrator can publish, unpublish or edit published content.",
    );
  }
}

function revalidatePublic() {
  for (const route of [
    "/",
    "/book",
    "/author",
    "/insights",
    "/buy-contact",
  ]) {
    revalidatePath(route);
  }
}

// ─────────────────────────────── Book ───────────────────────────────

export async function saveBook(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const title = text(formData, "title");
  const subtitle = text(formData, "subtitle");
  if (!title || !subtitle) {
    redirect(flash("/admin/book", undefined, "Title and subtitle are required."));
  }
  const status = text(formData, "status") || "draft";

  try {
    const existing = await db
      .select({ id: book.id, status: book.status })
      .from(book)
      .where(eq(book.id, 1))
      .limit(1);
    assertStatusPermission(user.role, status, existing[0]?.status ?? null);
    const values = {
      title,
      subtitle,
      shortDescription: optional(formData, "shortDescription"),
      synopsisFullMd: optional(formData, "synopsisFullMd"),
      centralArgumentMd: optional(formData, "centralArgumentMd"),
      readershipMd: optional(formData, "readershipMd"),
      systemDynamicsMd: optional(formData, "systemDynamicsMd"),
      isbn: optional(formData, "isbn"),
      publicationDate: optional(formData, "publicationDate"),
      publisherId: optional(formData, "publisherId")
        ? integer(formData, "publisherId")
        : null,
      status,
      seoTitle: optional(formData, "seoTitle"),
      seoDescription: optional(formData, "seoDescription"),
      updatedAt: new Date().toISOString(),
    };
    if (existing.length === 0) {
      await db.insert(book).values({ id: 1, ...values });
    } else {
      await db.update(book).set(values).where(eq(book.id, 1));
    }
    await logAudit({
      actorId: user.id,
      action: "book.save",
      entityType: "book",
      entityId: 1,
      detail: { status },
    });
    revalidatePublic();
  } catch (error) {
    redirect(
      flash(
        "/admin/book",
        undefined,
        error instanceof Error ? error.message : "The book could not be saved.",
      ),
    );
  }
  redirect(flash("/admin/book", "Book record saved."));
}

// ─────────────────────────────── Author ───────────────────────────────

function jsonArray(value: string, label: string): string {
  if (!value) return "[]";
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) throw new Error("not an array");
    return JSON.stringify(parsed);
  } catch {
    throw new Error(`${label} must be a valid JSON array.`);
  }
}

export async function saveAuthor(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const name = text(formData, "name");
  if (!name) {
    redirect(flash("/admin/author", undefined, "The author name is required."));
  }

  try {
    const existing = await db
      .select({ id: authors.id, status: authors.status })
      .from(authors)
      .where(eq(authors.id, 1))
      .limit(1);
    const status = text(formData, "status") || "draft";
    assertStatusPermission(user.role, status, existing[0]?.status ?? null);
    const values = {
      name,
      role: optional(formData, "role"),
      shortBio: optional(formData, "shortBio"),
      biographyMd: optional(formData, "biographyMd"),
      experienceJson: jsonArray(text(formData, "experienceJson"), "Experience"),
      interestsJson: jsonArray(text(formData, "interestsJson"), "Interests"),
      researchMd: optional(formData, "researchMd"),
      speakingMd: optional(formData, "speakingMd"),
      status,
      seoTitle: optional(formData, "seoTitle"),
      seoDescription: optional(formData, "seoDescription"),
      updatedAt: new Date().toISOString(),
    };
    if (existing.length === 0) {
      await db.insert(authors).values({ id: 1, ...values });
    } else {
      await db.update(authors).set(values).where(eq(authors.id, 1));
    }
    await logAudit({
      actorId: user.id,
      action: "author.save",
      entityType: "author",
      entityId: 1,
      detail: { status: values.status },
    });
    revalidatePublic();
  } catch (error) {
    redirect(
      flash(
        "/admin/author",
        undefined,
        error instanceof Error ? error.message : "The profile could not be saved.",
      ),
    );
  }
  redirect(flash("/admin/author", "Author profile saved."));
}

// ─────────────────────────────── Chapters ───────────────────────────────

export async function saveChapter(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const id = integer(formData, "id", 0);
  const number = integer(formData, "number", 0);
  const title = text(formData, "title");
  if (number < 1) {
    redirect(flash("/admin/chapters", undefined, "Chapter number must be 1 or more."));
  }
  if (!title) {
    redirect(flash("/admin/chapters", undefined, "A chapter title is required."));
  }
  const values = {
    bookId: 1,
    number,
    title,
    summary: optional(formData, "summary"),
    sortOrder: integer(formData, "sortOrder", number),
    status: text(formData, "status") || "draft",
    updatedAt: new Date().toISOString(),
  };
  try {
    if (user.role !== "admin" && values.status === "published") {
      throw new Error("Only an administrator can publish.");
    }
    if (id > 0) {
      await db.update(chapters).set(values).where(eq(chapters.id, id));
    } else {
      await db.insert(chapters).values(values);
    }
    await logAudit({
      actorId: user.id,
      action: id > 0 ? "chapter.update" : "chapter.create",
      entityType: "chapter",
      entityId: id > 0 ? id : title,
      detail: { number, status: values.status },
    });
    revalidatePublic();
  } catch (error) {
    redirect(
      flash(
        "/admin/chapters",
        undefined,
        error instanceof Error ? error.message : "The chapter could not be saved.",
      ),
    );
  }
  redirect(flash("/admin/chapters", "Chapter saved."));
}

export async function deleteChapter(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const id = integer(formData, "id", 0);
  if (id > 0) {
    await db.delete(chapters).where(eq(chapters.id, id));
    await logAudit({
      actorId: user.id,
      action: "chapter.delete",
      entityType: "chapter",
      entityId: id,
    });
    revalidatePublic();
  }
  redirect(flash("/admin/chapters", "Chapter deleted."));
}

// ─────────────────────────── Contributions ───────────────────────────

export async function saveContribution(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const id = integer(formData, "id", 0);
  const title = text(formData, "title");
  if (!title) {
    redirect(flash("/admin/book", undefined, "A contribution title is required.", { tab: "contributions" }));
  }
  const values = {
    bookId: 1,
    title,
    bodyMd: optional(formData, "bodyMd"),
    sortOrder: integer(formData, "sortOrder", 0),
    status: text(formData, "status") || "draft",
    updatedAt: new Date().toISOString(),
  };
  try {
    if (user.role !== "admin" && values.status === "published") {
      throw new Error("Only an administrator can publish.");
    }
    if (id > 0) {
      await db.update(contributions).set(values).where(eq(contributions.id, id));
    } else {
      await db.insert(contributions).values(values);
    }
    await logAudit({
      actorId: user.id,
      action: id > 0 ? "contribution.update" : "contribution.create",
      entityType: "contribution",
      entityId: id > 0 ? id : title,
    });
    revalidatePublic();
  } catch (error) {
    redirect(
      flash("/admin/book", undefined, error instanceof Error ? error.message : "Could not save.", {
        tab: "contributions",
      }),
    );
  }
  redirect(flash("/admin/book", "Contribution saved.", undefined, { tab: "contributions" }));
}

export async function deleteContribution(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const id = integer(formData, "id", 0);
  if (id > 0) {
    await db.delete(contributions).where(eq(contributions.id, id));
    await logAudit({
      actorId: user.id,
      action: "contribution.delete",
      entityType: "contribution",
      entityId: id,
    });
    revalidatePublic();
  }
  redirect(flash("/admin/book", "Contribution deleted.", undefined, { tab: "contributions" }));
}

// ─────────────────────────────── Excerpts ───────────────────────────────

export async function saveExcerpt(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const id = integer(formData, "id", 0);
  const title = text(formData, "title");
  const bodyMd = text(formData, "bodyMd");
  if (!title || !bodyMd) {
    redirect(flash("/admin/insights", undefined, "Excerpt title and text are required.", { tab: "excerpts" }));
  }
  const values = {
    bookId: 1,
    title,
    bodyMd,
    sourceNote: optional(formData, "sourceNote"),
    permissionNote: optional(formData, "permissionNote"),
    sortOrder: integer(formData, "sortOrder", 0),
    status: text(formData, "status") || "draft",
    updatedAt: new Date().toISOString(),
  };
  try {
    if (user.role !== "admin" && values.status === "published") {
      throw new Error("Only an administrator can publish.");
    }
    if (id > 0) {
      await db.update(excerpts).set(values).where(eq(excerpts.id, id));
    } else {
      await db.insert(excerpts).values(values);
    }
    await logAudit({
      actorId: user.id,
      action: id > 0 ? "excerpt.update" : "excerpt.create",
      entityType: "excerpt",
      entityId: id > 0 ? id : title,
    });
    revalidatePublic();
  } catch (error) {
    redirect(
      flash("/admin/insights", undefined, error instanceof Error ? error.message : "Could not save.", {
        tab: "excerpts",
      }),
    );
  }
  redirect(flash("/admin/insights", "Excerpt saved.", undefined, { tab: "excerpts" }));
}

export async function deleteExcerpt(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const id = integer(formData, "id", 0);
  if (id > 0) {
    await db.delete(excerpts).where(eq(excerpts.id, id));
    await logAudit({
      actorId: user.id,
      action: "excerpt.delete",
      entityType: "excerpt",
      entityId: id,
    });
    revalidatePublic();
  }
  redirect(flash("/admin/insights", "Excerpt deleted.", undefined, { tab: "excerpts" }));
}

// ─────────────────────────────── Frameworks ───────────────────────────────

export async function saveFramework(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const key = text(formData, "key");
  if (key !== "pcrg" && key !== "fundmatch") {
    redirect(flash("/admin/book", undefined, "Unknown framework.", { tab: "frameworks" }));
  }
  try {
    if (user.role !== "admin" && text(formData, "status") === "published") {
      throw new Error("Only an administrator can publish.");
    }
    await db
      .update(frameworks)
      .set({
        name: text(formData, "name") || key,
        tagline: optional(formData, "tagline"),
        bodyMd: optional(formData, "bodyMd"),
        caveatMd: optional(formData, "caveatMd"),
        sortOrder: integer(formData, "sortOrder", 0),
        status: text(formData, "status") || "draft",
        updatedAt: new Date().toISOString(),
      })
      .where(eq(frameworks.key, key));
    await logAudit({
      actorId: user.id,
      action: "framework.save",
      entityType: "framework",
      entityId: key,
    });
    revalidatePublic();
  } catch (error) {
    redirect(
      flash("/admin/book", undefined, error instanceof Error ? error.message : "Could not save.", {
        tab: "frameworks",
      }),
    );
  }
  redirect(flash("/admin/book", "Framework saved.", undefined, { tab: "frameworks" }));
}

// ─────────────────────────────── Insights ───────────────────────────────

export async function saveInsight(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const id = integer(formData, "id", 0);
  const title = text(formData, "title");
  const category = text(formData, "category");
  const slug = slugify(text(formData, "slug") || title);
  const externalUrl = optional(formData, "externalUrl");
  const bodyMd = optional(formData, "bodyMd");

  if (!title) {
    redirect(flash("/admin/insights", undefined, "A title is required."));
  }
  if (!(INSIGHT_CATEGORIES as readonly string[]).includes(category)) {
    redirect(flash("/admin/insights", undefined, "Choose a valid category."));
  }
  if (!slug) {
    redirect(flash("/admin/insights", undefined, "A URL slug is required."));
  }
  if (externalUrl && !isHttpsUrl(externalUrl)) {
    redirect(flash("/admin/insights", undefined, "External links must start with https://."));
  }
  if (!bodyMd && !externalUrl) {
    redirect(flash("/admin/insights", undefined, "Provide body text or an external link."));
  }

  const values = {
    slug,
    title,
    summary: optional(formData, "summary"),
    bodyMd,
    externalUrl,
    category,
    publishedAt: toIsoDate(text(formData, "publishedAt")),
    status: text(formData, "status") || "draft",
    seoTitle: optional(formData, "seoTitle"),
    seoDescription: optional(formData, "seoDescription"),
    updatedAt: new Date().toISOString(),
  };

  try {
    if (user.role !== "admin" && values.status === "published") {
      throw new Error("Only an administrator can publish.");
    }
    if (id > 0) {
      await db.update(insights).set(values).where(eq(insights.id, id));
    } else {
      await db.insert(insights).values({ ...values, createdAt: new Date().toISOString() });
    }
    await logAudit({
      actorId: user.id,
      action: id > 0 ? "insight.update" : "insight.create",
      entityType: "insight",
      entityId: id > 0 ? id : slug,
      detail: { status: values.status },
    });
    revalidatePublic();
    revalidatePath(`/insights/${slug}`);
  } catch (error) {
    redirect(
      flash(
        "/admin/insights",
        undefined,
        error instanceof Error ? error.message : "The insight could not be saved.",
      ),
    );
  }
  redirect(flash("/admin/insights", "Insight saved."));
}

export async function publishInsight(formData: FormData): Promise<void> {
  const { user } = await begin("publish");
  const id = integer(formData, "id", 0);
  try {
    const rows = await db.select().from(insights).where(eq(insights.id, id)).limit(1);
    const row = rows[0];
    if (!row) throw new Error("Insight not found.");
    if (!row.bodyMd && !row.externalUrl) {
      throw new Error("Add body text or an external link before publishing.");
    }
    await db
      .update(insights)
      .set({
        status: "published",
        publishedAt: row.publishedAt ?? new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(insights.id, id));
    await logAudit({
      actorId: user.id,
      action: "insight.publish",
      entityType: "insight",
      entityId: id,
    });
    revalidatePublic();
    revalidatePath(`/insights/${row.slug}`);
  } catch (error) {
    redirect(
      flash("/admin/insights", undefined, error instanceof Error ? error.message : "Could not publish."),
    );
  }
  redirect(flash("/admin/insights", "Insight published."));
}

export async function unpublishInsight(formData: FormData): Promise<void> {
  const { user } = await begin("publish");
  const id = integer(formData, "id", 0);
  await db
    .update(insights)
    .set({ status: "draft", updatedAt: new Date().toISOString() })
    .where(eq(insights.id, id));
  await logAudit({
    actorId: user.id,
    action: "insight.unpublish",
    entityType: "insight",
    entityId: id,
  });
  revalidatePublic();
  redirect(flash("/admin/insights", "Insight moved back to draft."));
}

export async function deleteInsight(formData: FormData): Promise<void> {
  const { user } = await begin("publish");
  const id = integer(formData, "id", 0);
  if (id > 0) {
    await db.delete(insights).where(eq(insights.id, id));
    await logAudit({
      actorId: user.id,
      action: "insight.delete",
      entityType: "insight",
      entityId: id,
    });
    revalidatePublic();
  }
  redirect(flash("/admin/insights", "Insight deleted."));
}

// ─────────────────────────────── Retailers ───────────────────────────────

export async function saveRetailer(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const id = integer(formData, "id", 0);
  const platform = text(formData, "platform");
  const label = text(formData, "label");
  const url = text(formData, "url");
  const format = text(formData, "format") || "other";
  if (!platform || !label) {
    redirect(flash("/admin/retailers", undefined, "Platform and label are required."));
  }
  if (!isHttpsUrl(url)) {
    redirect(flash("/admin/retailers", undefined, "The destination must be an https:// URL."));
  }
  if (!(RETAILER_FORMATS as readonly string[]).includes(format)) {
    redirect(flash("/admin/retailers", undefined, "Choose a valid format."));
  }
  const values = {
    platform,
    label,
    url,
    format,
    region: optional(formData, "region"),
    priority: integer(formData, "priority", 100),
    notes: optional(formData, "notes"),
    updatedAt: new Date().toISOString(),
  };
  try {
    if (id > 0) {
      await db.update(retailerLinks).set(values).where(eq(retailerLinks.id, id));
    } else {
      await db.insert(retailerLinks).values({
        ...values,
        isActive: 0,
        createdAt: new Date().toISOString(),
      });
    }
    await logAudit({
      actorId: user.id,
      action: id > 0 ? "retailer.update" : "retailer.create",
      entityType: "retailer_link",
      entityId: id > 0 ? id : label,
    });
    revalidatePublic();
  } catch (error) {
    redirect(
      flash("/admin/retailers", undefined, error instanceof Error ? error.message : "Could not save."),
    );
  }
  redirect(flash("/admin/retailers", "Buy link saved. It is inactive until verified."));
}

export async function verifyRetailer(formData: FormData): Promise<void> {
  const { user } = await begin("verify");
  const id = integer(formData, "id", 0);
  try {
    const rows = await db.select().from(retailerLinks).where(eq(retailerLinks.id, id)).limit(1);
    if (!rows[0]) throw new Error("Link not found.");
    if (!isHttpsUrl(rows[0].url)) throw new Error("Only https:// links can be verified.");
    await db
      .update(retailerLinks)
      .set({
        verifiedAt: new Date().toISOString(),
        verifiedByAdminId: user.id,
        isActive: 1,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(retailerLinks.id, id));
    await logAudit({
      actorId: user.id,
      action: "retailer.verify_activate",
      entityType: "retailer_link",
      entityId: id,
    });
    revalidatePublic();
  } catch (error) {
    redirect(
      flash("/admin/retailers", undefined, error instanceof Error ? error.message : "Could not verify."),
    );
  }
  redirect(flash("/admin/retailers", "Link verified and published."));
}

export async function deactivateRetailer(formData: FormData): Promise<void> {
  const { user } = await begin("verify");
  const id = integer(formData, "id", 0);
  await db
    .update(retailerLinks)
    .set({ isActive: 0, updatedAt: new Date().toISOString() })
    .where(eq(retailerLinks.id, id));
  await logAudit({
    actorId: user.id,
    action: "retailer.deactivate",
    entityType: "retailer_link",
    entityId: id,
  });
  revalidatePublic();
  redirect(flash("/admin/retailers", "Link deactivated."));
}

export async function deleteRetailer(formData: FormData): Promise<void> {
  const { user } = await begin("verify");
  const id = integer(formData, "id", 0);
  if (id > 0) {
    await db.delete(retailerLinks).where(eq(retailerLinks.id, id));
    await logAudit({
      actorId: user.id,
      action: "retailer.delete",
      entityType: "retailer_link",
      entityId: id,
    });
    revalidatePublic();
  }
  redirect(flash("/admin/retailers", "Link deleted."));
}

// ─────────────────────────────── Publishers ───────────────────────────────

export async function savePublisher(formData: FormData): Promise<void> {
  const { user } = await begin("verify");
  const id = integer(formData, "id", 0);
  const name = text(formData, "name");
  const pageUrl = optional(formData, "pageUrl");
  const isActive = checked(formData, "isActive");
  if (!name) {
    redirect(flash("/admin/publishers", undefined, "A publisher name is required."));
  }
  if (pageUrl && !isHttpsUrl(pageUrl)) {
    redirect(flash("/admin/publishers", undefined, "The publisher URL must start with https://."));
  }
  if (isActive && !pageUrl) {
    redirect(flash("/admin/publishers", undefined, "An active publisher needs an https:// page."));
  }
  const values = {
    name,
    pageUrl,
    isActive: isActive ? 1 : 0,
    notes: optional(formData, "notes"),
    updatedAt: new Date().toISOString(),
  };
  try {
    if (id > 0) {
      await db.update(publishers).set(values).where(eq(publishers.id, id));
    } else {
      await db.insert(publishers).values({ ...values, createdAt: new Date().toISOString() });
    }
    await logAudit({
      actorId: user.id,
      action: id > 0 ? "publisher.update" : "publisher.create",
      entityType: "publisher",
      entityId: id > 0 ? id : name,
      detail: { isActive: values.isActive },
    });
    revalidatePublic();
  } catch (error) {
    redirect(
      flash("/admin/publishers", undefined, error instanceof Error ? error.message : "Could not save."),
    );
  }
  redirect(flash("/admin/publishers", "Publisher saved."));
}

export async function deletePublisher(formData: FormData): Promise<void> {
  const { user } = await begin("verify");
  const id = integer(formData, "id", 0);
  if (id > 0) {
    await db.delete(publishers).where(eq(publishers.id, id));
    await logAudit({
      actorId: user.id,
      action: "publisher.delete",
      entityType: "publisher",
      entityId: id,
    });
    revalidatePublic();
  }
  redirect(flash("/admin/publishers", "Publisher deleted."));
}

// ─────────────────────────────── Social ───────────────────────────────

export async function saveSocial(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const id = integer(formData, "id", 0);
  const platform = text(formData, "platform");
  const url = text(formData, "url");
  const kind = text(formData, "kind") || "other";
  if (!platform) {
    redirect(flash("/admin/social", undefined, "A platform name is required."));
  }
  if (!isHttpsUrl(url)) {
    redirect(flash("/admin/social", undefined, "The profile URL must start with https://."));
  }
  if (!(SOCIAL_KINDS as readonly string[]).includes(kind)) {
    redirect(flash("/admin/social", undefined, "Choose a valid link type."));
  }
  const values = {
    platform,
    url,
    kind,
    isActive: checked(formData, "isActive") ? 1 : 0,
    sortOrder: integer(formData, "sortOrder", 0),
    updatedAt: new Date().toISOString(),
  };
  try {
    if (id > 0) {
      await db.update(socialLinks).set(values).where(eq(socialLinks.id, id));
    } else {
      await db.insert(socialLinks).values(values);
    }
    await logAudit({
      actorId: user.id,
      action: id > 0 ? "social.update" : "social.create",
      entityType: "social_link",
      entityId: id > 0 ? id : platform,
    });
    revalidatePublic();
  } catch (error) {
    redirect(
      flash("/admin/social", undefined, error instanceof Error ? error.message : "Could not save."),
    );
  }
  redirect(flash("/admin/social", "Social link saved."));
}

export async function deleteSocial(formData: FormData): Promise<void> {
  const { user } = await begin("content");
  const id = integer(formData, "id", 0);
  if (id > 0) {
    await db.delete(socialLinks).where(eq(socialLinks.id, id));
    await logAudit({
      actorId: user.id,
      action: "social.delete",
      entityType: "social_link",
      entityId: id,
    });
    revalidatePublic();
  }
  redirect(flash("/admin/social", "Social link deleted."));
}

// ─────────────────────────────── Settings ───────────────────────────────

export async function saveSettings(formData: FormData): Promise<void> {
  const { user } = await begin("settings");
  const analyticsProvider = text(formData, "analyticsProvider") || "none";
  const analyticsId = optional(formData, "analyticsId");
  const analyticsScriptUrl = optional(formData, "analyticsScriptUrl");
  if (analyticsProvider !== "none" && !analyticsId) {
    redirect(
      flash("/admin/settings", undefined, "An analytics provider needs an identifier."),
    );
  }
  if (
    analyticsProvider === "plausible" &&
    analyticsId &&
    !/^[a-z0-9.-]+$/i.test(analyticsId)
  ) {
    redirect(
      flash("/admin/settings", undefined, "A Plausible identifier must be a domain."),
    );
  }
  if (
    analyticsProvider === "ga4" &&
    analyticsId &&
    !/^G-[A-Z0-9]+$/i.test(analyticsId)
  ) {
    redirect(
      flash("/admin/settings", undefined, "A GA4 identifier must begin with G-."),
    );
  }
  if (
    analyticsProvider === "umami" &&
    analyticsId &&
    !/^[a-z0-9-]+$/i.test(analyticsId)
  ) {
    redirect(
      flash("/admin/settings", undefined, "An Umami website ID contains only letters, digits and hyphens."),
    );
  }
  if (analyticsScriptUrl && !isHttpsUrl(analyticsScriptUrl)) {
    redirect(
      flash("/admin/settings", undefined, "The analytics script URL must start with https://."),
    );
  }
  try {
    await db
      .update(siteSettings)
      .set({
        centralMessage: text(formData, "centralMessage"),
        heroQuestion: optional(formData, "heroQuestion"),
        heroDescription: optional(formData, "heroDescription"),
        contactEmail: optional(formData, "contactEmail"),
        pressEmail: optional(formData, "pressEmail"),
        institutionalEmail: optional(formData, "institutionalEmail"),
        newsletterEnabled: checked(formData, "newsletterEnabled") ? 1 : 0,
        analyticsProvider,
        analyticsId: analyticsProvider === "none" ? null : analyticsId,
        analyticsScriptUrl:
          analyticsProvider === "umami" ? analyticsScriptUrl : null,
        searchConsoleToken: optional(formData, "searchConsoleToken"),
        defaultSeoTitle: optional(formData, "defaultSeoTitle"),
        defaultSeoDescription: optional(formData, "defaultSeoDescription"),
        updatedAt: new Date().toISOString(),
      })
      .where(eq(siteSettings.id, 1));
    await logAudit({
      actorId: user.id,
      action: "settings.save",
      entityType: "site_settings",
      entityId: 1,
    });
    revalidatePublic();
  } catch (error) {
    redirect(
      flash("/admin/settings", undefined, error instanceof Error ? error.message : "Could not save."),
    );
  }
  redirect(flash("/admin/settings", "Settings saved."));
}

// ─────────────────────────────── Enquiries ───────────────────────────────

export async function updateEnquiry(formData: FormData): Promise<void> {
  const { user } = await begin("enquiries");
  const id = integer(formData, "id", 0);
  const handled = checked(formData, "handled");
  try {
    await db
      .update(enquiries)
      .set({
        handledAt: handled ? new Date().toISOString() : null,
        notes: optional(formData, "notes"),
      })
      .where(eq(enquiries.id, id));
    await logAudit({
      actorId: user.id,
      action: "enquiry.update",
      entityType: "enquiry",
      entityId: id,
      detail: { handled },
    });
  } catch (error) {
    redirect(
      flash(
        `/admin/enquiries/${id}`,
        undefined,
        error instanceof Error ? error.message : "Could not save.",
      ),
    );
  }
  redirect(flash(`/admin/enquiries/${id}`, "Enquiry updated."));
}

export async function deleteEnquiry(formData: FormData): Promise<void> {
  const { user } = await begin("settings");
  const id = integer(formData, "id", 0);
  if (id > 0) {
    await db.delete(enquiries).where(eq(enquiries.id, id));
    await logAudit({
      actorId: user.id,
      action: "enquiry.delete",
      entityType: "enquiry",
      entityId: id,
    });
  }
  redirect(flash("/admin/enquiries", "Enquiry deleted."));
}

// ─────────────────────────────── Media metadata ───────────────────────────────

export async function saveMediaMeta(formData: FormData): Promise<void> {
  const { user } = await begin("media");
  const id = integer(formData, "id", 0);
  await db
    .update(mediaAssets)
    .set({ alt: text(formData, "alt").slice(0, 300) })
    .where(eq(mediaAssets.id, id));
  await logAudit({
    actorId: user.id,
    action: "media.alt_update",
    entityType: "media_asset",
    entityId: id,
  });
  redirect(flash("/admin/media", "Alternative text saved."));
}

export async function deleteMedia(formData: FormData): Promise<void> {
  const { user } = await begin("media");
  const id = integer(formData, "id", 0);
  try {
    const rows = await db.select().from(mediaAssets).where(eq(mediaAssets.id, id)).limit(1);
    const row = rows[0];
    if (row) {
      const absolute = resolveStoredMediaPath(row.storedPath);
      if (absolute && fs.existsSync(absolute)) {
        fs.unlinkSync(absolute);
      }
      await db.delete(mediaAssets).where(eq(mediaAssets.id, id));
      await logAudit({
        actorId: user.id,
        action: "media.delete",
        entityType: "media_asset",
        entityId: id,
      });
    }
  } catch (error) {
    redirect(
      flash("/admin/media", undefined, error instanceof Error ? error.message : "Could not delete."),
    );
  }
  redirect(flash("/admin/media", "Media item deleted."));
}

// ─────────────────────────────── Users ───────────────────────────────

export async function saveUser(formData: FormData): Promise<void> {
  const { user } = await begin("users");
  const id = integer(formData, "id", 0);
  const email = text(formData, "email").toLowerCase();
  const role = text(formData, "role") || "editor";
  const password = text(formData, "password");
  const isActive = checked(formData, "isActive");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect(flash("/admin/users", undefined, "Enter a valid email address."));
  }
  if (role !== "admin" && role !== "editor") {
    redirect(flash("/admin/users", undefined, "Choose a valid role."));
  }
  if (id === user.id && (!isActive || role !== "admin")) {
    redirect(flash("/admin/users", undefined, "You cannot demote or deactivate your own account."));
  }

  try {
    if (id > 0) {
      const set: Record<string, unknown> = {
        email,
        role,
        isActive: isActive ? 1 : 0,
        updatedAt: new Date().toISOString(),
      };
      if (password) {
        const policy = validatePasswordPolicy(password);
        if (policy) throw new Error(policy);
        set.passwordHash = hashPassword(password);
      }
      await db.update(adminUsers).set(set).where(eq(adminUsers.id, id));
      await logAudit({
        actorId: user.id,
        action: "user.update",
        entityType: "admin_user",
        entityId: id,
        detail: { role, isActive },
      });
    } else {
      const policy = validatePasswordPolicy(password);
      if (policy) throw new Error(policy);
      const now = new Date().toISOString();
      await db.insert(adminUsers).values({
        email,
        role,
        isActive: isActive ? 1 : 0,
        passwordHash: hashPassword(password),
        createdAt: now,
        updatedAt: now,
      });
      await logAudit({
        actorId: user.id,
        action: "user.create",
        entityType: "admin_user",
        entityId: email,
        detail: { role },
      });
    }
  } catch (error) {
    redirect(
      flash("/admin/users", undefined, error instanceof Error ? error.message : "Could not save."),
    );
  }
  redirect(flash("/admin/users", "Account saved."));
}

export async function toggleUser(formData: FormData): Promise<void> {
  const { user } = await begin("users");
  const id = integer(formData, "id", 0);
  if (id === user.id) {
    redirect(flash("/admin/users", undefined, "You cannot deactivate your own account."));
  }
  try {
    const rows = await db.select().from(adminUsers).where(eq(adminUsers.id, id)).limit(1);
    const row = rows[0];
    if (!row) throw new Error("Account not found.");
    if (row.role === "admin" && row.isActive === 1) {
      const otherAdmins = await db
        .select({ id: adminUsers.id })
        .from(adminUsers)
        .where(
          and(
            eq(adminUsers.role, "admin"),
            eq(adminUsers.isActive, 1),
            ne(adminUsers.id, id),
          ),
        );
      if (otherAdmins.length === 0) {
        throw new Error("At least one active administrator must remain.");
      }
    }
    await db
      .update(adminUsers)
      .set({
        isActive: row.isActive === 1 ? 0 : 1,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(adminUsers.id, id));
    await logAudit({
      actorId: user.id,
      action: row.isActive === 1 ? "user.deactivate" : "user.activate",
      entityType: "admin_user",
      entityId: id,
    });
  } catch (error) {
    redirect(
      flash("/admin/users", undefined, error instanceof Error ? error.message : "Could not update."),
    );
  }
  redirect(flash("/admin/users", "Account status updated."));
}

// ─────────────────────────────── Subscribers ───────────────────────────────

export async function deleteSubscriber(formData: FormData): Promise<void> {
  const { user } = await begin("subscribers");
  const id = integer(formData, "id", 0);
  if (id > 0) {
    await db.delete(subscribers).where(eq(subscribers.id, id));
    await logAudit({
      actorId: user.id,
      action: "subscriber.delete",
      entityType: "subscriber",
      entityId: id,
    });
  }
  redirect(flash("/admin/subscribers", "Subscriber removed."));
}
