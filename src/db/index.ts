import fs from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { drizzle, type LibSQLDatabase } from "drizzle-orm/libsql";
import * as schema from "@/db/schema";
import { getEnv } from "@/lib/env";
import { runMigrations } from "@/db/migrate";
import { seedSystemCatalog } from "@/db/seed";

export type AppDb = LibSQLDatabase<typeof schema>;

type GlobalDbCache = {
  __forfitClient?: Client;
  __forfitDb?: AppDb;
  __forfitReadyPromise?: Promise<AppDb>;
  __forfitTestDbOverride?: AppDb | null;
};

const globalCache = globalThis as unknown as GlobalDbCache;

function isLocalFileUrl(url: string): boolean {
  return url.startsWith("file:") && url !== "file::memory:" && !url.includes(":memory:");
}

function ensureLocalParentDir(url: string): void {
  if (!isLocalFileUrl(url)) {
    return;
  }
  const rawPath = url.slice("file:".length).split("?")[0] ?? "";
  if (!rawPath) {
    return;
  }
  const resolved = path.resolve(/*turbopackIgnore: true*/ process.cwd(), rawPath);
  const dir = path.dirname(resolved);
  fs.mkdirSync(dir, { recursive: true });
}

export async function configureSqlitePragmas(
  client: Client,
  url: string
): Promise<void> {
  if (url.startsWith("file:") || url === ":memory:") {
    await client.execute("PRAGMA foreign_keys = ON;");
    if (isLocalFileUrl(url)) {
      await client.execute("PRAGMA journal_mode = WAL;");
      await client.execute("PRAGMA busy_timeout = 5000;");
    }
  }
}

function getOrCreateSingleton(): { client: Client; db: AppDb; url: string } {
  const currentEnv = getEnv();
  const url = currentEnv.DATABASE_URL;
  const authToken = currentEnv.DATABASE_AUTH_TOKEN;

  if (!globalCache.__forfitClient || !globalCache.__forfitDb) {
    ensureLocalParentDir(url);
    const client = createClient(
      authToken ? { url, authToken } : { url }
    );
    const db = drizzle(client, { schema });
    globalCache.__forfitClient = client;
    globalCache.__forfitDb = db;
  }

  return {
    client: globalCache.__forfitClient,
    db: globalCache.__forfitDb,
    url,
  };
}

/**
 * Allows Vitest integration tests to inject an isolated temporary SQLite database
 * so Route Handlers calling getDb() never touch ./data/forfit.db.
 */
export function setTestDbOverride(db: AppDb | null): void {
  globalCache.__forfitTestDbOverride = db;
}

export function getDb(): AppDb {
  if (globalCache.__forfitTestDbOverride) {
    return globalCache.__forfitTestDbOverride;
  }
  return getOrCreateSingleton().db;
}

export async function ensureDbReady(): Promise<AppDb> {
  if (globalCache.__forfitTestDbOverride) {
    return globalCache.__forfitTestDbOverride;
  }

  if (!globalCache.__forfitReadyPromise) {
    const { client, db, url } = getOrCreateSingleton();
    globalCache.__forfitReadyPromise = (async () => {
      await configureSqlitePragmas(client, url);
      await runMigrations(db);
      await seedSystemCatalog(db);
      return db;
    })();
  }

  return globalCache.__forfitReadyPromise;
}
