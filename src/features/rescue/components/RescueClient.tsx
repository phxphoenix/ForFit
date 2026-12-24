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
  RESCUE_ENERGY_LABELS_PL,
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
  const storageKey = useMemo(() => getRescuePlayerStorageKey(userId), [userId]);
  const player = useRescueIntervalPlayer(routines, storageKey);

  const matchedInitialRoutine = useMemo(() => {
    if (!initialSlug) {
      return null;
    }
    return routines.find((r) => r.slug === initialSlug) ?? null;
  }, [routines, initialSlug]);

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
    return routines.find((r) => r.id === selectedRoutineId) ?? null;
  }, [routines, selectedRoutineId, matchedInitialRoutine]);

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
        setErrorMessage(
          !payload.ok
            ? payload.message
            : "Nie udało się zapisać sesji ratunkowej. Spróbuj ponownie."
        );
        return;
      }

      player.clear();
      setNotesPl("");
      setCompletedResult(payload.data);
    } catch {
      setErrorMessage(
        "Brak połączenia z serwerem. Twoja sesja pozostaje w pamięci urządzenia."
      );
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
          alt="Półmroczna komnata oddechu z kobaltową ścianą, kanałem wodnym, trawertynowym blokiem i ciepłą szczeliną światła"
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
              <span>Komnata Oddechu · Plan awaryjny bez presji</span>
            </p>
            <h1 className="font-display text-[clamp(2rem,4.4vw,3.25rem)] font-bold leading-[1.04] tracking-[-0.03em] text-monolith-fg">
              Sesje ratunkowe
            </h1>
            <p className="max-w-[54ch] text-sm leading-relaxed text-monolith-muted sm:text-[0.96rem]">
              10–15 minut spokojnego ruchu na dni z mniejszą ilością czasu lub
              energii. Każda ukończona sesja utrzymuje Twój tygodniowy rytm.
            </p>
          </div>
          {isPlayerActive && player.routine ? (
            <p className="tabular-nums font-mono text-xs font-medium tracking-[0.06em] text-monolith-brass">
              {player.routine.titlePl} · {player.routine.durationMinutes} min ·
              Krok {player.stepIndex + 1} z {player.totalSteps}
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
            aria-label="Podsumowanie ukończonej sesji ratunkowej"
            className="flex flex-col gap-5"
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--ui-radius-sm)] border border-status-ok-border bg-status-ok-bg text-status-ok">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-status-ok">
                  Rytm utrzymany
                </p>
                <h2 className="font-display text-xl font-bold tracking-[-0.02em] text-ink">
                  Brawo! Sesja ratunkowa zaliczona
                </h2>
                <p className="text-sm text-muted">
                  {completedResult.session.titlePl} ·{" "}
                  <span className="tabular-nums font-mono">
                    {Math.max(
                      1,
                      Math.round(completedResult.session.durationSec / 60)
                    )}{" "}
                    min
                  </span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-surface-tinted p-3.5">
                <StatFigure
                  label="Sesje w tym tygodniu"
                  value={completedResult.gamification.currentWeekSessions}
                />
              </div>
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-surface-tinted p-3.5">
                <StatFigure
                  label="Seria tygodniowa"
                  value={completedResult.gamification.weeklyStreakCount}
                  unit="tyg."
                />
              </div>
            </div>

            <StatusBanner tone="success">
              Dzisiejsze przypomnienia zostały wyciszone. Dobra robota w zgodzie
              z własnym tempem.
            </StatusBanner>

            <div className="flex flex-wrap gap-3">
              <EditorialLinkButton
                href="/"
                variant="primary"
                className="flex-1"
              >
                Wróć na Dzisiaj
              </EditorialLinkButton>
              <EditorialLinkButton
                href="/rytm"
                variant="secondary"
                className="flex-1"
              >
                Zobacz Twój rytm
              </EditorialLinkButton>
            </div>
          </section>
        </EditorialSurface>
      ) : null}

      {isPlayerActive && player.routine && player.currentStep ? (
        <section
          aria-label={`Aktywny odtwarzacz sesji: ${player.routine.titlePl}`}
          className="flex flex-col gap-5"
        >
          {/* Calm Amber Breathing-Slit Horizon Indicator & Monumental Countdown */}
          <div className="flex flex-col gap-4 rounded-[var(--ui-radius-sm)] border border-monolith-line border-t-2 border-t-monolith-brass bg-basalt p-5 text-monolith-fg shadow-[var(--ui-shadow-sm)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-monolith-accent">
                {player.status === "completed"
                  ? "Wszystkie kroki zakończone"
                  : player.currentStep.kind === "REST"
                    ? "Odpoczynek · Spokojny oddech"
                    : "Wdech nosem · 4 s · Pauza · 2 s · Wydech · 6 s"}
              </span>
              <span className="tabular-nums font-mono text-xs font-medium text-monolith-muted">
                Krok {player.stepIndex + 1} z {player.totalSteps}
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
                    ? "Wszystkie kroki zakończone"
                    : player.status === "paused"
                      ? "Wstrzymano"
                      : player.wakeLockActive
                        ? "Ekran utrzymywany aktywny"
                        : "Timer oparty na zegarze systemowym"}
                </p>
              </div>
              <EditorialBadge
                tone={player.currentStep.kind === "REST" ? "warm" : "accent"}
              >
                {player.currentStep.kind === "REST" ? "Odpoczynek" : "Ruch"}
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
                  <span className="truncate">Poprzedni krok</span>
                </ActionButton>

                {player.status === "running" ? (
                  <button
                    type="button"
                    onClick={player.pause}
                    className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[var(--ui-radius-sm)] border border-terracotta bg-terracotta px-3 text-sm font-semibold text-primary-fg transition-opacity hover:opacity-95 ${FOCUS_RING_CLASS}`}
                  >
                    <Pause className="h-4 w-4" aria-hidden="true" />
                    Pauza
                  </button>
                ) : player.status === "paused" ? (
                  <ActionButton variant="primary" onClick={player.resume}>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Wznów
                  </ActionButton>
                ) : (
                  <div className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--ui-radius-sm)] border border-status-ok-border bg-status-ok-bg px-3 text-sm font-semibold text-status-ok">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Gotowe
                  </div>
                )}

                <ActionButton
                  variant="secondary"
                  onClick={player.nextStep}
                  disabled={player.status === "completed"}
                  className="px-2.5"
                >
                  <span className="truncate">Pomiń krok</span>
                  <ChevronRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </ActionButton>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="rescue-notes-input"
                  className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted"
                >
                  Krótka notatka (opcjonalnie)
                </label>
                <EditorialInput
                  id="rescue-notes-input"
                  type="text"
                  value={notesPl}
                  onChange={(e) => setNotesPl(e.target.value)}
                  maxLength={500}
                  placeholder="Jak się czujesz po sesji?"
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
                  {isSubmitting
                    ? "Zapisywanie sesji..."
                    : "Zakończ i zalicz rytm"}
                </ActionButton>

                <ActionButton
                  variant="quiet"
                  onClick={player.clear}
                  disabled={isSubmitting}
                  className="w-full"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Przerwij bez zapisu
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
                  Przebieg sesji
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
                          {step.kind === "REST" ? "Odpoczynek" : step.cuePl}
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
              aria-label={`Wybrana sesja: ${selectedRoutine.titlePl}`}
            >
              <EditorialSurface
                variant="accent"
                padding="lg"
                className="flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <EditorialBadge tone="accent">Polecana na teraz</EditorialBadge>
                  <span className="tabular-nums font-mono text-xs font-medium text-muted">
                    {selectedRoutine.durationMinutes} min ·{" "}
                    {RESCUE_ENERGY_LABELS_PL[selectedRoutine.energyLevel]}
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
                    Kroków w sekwencji: {selectedRoutine.steps.length}
                  </span>
                  <ActionButton
                    variant="primary"
                    onClick={() => handleStartRoutine(selectedRoutine)}
                    className="w-full sm:w-auto"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Rozpocznij sesję ratunkową
                  </ActionButton>
                </div>
              </EditorialSurface>
            </section>
          ) : null}

          <section
            aria-label="Dostępne sesje ratunkowe"
            className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3"
          >
            {routines.map((routine) => {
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
                        {RESCUE_ENERGY_LABELS_PL[routine.energyLevel]}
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
                            + jeszcze {routine.steps.length - 2}{" "}
                            {routine.steps.length - 2 === 1 ? "krok" : "kroki"}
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
                        Rozpocznij sesję ratunkową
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
