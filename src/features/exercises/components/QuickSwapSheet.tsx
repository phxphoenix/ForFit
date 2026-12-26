"use client";

import { useEffect, useState } from "react";
import { ArrowLeftRight, X } from "lucide-react";
import {
  ActionButton,
  EditorialBadge,
  StatusBanner,
} from "@/components/ui/editorial-primitives";
import {
  FOCUS_RING_CLASS,
  resolveExerciseMedia,
} from "@/components/ui/theme-constants";
import type { ExerciseDto } from "@/features/exercises/contracts";
import { ExerciseIllustration } from "@/features/exercises/components/ExerciseIllustration";
import { useLocale } from "@/lib/i18n";
import {
  getEquipmentLabel,
  getPrimaryMuscleLabel,
  localizeExercise,
} from "@/lib/i18n/catalog";
import { getExercisesMessages } from "@/lib/i18n/messages/exercises";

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
 * 1-tap biomechanical Quick Swap sheet ("Maszyna zajęta? Zamień").
 */
export function QuickSwapSheet({
  exerciseId,
  open,
  onClose,
  onSelect,
}: QuickSwapSheetProps) {
  const { locale } = useLocale();
  const t = getExercisesMessages(locale).quickSwap;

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
            !body.ok && body.message ? body.message : t.fetchFailed;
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
          errorMsg: err instanceof Error ? err.message : t.connectionError,
          sourceExercise: null,
          alternatives: [],
        });
      });

    return () => controller.abort();
  }, [requestKey, exerciseId, t.connectionError, t.fetchFailed]);

  const loading = requestKey !== null && fetchState.key !== requestKey;
  const errorMsg = fetchState.key === requestKey ? fetchState.errorMsg : null;
  const sourceExercise =
    fetchState.key === requestKey && fetchState.sourceExercise
      ? localizeExercise(fetchState.sourceExercise, locale)
      : null;
  const alternatives =
    fetchState.key === requestKey
      ? fetchState.alternatives.map((alt) => localizeExercise(alt, locale))
      : [];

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
      className="fixed inset-0 z-50 flex items-end justify-center bg-monolith-deep/65 p-0 sm:items-center sm:p-4"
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
        className="w-full max-w-xl rounded-t-[var(--ui-radius-lg)] border border-hairline border-t-2 border-t-brass bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink shadow-[var(--ui-shadow-lg)] sm:rounded-[var(--ui-radius-sm)] sm:pb-6"
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-hairline pb-3.5">
          <div className="min-w-0">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-terracotta">
              {t.eyebrow}
            </p>
            <h2
              id="quick-swap-title"
              className="mt-0.5 font-display text-xl font-bold tracking-[-0.02em] text-ink"
            >
              {t.title}
            </h2>
            {sourceExercise ? (
              <p className="mt-1 text-sm text-muted">
                {t.insteadOf}{" "}
                <span className="font-semibold text-ink">
                  {sourceExercise.namePl}
                </span>{" "}
                ({getEquipmentLabel(sourceExercise.equipment, locale)})
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeAria}
            className={`inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--ui-radius-sm)] border border-border-subtle bg-canvas text-muted transition-colors hover:border-primary hover:text-ink ${FOCUS_RING_CLASS}`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {loading ? (
          <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-subtle px-4 py-8 text-center font-mono text-xs uppercase tracking-[0.08em] text-muted">
            {t.loading}
          </div>
        ) : errorMsg ? (
          <StatusBanner tone="danger" className="flex-col items-center text-center">
            <p className="text-sm">{errorMsg}</p>
            <ActionButton
              variant="primary"
              onClick={() => setRetryToken((v) => v + 1)}
            >
              {t.retry}
            </ActionButton>
          </StatusBanner>
        ) : alternatives.length === 0 ? (
          <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-subtle px-4 py-6 text-center text-sm text-muted">
            {t.empty}
          </div>
        ) : (
          <ul className="flex max-h-[60dvh] flex-col gap-2.5 overflow-y-auto pr-0.5">
            {alternatives.map((alt) => {
              const media = resolveExerciseMedia({
                slug: alt.slug,
                namePl: alt.namePl,
                svgPoseKey: alt.svgPoseKey,
              });
              return (
                <li key={alt.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(alt)}
                    className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas p-3 text-left transition-colors hover:border-brass hover:bg-subtle/70 ${FOCUS_RING_CLASS}`}
                  >
                    {media ? (
                      <div
                        aria-hidden="true"
                        className="h-14 w-20 shrink-0 overflow-hidden rounded-[2px] border border-brass/70 bg-basalt"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={media.posterSrc}
                          alt=""
                          className="h-full w-full object-cover object-[center_22%]"
                        />
                      </div>
                    ) : (
                      <ExerciseIllustration
                        svgPoseKey={alt.svgPoseKey}
                        titlePl={alt.namePl}
                        locale={locale}
                        className="h-14 w-20 shrink-0 rounded-[2px] border border-hairline bg-subtle p-1"
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-sm font-bold text-ink">
                        {alt.namePl}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        <EditorialBadge tone="accent">
                          {getEquipmentLabel(alt.equipment, locale)}
                        </EditorialBadge>
                        <EditorialBadge tone="neutral">
                          {getPrimaryMuscleLabel(alt.primaryMuscle, locale)}
                        </EditorialBadge>
                      </div>
                    </div>
                    <span className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--ui-radius-sm)] border border-primary bg-primary px-3 text-xs font-semibold text-primary-fg">
                      <ArrowLeftRight
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                      {t.swapAction}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
