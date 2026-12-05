"use client";

import { useEffect } from "react";
import type { ThemeMode } from "@/lib/contracts";

type SwAndThemeSyncProps = {
  theme: ThemeMode;
};

/**
 * Synchronizes the SSR-resolved theme attribute across client navigations
 * and registers the Service Worker silently without triggering notification prompts.
 */
export function SwAndThemeSync({ theme }: SwAndThemeSyncProps) {
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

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
