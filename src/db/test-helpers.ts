import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "@/db/schema";
import { configureSqlitePragmas, type AppDb } from "@/db";
import { runMigrations } from "@/db/migrate";

export type TestDbHandle = {
  db: AppDb;
  client: Client;
  dbPath: string;
  cleanup: () => Promise<void>;
};

/**
 * Provisions an isolated temporary SQLite file in os.tmpdir() with foreign keys
 * enabled and real Drizzle migrations applied for deterministic integration tests.
 */
export async function createTestDb(): Promise<TestDbHandle> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "forfit-test-"));
  const dbPath = path.join(tmpDir, "test.db");
  const url = `file:${dbPath}`;

  const client = createClient({ url });
  await configureSqlitePragmas(client, url);
  const db = drizzle(client, { schema });
  await runMigrations(db);

  const cleanup = async (): Promise<void> => {
    try {
      await client.execute("PRAGMA wal_checkpoint(TRUNCATE);");
    } catch {
      // Ignore checkpoint error if client already closing
    }
    client.close();
    try {
      fs.rmSync(tmpDir, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 50,
      });
    } catch {
      // Windows native libsql handle release can lag slightly in os.tmpdir()
    }
  };

  return { db, client, dbPath, cleanup };
}
