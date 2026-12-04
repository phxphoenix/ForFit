"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  HeartHandshake,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Sprout,
} from "lucide-react";
import type { GamificationOverviewDto } from "@/features/gamification/contracts";

type GamificationClientProps = {
  initialOverview: GamificationOverviewDto;
};

type ApiResponseShape =
  | { ok: true; data: GamificationOverviewDto }
  | { ok: false; code: string; message: string };

function renderBadgeIcon(iconKey: string, earned: boolean) {
  const cls = `h-5 w-5 shrink-0 ${earned ? "text-sage" : "text-muted"}`;
  switch (iconKey) {
    case "sprout":
      return <Sprout className={cls} aria-hidden="true" />;
    case "calendar-check":
      return <CalendarCheck className={cls} aria-hidden="true" />;
    case "heart-handshake":
      return <HeartHandshake className={cls} aria-hidden="true" />;
    case "refresh-cw":
      return <RefreshCw className={cls} aria-hidden="true" />;
    case "arrow-left-right":
      return <ArrowLeftRight className={cls} aria-hidden="true" />;
    case "award":
    default:
      return <Award className={cls} aria-hidden="true" />;
  }
}

function formatPlDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("pl-PL", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(isoString));
  } catch {
    return isoString.slice(0, 10);
  }
}

