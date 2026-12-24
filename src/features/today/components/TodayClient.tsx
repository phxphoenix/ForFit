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
import {
  ActionButton,
  EditorialBadge,
  EditorialLinkButton,
  EditorialSurface,
  StatusBanner,
} from "@/components/ui/editorial-primitives";
import {
  FOCUS_RING_CLASS,
  GENERATED_ASSETS,
} from "@/components/ui/theme-constants";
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

type MonolithRole = "done" | "strength" | "recovery" | "rest";

const MONOLITH_MEDIA: Record<
  MonolithRole,
  {
    readonly src: string;
    readonly labelPl: string;
    readonly barClass: string;
  }
> = {
  done: {
    src: GENERATED_ASSETS.monolithDone,
    labelPl: "Ukończony",
    barClass: "bg-status-ok",
  },
  strength: {
    src: GENERATED_ASSETS.monolithStrength,
    labelPl: "Filar Siły",
    barClass: "bg-primary",
  },
  recovery: {
    src: GENERATED_ASSETS.monolithRecovery,
    labelPl: "Regeneracja",
    barClass: "bg-terracotta",
  },
  rest: {
    src: GENERATED_ASSETS.monolithRest,
    labelPl: "Cisza",
    barClass: "bg-brass",
  },
};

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

function resolveMonolithRole(
  day: TodayDashboardDto["gamification"]["weekDays"][number],
  todaySchedule: TodayDashboardDto["todaySchedule"]
): MonolithRole {
  if (day.hasStandardSession || day.hasRescueSession) {
    return "done";
  }
  if (day.isToday) {
    if (todaySchedule.dayType === "TRAINING") return "strength";
    if (todaySchedule.dayType === "RECOVERY") return "recovery";
    return "rest";
  }
  const rescheduleMatch = todaySchedule.rescheduleTargets.find(
    (t) => t.dayOfWeek === day.dayOfWeek
  );
  if (rescheduleMatch) {
    return rescheduleMatch.dayType === "RECOVERY" ? "recovery" : "rest";
  }
  if (day.dayOfWeek === 0 || day.dayOfWeek === 2 || day.dayOfWeek === 4) {
    return "strength";
  }
  if (day.dayOfWeek === 5) {
    return "recovery";
  }
  return "rest";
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
  const [selectedDayOfWeek, setSelectedDayOfWeek] = useState<number>(
    initialDashboard.todaySchedule.dayOfWeek
  );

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

  const todayFocusTitle =
    todaySchedule.dayType === "TRAINING"
      ? (todaySchedule.templateNamePl ?? "Zaplanowany trening")
      : todaySchedule.dayType === "RECOVERY"
        ? "Spokojna regeneracja i mobilność"
        : "Dzień pełnego odpoczynku";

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

  const waterGoalMl = nutritionSummary
    ? Math.max(1, nutritionSummary.waterGoalMl)
    : 2200;
  const waterPct = nutritionSummary
    ? Math.min(
        100,
        Math.round((nutritionSummary.totals.waterMl / waterGoalMl) * 100)
      )
    : 0;
  // Cap visual water level inside the carved basin so the brass goal line sits at ~86% height
  const cisternWaterVisualPct = Math.min(94, Math.round(waterPct * 0.86));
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

  const selectedDay =
    gamification.weekDays.find((d) => d.dayOfWeek === selectedDayOfWeek) ??
    gamification.weekDays.find((d) => d.isToday) ??
    gamification.weekDays[0];
  const selectedDayRole = selectedDay
    ? resolveMonolithRole(selectedDay, todaySchedule)
    : "rest";

  const waterNotches = [
    waterGoalMl,
    Math.round(waterGoalMl * 0.75),
    Math.round(waterGoalMl * 0.5),
    Math.round(waterGoalMl * 0.25),
  ];

  return (
    <div className="flex flex-col gap-6 pb-6">
      {/* Feedback Banners */}
      {errorMessage ? (
        <StatusBanner tone="danger" role="alert">
          <span>{errorMessage}</span>
        </StatusBanner>
      ) : null}

      {statusMessage ? (
        <StatusBanner tone="success" role="status">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            {statusMessage}
          </span>
        </StatusBanner>
      ) : null}

      {/* Architectural Hero Pavilion — Dziedziniec Światła */}
      <article
        aria-labelledby="today-greeting-heading"
        className="relative flex min-h-[22rem] flex-col overflow-hidden rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas shadow-[var(--ui-shadow-lg)] lg:min-h-[25rem]"
      >
        <img
          src={GENERATED_ASSETS.chamberDzisiaj}
          alt="Sklepiony łuk pawilonu z jasnego tynku wapiennego, płaszczyzna terakoty, ściana pruskiego błękitu i basen bazaltowy"
          className="absolute inset-0 h-full w-full object-cover object-[62%_center]"
        />

        <div className="relative z-10 flex flex-1 flex-col justify-between gap-6 bg-[linear-gradient(180deg,var(--ui-hero-scrim-a)_0%,var(--ui-hero-scrim-b)_64%,var(--ui-hero-scrim-c)_100%)] p-5 sm:p-7 md:bg-[linear-gradient(96deg,var(--ui-hero-scrim-a)_0%,var(--ui-hero-scrim-b)_46%,var(--ui-hero-scrim-c)_78%,transparent_100%)]">
          <div className="flex max-w-[32rem] flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-terracotta tabular-nums">
                {formatTodayDatePl(dashboard.localDate)} ·{" "}
                {gamification.currentIsoWeek}
              </p>
              {todaySchedule.hasCompletedSessionToday ? (
                <EditorialBadge tone="ok">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Ukończono dziś
                </EditorialBadge>
              ) : null}
            </div>

            <h1
              id="today-greeting-heading"
              className="font-display text-[clamp(2.1rem,4.6vw,3.5rem)] font-extrabold leading-[1.02] tracking-[-0.03em] text-[var(--ui-hero-fg)]"
            >
              {dashboard.greetingPl}
            </h1>

            <p className="max-w-[46ch] text-sm leading-relaxed text-[var(--ui-hero-muted)] sm:text-[0.95rem]">
              {dashboard.subtitlePl}
            </p>

            {/* Today's Session Focus */}
            <div className="mt-2 flex flex-col gap-1 border-l-2 border-brass pl-3.5">
              <div className="flex flex-wrap items-center gap-2 font-mono text-xs font-medium text-[var(--ui-hero-muted)]">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  {todaySchedule.dayLabelPl} ·{" "}
                  {DAY_TYPE_LABELS_PL[todaySchedule.dayType]}
                </span>
                {!todaySchedule.hasCompletedSessionToday &&
                todaySchedule.dayType === "TRAINING" ? (
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {todaySchedule.preferredTime}
                  </span>
                ) : null}
              </div>
              <h2
                id="today-schedule-heading"
                className="font-display text-[clamp(1.25rem,2.3vw,1.65rem)] font-bold leading-tight tracking-[-0.02em] text-[var(--ui-hero-fg)]"
              >
                {todayFocusTitle}
              </h2>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <EditorialLinkButton href={quickStartHref} variant="primary">
                <Play className="h-4 w-4" aria-hidden="true" />
                {todaySchedule.dayType === "TRAINING"
                  ? "Rozpocznij trening"
                  : "Przejdź do treningu"}
              </EditorialLinkButton>

              {todaySchedule.dayType === "TRAINING" &&
              todaySchedule.rescheduleTargets.length > 0 ? (
                <ActionButton
                  variant="secondary"
                  onClick={() => setShowReschedulePicker((prev) => !prev)}
                  disabled={isRescheduling}
                  aria-expanded={showReschedulePicker}
                >
                  <ArrowRightLeft className="h-4 w-4" aria-hidden="true" />
                  Przesuń trening
                </ActionButton>
              ) : (
                <EditorialLinkButton href="/plan" variant="secondary">
                  Plan tygodnia
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </EditorialLinkButton>
              )}
            </div>

            {showReschedulePicker &&
            todaySchedule.rescheduleTargets.length > 0 ? (
              <div className="max-w-[34rem] rounded-[var(--ui-radius-sm)] border border-brass bg-surface/95 p-4 shadow-[var(--ui-shadow-sm)]">
                <p className="text-xs font-semibold text-ink">
                  Wybierz inny dzień w tym tygodniu — bez żadnej utraty serii:
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {todaySchedule.rescheduleTargets.map((target) => (
                    <ActionButton
                      key={target.dayOfWeek}
                      variant="secondary"
                      disabled={isRescheduling}
                      onClick={() =>
                        void handleQuickReschedule(target.dayOfWeek)
                      }
                    >
                      {target.dayLabelPl} ({DAY_TYPE_LABELS_PL[target.dayType]})
                    </ActionButton>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </article>

      {/* Asymmetric Editorial Split (7 / 5) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.38fr_1fr] lg:items-start">
        {/* Left Column: 7-Pillar Sculptural Monolith Colonnade + Rescue Sanctuary */}
        <div className="flex flex-col gap-6">
          {/* 7-Pillar Sculptural Monolith Colonnade */}
          <EditorialSurface
            variant="slab"
            padding="none"
            className="overflow-hidden"
          >
            <section aria-labelledby="today-rhythm-heading">
              <img
                src={GENERATED_ASSETS.colonnadeRhythm}
                alt="Siedem filarów kolumnady trawertynowej rzucających równoległe cienie na ścianę terakotową"
                className="h-24 w-full border-b-2 border-brass object-cover object-[center_42%]"
              />

              <div className="flex flex-col gap-4 p-5">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
                      Kolumnada 7 filarów
                    </p>
                    <h2
                      id="today-rhythm-heading"
                      className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
                    >
                      Twój rytm tygodnia ·{" "}
                      <span className="tabular-nums font-mono text-base font-semibold text-primary">
                        {weeklyDone} / {weeklyTarget} sesje
                      </span>
                    </h2>
                  </div>

                  <EditorialLinkButton href="/rytm" variant="secondary">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Rytm i odznaki
                  </EditorialLinkButton>
                </div>

                <div
                  role="progressbar"
                  aria-label="Postęp rytmu w tym tygodniu"
                  aria-valuemin={0}
                  aria-valuemax={weeklyTarget}
                  aria-valuenow={Math.min(weeklyDone, weeklyTarget)}
                  className="h-2 w-full overflow-hidden rounded-[var(--ui-radius-sm)] bg-subtle"
                >
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${rhythmPct}%` }}
                  />
                </div>

                {/* 7 Monolith Pillars (Mon–Sun) */}
                <div
                  role="group"
                  aria-label="Siedem dni tygodnia"
                  className="grid grid-cols-7 gap-1.5 rounded-[var(--ui-radius-sm)] border border-hairline bg-surface-tinted p-2.5 sm:gap-2.5 sm:p-3.5"
                >
                  {gamification.weekDays.map((day) => {
                    const role = resolveMonolithRole(day, todaySchedule);
                    const media = MONOLITH_MEDIA[role];
                    const isSelected = selectedDayOfWeek === day.dayOfWeek;

                    return (
                      <button
                        key={day.date}
                        type="button"
                        aria-pressed={isSelected}
                        aria-label={`${day.dayLabelPl}: ${media.labelPl}${day.isToday ? " (dzisiaj)" : ""}`}
                        onClick={() => setSelectedDayOfWeek(day.dayOfWeek)}
                        className={`group flex min-h-11 cursor-pointer flex-col items-center gap-1.5 rounded-[var(--ui-radius-sm)] p-0.5 text-ink transition-transform hover:-translate-y-0.5 ${FOCUS_RING_CLASS}`}
                      >
                        <div
                          className={`relative aspect-[3/4] w-full overflow-hidden rounded-[2px] border bg-canvas transition-all ${
                            day.isToday
                              ? "border-terracotta ring-2 ring-terracotta/85"
                              : isSelected
                                ? "border-brass ring-2 ring-brass/70"
                                : "border-hairline"
                          }`}
                        >
                          <img
                            src={media.src}
                            alt=""
                            aria-hidden="true"
                            className="h-full w-full object-cover object-[center_54%] transition-transform duration-300 group-hover:scale-105"
                          />
                          <span
                            aria-hidden="true"
                            className={`absolute inset-x-0 bottom-0 h-1 ${media.barClass}`}
                          />
                        </div>

                        <span className="inline-flex items-center gap-1">
                          {day.isToday ? (
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-terracotta"
                            />
                          ) : null}
                          <span
                            className={`font-mono text-[11px] font-semibold uppercase tracking-[0.04em] ${
                              day.isToday
                                ? "text-terracotta underline underline-offset-2"
                                : "text-muted"
                            }`}
                          >
                            {day.dayLabelPl}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Colonnade Legend & Selected Day Detail */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3 text-xs text-muted">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-[1px] bg-status-ok"
                      />
                      Ukończony
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-[1px] bg-primary"
                      />
                      Filar Siły
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-[1px] bg-terracotta"
                      />
                      Regeneracja
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="h-2.5 w-2.5 rounded-[1px] border border-border-subtle bg-surface"
                      />
                      Cisza
                    </span>
                  </div>

                  {selectedDay ? (
                    <span className="font-mono text-xs font-medium text-ink tabular-nums">
                      {selectedDay.dayLabelPl}:{" "}
                      {MONOLITH_MEDIA[selectedDayRole].labelPl}
                      {selectedDay.isToday ? " · Dziś" : ""}
                    </span>
                  ) : null}
                </div>
              </div>
            </section>
          </EditorialSurface>

          {/* Tactile Rescue Sanctuary Teaser */}
          <section
            aria-labelledby="today-rescue-heading"
            className="relative overflow-hidden rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-basalt shadow-[var(--ui-shadow-sm)]"
          >
            <img
              src={GENERATED_ASSETS.sanctuaryRescue}
              alt="Spokojne sanktuarium z ciemnego kobaltu, tafli wody i bursztynowej szczeliny świetlnej"
              className="absolute inset-0 h-full w-full object-cover object-right"
            />
            <div className="relative z-10 flex flex-col gap-4 bg-[linear-gradient(96deg,rgb(14_23_40/0.94)_0%,rgb(14_23_40/0.84)_58%,rgb(14_23_40/0.38)_100%)] p-5 text-monolith-fg sm:p-6">
              <div className="flex flex-col gap-1.5">
                <p className="font-mono text-xs font-semibold uppercase tracking-[0.12em] text-monolith-brass">
                  Nisza Ratunkowa · Komnata Oddechu
                </p>
                <h2
                  id="today-rescue-heading"
                  className="font-display text-xl font-bold leading-snug tracking-[-0.02em] text-monolith-fg"
                >
                  Brak czasu lub energii? Sesja ratunkowa (10–15 min)
                </h2>
                <p className="max-w-[46ch] text-sm leading-relaxed text-monolith-muted">
                  Spokojny zestaw bez sprzętu, który podtrzymuje Twój tygodniowy
                  rytm i wycisza przypomnienia na dziś bez poczucia winy.
                </p>
              </div>

              {featuredRescue ? (
                <div className="rounded-[var(--ui-radius-sm)] border border-monolith-line bg-monolith-deep/75 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-monolith-fg">
                      {featuredRescue.titlePl}
                    </p>
                    <span className="font-mono text-xs font-medium text-monolith-brass tabular-nums">
                      {featuredRescue.durationMinutes} min ·{" "}
                      {RESCUE_ENERGY_LABELS_PL[featuredRescue.energyLevel]}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-monolith-muted">
                    {featuredRescue.subtitlePl}
                  </p>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center gap-2.5">
                <Link
                  href={
                    featuredRescue
                      ? `/ratunkowe?slug=${encodeURIComponent(featuredRescue.slug)}`
                      : "/ratunkowe"
                  }
                  aria-label="Uruchom sesję ratunkową"
                  className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-[var(--ui-radius-sm)] border-[1.5px] border-monolith-brass bg-monolith-deep/80 px-4 text-sm font-semibold text-monolith-fg transition-colors hover:bg-monolith-accent/25 ${FOCUS_RING_CLASS}`}
                >
                  <HeartHandshake className="h-4 w-4" aria-hidden="true" />
                  {featuredRescue
                    ? `Uruchom: ${featuredRescue.titlePl} (${featuredRescue.durationMinutes} min)`
                    : "Wybierz sesję ratunkową"}
                </Link>

                {dashboard.rescueRoutines.length > 1
                  ? dashboard.rescueRoutines
                      .filter((r) => r.slug !== featuredRescue?.slug)
                      .slice(0, 2)
                      .map((routine) => (
                        <Link
                          key={routine.id}
                          href={`/ratunkowe?slug=${encodeURIComponent(routine.slug)}`}
                          className={`inline-flex min-h-11 items-center rounded-[var(--ui-radius-sm)] border border-monolith-line bg-monolith-deep/60 px-3 text-xs font-medium text-monolith-fg transition-colors hover:border-monolith-brass ${FOCUS_RING_CLASS}`}
                        >
                          {routine.titlePl} ({routine.durationMinutes} min)
                        </Link>
                      ))
                  : null}
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Conditional Scarpa Water Cistern + Daily Balance Ledger + Templates */}
        <div className="flex flex-col gap-6">
          {/* Conditional Carlo Scarpa Travertine Water Cistern (Completely omitted when disabled) */}
          {dashboard.nutritionEnabled && nutritionSummary ? (
            <EditorialSurface variant="slab" padding="md">
              <section
                aria-labelledby="today-nutrition-heading"
                className="flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
                      Cysterna Wody · Scarpa
                    </p>
                    <h2
                      id="today-nutrition-heading"
                      className="flex items-center gap-2 font-display text-xl font-bold tracking-[-0.02em] text-ink"
                    >
                      <Droplets
                        className="h-5 w-5 text-primary"
                        aria-hidden="true"
                      />
                      Nawodnienie i białko
                    </h2>
                  </div>

                  <EditorialLinkButton href="/zywienie" variant="quiet">
                    Dziennik
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </EditorialLinkButton>
                </div>

                {/* Scarpa Photographic Stepped Travertine Basin */}
                <div
                  aria-live="polite"
                  className="grid grid-cols-[minmax(0,1fr)_3.75rem] overflow-hidden rounded-[2px] border border-border-subtle bg-surface"
                >
                  <div className="relative aspect-[16/9] min-h-[11.5rem] overflow-hidden bg-subtle">
                    <img
                      src={GENERATED_ASSETS.scarpaCisternBasin}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 h-full w-full object-fill"
                    />

                    {/* Recessed water cavity with translucent water & brass goal line */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[11.2%_7.3%_8.8%_7.4%] overflow-hidden"
                    >
                      <div className="absolute inset-x-0 top-[14%] border-t-2 border-dashed border-brass/90" />
                      <div
                        className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,rgb(48_112_138/0.72)_0%,rgb(24_68_96/0.82)_42%,rgb(15_39_64/0.9)_100%)] transition-all duration-500"
                        style={{ height: `${cisternWaterVisualPct}%` }}
                      />
                      <div
                        className="absolute inset-x-0 bottom-0 border-t-2 border-monolith-fg/80 bg-[linear-gradient(180deg,rgb(218_242_246/0.4)_0%,transparent_36%)] transition-all duration-500"
                        style={{ height: `${cisternWaterVisualPct}%` }}
                      />
                    </div>

                    {/* High-contrast HUD readout */}
                    <div className="pointer-events-none absolute inset-x-[9%] top-[14%] z-10 flex flex-wrap items-center justify-between gap-1.5">
                      <span className="rounded-[2px] border border-brass-soft border-l-[3px] border-l-brass bg-surface/95 px-2.5 py-1 font-mono text-xs font-semibold text-ink tabular-nums shadow-[var(--ui-shadow-sm)]">
                        {nutritionSummary.totals.waterMl} /{" "}
                        {nutritionSummary.waterGoalMl} ml
                      </span>
                      {waterPct >= 100 ? (
                        <EditorialBadge tone="ok">
                          Cel osiągnięty
                        </EditorialBadge>
                      ) : null}
                    </div>
                  </div>

                  {/* Stepped Brass Measurement Scale */}
                  <div
                    aria-hidden="true"
                    className="flex flex-col justify-between border-l border-hairline bg-surface-tinted px-1.5 py-2.5 text-right font-mono text-[11px] tabular-nums text-muted"
                  >
                    {waterNotches.map((notch, idx) => (
                      <span
                        key={notch}
                        className={
                          idx === 0 ? "font-semibold text-brass" : undefined
                        }
                      >
                        {notch}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Accessible Hydration & Protein Progress Readouts */}
                <div className="flex flex-col gap-3">
                  <div
                    role="progressbar"
                    aria-label="Nawodnienie dzisiaj"
                    aria-valuemin={0}
                    aria-valuemax={nutritionSummary.waterGoalMl}
                    aria-valuenow={Math.min(
                      nutritionSummary.totals.waterMl,
                      nutritionSummary.waterGoalMl
                    )}
                    className="h-1.5 w-full overflow-hidden rounded-[var(--ui-radius-sm)] bg-subtle"
                  >
                    <div
                      className="h-full bg-primary transition-all duration-300"
                      style={{ width: `${waterPct}%` }}
                    />
                  </div>

                  <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas p-3">
                    <div className="flex items-baseline justify-between gap-2 tabular-nums">
                      <span className="font-mono text-xs font-medium uppercase tracking-[0.08em] text-muted">
                        Białko
                      </span>
                      <span className="font-mono text-sm font-semibold text-ink">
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
                      className="mt-2 h-1.5 w-full overflow-hidden rounded-[var(--ui-radius-sm)] bg-subtle"
                    >
                      <div
                        className="h-full bg-terracotta transition-all duration-300"
                        style={{ width: `${proteinPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <ActionButton
                    variant="secondary"
                    disabled={isAddingWater}
                    onClick={() => void handleQuickWater(250)}
                    className="tabular-nums"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    +250 ml
                  </ActionButton>
                  <ActionButton
                    variant="primary"
                    disabled={isAddingWater}
                    onClick={() => void handleQuickWater(500)}
                    className="tabular-nums"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    +500 ml
                  </ActionButton>
                </div>
              </section>
            </EditorialSurface>
          ) : null}

          {/* Ruled Daily Balance Ledger */}
          <EditorialSurface variant="slab" padding="md">
            <section
              aria-labelledby="today-balance-heading"
              className="flex flex-col gap-3"
            >
              <div className="flex flex-col gap-0.5">
                <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
                  Biuro Rytmu
                </p>
                <h2
                  id="today-balance-heading"
                  className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
                >
                  Dzisiejsza równowaga
                </h2>
              </div>

              <dl className="divide-y divide-hairline">
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <dt className="text-sm font-semibold text-ink">
                      Ukończone sesje w tygodniu
                    </dt>
                    <dd className="text-xs text-muted">
                      Cisza i regeneracja też budują filar
                    </dd>
                  </div>
                  <dd className="font-mono text-base font-semibold text-primary tabular-nums">
                    {weeklyDone} / {weeklyTarget}
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <dt className="text-sm font-semibold text-ink">
                      Spokojna seria tygodniowa
                    </dt>
                    <dd className="text-xs text-muted tabular-nums">
                      Najdłuższa: {gamification.state.longestWeeklyStreak} tyg.
                    </dd>
                  </div>
                  <dd className="font-mono text-base font-semibold text-ink tabular-nums">
                    {gamification.state.weeklyStreakCount} tyg.
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <dt className="text-sm font-semibold text-ink">
                      Łącznie ukończonych sesji
                    </dt>
                    <dd className="text-xs text-muted tabular-nums">
                      W tym ratunkowe: {gamification.state.totalRescueSessions}
                    </dd>
                  </div>
                  <dd className="font-mono text-base font-semibold text-ink tabular-nums">
                    {gamification.state.totalSessionsCompleted}
                  </dd>
                </div>
              </dl>
            </section>
          </EditorialSurface>

          {/* Active Workout Templates Quick-Start List */}
          <EditorialSurface variant="slab" padding="md">
            <section
              aria-labelledby="today-templates-heading"
              className="flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
                    Plany w pawilonie
                  </p>
                  <h2
                    id="today-templates-heading"
                    className="flex items-center gap-2 font-display text-xl font-bold tracking-[-0.02em] text-ink"
                  >
                    <Dumbbell
                      className="h-5 w-5 text-primary"
                      aria-hidden="true"
                    />
                    Twoje plany treningowe
                  </h2>
                </div>

                <EditorialLinkButton href="/trening" variant="quiet">
                  Wszystkie
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </EditorialLinkButton>
              </div>

              {dashboard.activeTemplates.length === 0 ? (
                <div className="flex flex-col gap-3 rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas p-4">
                  <p className="text-sm leading-relaxed text-muted">
                    Komnata czeka na pierwszy ślad. Możesz rozpocząć pusty
                    trening i dodawać ćwiczenia w trakcie.
                  </p>
                  <EditorialLinkButton href="/trening" variant="secondary">
                    <Dumbbell className="h-4 w-4" aria-hidden="true" />
                    Otwórz dziennik treningu
                  </EditorialLinkButton>
                </div>
              ) : (
                <ul className="divide-y divide-hairline">
                  {dashboard.activeTemplates.slice(0, 4).map((tpl) => (
                    <li
                      key={tpl.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">
                          {tpl.namePl}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-muted tabular-nums">
                          ~{tpl.estimatedMinutes} min · {tpl.exerciseCount} ćw.
                        </p>
                      </div>
                      <EditorialLinkButton
                        href={`/trening?templateId=${encodeURIComponent(tpl.id)}`}
                        aria-label={`Rozpocznij plan: ${tpl.namePl}`}
                        variant="primary"
                        className="shrink-0 px-3.5 text-xs"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Start
                      </EditorialLinkButton>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </EditorialSurface>
        </div>
      </div>
    </div>
  );
}
