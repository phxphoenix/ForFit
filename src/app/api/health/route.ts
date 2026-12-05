import { sql } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { errorResponse, okResponse } from "@/lib/api";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const db = await ensureDbReady();
    await db.run(sql`SELECT 1`);
    return okResponse({ status: "ok", db: "connected" }, 200);
  } catch (err: unknown) {
    logger.error("health_check_failed", {
      route: "/api/health",
      status: 503,
      message: err instanceof Error ? err.message : "Database check failed",
    });
    return errorResponse(
      "INTERNAL_ERROR",
      "Baza danych jest chwilowo niedostępna.",
      503
    );
  }
}
