import { ensureDbReady } from "@/db";
import {
  dispatchScheduledReminders,
  verifyCronBearerAuth,
} from "@/features/schedule/server/push-service";
import { errorResponse, handleApiError, okResponse } from "@/lib/api";

export async function POST(req: Request) {
  try {
    if (!verifyCronBearerAuth(req)) {
      return errorResponse(
        "UNAUTHORIZED",
        "Brak prawidłowej autoryzacji harmonogramu powiadomień.",
        401
      );
    }

    const db = await ensureDbReady();
    const summary = await dispatchScheduledReminders(db);
    return okResponse(summary, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/push/dispatch" });
  }
}
