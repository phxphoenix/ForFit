import { toIntlLocale, type Locale } from "@/lib/i18n/config";

const ISO_DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Formats a Date instance using the active locale's Intl conventions.
 */
export function formatLocaleDate(
  date: Date,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions
): string {
  return new Intl.DateTimeFormat(toIntlLocale(locale), options).format(date);
}

/**
 * Formats a YYYY-MM-DD calendar date without timezone shift (always evaluated in UTC).
 */
export function formatIsoDate(
  isoDate: string,
  locale: Locale,
  options?: Intl.DateTimeFormatOptions
): string {
  const match = ISO_DATE_ONLY_RE.exec(isoDate);
  if (!match) {
    return isoDate;
  }
  const utcDate = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  );
  return new Intl.DateTimeFormat(toIntlLocale(locale), {
    ...options,
    timeZone: "UTC",
  }).format(utcDate);
}

/**
 * Locale-aware string collation helper (handles Polish diacritics cleanly in 'pl').
 */
export function compareLocalized(a: string, b: string, locale: Locale): number {
  return a.localeCompare(b, toIntlLocale(locale));
}

/**
 * Locale-aware lowercase transform for search matching.
 */
export function toLocalizedLowerCase(value: string, locale: Locale): string {
  return value.toLocaleLowerCase(toIntlLocale(locale));
}

/**
 * Formats a numeric value according to the active locale.
 */
export function formatNumber(
  value: number,
  locale: Locale,
  options?: Intl.NumberFormatOptions
): string {
  return new Intl.NumberFormat(toIntlLocale(locale), options).format(value);
}

/**
 * Polish pluralization selector following CLDR integer rules.
 */
export function pluralizePl(
  count: number,
  one: string,
  few: string,
  many: string
): string {
  const abs = Math.abs(count);
  if (!Number.isInteger(abs)) {
    return few;
  }
  if (abs === 1) {
    return one;
  }
  const mod10 = abs % 10;
  const mod100 = abs % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return few;
  }
  return many;
}

/**
 * English pluralization selector.
 */
export function pluralizeEn(count: number, one: string, other: string): string {
  return Math.abs(count) === 1 ? one : other;
}

/**
 * Unified bilingual pluralization helper.
 */
export function pluralize(
  locale: Locale,
  count: number,
  forms: { pl: [string, string, string]; en: [string, string] }
): string {
  return locale === "en"
    ? pluralizeEn(count, forms.en[0], forms.en[1])
    : pluralizePl(count, forms.pl[0], forms.pl[1], forms.pl[2]);
}
