import { ensureDbReady } from "@/db";
import { LoginInputSchema } from "@/features/auth/contracts";
import { loginUser } from "@/features/auth/server/auth-service";
import { attachSessionCookie } from "@/features/auth/server/session";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import {
  attachLocaleCookie,
  readLocaleCookieFromRequest,
} from "@/lib/i18n/server";

export async function POST(req: Request) {
  const reqLocale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  const parsed = await readJsonBody(req, LoginInputSchema, reqLocale);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const db = await ensureDbReady();
    const { user, locale, rawToken, expiresAt } = await loginUser(db, parsed.data);
    const res = okResponse({ user }, 200);
    attachSessionCookie(res, rawToken, expiresAt);
    attachLocaleCookie(res, locale);
    return res;
  } catch (err) {
    return handleApiError(err, { route: "/api/auth/login", locale: reqLocale });
  }
}
