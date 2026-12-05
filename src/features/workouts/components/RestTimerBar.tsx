"use client";

import { Clock, Pause, Play, RotateCcw } from "lucide-react";
import type { UseWallClockTimerResult } from "@/features/workouts/hooks/useWallClockTimer";

type RestTimerBarProps = {
  timer: UseWallClockTimerResult;
};

const PRESET_SECONDS = [60, 90, 120] as const;

export function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function RestTimerBar({ timer }: RestTimerBarProps) {
  const statusLabel =
    timer.status === "running"
      ? "Przerwa trwa"
      : timer.status === "paused"
        ? "Wstrzymano"
        : timer.status === "completed"
          ? "Przerwa zakończona — czas na serię"
          : "Timer przerwy";

  const progressPct = Math.round((1 - timer.progressRatio) * 100);

  return (
    <section
      aria-label="Timer przerwy między seriami"
      className="rounded-3xl border border-border-subtle bg-surface p-4 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage/15 text-sage">
            <Clock className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted">{statusLabel}</p>
            <p
              aria-live="polite"
              className="tabular-nums text-2xl font-semibold tracking-tight text-ink"
            >
              {formatMmSs(timer.remainingSec)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => timer.adjustSeconds(-15)}
            aria-label="Odejmij 15 sekund przerwy"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-subtle px-3 text-sm font-medium text-ink transition-colors hover:border-sage"
          >
            -15s
          </button>

          {timer.status === "running" ? (
            <button
              type="button"
              onClick={timer.pause}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-clay px-4 text-sm font-semibold text-white transition-colors hover:opacity-95"
            >
              <Pause className="h-4 w-4" aria-hidden="true" />
              Pauza
            </button>
          ) : timer.status === "paused" ? (
            <button
              type="button"
              onClick={timer.resume}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-sage px-4 text-sm font-semibold text-white transition-colors hover:opacity-95"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Wznów
            </button>
          ) : (
            <button
              type="button"
              onClick={() => timer.start()}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-sage px-4 text-sm font-semibold text-white transition-colors hover:opacity-95"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Start
            </button>
          )}

          <button
            type="button"
            onClick={() => timer.adjustSeconds(15)}
            aria-label="Dodaj 15 sekund przerwy"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-subtle px-3 text-sm font-medium text-ink transition-colors hover:border-sage"
          >
            +15s
          </button>

          <button
            type="button"
            onClick={() => timer.reset()}
            aria-label="Resetuj timer przerwy"
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-canvas px-3 text-sm font-medium text-muted transition-colors hover:text-ink"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Subtle progress bar */}
      <div
        className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-subtle"
        aria-hidden="true"
      >
        <div
          className="h-full rounded-full bg-sage transition-[width] duration-300"
          style={{
            width: `${
              timer.status === "idle"
                ? 0
                : timer.status === "completed"
                  ? 100
                  : progressPct
            }%`,
          }}
        />
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">Szybki start:</span>
        {PRESET_SECONDS.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => timer.start(sec)}
            className={`inline-flex min-h-11 items-center justify-center rounded-xl border px-3 text-xs font-medium tabular-nums transition-colors ${
              timer.durationSec === sec && timer.status === "running"
                ? "border-sage bg-sage/15 text-sage"
                : "border-border-subtle bg-canvas text-ink hover:border-sage/60"
            }`}
          >
            {sec} s
          </button>
        ))}
      </div>
    </section>
  );
}
