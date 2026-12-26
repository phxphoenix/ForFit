import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { sendTestPushNotification } from "@/features/schedule/server/push-service";
import { handleApiError, okResponse } from "@/lib/api";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import {
  readLocaleCookieFromRequest,
  resolveRequestLocale,
} from "@/lib/i18n/server";

export async function POST(req: Request) {
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    locale = await resolveRequestLocale(req, db, user.id);
    const result = await sendTestPushNotification(db, user.id);
    return okResponse(result, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/push/test", locale });
  }
}
