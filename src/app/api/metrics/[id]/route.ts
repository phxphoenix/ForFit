import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { deleteBodyMetric } from "@/features/progress/server/progress-service";
import { errorResponse, handleApiError, okResponse } from "@/lib/api";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import {
  readLocaleCookieFromRequest,
  resolveRequestLocale,
} from "@/lib/i18n/server";

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  let userId: string | null = null;
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    userId = user.id;
    locale = await resolveRequestLocale(req, db, user.id);

    const { id } = await context.params;
    const trimmedId = id.trim();

    if (!trimmedId) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Podaj identyfikator pomiaru do usunięcia.",
        400,
        undefined,
        locale
      );
    }

    const result = await deleteBodyMetric(db, user.id, trimmedId);
    return okResponse(result, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/metrics/[id]", userId, locale });
  }
}
