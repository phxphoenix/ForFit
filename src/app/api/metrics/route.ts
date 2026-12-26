import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { BodyMetricInputSchema } from "@/features/progress/contracts";
import {
  createBodyMetric,
  listBodyMetrics,
} from "@/features/progress/server/progress-service";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";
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

    const summary = await listBodyMetrics(db, user.id);
    return okResponse(summary, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/metrics", userId, locale });
  }
}

export async function POST(req: Request) {
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  let userId: string | null = null;
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    userId = user.id;
    locale = await resolveRequestLocale(req, db, user.id);

    const body = await readJsonBody(req, BodyMetricInputSchema, locale);
    if (!body.ok) {
      return body.response;
    }

    const metric = await createBodyMetric(db, user.id, body.data);
    return okResponse({ metric }, 201);
  } catch (err) {
    return handleApiError(err, { route: "/api/metrics", userId, locale });
  }
}
