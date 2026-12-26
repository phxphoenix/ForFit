import { ensureDbReady } from "@/db";
import {
  dispatchScheduledReminders,
  verifyCronBearerAuth,
} from "@/features/schedule/server/push-service";
import { errorResponse, handleApiError, okResponse } from "@/lib/api";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { readLocaleCookieFromRequest } from "@/lib/i18n/server";

export async function POST(req: Request) {
  const locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  try {
    if (!verifyCronBearerAuth(req)) {
      return errorResponse(
        "UNAUTHORIZED",
        "Brak prawidłowej autoryzacji harmonogramu powiadomień.",
        401,
        undefined,
        locale
      );
    }

    const db = await ensureDbReady();
    const summary = await dispatchScheduledReminders(db);
    return okResponse(summary, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/push/dispatch", locale });
  }
}
