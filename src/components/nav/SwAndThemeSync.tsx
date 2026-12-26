"use client";

import { useEffect } from "react";
import type { ThemeMode } from "@/lib/contracts";
import { useLocale, type Locale } from "@/lib/i18n";

type SwAndThemeSyncProps = {
  theme: ThemeMode;
  locale?: Locale;
};

/**
 * Synchronizes the SSR-resolved theme and locale attributes across client navigations
 * and registers the Service Worker silently without triggering notification prompts.
 */
export function SwAndThemeSync({ theme, locale }: SwAndThemeSyncProps) {
  const { setLocale } = useLocale();

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!locale) {
      return;
    }
    document.documentElement.lang = locale;
    setLocale(locale);
  }, [locale, setLocale]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      "serviceWorker" in navigator &&
      window.isSecureContext
    ) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Service worker registration is progressive enhancement
      });
    }
  }, []);

  return null;
}
