"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowRightLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  Droplets,
  Dumbbell,
  HeartHandshake,
  Play,
  Plus,
  Sparkles,
} from "lucide-react";
import type { DailyNutritionSummaryDto } from "@/features/nutrition/contracts";
import { RESCUE_ENERGY_LABELS_PL } from "@/features/rescue/contracts";
import {
  DAY_TYPE_LABELS_PL,
  type WeeklyScheduleDto,
} from "@/features/schedule/contracts";
import type { TodayDashboardDto } from "@/features/today/contracts";

type TodayClientProps = {
  initialDashboard: TodayDashboardDto;
};

type ApiFailureShape = {
  ok: false;
  code: string;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

type ApiEnvelope<T> = { ok: true; data: T } | ApiFailureShape;

function formatTodayDatePl(isoDate: string): string {
  try {
    const parts = isoDate.split("-").map(Number);
    const dt = new Date(
      Date.UTC(parts[0] ?? 2026, (parts[1] ?? 1) - 1, parts[2] ?? 1)
    );
    return new Intl.DateTimeFormat("pl-PL", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    }).format(dt);
  } catch {
    return isoDate;
  }
}

export function TodayClient({ initialDashboard }: TodayClientProps) {
  const router = useRouter();

  const [override, setOverride] = useState<{
    sourceSnapshot: TodayDashboardDto;
    dashboard: TodayDashboardDto;
  } | null>(null);

  const dashboard =
    override && override.sourceSnapshot === initialDashboard
      ? override.dashboard
      : initialDashboard;

  const [showReschedulePicker, setShowReschedulePicker] = useState(false);
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [isAddingWater, setIsAddingWater] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { todaySchedule, featuredRescue, gamification, nutritionSummary } =
    dashboard;

  const weeklyTarget = Math.max(1, gamification.targetSessionsPerWeek);
  const weeklyDone = gamification.state.currentWeekSessions;
  const rhythmPct = Math.min(
    100,
    Math.round((Math.min(weeklyDone, weeklyTarget) / weeklyTarget) * 100)
  );

  const quickStartHref = todaySchedule.templateId
    ? `/trening?templateId=${encodeURIComponent(todaySchedule.templateId)}`
    : "/trening";

  async function handleQuickReschedule(toDay: number) {
    if (isRescheduling) return;
    setIsRescheduling(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/schedule/reschedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fromDay: todaySchedule.dayOfWeek,
          toDay,
        }),
      });
      const body = (await res.json()) as ApiEnvelope<{
        schedule: WeeklyScheduleDto;
        movedToDay: number;
      }>;

      if (!res.ok || !body.ok) {
        const failure = body as ApiFailureShape;
        setErrorMessage(
          failure.message ?? "Nie udało się przesunąć dzisiejszego treningu."
        );
        return;
      }

      const updatedToday = body.data.schedule.entries.find(
        (e) => e.dayOfWeek === todaySchedule.dayOfWeek
      );
      const targetDay = body.data.schedule.entries.find(
        (e) => e.dayOfWeek === toDay
      );

      setOverride({
        sourceSnapshot: initialDashboard,
        dashboard: {
          ...dashboard,
          todaySchedule: {
            ...dashboard.todaySchedule,
            dayType: updatedToday?.dayType ?? "REST",
            templateId: updatedToday?.templateId ?? null,
            templateNamePl: updatedToday?.templateNamePl ?? null,
            rescheduleTargets: [],
          },
        },
      });
      setShowReschedulePicker(false);
      setStatusMessage(
        `Przeniesiono trening na dzień ${targetDay?.dayLabelPl ?? ""} bez żadnej kary.`
      );
      router.refresh();
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setIsRescheduling(false);
    }
  }

  async function handleQuickWater(amountMl: number) {
    if (isAddingWater || !nutritionSummary) return;
    setIsAddingWater(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/nutrition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          logDate: nutritionSummary.logDate,
          waterMl: amountMl,
        }),
      });
      const body = (await res.json()) as ApiEnvelope<DailyNutritionSummaryDto>;
      if (!res.ok || !body.ok) {
        const failure = body as ApiFailureShape;
        setErrorMessage(
          failure.message ?? "Nie udało się zapisać nawodnienia."
        );
        return;
      }

      setOverride({
        sourceSnapshot: initialDashboard,
        dashboard: {
          ...dashboard,
          nutritionSummary: body.data,
        },
      });
      setStatusMessage(`Dodano +${amountMl} ml wody.`);
    } catch {
      setErrorMessage("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setIsAddingWater(false);
    }
  }

  const waterPct = nutritionSummary
    ? Math.min(
        100,
        Math.round(
          (nutritionSummary.totals.waterMl /
            Math.max(1, nutritionSummary.waterGoalMl)) *
            100
        )
      )
    : 0;
  const proteinPct = nutritionSummary
    ? Math.min(
        100,
        Math.round(
          (nutritionSummary.totals.proteinG /
            Math.max(1, nutritionSummary.proteinGoalG)) *
            100
        )
      )
    : 0;

  return (
    <div className="flex flex-col gap-5 pb-4">
      {/* Greeting & Calm Day Context */}
      <header className="flex flex-col gap-1">
        <p className="text-xs font-medium capitalize text-sage">
          {formatTodayDatePl(dashboard.localDate)}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          {dashboard.greetingPl}
        </h1>
        <p className="text-sm leading-relaxed text-muted">
          {dashboard.subtitlePl}
        </p>
      </header>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {errorMessage}
        </div>
      ) : null}

      {statusMessage ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl border border-sage/30 bg-sage/10 px-4 py-3 text-sm text-ink"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-sage"
            aria-hidden="true"
          />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {/* Today's Scheduled Focus */}
      <section
        aria-labelledby="today-schedule-heading"
        className="flex flex-col gap-4 rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-col gap-1">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-sage/15 px-3 py-1 text-xs font-medium text-sage">
              <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
              {todaySchedule.dayLabelPl} •{" "}
              {DAY_TYPE_LABELS_PL[todaySchedule.dayType]}
            </span>
            <h2
              id="today-schedule-heading"
              className="mt-1 text-lg font-semibold text-ink"
            >
              {todaySchedule.dayType === "TRAINING"
                ? (todaySchedule.templateNamePl ?? "Zaplanowany trening")
                : todaySchedule.dayType === "RECOVERY"
                  ? "Spokojna regeneracja i mobilność"
                  : "Dzień pełnego odpoczynku"}
            </h2>
          </div>

          {todaySchedule.hasCompletedSessionToday ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-sage/15 px-3 py-1 text-xs font-semibold text-sage">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Ukończono dziś
            </span>
          ) : todaySchedule.dayType === "TRAINING" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-3 py-1 tabular-nums text-xs font-medium text-muted">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {todaySchedule.preferredTime}
            </span>
          ) : null}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <Link
            href={quickStartHref}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-sage px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-opacity hover:opacity-95"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {todaySchedule.dayType === "TRAINING"
              ? "Rozpocznij trening"
              : "Przejdź do treningu"}
          </Link>

          {todaySchedule.dayType === "TRAINING" &&
          todaySchedule.rescheduleTargets.length > 0 ? (
            <button
              type="button"
              onClick={() => setShowReschedulePicker((prev) => !prev)}
              disabled={isRescheduling}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl border border-border-subtle bg-subtle px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-sage disabled:opacity-60"
            >
              <ArrowRightLeft
                className="h-4 w-4 text-sage"
                aria-hidden="true"
              />
              Przesuń trening
            </button>
          ) : (
            <Link
              href="/plan"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl border border-border-subtle bg-subtle px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-sage"
            >
              Plan tygodnia
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
        </div>

        {showReschedulePicker && todaySchedule.rescheduleTargets.length > 0 ? (
          <div className="rounded-2xl border border-sage/30 bg-canvas p-3.5">
            <p className="text-xs font-medium text-ink">
              Wybierz inny dzień w tym tygodniu — bez żadnej utraty serii:
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {todaySchedule.rescheduleTargets.map((target) => (
                <button
                  key={target.dayOfWeek}
                  type="button"
                  disabled={isRescheduling}
                  onClick={() => void handleQuickReschedule(target.dayOfWeek)}
                  className="inline-flex min-h-11 items-center rounded-xl border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:border-sage hover:bg-sage/10 disabled:opacity-60"
                >
                  {target.dayLabelPl} ({DAY_TYPE_LABELS_PL[target.dayType]})
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* Prominent 1-Tap Rescue Session Card */}
      <section
        aria-labelledby="today-rescue-heading"
        className="flex flex-col gap-3 rounded-3xl border border-clay/35 bg-surface p-5 shadow-sm"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-clay/15 text-clay">
            <HeartHandshake className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col gap-1">
            <h2
              id="today-rescue-heading"
              className="text-base font-semibold text-ink"
            >
              Brak czasu lub energii? Sesja ratunkowa (10–15 min)
            </h2>
            <p className="text-sm leading-relaxed text-muted">
              Spokojny zestaw bez sprzętu, który podtrzymuje Twój tygodniowy
              rytm i wycisza przypomnienia na dziś.
            </p>
          </div>
        </div>

        {featuredRescue ? (
          <div className="rounded-2xl border border-border-subtle bg-canvas p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink">
                {featuredRescue.titlePl}
              </p>
              <span className="tabular-nums text-xs font-medium text-muted">
                {featuredRescue.durationMinutes} min •{" "}
                {RESCUE_ENERGY_LABELS_PL[featuredRescue.energyLevel]}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">
              {featuredRescue.subtitlePl}
            </p>
          </div>
        ) : null}

        <Link
          href={
            featuredRescue
              ? `/ratunkowe?slug=${encodeURIComponent(featuredRescue.slug)}`
              : "/ratunkowe"
          }
          aria-label="Uruchom sesję ratunkową"
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-2xl bg-clay px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95"
        >
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
          {featuredRescue
            ? `Uruchom: ${featuredRescue.titlePl} (${featuredRescue.durationMinutes} min)`
            : "Wybierz sesję ratunkową"}
        </Link>

        {dashboard.rescueRoutines.length > 1 ? (
          <div className="flex flex-wrap gap-2">
            {dashboard.rescueRoutines
              .filter((r) => r.slug !== featuredRescue?.slug)
              .slice(0, 2)
              .map((routine) => (
                <Link
                  key={routine.id}
                  href={`/ratunkowe?slug=${encodeURIComponent(routine.slug)}`}
                  className="inline-flex min-h-11 items-center rounded-xl border border-border-subtle bg-subtle px-3 text-xs font-medium text-ink transition-colors hover:border-sage"
                >
                  {routine.titlePl} ({routine.durationMinutes} min)
                </Link>
              ))}
          </div>
        ) : null}
      </section>

      {/* Weekly Rhythm Summary (S8) */}
      <section
        aria-labelledby="today-rhythm-heading"
        className="flex flex-col gap-3 rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-sage" aria-hidden="true" />
            <h2
              id="today-rhythm-heading"
              className="text-base font-semibold text-ink"
            >
              Twój rytm tygodnia
            </h2>
          </div>
          <span className="tabular-nums text-sm font-semibold text-ink">
            {weeklyDone} / {weeklyTarget} sesje
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Postęp rytmu w tym tygodniu"
          aria-valuemin={0}
          aria-valuemax={weeklyTarget}
          aria-valuenow={Math.min(weeklyDone, weeklyTarget)}
          className="h-2.5 w-full overflow-hidden rounded-full bg-subtle"
        >
          <div
            className="h-full rounded-full bg-sage transition-all duration-300"
            style={{ width: `${rhythmPct}%` }}
          />
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {gamification.weekDays.map((day) => {
            const done = day.hasStandardSession || day.hasRescueSession;
            return (
              <div
                key={day.date}
                className={`flex flex-col items-center gap-1 rounded-2xl border py-2 text-center ${
                  day.isToday
                    ? "border-sage bg-sage/10"
                    : "border-border-subtle bg-canvas"
                }`}
              >
                <span className="text-[11px] font-medium text-muted">
                  {day.dayLabelPl}
                </span>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                    day.hasStandardSession
                      ? "bg-sage text-white"
                      : day.hasRescueSession
                        ? "bg-clay text-white"
                        : "bg-subtle text-muted"
                  }`}
                >
                  {done ? "✓" : "·"}
                </span>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <p className="tabular-nums text-xs text-muted">
            Spokojna seria:{" "}
            <span className="font-semibold text-ink">
              {gamification.state.weeklyStreakCount} tyg.
            </span>
          </p>
          <Link
            href="/rytm"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-sage hover:underline"
          >
            Rytm i odznaki
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* Conditional Nutrition & Hydration Card (Omitted completely when disabled) */}
      {dashboard.nutritionEnabled && nutritionSummary ? (
        <section
          aria-labelledby="today-nutrition-heading"
          className="flex flex-col gap-3 rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Droplets className="h-5 w-5 text-sage" aria-hidden="true" />
              <h2
                id="today-nutrition-heading"
                className="text-base font-semibold text-ink"
              >
                Nawodnienie i białko
              </h2>
            </div>
            <Link
              href="/zywienie"
              className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-sage hover:underline"
            >
              Dziennik
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-border-subtle bg-canvas p-3">
              <div className="flex items-baseline justify-between gap-2 tabular-nums">
                <span className="text-xs font-medium text-muted">Woda</span>
                <span className="text-sm font-semibold text-ink">
                  {nutritionSummary.totals.waterMl} /{" "}
                  {nutritionSummary.waterGoalMl} ml
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Nawodnienie dzisiaj"
                aria-valuemin={0}
                aria-valuemax={nutritionSummary.waterGoalMl}
                aria-valuenow={Math.min(
                  nutritionSummary.totals.waterMl,
                  nutritionSummary.waterGoalMl
                )}
                className="mt-2 h-2 w-full overflow-hidden rounded-full bg-subtle"
              >
                <div
                  className="h-full rounded-full bg-sage transition-all"
                  style={{ width: `${waterPct}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-canvas p-3">
              <div className="flex items-baseline justify-between gap-2 tabular-nums">
                <span className="text-xs font-medium text-muted">Białko</span>
                <span className="text-sm font-semibold text-ink">
                  {nutritionSummary.totals.proteinG} /{" "}
                  {nutritionSummary.proteinGoalG} g
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Białko dzisiaj"
                aria-valuemin={0}
                aria-valuemax={nutritionSummary.proteinGoalG}
                aria-valuenow={Math.min(
                  nutritionSummary.totals.proteinG,
                  nutritionSummary.proteinGoalG
                )}
                className="mt-2 h-2 w-full overflow-hidden rounded-full bg-subtle"
              >
                <div
                  className="h-full rounded-full bg-clay transition-all"
                  style={{ width: `${proteinPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={isAddingWater}
              onClick={() => void handleQuickWater(250)}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-subtle px-4 text-sm font-semibold text-ink tabular-nums transition-colors hover:border-sage disabled:opacity-60"
            >
              <Plus className="h-4 w-4 text-sage" aria-hidden="true" />
              +250 ml
            </button>
            <button
              type="button"
              disabled={isAddingWater}
              onClick={() => void handleQuickWater(500)}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-sage px-4 text-sm font-semibold text-white tabular-nums transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              +500 ml
            </button>
          </div>
        </section>
      ) : null}

      {/* Active Workout Templates */}
      <section
        aria-labelledby="today-templates-heading"
        className="flex flex-col gap-3 rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Dumbbell className="h-5 w-5 text-sage" aria-hidden="true" />
            <h2
              id="today-templates-heading"
              className="text-base font-semibold text-ink"
            >
              Twoje plany treningowe
            </h2>
          </div>
          <Link
            href="/trening"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-sage hover:underline"
          >
            Wszystkie
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {dashboard.activeTemplates.length === 0 ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-border-subtle bg-canvas p-4">
            <p className="text-sm text-muted">
              Nie masz jeszcze zapisanych planów. Możesz rozpocząć pusty trening
              i dodawać ćwiczenia w trakcie.
            </p>
            <Link
              href="/trening"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border-subtle bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-sage"
            >
              <Dumbbell className="h-4 w-4 text-sage" aria-hidden="true" />
              Otwórz dziennik treningu
            </Link>
          </div>
        ) : (
          <ul className="flex flex-col gap-2.5">
            {dashboard.activeTemplates.slice(0, 4).map((tpl) => (
              <li
                key={tpl.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-canvas p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">
                    {tpl.namePl}
                  </p>
                  <p className="mt-0.5 tabular-nums text-xs text-muted">
                    ~{tpl.estimatedMinutes} min • {tpl.exerciseCount} ćw.
                  </p>
                </div>
                <Link
                  href={`/trening?templateId=${encodeURIComponent(tpl.id)}`}
                  aria-label={`Rozpocznij plan: ${tpl.namePl}`}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-sage px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-95"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Start
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
