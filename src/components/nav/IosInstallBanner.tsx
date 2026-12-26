"use client";

import { useSyncExternalStore } from "react";
import { Share, Smartphone, X } from "lucide-react";
import { FOCUS_RING_CLASS } from "@/components/ui/theme-constants";
import { useLocale } from "@/lib/i18n";

const DISMISSED_STORAGE_KEY = "forfit.iosInstallDismissed";
const bannerListeners = new Set<() => void>();

function subscribeBanner(callback: () => void): () => void {
  bannerListeners.add(callback);
  if (typeof window !== "undefined") {
    const onStorage = (e: StorageEvent) => {
      if (e.key === DISMISSED_STORAGE_KEY || e.key === null) {
        callback();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      bannerListeners.delete(callback);
      window.removeEventListener("storage", onStorage);
    };
  }
  return () => {
    bannerListeners.delete(callback);
  };
}

function isStandaloneMode(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  const matchStandalone =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(display-mode: standalone)").matches
      : false;
  const navStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone ===
    true;
  return matchStandalone || navStandalone;
}

function isDismissed(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    return window.localStorage.getItem(DISMISSED_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getBannerVisibilitySnapshot(): boolean {
  return !isStandaloneMode() && !isDismissed();
}

export function IosInstallBanner() {
  const { locale } = useLocale();
  const visible = useSyncExternalStore(
    subscribeBanner,
    getBannerVisibilitySnapshot,
    () => false
  );

  if (!visible) {
    return null;
  }

  function handleDismiss() {
    try {
      window.localStorage.setItem(DISMISSED_STORAGE_KEY, "1");
    } catch {
      // Ignore storage errors in restricted browsing modes
    }
    for (const listener of bannerListeners) {
      listener();
    }
  }

  const isEn = locale === "en";

  return (
    <aside
      aria-label={
        isEn
          ? "Install app on iPhone Home Screen"
          : "Instalacja aplikacji na ekranie początkowym iPhone"
      }
      className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-surface p-4 shadow-[var(--ui-shadow-sm)]"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--ui-radius-sm)] border border-primary/25 bg-accent-soft text-primary">
            <Smartphone className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="font-display text-sm font-bold tracking-[-0.01em] text-ink">
              {isEn
                ? "Add to your iPhone Home Screen"
                : "Dodaj do ekranu początkowego na iPhone"}
            </h2>
            {isEn ? (
              <p className="text-xs leading-relaxed text-muted">
                Tap{" "}
                <span className="inline-flex items-center gap-1 font-semibold text-ink">
                  <Share
                    className="inline h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
                  Share
                </span>{" "}
                &rarr;{" "}
                <span className="font-semibold text-ink">
                  Add to Home Screen
                </span>{" "}
                for full-screen mode and calm Web Push reminders.
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-muted">
                Stuknij{" "}
                <span className="inline-flex items-center gap-1 font-semibold text-ink">
                  <Share
                    className="inline h-3.5 w-3.5 text-primary"
                    aria-hidden="true"
                  />
                  Udostępnij
                </span>{" "}
                &rarr;{" "}
                <span className="font-semibold text-ink">
                  Dodaj do ekranu początkowego
                </span>
                , aby korzystać na pełnym ekranie oraz otrzymywać spokojne
                powiadomienia Web Push.
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label={
            isEn ? "Dismiss installation tip" : "Zamknij wskazówkę instalacji"
          }
          className={`inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--ui-radius-sm)] border border-border-subtle bg-canvas text-muted transition-colors hover:border-primary hover:text-ink ${FOCUS_RING_CLASS}`}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
