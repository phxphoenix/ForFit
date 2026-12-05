import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { getGamificationOverview } from "@/features/gamification/server/gamification-service";
import { handleApiError, okResponse } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const overview = await getGamificationOverview(db, user.id);
    return okResponse(overview, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/gamification" });
  }
}
