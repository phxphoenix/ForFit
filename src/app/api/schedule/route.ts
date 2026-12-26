import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { UpdateScheduleSchema } from "@/features/schedule/contracts";
import {
  getWeeklySchedule,
  upsertWeeklySchedule,
} from "@/features/schedule/server/schedule-service";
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
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    locale = await resolveRequestLocale(req, db, user.id);
    const schedule = await getWeeklySchedule(db, user.id);
    return okResponse(schedule, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/schedule", locale });
  }
}

export async function PUT(req: Request) {
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    locale = await resolveRequestLocale(req, db, user.id);

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return errorResponse(
        "VALIDATION_ERROR",
        "Nieprawidłowy format danych JSON.",
        400,
        undefined,
        locale
      );
    }

    const parsed = UpdateScheduleSchema.safeParse(rawBody);
    if (!parsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Sprawdź poprawność wprowadzonych danych.",
        400,
        zodErrorToFieldErrors(parsed.error),
        locale
      );
    }

    const schedule = await upsertWeeklySchedule(db, user.id, parsed.data.entries);
    return okResponse(schedule, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/schedule", locale });
  }
}
