"use client";

import { useSyncExternalStore } from "react";
import { Share, Smartphone, X } from "lucide-react";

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

  return (
    <aside
      aria-label="Instalacja aplikacji na ekranie początkowym iPhone"
      className="rounded-3xl border border-sage/35 bg-surface p-4 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage/15 text-sage">
            <Smartphone className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-sm font-semibold text-ink">
              Dodaj do ekranu początkowego na iPhone
            </h2>
            <p className="text-xs leading-relaxed text-muted">
              Stuknij{" "}
              <span className="inline-flex items-center gap-1 font-medium text-ink">
                <Share className="inline h-3.5 w-3.5 text-sage" aria-hidden="true" />
                Udostępnij
              </span>{" "}
              &rarr; <span className="font-medium text-ink">Dodaj do ekranu początkowego</span>, aby
              korzystać na pełnym ekranie oraz otrzymywać spokojne powiadomienia Web Push.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Zamknij wskazówkę instalacji"
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-canvas text-muted transition-colors hover:text-ink"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
