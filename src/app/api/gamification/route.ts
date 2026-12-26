import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { getGamificationOverview } from "@/features/gamification/server/gamification-service";
import { handleApiError, okResponse } from "@/lib/api";
import { resolveRequestLocale } from "@/lib/i18n/server";

export async function GET(req: Request) {
  let userId: string | null = null;
  let db: Awaited<ReturnType<typeof ensureDbReady>> | undefined;
  try {
    db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    userId = user.id;
    const overview = await getGamificationOverview(db, user.id);
    return okResponse(overview, 200);
  } catch (err) {
    const locale = await resolveRequestLocale(req, db, userId);
    return handleApiError(err, { route: "/api/gamification", userId, locale });
  }
}
