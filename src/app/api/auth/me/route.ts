import { requireSessionUser } from "@/features/auth/server/session";
import { handleApiError, okResponse } from "@/lib/api";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { readLocaleCookieFromRequest } from "@/lib/i18n/server";

export async function GET(req: Request) {
  const reqLocale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  try {
    const user = await requireSessionUser(req);
    return okResponse({ user }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/auth/me", locale: reqLocale });
  }
}
