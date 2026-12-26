import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { deleteWorkoutSession } from "@/features/workouts/server/workouts-service";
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
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    locale = await resolveRequestLocale(req, db, user.id);
    const { id } = await context.params;
    const trimmedId = id.trim();

    if (!trimmedId) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Podaj identyfikator sesji treningowej.",
        400,
        undefined,
        locale
      );
    }

    const result = await deleteWorkoutSession(db, user.id, trimmedId);
    return okResponse(result, 200);
  } catch (err) {
    return handleApiError(err, {
      route: "/api/workouts/sessions/[id]",
      locale,
    });
  }
}
