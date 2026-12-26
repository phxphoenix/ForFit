"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Droplets,
  Dumbbell,
  Sun,
  TrendingUp,
} from "lucide-react";
import { FOCUS_RING_CLASS } from "@/components/ui/theme-constants";
import { getCommonMessages, useLocale } from "@/lib/i18n";

type BottomTabBarProps = {
  nutritionEnabled: boolean;
};

type NavTabItem = {
  href: string;
  label: string;
  icon: typeof Sun;
  matchPrefix?: string;
};

export function BottomTabBar({ nutritionEnabled }: BottomTabBarProps) {
  const pathname = usePathname();
  const { locale } = useLocale();
  const t = getCommonMessages(locale);

  const tabs: NavTabItem[] = [
    { href: "/", label: t.nav.today, icon: Sun },
    {
      href: "/trening",
      label: t.nav.workout,
      icon: Dumbbell,
      matchPrefix: "/trening",
    },
    { href: "/plan", label: t.nav.plan, icon: CalendarDays, matchPrefix: "/plan" },
    {
      href: "/postepy",
      label: t.nav.progress,
      icon: TrendingUp,
      matchPrefix: "/postepy",
    },
  ];

  if (nutritionEnabled) {
    tabs.push({
      href: "/zywienie",
      label: t.nav.nutrition,
      icon: Droplets,
      matchPrefix: "/zywienie",
    });
  }

  return (
    <nav
      aria-label={t.nav.primaryAriaLabel}
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-brass bg-monolith px-1.5 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] text-monolith-fg lg:static lg:inset-auto lg:z-auto lg:w-full lg:border-t lg:border-monolith-line lg:bg-transparent lg:px-0 lg:pt-4 lg:pb-0"
    >
      <div
        className={`mx-auto grid max-w-xl gap-0.5 lg:flex lg:max-w-none lg:flex-col lg:gap-1 ${
          nutritionEnabled ? "grid-cols-5" : "grid-cols-4"
        }`}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.matchPrefix
            ? pathname.startsWith(tab.matchPrefix)
            : pathname === tab.href;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-[var(--ui-radius-sm)] border px-1 py-1 text-[11px] font-semibold transition-colors lg:flex-row lg:justify-start lg:gap-3 lg:px-3.5 lg:py-2.5 lg:text-sm ${FOCUS_RING_CLASS} ${
                isActive
                  ? "border-[var(--ui-monolith-active-border)] bg-[var(--ui-monolith-active-bg)] text-monolith-fg lg:before:absolute lg:before:left-0 lg:before:h-6 lg:before:w-[3px] lg:before:bg-monolith-accent"
                  : "border-transparent text-monolith-muted hover:bg-white/10 hover:text-monolith-fg"
              }`}
            >
              <Icon
                className={`h-[1.15rem] w-[1.15rem] shrink-0 lg:h-[1.1rem] lg:w-[1.1rem] ${
                  isActive ? "text-monolith-accent" : "text-monolith-muted"
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
