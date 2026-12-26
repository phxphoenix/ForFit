import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { getTodayDashboard } from "@/features/today/server/today-service";
import { handleApiError, okResponse } from "@/lib/api";
import { resolveRequestLocale } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  let userId: string | null = null;
  let db: Awaited<ReturnType<typeof ensureDbReady>> | undefined;
  try {
    db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    userId = user.id;
    const dashboard = await getTodayDashboard(db, user);
    return okResponse(dashboard, 200);
  } catch (err) {
    const locale = await resolveRequestLocale(req, db, userId);
    return handleApiError(err, { route: "/api/today", userId, locale });
  }
}
