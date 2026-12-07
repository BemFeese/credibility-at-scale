import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";

/**
 * Stage 3 database verification.
 *
 * 1. Builds a database from zero using the committed migrations.
 * 2. Checks table/index counts and connection pragmas.
 * 3. Probes every database-enforced invariant (INV-01 … INV-10).
 *
 * The probe transaction is rolled back, so no data is retained.
 */

const migrationsFolder = path.resolve("lib/db/migrations");
const tempPath = path.join(
  os.tmpdir(),
  `cas-db-verify-${process.pid}-${Date.now()}.db`,
);

type Result = { name: string; pass: boolean; detail: string };
const results: Result[] = [];

function record(name: string, pass: boolean, detail: string) {
  results.push({ name, pass, detail });
}

const sqlite = new Database(tempPath);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
sqlite.pragma("synchronous = NORMAL");
sqlite.pragma("busy_timeout = 5000");

const db = drizzle(sqlite);

try {
  migrate(db, { migrationsFolder });

  const tableCount = (
    sqlite
      .prepare(
        "select count(*) as n from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%'",
      )
      .get() as { n: number }
  ).n;
  record(
    "19 application tables created from zero",
    tableCount === 19,
    `found ${tableCount}`,
  );

  const indexCount = (
    sqlite
      .prepare(
        "select count(*) as n from sqlite_master where type = 'index' and name not like 'sqlite_%' and name not like '__drizzle%'",
      )
      .get() as { n: number }
  ).n;
  const namedIndexCount = (
    sqlite
      .prepare(
        "select count(*) as n from sqlite_master where type = 'index' and name like 'idx_%'",
      )
      .get() as { n: number }
  ).n;
  record(
    "14 specification indexes created",
    namedIndexCount === 14,
    `found ${namedIndexCount} idx_* indexes`,
  );
  record(
    "Unique constraints created",
    indexCount === 22,
    `found ${indexCount} total explicit indexes (14 specification + 8 unique)`,
  );

  const journalMode = (
    sqlite.prepare("pragma journal_mode").get() as { journal_mode: string }
  ).journal_mode;
  record(
    "WAL journal mode",
    journalMode.toLowerCase() === "wal",
    journalMode,
  );

  const foreignKeys = (
    sqlite.prepare("pragma foreign_keys").get() as { foreign_keys: number }
  ).foreign_keys;
  record("Foreign keys enforced", foreignKeys === 1, `foreign_keys=${foreignKeys}`);

  // ── Invariant probes ───────────────────────────────────────────────────────
  sqlite.exec("BEGIN");

  // Clear any structural rows so probes start from a known state.
  sqlite.exec(`
    delete from audit_log;
    delete from sessions;
    delete from login_attempts;
    delete from enquiries;
    delete from subscribers;
    delete from retailer_clicks;
    delete from retailer_links;
    delete from social_links;
    delete from insights;
    delete from excerpts;
    delete from frameworks;
    delete from contributions;
    delete from chapters;
    delete from book;
    delete from authors;
    delete from publishers;
    delete from media_assets;
    delete from site_settings;
    delete from admin_users;
  `);

  function expectFailure(
    name: string,
    sql: string,
    params: unknown[] = [],
  ): void {
    try {
      sqlite.prepare(sql).run(...params);
      record(name, false, "statement unexpectedly succeeded");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      record(name, true, message.split("\n")[0] ?? "constraint rejected");
    }
  }

  function expectSuccess(
    name: string,
    sql: string,
    params: unknown[] = [],
  ): void {
    try {
      sqlite.prepare(sql).run(...params);
      record(name, true, "statement accepted");
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      record(name, false, message.split("\n")[0] ?? "unexpected failure");
    }
  }

  expectFailure(
    "INV-01 active purchase link requires verified_at",
    `insert into retailer_links (platform,label,url,format,priority,is_active,verified_at,created_at,updated_at)
     values ('Test','Test','https://example.com','other',1,1,null,'now','now')`,
  );

  expectFailure(
    "INV-02 active publisher requires an HTTPS page",
    `insert into publishers (name,page_url,is_active,created_at,updated_at)
     values ('Test',null,1,'now','now')`,
  );

  expectFailure(
    "INV-03 outbound URLs must be HTTPS",
    `insert into social_links (platform,url,kind,is_active,sort_order,updated_at)
     values ('Test','http://example.com','other',0,0,'now')`,
  );

  expectFailure(
    "INV-04 content status is a closed set",
    `insert into book (id,title,subtitle,status,updated_at)
     values (1,'T','S','live','now')`,
  );

  expectFailure(
    "INV-05 only one book row is allowed",
    `insert into book (id,title,subtitle,status,updated_at)
     values (2,'T','S','draft','now')`,
  );

  sqlite
    .prepare(
      `insert into book (id,title,subtitle,status,updated_at) values (1,'T','S','draft','now')`,
    )
    .run();
  sqlite
    .prepare(
      `insert into chapters (book_id,number,title,sort_order,status,updated_at)
       values (1,1,'Chapter',0,'draft','now')`,
    )
    .run();

  expectFailure(
    "INV-06 chapters are uniquely numbered per book",
    `insert into chapters (book_id,number,title,sort_order,status,updated_at)
     values (1,1,'Duplicate',0,'draft','now')`,
  );

  sqlite
    .prepare(
      `insert into subscribers (email,consent_at,created_at) values ('reader@example.com','now','now')`,
    )
    .run();

  expectFailure(
    "INV-07 subscriber email is unique",
    `insert into subscribers (email,consent_at,created_at) values ('reader@example.com','now','now')`,
  );

  sqlite
    .prepare(
      `insert into insights (slug,title,category,status,created_at,updated_at)
       values ('first-item','First','announcement','draft','now','now')`,
    )
    .run();

  expectFailure(
    "INV-08 insight slug is unique",
    `insert into insights (slug,title,category,status,created_at,updated_at)
     values ('first-item','Second','announcement','draft','now','now')`,
  );

  sqlite.prepare("delete from book where id = 1").run();
  const chaptersAfterDelete = (
    sqlite.prepare("select count(*) as n from chapters").get() as { n: number }
  ).n;
  record(
    "INV-09 deleting a book cascades to chapters",
    chaptersAfterDelete === 0,
    `chapters remaining: ${chaptersAfterDelete}`,
  );

  sqlite
    .prepare(
      `insert into admin_users (id,email,password_hash,role,is_active,created_at,updated_at)
       values (1,'admin@example.com','x','admin',1,'now','now')`,
    )
    .run();
  sqlite
    .prepare(
      `insert into audit_log (actor_id,action,entity_type,detail_json,created_at)
       values (1,'publish','book','{}','now')`,
    )
    .run();
  sqlite.prepare("delete from admin_users where id = 1").run();
  const auditRow = sqlite
    .prepare("select actor_id from audit_log")
    .get() as { actor_id: number | null } | undefined;
  record(
    "INV-10 deleting an admin preserves audit history",
    auditRow !== undefined && auditRow.actor_id === null,
    auditRow ? `actor_id=${String(auditRow.actor_id)}` : "audit row missing",
  );

  const verifiedInsert = sqlite
    .prepare(
      `insert into retailer_links (platform,label,url,format,priority,is_active,verified_at,created_at,updated_at)
       values ('Test','Test','https://example.com','hardback',1,1,'now','now','now')`,
    )
    .run();
  record(
    "Verified purchase links may be active",
    true,
    "statement accepted",
  );

  const verifiedId = Number(verifiedInsert.lastInsertRowid);
  sqlite
    .prepare(
      `insert into retailer_clicks (retailer_id,referrer,ip_hash,user_agent_hash,created_at)
       values (?,'https://example.com/book','ip','ua','now')`,
    )
    .run(verifiedId);
  sqlite.prepare("delete from retailer_links where id = ?").run(verifiedId);
  const clicksAfterDelete = (
    sqlite.prepare("select count(*) as n from retailer_clicks").get() as { n: number }
  ).n;
  record(
    "INV-11 deleting a retailer link cascades to click rows",
    clicksAfterDelete === 0,
    `clicks remaining: ${clicksAfterDelete}`,
  );

  sqlite.exec("ROLLBACK");
} catch (error) {
  record(
    "Verification run completed",
    false,
    error instanceof Error ? error.message : String(error),
  );
} finally {
  sqlite.close();
  for (const suffix of ["", "-wal", "-shm"]) {
    const target = `${tempPath}${suffix}`;
    if (fs.existsSync(target)) fs.unlinkSync(target);
  }
}

const passed = results.filter((result) => result.pass).length;
console.log("");
for (const result of results) {
  console.log(
    `${result.pass ? "PASS" : "FAIL"}  ${result.name} — ${result.detail}`,
  );
}
console.log("");
console.log(`${passed}/${results.length} database checks passed.`);

if (passed !== results.length) process.exitCode = 1;
