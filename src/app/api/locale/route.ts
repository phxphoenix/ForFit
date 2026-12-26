import { z } from "zod";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";
import { DEFAULT_LOCALE, LocaleSchema } from "@/lib/i18n/config";
import {
  attachLocaleCookie,
  readLocaleCookieFromRequest,
} from "@/lib/i18n/server";

const SetLocaleInputSchema = z.object({
  locale: LocaleSchema,
});

export async function POST(req: Request) {
  const reqLocale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
  const parsed = await readJsonBody(req, SetLocaleInputSchema, reqLocale);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const res = okResponse({ locale: parsed.data.locale }, 200);
    attachLocaleCookie(res, parsed.data.locale);
    return res;
  } catch (err) {
    return handleApiError(err, { route: "/api/locale", locale: reqLocale });
  }
}
