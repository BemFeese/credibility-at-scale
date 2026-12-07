import "server-only";

import { sqlite } from "@/lib/db/client";

export type DatabaseHealth = {
  ok: boolean;
  detail: "ready" | "schema-missing" | "unavailable";
};

/**
 * Verifies that the connection is usable and that the Stage 3 migration has
 * been applied. It never returns a raw SQLite error to the caller.
 */
export function checkDatabase(): DatabaseHealth {
  try {
    const row = sqlite
      .prepare(
        "select count(*) as count from sqlite_master where type = 'table' and name = 'book'",
      )
      .get() as { count: number } | undefined;

    if (!row || row.count !== 1) {
      return { ok: false, detail: "schema-missing" };
    }

    sqlite.prepare("select 1").get();
    return { ok: true, detail: "ready" };
  } catch {
    return { ok: false, detail: "unavailable" };
  }
}
