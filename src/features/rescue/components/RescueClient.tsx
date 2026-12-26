"use client";

import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pause,
  Play,
  Sparkles,
  Wind,
  X,
} from "lucide-react";
import { ExerciseIllustration } from "@/features/exercises/components/ExerciseIllustration";
import {
  getRescuePlayerStorageKey,
  type CompleteRescueResultDto,
  type RescueRoutineDto,
} from "@/features/rescue/contracts";
import { useRescueIntervalPlayer } from "@/features/rescue/hooks/useRescueIntervalPlayer";
import { formatMmSs } from "@/features/workouts/components/RestTimerBar";
import type { ApiResponse } from "@/lib/api";
import {
  ActionButton,
  EditorialBadge,
  EditorialInput,
  EditorialLinkButton,
  EditorialSurface,
  StatFigure,
  StatusBanner,
} from "@/components/ui/editorial-primitives";
import {
  FOCUS_RING_CLASS,
  GENERATED_ASSETS,
} from "@/components/ui/theme-constants";
import { useLocale } from "@/lib/i18n";
import {
  getRescueEnergyLabel,
  localizeRescueRoutine,
} from "@/lib/i18n/catalog";
import { getRescueMessages } from "@/lib/i18n/messages/rescue";

type RescueClientProps = {
  userId: string;
  routines: RescueRoutineDto[];
  initialSlug?: string | null;
};

