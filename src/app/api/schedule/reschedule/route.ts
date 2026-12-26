import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { RescheduleSchema } from "@/features/schedule/contracts";
import { rescheduleTrainingDay } from "@/features/schedule/server/schedule-service";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";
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
    const body = await readJsonBody(req, RescheduleSchema, locale);
    if (!body.ok) {
      return body.response;
    }

    const result = await rescheduleTrainingDay(db, user.id, body.data);
    return okResponse(result, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/schedule/reschedule", locale });
  }
}
