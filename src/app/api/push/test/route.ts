import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { sendTestPushNotification } from "@/features/schedule/server/push-service";
import { handleApiError, okResponse } from "@/lib/api";

export async function POST(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const result = await sendTestPushNotification(db, user.id);
    return okResponse(result, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/push/test" });
  }
}
