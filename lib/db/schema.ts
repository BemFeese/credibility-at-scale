import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

/**
 * Authoritative Drizzle schema.
 *
 * Mirrors docs/DATABASE_SCHEMA.md (18 tables, 13 indexes, 10 invariants).
 * SQLite is the source of truth for constraints; the application layer adds
 * workflow rules in lib/content/status.ts (Stage 4+).
 */

export const CONTENT_STATUSES = [
  "draft",
  "awaiting_author",
  "approved",
  "published",
  "archived",
] as const;

// ─────────────────────────────────────────────────────────────────────────────
// Media
// ─────────────────────────────────────────────────────────────────────────────

export const mediaAssets = sqliteTable(
  "media_assets",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    filename: text("filename").notNull(),
    storedPath: text("stored_path").notNull().unique(),
    mime: text("mime").notNull(),
    bytes: integer("bytes").notNull(),
    width: integer("width"),
    height: integer("height"),
    alt: text("alt").notNull().default(""),
    kind: text("kind").notNull(),
    variantsJson: text("variants_json").notNull().default("{}"),
    checksumSha256: text("checksum_sha256").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    check("media_bytes_check", sql`${table.bytes} > 0`),
    check(
      "media_kind_check",
      sql`${table.kind} in ('cover','author','synopsis','press','insight','og')`,
    ),
  ],
);

// ─────────────────────────────────────────────────────────────────────────────
// Publisher
// ─────────────────────────────────────────────────────────────────────────────

export const publishers = sqliteTable(
  "publishers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    pageUrl: text("page_url"),
    isActive: integer("is_active").notNull().default(0),
    notes: text("notes"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check("publishers_is_active_check", sql`${table.isActive} in (0,1)`),
    check(
      "publishers_active_requires_url",
      sql`${table.isActive} = 0 or (${table.pageUrl} is not null and ${table.pageUrl} like 'https://%')`,
    ),
  ],
);

// ─────────────────────────────────────────────────────────────────────────────
// Single-row site configuration
// ─────────────────────────────────────────────────────────────────────────────

