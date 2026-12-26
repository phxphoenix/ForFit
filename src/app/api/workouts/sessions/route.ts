import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { CreateWorkoutSessionSchema } from "@/features/workouts/contracts";
import {
  createWorkoutSession,
  listWorkoutSessions,
} from "@/features/workouts/server/workouts-service";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";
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
    const sessions = await listWorkoutSessions(db, user.id, 20, locale);
    return okResponse({ sessions }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/workouts/sessions", locale });
  }
}

export async function POST(req: Request) {
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    locale = await resolveRequestLocale(req, db, user.id);
    const body = await readJsonBody(req, CreateWorkoutSessionSchema, locale);
    if (!body.ok) {
      return body.response;
    }

    const result = await createWorkoutSession(db, user.id, body.data, {
      locale,
    });
    return okResponse(result, 201);
  } catch (err) {
    return handleApiError(err, { route: "/api/workouts/sessions", locale });
  }
}
