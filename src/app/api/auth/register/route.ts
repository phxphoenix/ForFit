import { ensureDbReady } from "@/db";
import { RegisterInputSchema } from "@/features/auth/contracts";
import { registerUser } from "@/features/auth/server/auth-service";
import { attachSessionCookie } from "@/features/auth/server/session";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import {
  attachLocaleCookie,
  readLocaleCookieFromRequest,
} from "@/lib/i18n/server";

export async function POST(req: Request) {
  const cookieLocale = readLocaleCookieFromRequest(req);
  const reqLocale = cookieLocale ?? DEFAULT_LOCALE;
  const parsed = await readJsonBody(req, RegisterInputSchema, reqLocale);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const db = await ensureDbReady();
    const { user, locale, rawToken, expiresAt } = await registerUser(
      db,
      parsed.data,
      cookieLocale
    );
    const res = okResponse({ user }, 201);
    attachSessionCookie(res, rawToken, expiresAt);
    attachLocaleCookie(res, locale);
    return res;
  } catch (err) {
    return handleApiError(err, { route: "/api/auth/register", locale: reqLocale });
  }
}
