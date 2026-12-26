import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { ExerciseFiltersSchema } from "@/features/exercises/contracts";
import { listExercises } from "@/features/exercises/server/exercises-service";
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

    const rawMuscle = (
      searchParams.get("muscle") ??
      searchParams.get("primaryMuscle") ??
      ""
    ).trim();
    const rawEquipment = (searchParams.get("equipment") ?? "").trim();
    const rawQ = (searchParams.get("q") ?? "").trim();

    const parsed = ExerciseFiltersSchema.safeParse({
      primaryMuscle: rawMuscle || undefined,
      equipment: rawEquipment || undefined,
      q: rawQ || undefined,
    });

    if (!parsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Nieprawidłowe parametry filtrowania ćwiczeń.",
        400,
        zodErrorToFieldErrors(parsed.error),
        locale
      );
    }

    const exercises = await listExercises(db, parsed.data, user.id, locale);
    return okResponse({ exercises }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/exercises", locale });
  }
}
