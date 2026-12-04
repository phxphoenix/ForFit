import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { listRescueRoutines } from "@/features/rescue/server/rescue-service";
import { handleApiError, okResponse } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const db = await ensureDbReady();
    await requireSessionUser(req, db);
    const routines = await listRescueRoutines(db);
    return okResponse({ routines }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/rescue" });
  }
}
