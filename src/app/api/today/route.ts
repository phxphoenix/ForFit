import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { getTodayDashboard } from "@/features/today/server/today-service";
import { handleApiError, okResponse } from "@/lib/api";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req);
    const db = await ensureDbReady();
    const dashboard = await getTodayDashboard(db, user);
    return okResponse(dashboard, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/today" });
  }
}
