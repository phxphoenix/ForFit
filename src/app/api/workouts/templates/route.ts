import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { CreateTemplateSchema } from "@/features/workouts/contracts";
import {
  createWorkoutTemplate,
  listWorkoutTemplates,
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
    const templates = await listWorkoutTemplates(db, user.id, locale);
    return okResponse({ templates }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/workouts/templates", locale });
  }
}

export async function POST(req: Request) {
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    locale = await resolveRequestLocale(req, db, user.id);
    const body = await readJsonBody(req, CreateTemplateSchema, locale);
    if (!body.ok) {
      return body.response;
    }

    const template = await createWorkoutTemplate(
      db,
      user.id,
      body.data,
      undefined,
      locale
    );
    return okResponse({ template }, 201);
  } catch (err) {
    return handleApiError(err, { route: "/api/workouts/templates", locale });
  }
}
