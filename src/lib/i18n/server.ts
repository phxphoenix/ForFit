import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { AppDb } from "@/db";
import { userSettings } from "@/db/schema";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_MAX_AGE_SEC,
  LOCALE_COOKIE_NAME,
  parseLocale,
  parseLocaleOrNull,
  type Locale,
} from "@/lib/i18n/config";

function extractCookieValue(header: string, name: string): string | null {
  const segments = header.split(";");
  for (const segment of segments) {
    const eqIndex = segment.indexOf("=");
    if (eqIndex <= 0) {
      continue;
    }
    const key = segment.slice(0, eqIndex).trim();
    if (key === name) {
      const rawValue = segment.slice(eqIndex + 1).trim();
      try {
        return decodeURIComponent(rawValue);
      } catch {
        return null;
      }
    }
  }
  return null;
}

/**
 * Extracts and strictly validates `forfit_locale` from a raw Cookie header.
 * Returns null when absent, malformed, or outside the supported enum ("pl" | "en").
 */
export function readLocaleCookieFromHeader(
  cookieHeader: string | null
): Locale | null {
  if (!cookieHeader) {
    return null;
  }
  const raw = extractCookieValue(cookieHeader, LOCALE_COOKIE_NAME);
  if (raw === null) {
    return null;
  }
  return parseLocaleOrNull(raw);
}

/**
 * Extracts and strictly validates `forfit_locale` from a Web Request object.
 */
export function readLocaleCookieFromRequest(req: Request): Locale | null {
  return readLocaleCookieFromHeader(req.headers.get("cookie"));
}

async function readLocaleCookieFromNextHeaders(): Promise<Locale | null> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
    return parseLocaleOrNull(raw);
  } catch {
    return null;
  }
}

/**
 * Resolves the SSR locale using precedence: explicit user DB locale > cookie > "pl".
 */
export async function resolveServerLocale(
  userLocale?: Locale | null
): Promise<Locale> {
  const safeUserLocale = parseLocaleOrNull(userLocale);
  if (safeUserLocale) {
    return safeUserLocale;
  }
  return (await readLocaleCookieFromNextHeaders()) ?? DEFAULT_LOCALE;
}

/**
 * Resolves the API request locale using precedence:
 * authenticated user_settings.locale > validated forfit_locale cookie > "pl".
 */
export async function resolveRequestLocale(
  req: Request,
  db?: AppDb,
  userId?: string | null
): Promise<Locale> {
  if (db && userId) {
    const rows = await db
      .select({ locale: userSettings.locale })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);
    const dbLocale = parseLocaleOrNull(rows[0]?.locale);
    if (dbLocale) {
      return dbLocale;
    }
  }
  return readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;
}

/**
 * Attaches the non-sensitive `forfit_locale` preference cookie with strict enum validation.
 */
export function attachLocaleCookie(res: NextResponse, locale: Locale): void {
  const safeLocale = parseLocale(locale);
  res.cookies.set({
    name: LOCALE_COOKIE_NAME,
    value: safeLocale,
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: LOCALE_COOKIE_MAX_AGE_SEC,
  });
}
