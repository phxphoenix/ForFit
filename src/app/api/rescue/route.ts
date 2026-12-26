import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { listRescueRoutines } from "@/features/rescue/server/rescue-service";
import { handleApiError, okResponse } from "@/lib/api";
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

    const routines = await listRescueRoutines(db, locale);
    return okResponse({ routines }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/rescue", locale });
  }
}
