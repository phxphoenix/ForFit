"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_MAX_AGE_SEC,
  LOCALE_COOKIE_NAME,
  parseLocale,
  type Locale,
} from "@/lib/i18n/config";

export type LocaleContextValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

const NOOP_SET_LOCALE = (): void => {
  // Outside LocaleProvider (e.g. standalone unit tests), switching is a no-op.
};

const DEFAULT_CONTEXT_VALUE: LocaleContextValue = {
  locale: DEFAULT_LOCALE,
  setLocale: NOOP_SET_LOCALE,
};

/**
 * Client-side preference cookie writer guarded by strict enum validation.
 */
export function persistLocaleCookieClient(locale: Locale): void {
  if (typeof document === "undefined") {
    return;
  }
  const safe = parseLocale(locale);
  const secure =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  document.cookie = `${LOCALE_COOKIE_NAME}=${safe}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE_SEC}; SameSite=Lax${secure}`;
}

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale;
  children?: ReactNode;
}) {
  const safeInitial = parseLocale(initialLocale);
  const [locale, setLocaleState] = useState<Locale>(safeInitial);
  const [prevInitial, setPrevInitial] = useState<Locale>(safeInitial);

  if (safeInitial !== prevInitial) {
    setPrevInitial(safeInitial);
    setLocaleState(safeInitial);
  }

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    const safe = parseLocale(next);
    setLocaleState(safe);
    if (typeof document !== "undefined") {
      document.documentElement.lang = safe;
    }
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, setLocale }),
    [locale, setLocale]
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

/**
 * Returns active locale and setter. Safely defaults to DEFAULT_LOCALE ("pl")
 * when invoked outside a LocaleProvider (preserving standalone component tests).
 */
export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext) ?? DEFAULT_CONTEXT_VALUE;
}
