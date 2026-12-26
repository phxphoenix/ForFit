import { ensureDbReady } from "@/db";
import { loginDemoUser } from "@/features/auth/server/auth-service";
import { attachSessionCookie } from "@/features/auth/server/session";
import { handleApiError, okResponse } from "@/lib/api";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import {
  attachLocaleCookie,
  readLocaleCookieFromRequest,
} from "@/lib/i18n/server";

export async function POST(req?: Request) {
  const cookieLocale = req ? readLocaleCookieFromRequest(req) : null;
  const reqLocale = cookieLocale ?? DEFAULT_LOCALE;
  try {
    const db = await ensureDbReady();
    const { user, locale, rawToken, expiresAt } = await loginDemoUser(
      db,
      cookieLocale
    );
    const res = okResponse({ user }, 200);
    attachSessionCookie(res, rawToken, expiresAt);
    attachLocaleCookie(res, locale);
    return res;
  } catch (err) {
    return handleApiError(err, { route: "/api/auth/demo", locale: reqLocale });
  }
}
