// Client- and server-safe barrel. Do NOT re-export ./server here (it imports next/headers).
export {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_MAX_AGE_SEC,
  LOCALE_COOKIE_NAME,
  LocaleSchema,
  SUPPORTED_LOCALES,
  parseLocale,
  parseLocaleOrNull,
  toIntlLocale,
  type Locale,
} from "@/lib/i18n/config";

export {
  compareLocalized,
  formatIsoDate,
  formatLocaleDate,
  formatNumber,
  pluralize,
  pluralizeEn,
  pluralizePl,
  toLocalizedLowerCase,
} from "@/lib/i18n/format";

export {
  LocaleProvider,
  persistLocaleCookieClient,
  useLocale,
  type LocaleContextValue,
} from "@/lib/i18n/client";

export {
  getCommonMessages,
  type CommonMessages,
} from "@/lib/i18n/messages/common";

export {
  PL_TO_EN_ERRORS,
  localizeErrorMessage,
  localizeFieldErrors,
} from "@/lib/i18n/messages/errors";
