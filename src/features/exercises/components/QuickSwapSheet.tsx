"use client";

import { useEffect, useState } from "react";
import { ArrowLeftRight, X } from "lucide-react";
import {
  EQUIPMENT_LABELS_PL,
  PRIMARY_MUSCLE_LABELS_PL,
  type ExerciseDto,
} from "@/features/exercises/contracts";
import { ExerciseIllustration } from "@/features/exercises/components/ExerciseIllustration";

export type QuickSwapSheetProps = {
  exerciseId: string;
  open: boolean;
  onClose: () => void;
  onSelect: (replacement: ExerciseDto) => void;
};

type SwapApiResponse =
  | {
      ok: true;
      data: {
        sourceExercise: ExerciseDto;
        alternatives: ExerciseDto[];
      };
    }
  | {
      ok: false;
      code: string;
      message: string;
    };

/**
 * 1-tap biomechanical Quick Swap bottom sheet ("Maszyna zajęta? Zamień").
 */
export function QuickSwapSheet({
  exerciseId,
  open,
  onClose,
  onSelect,
}: QuickSwapSheetProps) {
  const [retryToken, setRetryToken] = useState(0);
  const [fetchState, setFetchState] = useState<{
    key: string | null;
    errorMsg: string | null;
    sourceExercise: ExerciseDto | null;
    alternatives: ExerciseDto[];
  }>({
    key: null,
    errorMsg: null,
    sourceExercise: null,
    alternatives: [],
  });

  const requestKey =
    open && exerciseId ? `${exerciseId}:${retryToken}` : null;

  useEffect(() => {
    if (!requestKey || !exerciseId) {
      return;
    }

    const controller = new AbortController();

    fetch(`/api/exercises/swap?exerciseId=${encodeURIComponent(exerciseId)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const body = (await res.json()) as SwapApiResponse;
        if (!res.ok || !body.ok) {
          const failureMsg =
            !body.ok && body.message
              ? body.message
              : "Nie udało się pobrać zamienników.";
          throw new Error(failureMsg);
        }
        setFetchState({
          key: requestKey,
          errorMsg: null,
          sourceExercise: body.data.sourceExercise,
          alternatives: body.data.alternatives,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setFetchState({
          key: requestKey,
          errorMsg:
            err instanceof Error
              ? err.message
              : "Wystąpił problem z połączeniem.",
          sourceExercise: null,
          alternatives: [],
        });
      });

    return () => controller.abort();
  }, [requestKey, exerciseId]);

  const loading = requestKey !== null && fetchState.key !== requestKey;
  const errorMsg = fetchState.key === requestKey ? fetchState.errorMsg : null;
  const sourceExercise =
    fetchState.key === requestKey ? fetchState.sourceExercise : null;
  const alternatives =
    fetchState.key === requestKey ? fetchState.alternatives : [];

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-swap-title"
        className="w-full max-w-xl rounded-t-3xl border border-border-subtle bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-sage">
              Szybka zamiana
            </p>
            <h2
              id="quick-swap-title"
              className="text-lg font-semibold text-ink"
            >
              Maszyna zajęta? Wybierz zamiennik
            </h2>
            {sourceExercise ? (
              <p className="mt-0.5 text-sm text-muted">
                Zamiast:{" "}
                <span className="font-medium text-ink">
                  {sourceExercise.namePl}
                </span>{" "}
                ({EQUIPMENT_LABELS_PL[sourceExercise.equipment]})
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij okno zamiany ćwiczenia"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-subtle text-ink hover:bg-subtle/80"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-border-subtle bg-subtle/60 px-4 py-8 text-center text-sm text-muted">
            Szukam pasujących zamienników...
          </div>
        ) : errorMsg ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-danger/30 bg-danger/10 p-4 text-center">
            <p className="text-sm text-danger">{errorMsg}</p>
            <button
              type="button"
              onClick={() => setRetryToken((v) => v + 1)}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-sage px-4 text-sm font-medium text-white"
            >
              Spróbuj ponownie
            </button>
          </div>
        ) : alternatives.length === 0 ? (
          <div className="rounded-2xl border border-border-subtle bg-subtle/60 px-4 py-6 text-center text-sm text-muted">
            Brak dostępnych zamienników na innym sprzęcie dla tego wzorca ruchu.
          </div>
        ) : (
          <ul className="flex max-h-[60dvh] flex-col gap-2.5 overflow-y-auto pr-0.5">
            {alternatives.map((alt) => (
              <li key={alt.id}>
                <button
                  type="button"
                  onClick={() => onSelect(alt)}
                  className="flex min-h-11 w-full items-center gap-3 rounded-2xl border border-border-subtle bg-canvas p-3 text-left transition-colors hover:border-sage hover:bg-subtle/60"
                >
                  <ExerciseIllustration
                    svgPoseKey={alt.svgPoseKey}
                    titlePl={alt.namePl}
                    className="h-14 w-16 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-ink">
                      {alt.namePl}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <span className="rounded-lg bg-sage/15 px-2 py-0.5 text-xs font-medium text-sage">
                        {EQUIPMENT_LABELS_PL[alt.equipment]}
                      </span>
                      <span className="rounded-lg bg-subtle px-2 py-0.5 text-xs text-muted">
                        {PRIMARY_MUSCLE_LABELS_PL[alt.primaryMuscle]}
                      </span>
                    </div>
                  </div>
                  <span className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-xl bg-sage px-3 text-xs font-semibold text-white">
                    <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                    Zamień
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
