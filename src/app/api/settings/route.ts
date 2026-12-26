import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { UpdateSettingsSchema } from "@/features/settings/contracts";
import {
  getUserSettings,
  updateUserSettings,
} from "@/features/settings/server/settings-service";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import {
  attachLocaleCookie,
  readLocaleCookieFromRequest,
  resolveRequestLocale,
} from "@/lib/i18n/server";

export async function GET(req: Request) {
  let userId: string | null = null;
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  try {
    const user = await requireSessionUser(req);
    userId = user.id;
    const db = await ensureDbReady();
    const settings = await getUserSettings(db, user.id);
    locale = settings.locale;
    return okResponse({ settings }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/settings", userId, locale });
  }
}

export async function PATCH(req: Request) {
  let userId: string | null = null;
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  try {
    const user = await requireSessionUser(req);
    userId = user.id;
    const db = await ensureDbReady();
    locale = await resolveRequestLocale(req, db, user.id);

    const body = await readJsonBody(req, UpdateSettingsSchema, locale);
    if (!body.ok) {
      return body.response;
    }

    const settings = await updateUserSettings(db, user.id, body.data);
    const res = okResponse({ settings }, 200);
    attachLocaleCookie(res, settings.locale);
    return res;
  } catch (err) {
    return handleApiError(err, { route: "/api/settings", userId, locale });
  }
}