export const siteSettings = sqliteTable(
  "site_settings",
  {
    id: integer("id").primaryKey(),
    centralMessage: text("central_message").notNull(),
    heroQuestion: text("hero_question"),
    heroDescription: text("hero_description"),
    contactEmail: text("contact_email"),
    pressEmail: text("press_email"),
    institutionalEmail: text("institutional_email"),
    newsletterEnabled: integer("newsletter_enabled").notNull().default(0),
    analyticsProvider: text("analytics_provider").notNull().default("none"),
    analyticsId: text("analytics_id"),
    analyticsScriptUrl: text("analytics_script_url"),
    searchConsoleToken: text("search_console_token"),
    defaultSeoTitle: text("default_seo_title"),
    defaultSeoDescription: text("default_seo_description"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check("site_settings_singleton", sql`${table.id} = 1`),
    check(
      "site_settings_newsletter_check",
      sql`${table.newsletterEnabled} in (0,1)`,
    ),
    check(
      "site_settings_analytics_check",
      sql`${table.analyticsProvider} in ('none','plausible','umami','ga4')`,
    ),
  ],
);

// ─────────────────────────────────────────────────────────────────────────────
// The book
// ─────────────────────────────────────────────────────────────────────────────

export const book = sqliteTable(
  "book",
  {
    id: integer("id").primaryKey(),
    title: text("title").notNull(),
    subtitle: text("subtitle").notNull(),
    shortDescription: text("short_description"),
    synopsisFullMd: text("synopsis_full_md"),
    centralArgumentMd: text("central_argument_md"),
    readershipMd: text("readership_md"),
    systemDynamicsMd: text("system_dynamics_md"),
    isbn: text("isbn"),
    publicationDate: text("publication_date"),
    publisherId: integer("publisher_id").references(() => publishers.id, {
      onDelete: "set null",
    }),
    coverMediaId: integer("cover_media_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    synopsisMediaId: integer("synopsis_media_id").references(
      () => mediaAssets.id,
      { onDelete: "set null" },
    ),
    status: text("status").notNull().default("draft"),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check("book_singleton", sql`${table.id} = 1`),
    check(
      "book_status_check",
      sql`${table.status} in ('draft','awaiting_author','approved','published','archived')`,
    ),
  ],
);

export const chapters = sqliteTable(
  "chapters",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    bookId: integer("book_id")
      .notNull()
      .references(() => book.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    title: text("title").notNull(),
    summary: text("summary"),
    sortOrder: integer("sort_order").notNull().default(0),
    status: text("status").notNull().default("draft"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check("chapters_number_check", sql`${table.number} > 0`),
    check(
      "chapters_status_check",
      sql`${table.status} in ('draft','awaiting_author','approved','published','archived')`,
    ),
    uniqueIndex("chapters_book_number_unique").on(table.bookId, table.number),
    index("idx_chapters_book").on(table.bookId, table.sortOrder),
  ],
);

export const contributions = sqliteTable(
  "contributions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    bookId: integer("book_id")
      .notNull()
      .references(() => book.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    bodyMd: text("body_md"),
    sortOrder: integer("sort_order").notNull().default(0),
    status: text("status").notNull().default("draft"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check(
      "contributions_status_check",
      sql`${table.status} in ('draft','awaiting_author','approved','published','archived')`,
    ),
    index("idx_contrib_book").on(table.bookId, table.sortOrder),
  ],
);

export const frameworks = sqliteTable(
  "frameworks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    bookId: integer("book_id")
      .notNull()
      .references(() => book.id, { onDelete: "cascade" }),
    key: text("key").notNull().unique(),
    name: text("name").notNull(),
    tagline: text("tagline"),
    bodyMd: text("body_md"),
    caveatMd: text("caveat_md"),
    sortOrder: integer("sort_order").notNull().default(0),
    status: text("status").notNull().default("draft"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check("frameworks_key_check", sql`${table.key} in ('pcrg','fundmatch')`),
    check(
      "frameworks_status_check",
      sql`${table.status} in ('draft','awaiting_author','approved','published','archived')`,
    ),
  ],
);

export const excerpts = sqliteTable(
  "excerpts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    bookId: integer("book_id")
      .notNull()
      .references(() => book.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    bodyMd: text("body_md").notNull(),
    sourceNote: text("source_note"),
    permissionNote: text("permission_note"),
    sortOrder: integer("sort_order").notNull().default(0),
    status: text("status").notNull().default("draft"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check(
      "excerpts_status_check",
      sql`${table.status} in ('draft','awaiting_author','approved','published','archived')`,
    ),
    index("idx_excerpts_book").on(table.bookId, table.sortOrder),
  ],
);

// ─────────────────────────────────────────────────────────────────────────────
// Author
// ─────────────────────────────────────────────────────────────────────────────

export const authors = sqliteTable(
  "authors",
  {
    id: integer("id").primaryKey(),
    name: text("name").notNull(),
    role: text("role"),
    photoMediaId: integer("photo_media_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    shortBio: text("short_bio"),
    biographyMd: text("biography_md"),
    experienceJson: text("experience_json").notNull().default("[]"),
    researchMd: text("research_md"),
    interestsJson: text("interests_json").notNull().default("[]"),
    speakingMd: text("speaking_md"),
    status: text("status").notNull().default("draft"),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check("authors_singleton", sql`${table.id} = 1`),
    check(
      "authors_status_check",
      sql`${table.status} in ('draft','awaiting_author','approved','published','archived')`,
    ),
  ],
);

// ─────────────────────────────────────────────────────────────────────────────
// Insights & Media
// ─────────────────────────────────────────────────────────────────────────────

export const insights = sqliteTable(
  "insights",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary"),
    bodyMd: text("body_md"),
    externalUrl: text("external_url"),
    category: text("category").notNull(),
    publishedAt: text("published_at"),
    featuredMediaId: integer("featured_media_id").references(
      () => mediaAssets.id,
      { onDelete: "set null" },
    ),
    ogMediaId: integer("og_media_id").references(() => mediaAssets.id, {
      onDelete: "set null",
    }),
    status: text("status").notNull().default("draft"),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check(
      "insights_category_check",
      sql`${table.category} in ('announcement','article','interview','review','endorsement','event','press')`,
    ),
    check(
      "insights_status_check",
      sql`${table.status} in ('draft','awaiting_author','approved','published','archived')`,
    ),
    check(
      "insights_external_url_check",
      sql`${table.externalUrl} is null or ${table.externalUrl} like 'https://%'`,
    ),
    index("idx_insights_public").on(table.status, table.publishedAt),
    index("idx_insights_category").on(table.category, table.status),
  ],
);

// ─────────────────────────────────────────────────────────────────────────────
// Outbound destinations
// ─────────────────────────────────────────────────────────────────────────────

export const retailerLinks = sqliteTable(
  "retailer_links",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    platform: text("platform").notNull(),
    label: text("label").notNull(),
    url: text("url").notNull(),
    format: text("format").notNull().default("other"),
    region: text("region"),
    priority: integer("priority").notNull().default(100),
    isActive: integer("is_active").notNull().default(0),
    verifiedAt: text("verified_at"),
    verifiedByAdminId: integer("verified_by_admin_id").references(
      () => adminUsers.id,
      { onDelete: "set null" },
    ),
    notes: text("notes"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check("retailer_links_url_check", sql`${table.url} like 'https://%'`),
    check(
      "retailer_links_format_check",
      sql`${table.format} in ('hardback','paperback','ebook','audiobook','other')`,
    ),
    check("retailer_links_is_active_check", sql`${table.isActive} in (0,1)`),
    check(
      "retailer_links_verified_before_active",
      sql`${table.isActive} = 0 or ${table.verifiedAt} is not null`,
    ),
    index("idx_retailers_public").on(table.isActive, table.priority),
  ],
);

export const socialLinks = sqliteTable(
  "social_links",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    platform: text("platform").notNull(),
    url: text("url").notNull(),
    kind: text("kind").notNull().default("other"),
    isActive: integer("is_active").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check("social_links_url_check", sql`${table.url} like 'https://%'`),
    check(
      "social_links_kind_check",
      sql`${table.kind} in ('professional','video','academic','other')`,
    ),
    check("social_links_is_active_check", sql`${table.isActive} in (0,1)`),
    index("idx_social_public").on(table.isActive, table.sortOrder),
  ],
);

/**
 * Outbound purchase-link clicks.
 *
 * A row is written by the `/go/[id]` redirect only after the destination has
 * been resolved from an active, verified retailer link. No raw IP or user-agent
 * string is stored; both are reduced to an HMAC hash for aggregate reporting.
 */
export const retailerClicks = sqliteTable(
  "retailer_clicks",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    retailerId: integer("retailer_id")
      .notNull()
      .references(() => retailerLinks.id, { onDelete: "cascade" }),
    referrer: text("referrer"),
    ipHash: text("ip_hash"),
    userAgentHash: text("user_agent_hash"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    index("idx_retailer_clicks_retailer").on(table.retailerId, table.createdAt),
  ],
);

// ─────────────────────────────────────────────────────────────────────────────
// Audience interaction
// ─────────────────────────────────────────────────────────────────────────────

export const enquiries = sqliteTable(
  "enquiries",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    organisation: text("organisation"),
    category: text("category").notNull(),
    subject: text("subject").notNull(),
    message: text("message").notNull(),
    consentAt: text("consent_at").notNull(),
    deliveryStatus: text("delivery_status").notNull().default("queued"),
    deliveryError: text("delivery_error"),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
    createdAt: text("created_at").notNull(),
    handledAt: text("handled_at"),
    notes: text("notes"),
  },
  (table) => [
    check(
      "enquiries_category_check",
      sql`${table.category} in ('general','institutional-purchase','bulk-order','university-adoption','seminar','briefing','presentation','interview','speaking','press')`,
    ),
    check(
      "enquiries_delivery_status_check",
      sql`${table.deliveryStatus} in ('queued','sent','failed')`,
    ),
    index("idx_enquiries_created").on(table.createdAt),
    index("idx_enquiries_category").on(table.category, table.createdAt),
  ],
);

export const subscribers = sqliteTable(
  "subscribers",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    email: text("email").notNull().unique(),
    consentAt: text("consent_at").notNull(),
    confirmTokenHash: text("confirm_token_hash").unique(),
    confirmedAt: text("confirmed_at"),
    unsubscribedAt: text("unsubscribed_at"),
    source: text("source"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("idx_subscribers_confirmed").on(table.confirmedAt)],
);

// ─────────────────────────────────────────────────────────────────────────────
// Administration
// ─────────────────────────────────────────────────────────────────────────────

export const adminUsers = sqliteTable(
  "admin_users",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("editor"),
    isActive: integer("is_active").notNull().default(1),
    lastLoginAt: text("last_login_at"),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check("admin_users_role_check", sql`${table.role} in ('admin','editor')`),
    check("admin_users_is_active_check", sql`${table.isActive} in (0,1)`),
  ],
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    tokenHash: text("token_hash").notNull().unique(),
    userId: integer("user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    expiresAt: text("expires_at").notNull(),
    createdAt: text("created_at").notNull(),
    ipHash: text("ip_hash"),
    userAgent: text("user_agent"),
  },
  (table) => [index("idx_sessions_expiry").on(table.expiresAt)],
);

export const loginAttempts = sqliteTable(
  "login_attempts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    identifierHash: text("identifier_hash").notNull(),
    ipHash: text("ip_hash").notNull(),
    success: integer("success").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    check("login_attempts_success_check", sql`${table.success} in (0,1)`),
    index("idx_login_attempts").on(table.identifierHash, table.createdAt),
  ],
);

