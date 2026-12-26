import { z } from "zod";

export const SUPPORTED_LOCALES = ["pl", "en"] as const;

export const LocaleSchema = z.enum(SUPPORTED_LOCALES, {
  errorMap: () => ({ message: "Wybierz obsługiwany język (pl lub en)." }),
});

export type Locale = z.infer<typeof LocaleSchema>;

export const DEFAULT_LOCALE: Locale = "pl";
export const LOCALE_COOKIE_NAME = "forfit_locale";
export const LOCALE_COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 365;

/**
 * Strictly validates an unknown value as a supported locale, returning null on invalid input.
 */
export function parseLocaleOrNull(raw: unknown): Locale | null {
  const parsed = LocaleSchema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}

/**
 * Strictly validates an unknown value as a supported locale, falling back to DEFAULT_LOCALE ("pl").
 */
export function parseLocale(raw: unknown): Locale {
  return parseLocaleOrNull(raw) ?? DEFAULT_LOCALE;
}

/**
 * Maps short app locale codes to BCP 47 Intl tags.
 * Uses en-GB to preserve European day-first dates and 24-hour HH:mm conventions.
 */
export function toIntlLocale(locale: Locale): "pl-PL" | "en-GB" {
  return locale === "en" ? "en-GB" : "pl-PL";
}
