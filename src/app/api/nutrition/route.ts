import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import {
  NutritionDateQuerySchema,
  NutritionDeleteInputSchema,
  NutritionLogInputSchema,
} from "@/features/nutrition/contracts";
import {
  deleteNutritionOrHydrationEntry,
  getDailyNutritionSummary,
  logNutritionOrHydration,
} from "@/features/nutrition/server/nutrition-service";
import {
  errorResponse,
  handleApiError,
  okResponse,
  readJsonBody,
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
    const user = await requireSessionUser(req);
    userId = user.id;
    const db = await ensureDbReady();
    locale = await resolveRequestLocale(req, db, user.id);

    const url = new URL(req.url);
    const rawDate = url.searchParams.get("date");

    const queryParsed = NutritionDateQuerySchema.safeParse({
      date: rawDate === null ? undefined : rawDate,
    });
    if (!queryParsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Podaj poprawną datę w formacie RRRR-MM-DD.",
        400,
        zodErrorToFieldErrors(queryParsed.error),
        locale
      );
    }

    const summary = await getDailyNutritionSummary(
      db,
      user.id,
      queryParsed.data.date,
      locale
    );
    return okResponse(summary, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/nutrition", userId, locale });
  }
}

export async function POST(req: Request) {
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  let userId: string | null = null;
  try {
    const user = await requireSessionUser(req);
    userId = user.id;
    const db = await ensureDbReady();
    locale = await resolveRequestLocale(req, db, user.id);

    const body = await readJsonBody(req, NutritionLogInputSchema, locale);
    if (!body.ok) {
      return body.response;
    }

    const summary = await logNutritionOrHydration(
      db,
      user.id,
      body.data,
      locale
    );
    return okResponse(summary, 201);
  } catch (err) {
    return handleApiError(err, { route: "/api/nutrition", userId, locale });
  }
}

export async function DELETE(req: Request) {
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  let userId: string | null = null;
  try {
    const user = await requireSessionUser(req);
    userId = user.id;
    const db = await ensureDbReady();
    locale = await resolveRequestLocale(req, db, user.id);

    const body = await readJsonBody(req, NutritionDeleteInputSchema, locale);
    if (!body.ok) {
      return body.response;
    }

    const summary = await deleteNutritionOrHydrationEntry(
      db,
      user.id,
      body.data,
      locale
    );
    return okResponse(summary, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/nutrition", userId, locale });
  }
}