export const auditLog = sqliteTable(
  "audit_log",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    actorId: integer("actor_id").references(() => adminUsers.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id"),
    detailJson: text("detail_json").notNull().default("{}"),
    createdAt: text("created_at").notNull(),
  },
  (table) => [index("idx_audit_created").on(table.createdAt)],
);

// ─────────────────────────────────────────────────────────────────────────────
// Inferred row types
// ─────────────────────────────────────────────────────────────────────────────

export type MediaAsset = typeof mediaAssets.$inferSelect;
export type Publisher = typeof publishers.$inferSelect;
export type SiteSettings = typeof siteSettings.$inferSelect;
export type Book = typeof book.$inferSelect;
export type Chapter = typeof chapters.$inferSelect;
export type Contribution = typeof contributions.$inferSelect;
export type Framework = typeof frameworks.$inferSelect;
export type Excerpt = typeof excerpts.$inferSelect;
export type Author = typeof authors.$inferSelect;
export type Insight = typeof insights.$inferSelect;
export type RetailerLink = typeof retailerLinks.$inferSelect;
export type SocialLink = typeof socialLinks.$inferSelect;
export type Enquiry = typeof enquiries.$inferSelect;
export type Subscriber = typeof subscribers.$inferSelect;
export type AdminUser = typeof adminUsers.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type LoginAttempt = typeof loginAttempts.$inferSelect;
export type AuditEntry = typeof auditLog.$inferSelect;
