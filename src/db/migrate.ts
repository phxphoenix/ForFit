import path from "node:path";
import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/libsql/migrator";
import type { LibSQLDatabase } from "drizzle-orm/libsql";
import type * as schema from "@/db/schema";

export async function runMigrations(
  db: LibSQLDatabase<typeof schema>,
  migrationsFolder = path.resolve(process.cwd(), "drizzle")
): Promise<void> {
  await migrate(db, { migrationsFolder });
}

const isCliEntry =
  typeof process !== "undefined" &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]!) === fileURLToPath(import.meta.url);

if (isCliEntry) {
  import("@/db")
    .then(async ({ ensureDbReady }) => {
      await ensureDbReady();
      console.info("Migracje bazy danych zakończone pomyślnie.");
      process.exit(0);
    })
    .catch((err: unknown) => {
      console.error("Błąd migracji bazy danych:", err);
      process.exit(1);
    });
}
