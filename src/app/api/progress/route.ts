import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { ProgressQuerySchema } from "@/features/progress/contracts";
import { getExerciseProgress } from "@/features/progress/server/progress-service";
import {
  errorResponse,
  handleApiError,
  okResponse,
  zodErrorToFieldErrors,
} from "@/lib/api";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import {
  readLocaleCookieFromRequest,
  resolveRequestLocale,
} from "@/lib/i18n/server";

export async function GET(req: Request) {
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  let userId: string | null = null;
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    userId = user.id;
    locale = await resolveRequestLocale(req, db, user.id);

    const { searchParams } = new URL(req.url);
    const rawExerciseId = (searchParams.get("exerciseId") ?? "").trim();

    const parsed = ProgressQuerySchema.safeParse({
      exerciseId: rawExerciseId || undefined,
    });
    if (!parsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Nieprawidłowy parametr identyfikatora ćwiczenia.",
        400,
        zodErrorToFieldErrors(parsed.error),
        locale
      );
    }

    const progress = await getExerciseProgress(
      db,
      user.id,
      parsed.data.exerciseId,
      locale
    );
    return okResponse(progress, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/progress", userId, locale });
  }
}
