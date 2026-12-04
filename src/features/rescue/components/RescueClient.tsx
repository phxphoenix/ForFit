"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  HeartHandshake,
  Pause,
  Play,
  Sparkles,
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

      const payload = (await response.json()) as ApiResponse<CompleteRescueResultDto>;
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
    <div className="flex flex-col gap-5 pb-8">
      <header className="flex flex-col gap-1">
        <div className="flex items-center gap-2 text-xs font-medium text-sage">
          <HeartHandshake className="h-4 w-4" aria-hidden="true" />
          <span>Plan awaryjny bez presji</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Sesje ratunkowe
        </h1>
        <p className="text-sm text-muted">
          10–15 minut spokojnego ruchu na dni z mniejszą ilością czasu lub energii.
          Każda ukończona sesja utrzymuje Twój tygodniowy rytm.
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

      {completedResult ? (
        <section
          aria-label="Podsumowanie ukończonej sesji ratunkowej"
          className="flex flex-col gap-4 rounded-3xl border border-sage/40 bg-surface p-5 shadow-sm"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage/15 text-sage">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold text-ink">
                Brawo! Sesja ratunkowa zaliczona
              </h2>
              <p className="text-sm text-muted">
                {completedResult.session.titlePl} •{" "}
                <span className="tabular-nums">
                  {Math.max(1, Math.round(completedResult.session.durationSec / 60))} min
                </span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-subtle/70 p-3">
              <p className="text-xs text-muted">Sesje w tym tygodniu</p>
              <p className="mt-1 tabular-nums text-xl font-semibold text-ink">
                {completedResult.gamification.currentWeekSessions}
              </p>
            </div>
            <div className="rounded-2xl bg-subtle/70 p-3">
              <p className="text-xs text-muted">Seria tygodniowa</p>
              <p className="mt-1 tabular-nums text-xl font-semibold text-sage">
                {completedResult.gamification.weeklyStreakCount} tyg.
              </p>
            </div>
          </div>

          <p className="rounded-2xl border border-border-subtle bg-canvas px-4 py-3 text-sm text-muted">
            Dzisiejsze przypomnienia zostały wyciszone. Dobra robota w zgodzie z
            własnym tempem.
          </p>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-sage px-4 text-sm font-semibold text-white transition-opacity hover:opacity-95"
            >
              Wróć na Dzisiaj
            </Link>
            <Link
              href="/rytm"
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border-subtle bg-subtle px-4 text-sm font-medium text-ink transition-colors hover:border-sage"
            >
              Zobacz Twój rytm
            </Link>
          </div>
        </section>
      ) : null}

      {isPlayerActive && player.routine && player.currentStep ? (
        <section
          aria-label={`Aktywny odtwarzacz sesji: ${player.routine.titlePl}`}
          className="flex flex-col gap-4 rounded-3xl border border-sage/40 bg-surface p-5 shadow-sm"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <p className="tabular-nums text-xs font-medium text-sage">
                Krok {player.stepIndex + 1} z {player.totalSteps}
              </p>
              <h2 className="text-lg font-semibold text-ink">
                {player.routine.titlePl}
              </h2>
            </div>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                player.currentStep.kind === "REST"
                  ? "bg-clay/15 text-clay"
                  : "bg-sage/15 text-sage"
              }`}
            >
              {player.currentStep.kind === "REST" ? "Odpoczynek" : "Ruch"}
            </span>
          </div>

          {/* Overall progress bar */}
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-subtle"
            aria-hidden="true"
          >
            <div
              className="h-full rounded-full bg-sage transition-[width] duration-300"
              style={{ width: `${Math.round(player.overallProgressRatio * 100)}%` }}
            />
          </div>

          <div className="flex flex-col items-center gap-4 rounded-2xl bg-canvas p-4 text-center">
            <ExerciseIllustration
              svgPoseKey={player.currentStep.svgPoseKey}
              titlePl={player.currentStep.titlePl}
              className="h-32 w-40"
            />

            <div className="flex flex-col gap-1">
              <h3 className="text-xl font-semibold text-ink">
                {player.currentStep.titlePl}
              </h3>
              <p className="text-sm leading-relaxed text-muted">
                {player.currentStep.cuePl}
              </p>
            </div>

            <div className="flex flex-col items-center gap-1">
              <p
                aria-live="polite"
                className="tabular-nums text-4xl font-semibold tracking-tight text-ink"
              >
                {formatMmSs(player.remainingSec)}
              </p>
              <p className="text-xs text-muted">
                {player.status === "completed"
                  ? "Wszystkie kroki zakończone"
                  : player.status === "paused"
                    ? "Wstrzymano"
                    : player.wakeLockActive
                      ? "Ekran utrzymywany aktywny"
                      : "Timer oparty na zegarze systemowym"}
              </p>
            </div>
          </div>

          {/* Step & playback controls */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={player.prevStep}
              disabled={player.stepIndex === 0}
              className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-border-subtle bg-subtle px-3 text-sm font-medium text-ink transition-colors hover:border-sage disabled:opacity-45"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              Poprzedni krok
            </button>

            {player.status === "running" ? (
              <button
                type="button"
                onClick={player.pause}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-clay px-3 text-sm font-semibold text-white transition-opacity hover:opacity-95"
              >
                <Pause className="h-4 w-4" aria-hidden="true" />
                Pauza
              </button>
            ) : player.status === "paused" ? (
              <button
                type="button"
                onClick={player.resume}
                className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-sage px-3 text-sm font-semibold text-white transition-opacity hover:opacity-95"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Wznów
              </button>
            ) : (
              <div className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl bg-sage/15 px-3 text-sm font-semibold text-sage">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Gotowe
              </div>
            )}

            <button
              type="button"
              onClick={player.nextStep}
              disabled={player.status === "completed"}
              className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-border-subtle bg-subtle px-3 text-sm font-medium text-ink transition-colors hover:border-sage disabled:opacity-45"
            >
              Pomiń krok
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="rescue-notes-input"
              className="text-xs font-medium text-muted"
            >
              Krótka notatka (opcjonalnie)
            </label>
            <input
              id="rescue-notes-input"
              type="text"
              value={notesPl}
              onChange={(e) => setNotesPl(e.target.value)}
              maxLength={500}
              placeholder="Jak się czujesz po sesji?"
              className="min-h-11 w-full rounded-xl border border-border-subtle bg-canvas px-3.5 py-2 text-base text-ink placeholder:text-muted focus:border-sage focus:outline-none"
            />
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={() => void handleCompleteSession()}
              disabled={isSubmitting}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-sage px-4 text-base font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
            >
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              {isSubmitting ? "Zapisywanie sesji..." : "Zakończ i zalicz rytm"}
            </button>

            <button
              type="button"
              onClick={player.clear}
              disabled={isSubmitting}
              className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-canvas px-4 text-sm font-medium text-muted transition-colors hover:text-ink disabled:opacity-50"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Przerwij bez zapisu
            </button>
          </div>
        </section>
      ) : (
        <>
          {selectedRoutine ? (
            <section
              aria-label={`Wybrana sesja: ${selectedRoutine.titlePl}`}
              className="flex flex-col gap-3 rounded-3xl border border-sage/50 bg-surface p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-sage/15 px-3 py-1 text-xs font-medium text-sage">
                  Polecana na teraz
                </span>
                <span className="tabular-nums text-xs font-medium text-muted">
                  {selectedRoutine.durationMinutes} min •{" "}
                  {RESCUE_ENERGY_LABELS_PL[selectedRoutine.energyLevel]}
                </span>
              </div>
              <h2 className="text-lg font-semibold text-ink">
                {selectedRoutine.titlePl}
              </h2>
              <p className="text-sm text-muted">{selectedRoutine.subtitlePl}</p>
              <button
                type="button"
                onClick={() => handleStartRoutine(selectedRoutine)}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-sage px-4 text-base font-semibold text-white transition-opacity hover:opacity-95"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                Rozpocznij sesję ratunkową
              </button>
            </section>
          ) : null}

          <section aria-label="Dostępne sesje ratunkowe" className="flex flex-col gap-3">
            {routines.map((routine) => {
              const isSelected = selectedRoutine?.id === routine.id;
              return (
                <article
                  key={routine.id}
                  className={`flex flex-col gap-3 rounded-2xl border bg-surface p-4 transition-colors ${
                    isSelected ? "border-sage" : "border-border-subtle"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <h2 className="text-base font-semibold text-ink">
                        {routine.titlePl}
                      </h2>
                      <p className="text-sm text-muted">{routine.subtitlePl}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-subtle px-3 py-1 tabular-nums text-xs font-medium text-ink">
                      <Clock className="h-3.5 w-3.5 text-sage" aria-hidden="true" />
                      {routine.durationMinutes} min
                    </span>
                    <span
                      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${
                        routine.energyLevel === "LOW"
                          ? "bg-sage/15 text-sage"
                          : "bg-clay/15 text-clay"
                      }`}
                    >
                      {RESCUE_ENERGY_LABELS_PL[routine.energyLevel]}
                    </span>
                    <span className="tabular-nums text-xs text-muted">
                      Kroków: {routine.steps.length}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStartRoutine(routine)}
                    className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-sage/30 bg-sage/10 px-4 text-sm font-semibold text-sage transition-colors hover:bg-sage hover:text-white"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    Rozpocznij sesję ratunkową
                  </button>
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
}