function formatWeeksPl(count: number): string {
  if (count === 1) return "1 tydzień";
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} tygodnie`;
  }
  return `${count} tygodni`;
}

export function GamificationClient({
  initialOverview,
}: GamificationClientProps) {
  const [overview, setOverview] =
    useState<GamificationOverviewDto>(initialOverview);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { state, targetSessionsPerWeek, currentIsoWeek, badges, challenges, weekDays } =
    overview;

  const progressRatio = Math.min(
    100,
    Math.round(
      (Math.min(state.currentWeekSessions, targetSessionsPerWeek) /
        Math.max(1, targetSessionsPerWeek)) *
        100
    )
  );
  const goalReachedThisWeek =
    state.currentWeekSessions >= targetSessionsPerWeek;
  const earnedCount = badges.filter((b) => b.earned).length;

  async function handleRefresh() {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/gamification", { method: "GET" });
      const body = (await res.json()) as ApiResponseShape;
      if (!res.ok || !body.ok) {
        setErrorMessage(
          !body.ok && body.message
            ? body.message
            : "Nie udało się odświeżyć podsumowania rytmu."
        );
        return;
      }
      setOverview(body.data);
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setIsRefreshing(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Twój rytm i odznaki
          </h1>
          <p className="text-sm text-muted">
            Spokojna konsekwencja bez presji — liczy się rytm całego tygodnia.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          aria-label="Odśwież rytm"
          className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-2xl border border-border-subtle bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:bg-subtle disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span className="hidden sm:inline">Odśwież</span>
        </button>
      </header>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      {/* Weekly Rhythm Progress */}
      <section
        aria-labelledby="rytm-weekly-heading"
        className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm"
      >
        <div className="flex items-baseline justify-between gap-2">
          <div>
            <h2
              id="rytm-weekly-heading"
              className="text-base font-semibold text-ink"
            >
              Rytm tego tygodnia
            </h2>
            <p className="text-xs text-muted tabular-nums">
              Tydzień ISO {currentIsoWeek}
            </p>
          </div>
          <p className="text-2xl font-semibold text-ink tabular-nums">
            {state.currentWeekSessions} / {targetSessionsPerWeek}
          </p>
        </div>

        <div
          role="progressbar"
          aria-label="Postęp tygodniowego rytmu"
          aria-valuemin={0}
          aria-valuemax={targetSessionsPerWeek}
          aria-valuenow={Math.min(
            state.currentWeekSessions,
            targetSessionsPerWeek
          )}
          className="mt-3 h-3 w-full overflow-hidden rounded-full bg-subtle"
        >
          <div
            className="h-full rounded-full bg-sage transition-all duration-300"
            style={{ width: `${progressRatio}%` }}
          />
        </div>

        <p className="mt-2.5 text-sm text-ink">
          {goalReachedThisWeek
            ? "Cel tygodnia został osiągnięty — czas na spokojną regenerację."
            : `Zostało jeszcze ${targetSessionsPerWeek - state.currentWeekSessions} ${
                targetSessionsPerWeek - state.currentWeekSessions === 1
                  ? "spotkanie"
                  : "spotkania"
              } z ruchem w tym tygodniu.`}
        </p>

        {/* 7-day Monday-Sunday activity dots */}
        <div
          aria-label="Aktywność w poszczególnych dniach tygodnia"
          className="mt-4 grid grid-cols-7 gap-1.5"
        >
          {weekDays.map((day) => {
            const hasAny = day.hasStandardSession || day.hasRescueSession;
            return (
              <div
                key={day.date}
                className={`flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-2 text-center ${
                  day.isToday
                    ? "border-sage bg-sage/10"
                    : "border-border-subtle bg-canvas"
                }`}
              >
                <span className="text-xs font-medium text-muted">
                  {day.dayLabelPl}
                </span>
                <span
                  aria-label={
                    day.hasStandardSession
                      ? `${day.dayLabelPl}: ukończony trening`
                      : day.hasRescueSession
                        ? `${day.dayLabelPl}: ukończona sesja ratunkowa`
                        : `${day.dayLabelPl}: regeneracja lub dzień wolny`
                  }
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                    day.hasStandardSession
                      ? "bg-sage text-white"
                      : day.hasRescueSession
                        ? "bg-clay text-white"
                        : "bg-subtle text-muted"
                  }`}
                >
                  {hasAny ? "✓" : "·"}
                </span>
              </div>
            );
          })}
        </div>

        {/* Recovery-aware explanation */}
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-border-subtle bg-canvas px-3.5 py-3">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-sage"
            aria-hidden="true"
          />
          <ul className="flex flex-col gap-1 text-xs leading-relaxed text-muted">
            <li>
              Dni odpoczynku i regeneracji nigdy nie przerywają Twojej serii.
            </li>
            <li>
              10–15 minutowe{" "}
              <strong className="font-medium text-ink">Sesje ratunkowe</strong>{" "}
              wliczają się do celu tygodnia i chronią rytm w słabszy dzień.
            </li>
            <li>
              Pojedynczy opuszczony trening możesz bez stresu nadrobić w innym
              dniu tego samego tygodnia.
            </li>
          </ul>
        </div>
      </section>

      {/* Streak & Lifetime Summary */}
      <section
        aria-label="Podsumowanie serii i sesji"
        className="grid grid-cols-2 gap-3"
      >
        <div className="rounded-3xl border border-border-subtle bg-surface p-4 shadow-sm">
          <p className="text-xs font-medium text-muted">
            Aktualna seria rytmu
          </p>
          <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">
            {formatWeeksPl(state.weeklyStreakCount)}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            Rekord: {formatWeeksPl(state.longestWeeklyStreak)}
          </p>
        </div>

        <div className="rounded-3xl border border-border-subtle bg-surface p-4 shadow-sm">
          <p className="text-xs font-medium text-muted">Ukończone sesje</p>
          <p className="mt-1 text-2xl font-semibold text-ink tabular-nums">
            {state.totalSessionsCompleted}
          </p>
          <p className="mt-1 text-xs text-muted tabular-nums">
            W tym ratunkowe: {state.totalRescueSessions}
          </p>
        </div>
      </section>

      {/* Weekly Challenges */}
      <section
        aria-labelledby="rytm-challenges-heading"
        className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-clay" aria-hidden="true" />
          <h2
            id="rytm-challenges-heading"
            className="text-base font-semibold text-ink"
          >
            Łagodne wyzwania tygodnia
          </h2>
        </div>

        <div className="mt-3 flex flex-col gap-3">
          {challenges.map((challenge) => {
            const pct = Math.min(
              100,
              Math.round(
                (Math.min(challenge.currentCount, challenge.targetCount) /
                  Math.max(1, challenge.targetCount)) *
                  100
              )
            );
            const done = challenge.completedAt !== null;
            return (
              <div
                key={challenge.id}
                className="rounded-2xl border border-border-subtle bg-canvas p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {challenge.titlePl}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {challenge.descriptionPl}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums ${
                      done
                        ? "bg-sage/15 text-sage"
                        : "bg-subtle text-muted"
                    }`}
                  >
                    {done
                      ? "Ukończone"
                      : `${challenge.currentCount} / ${challenge.targetCount}`}
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-subtle">
                  <div
                    className="h-full rounded-full bg-sage transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Badges */}
      <section
        aria-labelledby="rytm-badges-heading"
        className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm"
      >
        <div className="flex items-baseline justify-between gap-2">
          <h2
            id="rytm-badges-heading"
            className="text-base font-semibold text-ink"
          >
            Spokojne odznaki
          </h2>
          <span className="text-xs font-medium text-muted tabular-nums">
            {earnedCount} / {badges.length}
          </span>
        </div>

        <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {badges.map((badge) => (
            <li
              key={badge.id}
              className={`flex items-start gap-3 rounded-2xl border p-3.5 ${
                badge.earned
                  ? "border-sage/40 bg-sage/10"
                  : "border-border-subtle bg-canvas opacity-75"
              }`}
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  badge.earned ? "bg-surface" : "bg-subtle"
                }`}
              >
                {renderBadgeIcon(badge.iconKey, badge.earned)}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium text-ink">
                    {badge.titlePl}
                  </p>
                  {badge.earned ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-sage"
                      aria-hidden="true"
                    />
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">
                  {badge.descriptionPl}
                </p>
                <p className="mt-1 text-[11px] font-medium text-muted">
                  {badge.earned && badge.awardedAt
                    ? `Zdobyta: ${formatPlDate(badge.awardedAt)}`
                    : "Do zdobycia w swoim tempie"}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Helpful actions */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <Link
          href="/ratunkowe"
          className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-sage px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-95"
        >
          Sesja ratunkowa (10–15 min)
        </Link>
        <Link
          href="/ustawienia"
          className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-border-subtle bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-subtle"
        >
          Cel tygodnia w ustawieniach
        </Link>
      </div>
    </div>
  );
}
