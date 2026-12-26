"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  HeartHandshake,
  Settings,
  Sparkles,
} from "lucide-react";
import { FOCUS_RING_CLASS } from "@/components/ui/theme-constants";
import { getCommonMessages, useLocale } from "@/lib/i18n";

export type TopQuickNavProps = {
  primarySlot?: ReactNode;
  userDisplayName?: string;
  theme?: "light" | "dark";
};

function BrandMark() {
  return (
    <svg
      className="h-9 w-9 shrink-0"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="3"
        stroke="var(--ui-monolith-brass)"
        strokeWidth="1.5"
      />
      <path
        d="M10 34V20a10 10 0 0 1 20 0v14"
        stroke="var(--ui-monolith-fg)"
        strokeWidth="2"
      />
      <line
        x1="8"
        y1="29"
        x2="32"
        y2="12"
        stroke="var(--ui-monolith-accent)"
        strokeWidth="2"
      />
      <circle cx="20" cy="18" r="3" fill="var(--ui-monolith-accent)" />
    </svg>
  );
}

export function TopQuickNav({
  primarySlot,
  userDisplayName,
  theme = "light",
}: TopQuickNavProps) {
  const pathname = usePathname();
  const { locale } = useLocale();
  const t = getCommonMessages(locale);

  const quickLinks = [
    {
      href: "/ratunkowe",
      label: t.nav.rescue,
      icon: HeartHandshake,
      iconOnlyMobile: false,
    },
    {
      href: "/cwiczenia",
      label: t.nav.exercises,
      icon: BookOpen,
      iconOnlyMobile: false,
    },
    {
      href: "/rytm",
      label: t.nav.rhythm,
      icon: Sparkles,
      iconOnlyMobile: false,
    },
    {
      href: "/ustawienia",
      label: t.nav.settings,
      icon: Settings,
      iconOnlyMobile: true,
    },
  ] as const;

  const themeLabel =
    theme === "dark"
      ? locale === "en"
        ? "Nocturnal Skyspace"
        : "Nocny Skyspace"
      : locale === "en"
        ? "Limestone Day"
        : "Wapienny Dzień";

  const brandSubtitle = locale === "en" ? "Form & Light" : "Forma i Światło";
  const pavilionLightLabel =
    locale === "en" ? "Pavilion light" : "Światło pawilonu";
  const rhythmCaption =
    locale === "en" ? "Calm rhythm of movement" : "Spokojny rytm ruchu";

  return (
    <header className="border-b-2 border-brass bg-monolith text-monolith-fg pt-[env(safe-area-inset-top)] lg:sticky lg:top-0 lg:flex lg:h-[100dvh] lg:flex-col lg:justify-between lg:overflow-y-auto lg:border-b-0 lg:border-r-2 lg:border-brass lg:px-4 lg:py-6">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-2 px-4 py-2.5 lg:mx-0 lg:max-w-none lg:gap-4 lg:p-0">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className={`inline-flex min-h-11 items-center gap-2.5 rounded-[var(--ui-radius-sm)] pr-2 text-monolith-fg transition-opacity hover:opacity-90 ${FOCUS_RING_CLASS}`}
          >
            <BrandMark />
            <span className="flex flex-col leading-none">
              <span className="font-display text-xl font-extrabold tracking-[-0.03em]">
                {t.appName}
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-monolith-muted">
                {brandSubtitle}
              </span>
            </span>
          </Link>

          <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-monolith-brass lg:hidden">
            {themeLabel}
          </span>
        </div>

        {primarySlot}

        <div className="lg:mt-1 lg:border-t lg:border-monolith-line lg:pt-4">
          <p className="hidden px-3.5 pb-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-monolith-muted lg:block">
            {t.nav.quickAriaLabel}
          </p>
          <nav
            aria-label={t.nav.quickAriaLabel}
            className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 lg:flex-col lg:items-stretch lg:gap-1 lg:overflow-visible lg:pb-0"
          >
            {quickLinks.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  title={item.iconOnlyMobile ? item.label : undefined}
                  className={`inline-flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-[var(--ui-radius-sm)] border text-xs font-semibold transition-colors lg:w-full lg:justify-start lg:gap-3 lg:px-3.5 lg:text-sm ${
                    item.iconOnlyMobile
                      ? "ml-auto min-w-11 justify-center px-0 lg:ml-0"
                      : "gap-1.5 px-2 sm:gap-2 sm:px-3"
                  } ${FOCUS_RING_CLASS} ${
                    active
                      ? "border-[var(--ui-monolith-active-border)] bg-[var(--ui-monolith-active-bg)] text-monolith-fg"
                      : "border-monolith-line bg-white/5 text-monolith-muted hover:bg-white/10 hover:text-monolith-fg lg:border-transparent lg:bg-transparent"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? "text-monolith-accent" : "text-monolith-muted"
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={
                      item.iconOnlyMobile ? "sr-only lg:not-sr-only" : undefined
                    }
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="hidden flex-col gap-3 border-t border-monolith-line pt-4 lg:flex">
        <div className="rounded-[var(--ui-radius-sm)] border border-monolith-line bg-white/5 px-3 py-2.5">
          <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-monolith-brass">
            {pavilionLightLabel}
          </p>
          <p className="mt-0.5 text-sm font-semibold text-monolith-fg">
            {themeLabel}
          </p>
        </div>

        {userDisplayName ? (
          <div className="px-1">
            <p className="truncate text-sm font-semibold text-monolith-fg">
              {userDisplayName}
            </p>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-monolith-muted">
              {rhythmCaption}
            </p>
          </div>
        ) : null}
      </div>
    </header>
  );
}
