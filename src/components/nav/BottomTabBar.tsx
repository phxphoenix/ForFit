"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Droplets,
  Dumbbell,
  Home,
  TrendingUp,
} from "lucide-react";

type BottomTabBarProps = {
  nutritionEnabled: boolean;
};

type NavTabItem = {
  href: string;
  label: string;
  icon: typeof Home;
  matchPrefix?: string;
};

export function BottomTabBar({ nutritionEnabled }: BottomTabBarProps) {
  const pathname = usePathname();

  const tabs: NavTabItem[] = [
    { href: "/", label: "Dziś", icon: Home },
    { href: "/trening", label: "Trening", icon: Dumbbell, matchPrefix: "/trening" },
    { href: "/plan", label: "Plan", icon: CalendarDays, matchPrefix: "/plan" },
    { href: "/postepy", label: "Postępy", icon: TrendingUp, matchPrefix: "/postepy" },
  ];

  if (nutritionEnabled) {
    tabs.push({
      href: "/zywienie",
      label: "Żywienie",
      icon: Droplets,
      matchPrefix: "/zywienie",
    });
  }

  return (
    <nav
      aria-label="Nawigacja główna"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border-subtle bg-surface/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div
        className={`mx-auto grid max-w-xl ${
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
              className={`flex min-h-11 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-xs font-medium transition-colors ${
                isActive ? "text-sage" : "text-muted hover:text-ink"
              }`}
            >
              <Icon
                className={`h-5 w-5 ${isActive ? "text-sage" : "text-muted"}`}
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
