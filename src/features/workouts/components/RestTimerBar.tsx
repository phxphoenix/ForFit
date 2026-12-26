"use client";

import { Pause, Play, RotateCcw } from "lucide-react";
import {
  FOCUS_RING_CLASS,
  GENERATED_ASSETS,
} from "@/components/ui/theme-constants";
import type { UseWallClockTimerResult } from "@/features/workouts/hooks/useWallClockTimer";
import { useLocale } from "@/lib/i18n";
import { getWorkoutsMessages } from "@/lib/i18n/messages/workouts";

type RestTimerBarProps = {
  timer: UseWallClockTimerResult;
};

const PRESET_SECONDS = [60, 90, 120] as const;
const OCULUS_RADIUS = 69;
const OCULUS_CIRCUMFERENCE = 2 * Math.PI * OCULUS_RADIUS;

export function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function RestTimerBar({ timer }: RestTimerBarProps) {
  const { locale } = useLocale();
  const t = getWorkoutsMessages(locale).restTimer;

  const statusLabel =
    timer.status === "running"
      ? t.status.running
      : timer.status === "paused"
        ? t.status.paused
        : timer.status === "completed"
          ? t.status.completed
          : t.status.idle;

  const remainingRatio =
    timer.durationSec > 0
      ? Math.max(0, Math.min(1, timer.remainingSec / timer.durationSec))
      : 0;
  const dashOffset =
    timer.status === "completed"
      ? OCULUS_CIRCUMFERENCE
      : (1 - remainingRatio) * OCULUS_CIRCUMFERENCE;

  return (
    <section
      aria-label={t.ariaLabel}
      className="flex flex-col gap-4 rounded-[var(--ui-radius-sm)] border border-monolith-brass/40 border-t-2 border-t-monolith-brass bg-basalt p-5 text-monolith-fg shadow-[var(--ui-shadow-lg)] lg:sticky lg:top-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-monolith-brass">
            {t.eyebrow}
          </p>
          <h2 className="mt-0.5 font-display text-lg font-bold tracking-[-0.015em] text-monolith-fg">
            {t.title}
          </h2>
        </div>
        <span className="tabular-nums rounded-[var(--ui-radius-sm)] border border-monolith-line bg-monolith/60 px-2.5 py-1 font-mono text-xs font-medium text-monolith-muted">
          {t.target(formatMmSs(timer.durationSec))}
        </span>
      </div>

      {/* Turrell Skyspace Oculus Aperture */}
      <div className="relative mx-auto aspect-square w-full max-w-[16rem] overflow-hidden rounded-full border-2 border-monolith-brass/45 shadow-[inset_0_0_28px_rgb(0_0_0/0.45),0_18px_36px_-14px_rgb(0_0_0/0.65)] sm:max-w-[18.5rem]">
        <img
          src={GENERATED_ASSETS.oculusTimer}
          alt={t.oculusAlt}
          className="block h-full w-full object-cover"
        />
        <svg
          viewBox="0 0 400 400"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <circle
            cx="200"
            cy="200"
            r="66"
            fill="var(--ui-monolith-deep)"
            fillOpacity="0.72"
          />
          <circle
            cx="200"
            cy="200"
            r="74"
            fill="none"
            stroke="var(--ui-monolith-brass)"
            strokeOpacity="0.4"
            strokeWidth="1.5"
          />
          <circle
            cx="200"
            cy="200"
            r={OCULUS_RADIUS}
            fill="none"
            stroke="var(--ui-monolith-fg)"
            strokeOpacity="0.22"
            strokeWidth="4"
          />
          <circle
            cx="200"
            cy="200"
            r={OCULUS_RADIUS}
            fill="none"
            stroke="var(--ui-monolith-accent)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={OCULUS_CIRCUMFERENCE.toFixed(2)}
            strokeDashoffset={dashOffset.toFixed(2)}
            transform="rotate(-90 200 200)"
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4 text-center">
          <span className="tabular-nums font-mono text-[1.35rem] font-semibold leading-none tracking-[-0.03em] text-monolith-fg sm:text-[1.55rem]">
            {formatMmSs(timer.remainingSec)}
          </span>
        </div>
      </div>

      {/* Timer status strip on solid dark basalt surface */}
      <div
        aria-live="polite"
        className="flex min-h-10 items-center justify-center rounded-[2px] border border-monolith-line bg-monolith-deep/85 px-3 py-2 text-center"
      >
        <span className="font-mono text-xs font-semibold uppercase tracking-[0.09em] text-monolith-brass">
          {statusLabel}
        </span>
      </div>

      {/* Primary Controls */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => timer.adjustSeconds(-15)}
          aria-label={t.subtractAria}
          className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[2px] border border-monolith-line bg-monolith/60 px-2 font-mono text-sm font-semibold tabular-nums text-monolith-fg transition-colors hover:border-monolith-brass ${FOCUS_RING_CLASS}`}
        >
          -15s
        </button>

        {timer.status === "running" ? (
          <button
            type="button"
            onClick={timer.pause}
            className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border border-monolith-accent bg-monolith-accent px-3 font-mono text-sm font-semibold text-basalt transition-opacity hover:opacity-90 ${FOCUS_RING_CLASS}`}
          >
            <Pause className="h-4 w-4" aria-hidden="true" />
            {t.pause}
          </button>
        ) : timer.status === "paused" ? (
          <button
            type="button"
            onClick={timer.resume}
            className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border border-monolith-accent bg-monolith-accent px-3 font-mono text-sm font-semibold text-basalt transition-opacity hover:opacity-90 ${FOCUS_RING_CLASS}`}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {t.resume}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => timer.start()}
            className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-[2px] border border-monolith-accent bg-monolith-accent px-3 font-mono text-sm font-semibold text-basalt transition-opacity hover:opacity-90 ${FOCUS_RING_CLASS}`}
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {t.start}
          </button>
        )}

        <button
          type="button"
          onClick={() => timer.adjustSeconds(15)}
          aria-label={t.addAria}
          className={`inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-[2px] border border-monolith-line bg-monolith/60 px-2 font-mono text-sm font-semibold tabular-nums text-monolith-fg transition-colors hover:border-monolith-brass ${FOCUS_RING_CLASS}`}
        >
          +15s
        </button>
      </div>

      {/* Presets */}
      <div className="grid grid-cols-3 gap-2">
        {PRESET_SECONDS.map((sec) => {
          const isActive =
            timer.durationSec === sec && timer.status === "running";
          return (
            <button
              key={sec}
              type="button"
              aria-pressed={isActive}
              onClick={() => timer.start(sec)}
              className={`inline-flex min-h-11 cursor-pointer items-center justify-center rounded-[2px] border px-2 font-mono text-xs font-semibold tabular-nums transition-colors ${
                isActive
                  ? "border-monolith-brass bg-monolith-brass/25 text-monolith-fg"
                  : "border-monolith-line bg-monolith/40 text-monolith-muted hover:border-monolith-brass hover:text-monolith-fg"
              } ${FOCUS_RING_CLASS}`}
            >
              {sec} s
            </button>
          );
        })}
      </div>

      {/* Skip / Reset */}
      <button
        type="button"
        onClick={() => timer.reset()}
        aria-label={t.resetAria}
        className={`inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[2px] border border-monolith-line bg-transparent px-3 font-mono text-xs font-semibold uppercase tracking-[0.08em] text-monolith-muted transition-colors hover:border-monolith-brass hover:text-monolith-fg ${FOCUS_RING_CLASS}`}
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
        {t.skipRest}
      </button>
    </section>
  );
}
