import fs from "node:fs";
import path from "node:path";

import Database from "better-sqlite3";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/better-sqlite3";

import {
  authors,
  book,
  chapters,
  contributions,
  excerpts,
  frameworks,
  siteSettings,
} from "../lib/db/schema";
import {
  authorBiography,
  authorExperience,
  bookContributions,
  chapters as chapterOutline,
  excerpts as excerptContent,
  pcrgDimensions,
  fundMatchFunctions,
  synopsis,
} from "../lib/content/public";
import { hashPassword, validatePasswordPolicy } from "../lib/auth/password";

try {
  process.loadEnvFile(".env.local");
} catch {
  // Optional; deployment supplies real environment variables.
}

const databasePath = path.resolve(
  process.env.DATABASE_PATH ?? "./storage/dev.db",
);

if (!fs.existsSync(databasePath)) {
  console.error(
    `Database not found at ${databasePath}. Run "npm run db:migrate" first.`,
  );
  process.exit(1);
}

const sqlite = new Database(databasePath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

const db = drizzle(sqlite);
const now = new Date().toISOString();

const centralMessage =
  "Development financing at scale depends on the institutional credibility that turns priorities into costed, prepared, financeable and deliverable investments.";

db.transaction((tx) => {
  // Settings singleton. Created once; later edits in the CMS are preserved.
  const settingsRows = tx.select().from(siteSettings).limit(1).all();
  const settings = settingsRows[0];
  if (!settings) {
    tx.insert(siteSettings)
      .values({
        id: 1,
        centralMessage,
        heroQuestion:
          "Why do development priorities so often fail to become financeable investments and sustained results?",
        heroDescription:
          "Credibility at Scale examines the institutional conditions that connect development priorities to credible investment, aligned financing and measurable outcomes.",
        contactEmail: "info@credibilityatscalebook.com",
        newsletterEnabled: 0,
        analyticsProvider: "none",
        defaultSeoTitle:
          "Credibility at Scale — The Institutional Foundations of Development Finance",
        defaultSeoDescription:
          "The official website for Credibility at Scale: The Institutional Foundations of Development Finance by Barth T. Feese.",
        updatedAt: now,
      })
      .run();
  } else if (!settings.contactEmail) {
    tx.update(siteSettings)
      .set({
        contactEmail: "info@credibilityatscalebook.com",
        defaultSeoTitle:
          settings.defaultSeoTitle ??
          "Credibility at Scale — The Institutional Foundations of Development Finance",
        defaultSeoDescription:
          settings.defaultSeoDescription ??
          "The official website for Credibility at Scale: The Institutional Foundations of Development Finance by Barth T. Feese.",
        updatedAt: now,
      })
      .where(eq(siteSettings.id, 1))
      .run();
  }

  // Book singleton. Upgrade the Stage 3 skeleton to the approved published copy.
  const bookRows = tx.select().from(book).where(eq(book.id, 1)).all();
  const bookValues = {
    title: "Credibility at Scale",
    subtitle: "The Institutional Foundations of Development Finance",
    shortDescription:
      "An institutional framework for understanding how development priorities become financeable investments and measurable development outcomes.",
    synopsisFullMd: synopsis.join("\n\n"),
    centralArgumentMd:
      "Financing development at scale depends not simply on the availability of financial resources, but on the institutional credibility required to convert development needs into costed, prepared, financeable and deliverable investments.",
    readershipMd:
      "Policymakers and public institutions; development partners and financing institutions; universities and researchers; think tanks and policy analysts; development practitioners.",
    systemDynamicsMd:
      "The book uses system dynamics to examine how institutional credibility, project readiness, financing flows, delivery performance and development outcomes interact over time under alternative assumptions.",
    isbn: null,
    publicationDate: null,
    publisherId: null,
    status: "published",
    seoTitle: "Credibility at Scale — The Institutional Foundations of Development Finance",
    seoDescription:
      "The book examines the institutional conditions that determine whether development priorities become credible investments, mobilised financing and sustainable development outcomes.",
    updatedAt: now,
  } as const;

  if (bookRows.length === 0) {
    tx.insert(book).values({ id: 1, ...bookValues }).run();
  } else if (bookRows[0]?.status !== "published") {
    tx.update(book).set(bookValues).where(eq(book.id, 1)).run();
  }

  // Author singleton.
  const authorRows = tx.select().from(authors).where(eq(authors.id, 1)).all();
  const authorValues = {
    name: "Barth T. Feese",
    role: "Development policy researcher and practitioner",
    shortBio: authorBiography[0] ?? null,
    biographyMd: authorBiography.join("\n\n"),
    experienceJson: JSON.stringify(
      authorExperience.map((entry) => ({
        period: entry[0] ?? "",
        organisation: entry[1] ?? "",
        detail: entry[2] ?? "",
      })),
    ),
    interestsJson: JSON.stringify([
      "Development finance",
      "Public investment management",
      "Costing",
      "Institutional political economy",
      "Public financial management",
      "Policy analysis",
      "System dynamics",
    ]),
    researchMd: null,
    speakingMd: null,
    status: "published",
    seoTitle: "Barth T. Feese — Author of Credibility at Scale",
    seoDescription:
      "Barth T. Feese is a development policy researcher and practitioner specialising in development finance, public investment management, costing and institutional political economy reforms.",
    updatedAt: now,
  } as const;

  if (authorRows.length === 0) {
    tx.insert(authors).values({ id: 1, ...authorValues }).run();
  } else if (authorRows[0]?.status !== "published") {
    tx.update(authors).set(authorValues).where(eq(authors.id, 1)).run();
  }

  // Chapters: upsert by (book, number) so reseeding is idempotent.
  let chapterNumber = 0;
  for (const part of chapterOutline) {
    for (const title of part.items) {
      chapterNumber += 1;
      tx.insert(chapters)
        .values({
          bookId: 1,
          number: chapterNumber,
          title,
          summary: null,
          sortOrder: chapterNumber,
          status: "published",
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: [chapters.bookId, chapters.number],
          set: { title, status: "published", updatedAt: now },
        })
        .run();
    }
  }

  // Contributions and excerpts have no natural unique key. Seed them once.
  const contributionRows = tx.select().from(contributions).all();
  if (contributionRows.length === 0) {
    bookContributions.forEach((entry, index) => {
      const title = entry[0];
      const body = entry[1];
      if (!title || !body) return;
      tx.insert(contributions)
        .values({
          bookId: 1,
          title,
          bodyMd: body,
          sortOrder: index + 1,
          status: "published",
          updatedAt: now,
        })
        .run();
    });
  }

  const excerptRows = tx.select().from(excerpts).all();
  if (excerptRows.length === 0) {
    excerptContent.forEach((excerpt, index) => {
      tx.insert(excerpts)
        .values({
          bookId: 1,
          title: excerpt.title,
          bodyMd: excerpt.paragraphs.join("\n\n"),
          sourceNote:
            "Promotional adaptation of the book's central arguments; not a verified verbatim manuscript quotation.",
          permissionNote: "Author-supplied promotional adaptation.",
          sortOrder: index + 1,
          status: "published",
          updatedAt: now,
        })
        .run();
    });
  }

  // Frameworks: upsert by key.
  const frameworkValues = [
    {
      key: "pcrg" as const,
      name: "Project Costing and Readiness Gate",
      tagline:
        "A proposed readiness framework across planning, costing, resource mobilisation and governance.",
      bodyMd: pcrgDimensions
        .map((entry) => `${entry[0] ?? ""}: ${entry[1] ?? ""}`)
        .join("\n\n"),
      caveatMd:
        "PCRG is a proposed framework for institutional adaptation. It does not replace technical appraisal, statutory approvals, independent due diligence or financing decisions by the relevant authorities and institutions.",
      sortOrder: 1,
    },
    {
      key: "fundmatch" as const,
      name: "FundMatch",
      tagline:
        "A proposed Policy-Tech financing interface connecting credible opportunities with aligned financing.",
      bodyMd: fundMatchFunctions
        .map((item, index) => `${index + 1}. ${item ?? ""}`)
        .join("\n\n"),
      caveatMd:
        "FundMatch is not itself a financing institution, investment approval authority or substitute for financiers' due diligence. Government institutions and prospective financiers retain their independent responsibilities and decisions.",
      sortOrder: 2,
    },
  ];

  for (const framework of frameworkValues) {
    tx.insert(frameworks)
      .values({
        bookId: 1,
        ...framework,
        status: "published",
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: frameworks.key,
        set: {
          name: framework.name,
          tagline: framework.tagline,
          bodyMd: framework.bodyMd,
          caveatMd: framework.caveatMd,
          sortOrder: framework.sortOrder,
          status: "published",
          updatedAt: now,
        },
      })
      .run();
  }
});

// Optional administrator from the environment. Never created by a public route.
const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
const adminPassword = process.env.ADMIN_PASSWORD ?? "";
if (adminEmail && adminPassword) {
  const policyError = validatePasswordPolicy(adminPassword);
  if (policyError) {
    console.error(`ADMIN_PASSWORD rejected: ${policyError}`);
    process.exit(1);
  }
  const existing = sqlite
    .prepare("select id from admin_users where email = ?")
    .get(adminEmail) as { id: number } | undefined;
  if (existing) {
    sqlite
      .prepare(
        "update admin_users set password_hash = ?, role = 'admin', is_active = 1, updated_at = ? where id = ?",
      )
      .run(hashPassword(adminPassword), now, existing.id);
    console.log(`Updated administrator ${adminEmail}.`);
  } else {
    sqlite
      .prepare(
        "insert into admin_users (email, password_hash, role, is_active, created_at, updated_at) values (?, ?, 'admin', 1, ?, ?)",
      )
      .run(adminEmail, hashPassword(adminPassword), now, now);
    console.log(`Created administrator ${adminEmail}.`);
  }
}

const summary = {
  settings: (sqlite.prepare("select count(*) as n from site_settings").get() as { n: number }).n,
  books: (sqlite.prepare("select count(*) as n from book").get() as { n: number }).n,
  authors: (sqlite.prepare("select count(*) as n from authors").get() as { n: number }).n,
  chapters: (sqlite.prepare("select count(*) as n from chapters").get() as { n: number }).n,
  contributions: (sqlite.prepare("select count(*) as n from contributions").get() as { n: number }).n,
  excerpts: (sqlite.prepare("select count(*) as n from excerpts").get() as { n: number }).n,
  frameworks: (sqlite.prepare("select count(*) as n from frameworks").get() as { n: number }).n,
};

console.log(`Seeded ${databasePath}`);
console.log(
  `settings=${summary.settings} book=${summary.books} author=${summary.authors} chapters=${summary.chapters} contributions=${summary.contributions} excerpts=${summary.excerpts} frameworks=${summary.frameworks}`,
);
console.log(
  "Approved Stage 4 copy was seeded as published. No ISBN, price, publication date, publisher or retailer link was invented.",
);
if (!adminEmail) {
  console.log(
    "No administrator was created. Run \"npm run admin:create -- --email … --password …\".",
  );
}

sqlite.close();
