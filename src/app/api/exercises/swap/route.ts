import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { ExerciseSwapQuerySchema } from "@/features/exercises/contracts";
import { findSwapAlternatives } from "@/features/exercises/server/exercises-service";
import {
  errorResponse,
  handleApiError,
  okResponse,
  zodErrorToFieldErrors,
} from "@/lib/api";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n";
import {
  readLocaleCookieFromRequest,
  resolveRequestLocale,
} from "@/lib/i18n/server";

export async function GET(req: Request) {
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    locale = await resolveRequestLocale(req, db, user.id);

    const { searchParams } = new URL(req.url);

    const parsed = ExerciseSwapQuerySchema.safeParse({
      exerciseId: searchParams.get("exerciseId") ?? "",
    });

    if (!parsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Podaj poprawne ID ćwiczenia do zamiany.",
        400,
        zodErrorToFieldErrors(parsed.error),
        locale
      );
    }

    const result = await findSwapAlternatives(
      db,
      parsed.data.exerciseId,
      user.id,
      locale
    );
    return okResponse(result, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/exercises/swap", locale });
  }
}