export function RescueClient({
  userId,
  routines,
  initialSlug = null,
}: RescueClientProps) {
  const { locale } = useLocale();
  const t = getRescueMessages(locale);

  const localizedRoutines = useMemo(
    () => routines.map((routine) => localizeRescueRoutine(routine, locale)),
    [routines, locale]
  );

  const storageKey = useMemo(() => getRescuePlayerStorageKey(userId), [userId]);
  const player = useRescueIntervalPlayer(localizedRoutines, storageKey);

  const matchedInitialRoutine = useMemo(() => {
    if (!initialSlug) {
      return null;
    }
    return localizedRoutines.find((r) => r.slug === initialSlug) ?? null;
  }, [localizedRoutines, initialSlug]);

  const [selectedRoutineId, setSelectedRoutineId] = useState<string | null>(
    () => matchedInitialRoutine?.id ?? null
  );
  const [notesPl, setNotesPl] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedResult, setCompletedResult] =
    useState<CompleteRescueResultDto | null>(null);

  const selectedRoutine = useMemo(() => {
    if (!selectedRoutineId) {
      return matchedInitialRoutine;
    }
    return localizedRoutines.find((r) => r.id === selectedRoutineId) ?? null;
  }, [localizedRoutines, selectedRoutineId, matchedInitialRoutine]);

  function handleStartRoutine(routine: RescueRoutineDto) {
    setErrorMessage(null);
    setCompletedResult(null);
    setNotesPl("");
    setSelectedRoutineId(routine.id);
    player.startRoutine(routine);
  }

  async function handleCompleteSession() {
    if (!player.routine || isSubmitting) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const elapsedSec = Math.min(7200, Math.max(1, player.getElapsedSec()));
      const response = await fetch("/api/rescue/complete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          routineId: player.routine.id,
          durationSec: elapsedSec,
          notesPl: notesPl.trim() || undefined,
        }),
      });

      const payload =
        (await response.json()) as ApiResponse<CompleteRescueResultDto>;
      if (!response.ok || !payload.ok) {
        setErrorMessage(!payload.ok ? payload.message : t.errors.saveFailed);
        return;
      }

      player.clear();
      setNotesPl("");
      setCompletedResult(payload.data);
    } catch {
      setErrorMessage(t.errors.networkError);
    } finally {
      setIsSubmitting(false);
    }
  }

  const isPlayerActive =
    player.status !== "idle" &&
    player.routine !== null &&
    player.currentStep !== null;

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Twilight Zumthor Sanctuary Hero Banner */}
      <header className="relative overflow-hidden rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-monolith-brass bg-basalt shadow-[var(--ui-shadow-sm)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={GENERATED_ASSETS.sanctuaryRescue}
          alt={t.hero.imageAlt}
          className="absolute inset-0 h-full w-full object-cover object-right"
        />
        {/* Warm amber recessed slit ambient glow */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 right-4 h-24 w-44 -translate-y-1/2 rounded-full bg-monolith-accent/25 blur-2xl ${
            isPlayerActive && player.status === "running"
              ? "motion-safe:animate-pulse"
              : ""
          }`}
        />
        {/* Calibrated twilight gradient scrim preserving >= 4.5:1 parchment legibility */}
        <div className="relative z-[1] flex min-h-56 flex-col justify-between gap-4 bg-gradient-to-r from-basalt/95 via-basalt/80 to-basalt/20 p-6 sm:min-h-64 sm:p-8">
          <div className="flex max-w-xl flex-col gap-2">
            <p className="inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-[0.12em] text-monolith-accent">
              <Wind className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.hero.eyebrow}</span>
            </p>
            <h1 className="font-display text-[clamp(2rem,4.4vw,3.25rem)] font-bold leading-[1.04] tracking-[-0.03em] text-monolith-fg">
              {t.hero.title}
            </h1>
            <p className="max-w-[54ch] text-sm leading-relaxed text-monolith-muted sm:text-[0.96rem]">
              {t.hero.lead}
            </p>
          </div>
          {isPlayerActive && player.routine ? (
            <p className="tabular-nums font-mono text-xs font-medium tracking-[0.06em] text-monolith-brass">
              {t.hero.activeSummary(
                player.routine.titlePl,
                player.routine.durationMinutes,
                player.totalSteps
              )}
            </p>
          ) : null}
        </div>
      </header>

      {errorMessage ? (
        <StatusBanner tone="danger" role="alert">
          {errorMessage}
        </StatusBanner>
      ) : null}

      {completedResult ? (
        <EditorialSurface
          variant="raised"
          padding="lg"
          className="flex flex-col gap-5"
        >
          <section
            aria-label={t.completed.regionAria}
            className="flex flex-col gap-5"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--ui-radius-sm)] border border-status-ok-border bg-status-ok-bg text-status-ok">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-status-ok">
                  {t.completed.eyebrow}
                </p>
                <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-ink">
                  {t.completed.title}
                </h2>
                <p className="text-sm text-muted">
                  {completedResult.session.titlePl} ·{" "}
                  <span className="tabular-nums font-mono">
                    {Math.max(
                      1,
                      Math.round(completedResult.session.durationSec / 60)
                    )}{" "}
                    {t.completed.minutesUnit}
                  </span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-surface-tinted p-3.5">
                <StatFigure
                  label={t.completed.weekSessionsLabel}
                  value={completedResult.gamification.currentWeekSessions}
                />
              </div>
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-surface-tinted p-3.5">
                <StatFigure
                  label={t.completed.streakLabel}
                  value={completedResult.gamification.weeklyStreakCount}
                  unit={t.completed.streakUnit}
                />
              </div>
            </div>

            <StatusBanner tone="success">
              {t.completed.remindersSilenced}
            </StatusBanner>

            <div className="flex flex-wrap gap-3">
              <EditorialLinkButton
                href="/"
                variant="primary"
                className="flex-1"
              >
                {t.completed.backToToday}
              </EditorialLinkButton>
              <EditorialLinkButton
                href="/rytm"
                variant="secondary"
                className="flex-1"
              >
                {t.completed.viewRhythm}
              </EditorialLinkButton>
            </div>
          </section>
        </EditorialSurface>
      ) : null}

      {isPlayerActive && player.routine && player.currentStep ? (
        <section
          aria-label={t.player.regionAria(player.routine.titlePl)}
          className="flex flex-col gap-5"
        >
          {/* Calm Amber Breathing-Slit Horizon Indicator & Monumental Countdown */}
          <div className="flex flex-col gap-4 rounded-[var(--ui-radius-sm)] border border-monolith-line border-t-2 border-t-monolith-brass bg-basalt p-5 text-monolith-fg shadow-[var(--ui-shadow-sm)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-monolith-accent">
                {player.status === "completed"
                  ? t.player.allStepsDone
                  : player.currentStep.kind === "REST"
                    ? t.player.restBanner
                    : t.player.breathCue}
              </span>
              <span className="tabular-nums font-mono text-xs font-medium text-monolith-muted">
                {t.player.stepCounter(player.stepIndex + 1, player.totalSteps)}
              </span>
            </div>

            {/* Recessed horizontal amber breathing light-slit */}
            <div
              aria-hidden="true"
              className="flex h-2.5 w-full items-center justify-center overflow-hidden rounded-full bg-monolith-fg/10"
            >
              <div
                className={`h-full w-3/4 rounded-full bg-gradient-to-r from-transparent via-monolith-accent to-transparent transition-opacity duration-500 ${
                  player.status === "running"
                    ? "opacity-95 motion-safe:animate-pulse"
                    : "opacity-45"
                }`}
              />
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <p
                  aria-live="polite"
                  className="tabular-nums font-mono text-[clamp(2.5rem,6vw,3.75rem)] font-semibold leading-none tracking-[-0.03em] text-monolith-fg"
                >
                  {formatMmSs(player.remainingSec)}
                </p>
                <p className="text-xs text-monolith-muted">
                  {player.status === "completed"
                    ? t.player.allStepsDone
                    : player.status === "paused"
                      ? t.player.paused
                      : player.wakeLockActive
                        ? t.player.wakeLockActive
                        : t.player.wallClockHint}
                </p>
              </div>
              <EditorialBadge
                tone={player.currentStep.kind === "REST" ? "warm" : "accent"}
              >
                {player.currentStep.kind === "REST"
                  ? t.player.restBadge
                  : t.player.workBadge}
              </EditorialBadge>
            </div>

            {/* Overall session progress bar */}
            <div
              aria-hidden="true"
              className="h-1.5 w-full overflow-hidden rounded-full bg-monolith-fg/15"
            >
              <div
                className="h-full rounded-full bg-monolith-brass transition-[width] duration-300"
                style={{
                  width: `${Math.round(player.overallProgressRatio * 100)}%`,
                }}
              />
            </div>
          </div>

          {/* Asymmetric 7/5 Architectural Split: Current Step Stage + Serene Step List */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <EditorialSurface
              variant="slab"
              padding="lg"
              className="flex flex-col gap-5 lg:col-span-7"
            >
              <div className="flex flex-col items-center gap-4 rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas p-5 text-center">
                <ExerciseIllustration
                  svgPoseKey={player.currentStep.svgPoseKey}
                  titlePl={player.currentStep.titlePl}
                  locale={locale}
                  className="h-36 w-52"
                />

                <div className="flex flex-col gap-1.5">
                  <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-ink sm:text-2xl">
                    {player.currentStep.titlePl}
                  </h2>
                  <p className="max-w-[48ch] text-sm leading-relaxed text-muted">
                    {player.currentStep.cuePl}
                  </p>
                </div>
              </div>

              {/* Step & playback controls */}
              <div className="grid grid-cols-3 gap-2">
                <ActionButton
                  variant="secondary"
                  onClick={player.prevStep}
                  disabled={player.stepIndex === 0}
                  className="px-2.5"
                >
                  <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.player.prevStep}</span>
                </ActionButton>

                {player.status === "running" ? (
                  <button
                    type="button"
                    onClick={player.pause}
                    className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--ui-radius-sm)] border border-terracotta bg-terracotta px-3 text-sm font-semibold text-primary-fg transition-opacity hover:opacity-95 ${FOCUS_RING_CLASS}`}
                  >
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    {t.player.pause}
                  </button>
                ) : player.status === "paused" ? (
                  <ActionButton variant="primary" onClick={player.resume}>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    {t.player.resume}
                  </ActionButton>
                ) : (
                  <div className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--ui-radius-sm)] border border-status-ok-border bg-status-ok-bg px-3 text-sm font-semibold text-status-ok">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    {t.player.done}
                  </div>
                )}

                <ActionButton
                  variant="secondary"
                  onClick={player.nextStep}
                  disabled={player.status === "completed"}
                  className="px-2.5"
                >
                  <span className="truncate">{t.player.nextStep}</span>
                  <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </ActionButton>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="rescue-notes-input"
                  className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted"
                >
                  {t.player.notesLabel}
                </label>
                <EditorialInput
                  id="rescue-notes-input"
                  type="text"
                  value={notesPl}
                  onChange={(e) => setNotesPl(e.target.value)}
                  maxLength={500}
                  placeholder={t.player.notesPlaceholder}
                />
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <ActionButton
                  variant="primary"
                  onClick={() => void handleCompleteSession()}
                  disabled={isSubmitting}
                  className="w-full text-base"
                >
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  {isSubmitting ? t.player.saving : t.player.completeAndCredit}
                </ActionButton>

                <ActionButton
                  variant="quiet"
                  onClick={player.clear}
                  disabled={isSubmitting}
                  className="w-full"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  {t.player.discardWithoutSaving}
                </ActionButton>
              </div>
            </EditorialSurface>

            {/* Serene Step List */}
            <EditorialSurface
              variant="slab"
              padding="none"
              className="flex flex-col overflow-hidden lg:col-span-5"
            >
              <div className="border-b border-hairline px-5 py-3.5">
                <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
                  {t.player.sequenceEyebrow}
                </p>
                <h3 className="mt-0.5 font-display text-base font-semibold text-ink">
                  {player.routine.titlePl}
                </h3>
              </div>
              <ol className="divide-y divide-hairline">
                {player.routine.steps.map((step, index) => {
                  const isCurrent =
                    index === player.stepIndex && player.status !== "completed";
                  const isDone =
                    index < player.stepIndex || player.status === "completed";

                  return (
                    <li
                      key={`${step.titlePl}-${index}`}
                      aria-current={isCurrent ? "step" : undefined}
                      className={`grid grid-cols-[2.25rem_minmax(0,1fr)_auto] items-center gap-3 border-l-4 px-4 py-3.5 transition-colors ${
                        isCurrent
                          ? "border-l-terracotta bg-accent-soft"
                          : isDone
                            ? "border-l-status-ok bg-surface"
                            : "border-l-transparent bg-surface"
                      }`}
                    >
                      <span
                        className={`tabular-nums inline-flex h-7 w-7 items-center justify-center rounded-[var(--ui-radius-sm)] font-mono text-xs font-semibold ${
                          isDone
                            ? "bg-status-ok-bg text-status-ok"
                            : isCurrent
                              ? "bg-primary text-primary-fg"
                              : "bg-surface-tinted text-muted"
                        }`}
                      >
                        {isDone ? (
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          String(index + 1).padStart(2, "0")
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">
                          {step.titlePl}
                        </p>
                        <p className="truncate text-xs text-muted">
                          {step.kind === "REST"
                            ? t.player.restShort
                            : step.cuePl}
                        </p>
                      </div>
                      <span className="tabular-nums font-mono text-xs font-medium text-muted">
                        {formatMmSs(step.durationSec)}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </EditorialSurface>
          </div>
        </section>
      ) : (
        <>
          {selectedRoutine ? (
            <section
              aria-label={t.catalog.selectedRegionAria(selectedRoutine.titlePl)}
            >
              <EditorialSurface
                variant="accent"
                padding="lg"
                className="flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <EditorialBadge tone="accent">
                    {t.catalog.recommendedBadge}
                  </EditorialBadge>
                  <span className="tabular-nums font-mono text-xs font-medium text-muted">
                    {selectedRoutine.durationMinutes} min ·{" "}
                    {getRescueEnergyLabel(selectedRoutine.energyLevel, locale)}
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-ink">
                    {selectedRoutine.titlePl}
                  </h2>
                  <p className="max-w-[60ch] text-sm leading-relaxed text-muted">
                    {selectedRoutine.subtitlePl}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="tabular-nums font-mono text-xs text-muted">
                    {t.catalog.stepsCountLabel(selectedRoutine.steps.length)}
                  </span>
                  <ActionButton
                    variant="primary"
                    onClick={() => handleStartRoutine(selectedRoutine)}
                    className="w-full sm:w-auto"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    {t.catalog.startRoutine}
                  </ActionButton>
                </div>
              </EditorialSurface>
            </section>
          ) : null}

          <section
            aria-label={t.catalog.availableRegionAria}
            className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          >
            {localizedRoutines.map((routine) => {
              const isSelected = selectedRoutine?.id === routine.id;
              return (
                <article key={routine.id} className="flex">
                  <EditorialSurface
                    variant={isSelected ? "raised" : "slab"}
                    padding="md"
                    className={`flex w-full flex-col gap-4 ${
                      isSelected ? "border-primary/45" : ""
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <EditorialBadge tone="neutral" className="tabular-nums">
                        <Clock
                          className="h-3.5 w-3.5 text-primary"
                          aria-hidden="true"
                        />
                        {routine.durationMinutes} min
                      </EditorialBadge>
                      <EditorialBadge
                        tone={routine.energyLevel === "LOW" ? "ok" : "warm"}
                      >
                        {getRescueEnergyLabel(routine.energyLevel, locale)}
                      </EditorialBadge>
                    </div>

                    <div className="flex flex-col gap-1">
                      <h2 className="font-display text-lg font-semibold leading-snug tracking-[-0.015em] text-ink">
                        {routine.titlePl}
                      </h2>
                      <p className="text-sm leading-relaxed text-muted">
                        {routine.subtitlePl}
                      </p>
                    </div>

                    {routine.steps.length > 0 ? (
                      <ul className="flex flex-col gap-1 border-t border-hairline pt-3 text-xs text-muted">
                        {routine.steps.slice(0, 2).map((step, idx) => (
                          <li
                            key={`${routine.id}-preview-${idx}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="truncate">
                              {String(idx + 1).padStart(2, "0")}. {step.titlePl}
                            </span>
                            <span className="tabular-nums shrink-0 font-mono">
                              {formatMmSs(step.durationSec)}
                            </span>
                          </li>
                        ))}
                        {routine.steps.length > 2 ? (
                          <li className="tabular-nums font-mono text-[0.72rem] text-muted">
                            {t.catalog.moreSteps(routine.steps.length - 2)}
                          </li>
                        ) : null}
                      </ul>
                    ) : null}

                    <div className="mt-auto pt-2">
                      <ActionButton
                        variant={isSelected ? "primary" : "secondary"}
                        onClick={() => handleStartRoutine(routine)}
                        className="w-full"
                      >
                        <Play className="h-4 w-4" aria-hidden="true" />
                        {t.catalog.startRoutine}
                      </ActionButton>
                    </div>
                  </EditorialSurface>
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
