"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  HeartHandshake,
  Leaf,
  Settings,
  Sparkles,
} from "lucide-react";

const QUICK_LINKS = [
  { href: "/ratunkowe", label: "Ratunkowe", icon: HeartHandshake },
  { href: "/cwiczenia", label: "Ćwiczenia", icon: BookOpen },
  { href: "/rytm", label: "Rytm", icon: Sparkles },
  { href: "/ustawienia", label: "Ustawienia", icon: Settings },
] as const;

export function TopQuickNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-border-subtle bg-canvas/95 backdrop-blur-md pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-2 px-4 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center gap-2 rounded-xl pr-2 text-base font-semibold tracking-tight text-ink"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-sage text-white">
              <Leaf className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>ForFit</span>
          </Link>

          <span className="text-xs font-medium text-muted">
            Spokojny rytm ruchu
          </span>
        </div>

        <nav
          aria-label="Szybkie skróty"
          className="grid grid-cols-4 gap-1.5"
        >
          {QUICK_LINKS.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? "border-sage bg-sage/12 text-sage"
                    : "border-border-subtle bg-surface text-muted hover:border-sage/50 hover:text-ink"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
