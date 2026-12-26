"use client";

import { useState, type FormEvent } from "react";
import { Award, Scale, Trash2, TrendingUp } from "lucide-react";
import {
  ActionButton,
  EditorialHeader,
  EditorialInput,
  EditorialSelect,
  EditorialSurface,
  SectionHeading,
  StatusBanner,
} from "@/components/ui/editorial-primitives";
import { FOCUS_RING_CLASS } from "@/components/ui/theme-constants";
import {
  BodyMetricInputSchema,
  type BodyMetricField,
  type BodyMetricsSummaryDto,
  type ExerciseProgressDto,
  type ExerciseSessionPointDto,
} from "@/features/progress/contracts";
import {
  TrendSvgChart,
  type TrendChartPoint,
} from "@/features/progress/components/TrendSvgChart";
import { getBodyMetricLabel } from "@/lib/i18n/catalog/labels";
import { useLocale } from "@/lib/i18n/client";
import type { Locale } from "@/lib/i18n/config";
import { formatIsoDate } from "@/lib/i18n/format";
import { localizeErrorMessage } from "@/lib/i18n/messages/errors";
import {
  getProgressMessages,
  type ProgressMessages,
} from "@/lib/i18n/messages/progress";

type ProgressClientProps = {
  initialProgress: ExerciseProgressDto;
  initialMetrics: BodyMetricsSummaryDto;
  defaultDate: string;
};

type ExerciseChartMetricKey =
  | "bestE1Rm"
  | "maxWeightKg"
  | "totalVolumeKg"
  | "totalReps"
  | "totalDurationSec"
  | "totalDistanceMeters";

function getExerciseMetricOptions(
  t: ProgressMessages
): Record<
  "STRENGTH" | "BODYWEIGHT" | "TIMED" | "CARDIO",
  Array<{ key: ExerciseChartMetricKey; label: string; unit: string }>
> {
  return {
    STRENGTH: [
      { key: "bestE1Rm", label: t.exercises.metrics.bestE1Rm, unit: t.exercises.units.kg },
      { key: "maxWeightKg", label: t.exercises.metrics.maxWeightKg, unit: t.exercises.units.kg },
      { key: "totalVolumeKg", label: t.exercises.metrics.totalVolumeKg, unit: t.exercises.units.kg },
    ],
    BODYWEIGHT: [
      { key: "totalReps", label: t.exercises.metrics.totalReps, unit: t.exercises.units.reps },
      {
        key: "totalVolumeKg",
        label: t.exercises.metrics.totalVolumeKgWeighted,
        unit: t.exercises.units.kg,
      },
    ],
    TIMED: [
      {
        key: "totalDurationSec",
        label: t.exercises.metrics.totalDurationSec,
        unit: t.exercises.units.s,
      },
    ],
    CARDIO: [
      {
        key: "totalDistanceMeters",
        label: t.exercises.metrics.totalDistanceMeters,
        unit: t.exercises.units.m,
      },
      {
        key: "totalDurationSec",
        label: t.exercises.metrics.cardioDurationSec,
        unit: t.exercises.units.s,
      },
    ],
  };
}

const DEFAULT_METRIC_KEY: Record<
  "STRENGTH" | "BODYWEIGHT" | "TIMED" | "CARDIO",
  ExerciseChartMetricKey
> = {
  STRENGTH: "bestE1Rm",
  BODYWEIGHT: "totalReps",
  TIMED: "totalDurationSec",
  CARDIO: "totalDistanceMeters",
};

const BODY_FIELDS: BodyMetricField[] = [
  "weightKg",
  "waistCm",
  "chestCm",
  "hipsCm",
  "armCm",
  "thighCm",
];

function formatShortDate(isoDate: string, locale: Locale): string {
  return formatIsoDate(isoDate, locale, {
    day: "2-digit",
    month: "2-digit",
  });
}

function formatDuration(seconds: number, t: ProgressMessages): string {
  if (seconds < 60) return `${seconds} ${t.exercises.units.s}`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem === 0
    ? `${mins} ${t.exercises.units.min}`
    : `${mins} ${t.exercises.units.min} ${rem} ${t.exercises.units.s}`;
}

function parseOptionalDecimal(raw: string): number | undefined {
  const normalized = raw.trim().replace(",", ".");
  if (!normalized) return undefined;
  const num = Number(normalized);
  return Number.isFinite(num) ? num : Number.NaN;
}

function extractPointMetric(
  point: ExerciseSessionPointDto,
  key: ExerciseChartMetricKey
): number | null {
  switch (key) {
    case "bestE1Rm":
      return point.bestE1Rm;
    case "maxWeightKg":
      return point.maxWeightKg;
    case "totalVolumeKg":
      return point.totalVolumeKg > 0 ? point.totalVolumeKg : null;
    case "totalReps":
      return point.totalReps > 0 ? point.totalReps : null;
    case "totalDurationSec":
      return point.totalDurationSec > 0 ? point.totalDurationSec : null;
    case "totalDistanceMeters":
      return point.totalDistanceMeters > 0 ? point.totalDistanceMeters : null;
  }
}

export function ProgressClient({
  initialProgress,
  initialMetrics,
  defaultDate,
}: ProgressClientProps) {
  const { locale } = useLocale();
  const t = getProgressMessages(locale);
  const metricOptions = getExerciseMetricOptions(t);

  const [progress, setProgress] =
    useState<ExerciseProgressDto>(initialProgress);
  const [exerciseMetricKey, setExerciseMetricKey] =
    useState<ExerciseChartMetricKey>(() => {
      const setType = initialProgress.selectedExercise?.setType ?? "STRENGTH";
      return DEFAULT_METRIC_KEY[setType];
    });
  const [isLoadingExercise, setIsLoadingExercise] = useState(false);
  const [exerciseError, setExerciseError] = useState<string | null>(null);

  const [metricsSummary, setMetricsSummary] =
    useState<BodyMetricsSummaryDto>(initialMetrics);
  const [selectedBodyField, setSelectedBodyField] =
    useState<BodyMetricField>("weightKg");

  // Body metric form fields
  const [recordedDate, setRecordedDate] = useState(defaultDate);
  const [weightInput, setWeightInput] = useState("");
  const [waistInput, setWaistInput] = useState("");
  const [chestInput, setChestInput] = useState("");
  const [hipsInput, setHipsInput] = useState("");
  const [armInput, setArmInput] = useState("");
  const [thighInput, setThighInput] = useState("");
  const [isSavingMetric, setIsSavingMetric] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [metricError, setMetricError] = useState<string | null>(null);
  const [metricSuccess, setMetricSuccess] = useState<string | null>(null);

  const selectedSetType = progress.selectedExercise?.setType ?? "STRENGTH";
  const availableMetricTabs = metricOptions[selectedSetType];
  const activeMetricOption =
    availableMetricTabs.find((m) => m.key === exerciseMetricKey) ??
    availableMetricTabs[0]!;

  const exerciseChartPoints: TrendChartPoint[] = progress.selectedSeries
    .map((pt) => {
      const val = extractPointMetric(pt, activeMetricOption.key);
      if (val == null) return null;
      return {
        id: pt.sessionId,
        label: formatShortDate(pt.localDate, locale),
        value: val,
      };
    })
    .filter((pt): pt is TrendChartPoint => pt !== null);

  const activeBodyTrends = metricsSummary.trends[selectedBodyField];
  const activeBodyMeta = getBodyMetricLabel(selectedBodyField, locale);

  const bodyChartPoints: TrendChartPoint[] = activeBodyTrends.map((pt) => ({
    id: pt.id,
    label: formatShortDate(pt.recordedDate, locale),
    value: pt.trendValue,
    secondaryValue: pt.value,
  }));

  const latestBodyPoint =
    activeBodyTrends.length > 0
      ? activeBodyTrends[activeBodyTrends.length - 1]
      : null;

  async function handleExerciseChange(nextExerciseId: string) {
    setIsLoadingExercise(true);
    setExerciseError(null);
    try {
      const res = await fetch(
        `/api/progress?exerciseId=${encodeURIComponent(nextExerciseId)}`,
        { method: "GET" }
      );
      const body = (await res.json()) as
        | { ok: true; data: ExerciseProgressDto }
        | { ok: false; message: string };
      if (!res.ok || !body.ok) {
        setExerciseError(
          !body.ok && body.message ? body.message : t.exercises.loadError
        );
        return;
      }
      setProgress(body.data);
      const nextSetType = body.data.selectedExercise?.setType ?? "STRENGTH";
      setExerciseMetricKey(DEFAULT_METRIC_KEY[nextSetType]);
    } catch {
      setExerciseError(t.exercises.networkError);
    } finally {
      setIsLoadingExercise(false);
    }
  }

  async function refreshBodyMetrics() {
    const res = await fetch("/api/metrics", { method: "GET" });
    const body = (await res.json()) as
      | { ok: true; data: BodyMetricsSummaryDto }
      | { ok: false; message: string };
    if (res.ok && body.ok) {
      setMetricsSummary(body.data);
    }
  }

  async function handleSaveBodyMetric(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (isSavingMetric) return;
    setMetricError(null);
    setMetricSuccess(null);

    const payload = {
      recordedDate,
      weightKg: parseOptionalDecimal(weightInput),
      waistCm: parseOptionalDecimal(waistInput),
      chestCm: parseOptionalDecimal(chestInput),
      hipsCm: parseOptionalDecimal(hipsInput),
      armCm: parseOptionalDecimal(armInput),
      thighCm: parseOptionalDecimal(thighInput),
    };

    const parsed = BodyMetricInputSchema.safeParse(payload);
    if (!parsed.success) {
      const firstMsg = parsed.error.issues[0]?.message;
      setMetricError(
        firstMsg
          ? localizeErrorMessage(firstMsg, locale)
          : t.form.validationFallback
      );
      return;
    }

    setIsSavingMetric(true);
    try {
      const res = await fetch("/api/metrics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const body = (await res.json()) as
        | { ok: true; data: { metric: unknown } }
        | { ok: false; message: string };
      if (!res.ok || !body.ok) {
        setMetricError(
          !body.ok && body.message ? body.message : t.form.saveError
        );
        return;
      }

      await refreshBodyMetrics();
      setWeightInput("");
      setWaistInput("");
      setChestInput("");
      setHipsInput("");
      setArmInput("");
      setThighInput("");
      setMetricSuccess(t.form.saveSuccess);
    } catch {
      setMetricError(t.form.saveNetworkError);
    } finally {
      setIsSavingMetric(false);
    }
  }

  async function handleDeleteMetric(id: string) {
    if (deletingId) return;
    setDeletingId(id);
    setMetricError(null);
    setMetricSuccess(null);
    try {
      const res = await fetch(`/api/metrics/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const body = (await res.json()) as
        | { ok: true }
        | { ok: false; message: string };
      if (!res.ok || !body.ok) {
        setMetricError(
          !body.ok && body.message ? body.message : t.form.deleteError
        );
        return;
      }
      await refreshBodyMetrics();
      setMetricSuccess(t.form.deleteSuccess);
    } catch {
      setMetricError(t.exercises.networkError);
    } finally {
      setDeletingId(null);
    }
  }

  const exerciseChartAriaLabel = progress.selectedExercise
    ? t.exercises.chartAriaLabel(
        progress.selectedExercise.namePl,
        activeMetricOption.label,
        exerciseChartPoints.length
      )
    : t.exercises.chartAriaLabelFallback;

  const bodyChartAriaLabel = t.body.chartAriaLabel(
    activeBodyMeta.label,
    bodyChartPoints.length
  );

  return (
    <div className="flex flex-col gap-6 pb-8">
      <EditorialHeader
        eyebrow={t.header.eyebrow}
        title={t.header.title}
        lead={t.header.lead}
      />

      {/* SECTION 1: Exercise Progression & PRs */}
      <EditorialSurface
        variant="slab"
        padding="lg"
        className="flex flex-col gap-5"
      >
        <section
          aria-labelledby="progress-exercises-heading"
          className="flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <TrendingUp className="h-5 w-5 text-primary" aria-hidden="true" />
              <div>
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-terracotta">
                  {t.exercises.eyebrow}
                </p>
                <h2
                  id="progress-exercises-heading"
                  className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
                >
                  {t.exercises.heading}
                </h2>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end">
            <div className="flex flex-col gap-1.5 lg:col-span-6">
              <label
                htmlFor="exercise-select"
                className="text-sm font-medium text-ink"
              >
                {t.exercises.selectLabel}
              </label>
              <EditorialSelect
                id="exercise-select"
                value={progress.selectedExercise?.id ?? ""}
                onChange={(e) => void handleExerciseChange(e.target.value)}
                disabled={isLoadingExercise || progress.exercises.length === 0}
              >
                {progress.exercises.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.sessionCount > 0
                      ? `${ex.namePl} (${ex.sessionCount} ${t.exercises.sessionsAbbr})`
                      : ex.namePl}
                  </option>
                ))}
              </EditorialSelect>
            </div>

            {availableMetricTabs.length > 1 ? (
              <div
                role="group"
                aria-label={t.exercises.metricGroupAriaLabel}
                className="flex flex-wrap gap-2 lg:col-span-6 lg:justify-end"
              >
                {availableMetricTabs.map((tab) => {
                  const active = tab.key === activeMetricOption.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setExerciseMetricKey(tab.key)}
                      className={`min-h-11 cursor-pointer rounded-[var(--ui-radius-sm)] border px-3.5 text-sm font-semibold transition-colors ${FOCUS_RING_CLASS} ${
                        active
                          ? "border-primary bg-primary text-primary-fg"
                          : "border-border-subtle bg-canvas text-ink hover:border-primary hover:bg-accent-soft"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>

          {exerciseError ? (
            <StatusBanner tone="danger">{exerciseError}</StatusBanner>
          ) : null}

          <TrendSvgChart
            points={exerciseChartPoints}
            unit={activeMetricOption.unit}
            ariaLabel={exerciseChartAriaLabel}
            primarySeriesLabelPl={activeMetricOption.label}
            emptyMessagePl={t.exercises.emptyChart}
          />

          {/* PR Summary Strip */}
          <div className="pt-1">
            <div className="mb-2.5 flex items-center gap-1.5 font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
              <Award className="h-4 w-4 text-brass" aria-hidden="true" />
              <span>{t.prs.heading}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {selectedSetType === "STRENGTH" ? (
                <>
                  <div className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      {t.prs.est1Rm}
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.bestE1Rm != null
                        ? `${progress.prs.bestE1Rm} ${t.exercises.units.kg}`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      {t.prs.maxWeight}
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.maxWeightKg != null
                        ? `${progress.prs.maxWeightKg} ${t.exercises.units.kg}`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      {t.prs.bestVolume}
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.bestVolumeKg != null
                        ? `${progress.prs.bestVolumeKg} ${t.exercises.units.kg}`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      {t.prs.maxReps}
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.maxReps != null
                        ? `${progress.prs.maxReps} ${t.exercises.units.reps}`
                        : "—"}
                    </p>
                  </div>
                </>
              ) : selectedSetType === "BODYWEIGHT" ? (
                <>
                  <div className="col-span-1 sm:col-span-2 rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      {t.prs.maxReps}
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.maxReps != null
                        ? `${progress.prs.maxReps} ${t.exercises.units.reps}`
                        : "—"}
                    </p>
                  </div>
                  <div className="col-span-1 sm:col-span-2 rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      {t.prs.maxAddedWeight}
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.maxWeightKg != null
                        ? `${progress.prs.maxWeightKg} ${t.exercises.units.kg}`
                        : "—"}
                    </p>
                  </div>
                </>
              ) : selectedSetType === "TIMED" ? (
                <div className="col-span-2 sm:col-span-4 rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                    {t.prs.longestSet}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                    {progress.prs.bestDurationSec != null
                      ? formatDuration(progress.prs.bestDurationSec, t)
                      : "—"}
                  </p>
                </div>
              ) : (
                <>
                  <div className="col-span-1 sm:col-span-2 rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      {t.prs.bestDistance}
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.bestDistanceMeters != null
                        ? `${progress.prs.bestDistanceMeters} ${t.exercises.units.m}`
                        : "—"}
                    </p>
                  </div>
                  <div className="col-span-1 sm:col-span-2 rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      {t.prs.longestTime}
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.bestDurationSec != null
                        ? formatDuration(progress.prs.bestDurationSec, t)
                        : "—"}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>

          {progress.selectedSeries.length > 0 ? (
            <div className="overflow-x-auto rounded-[var(--ui-radius-sm)] border border-hairline">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="border-b border-hairline bg-subtle font-mono uppercase tracking-[0.08em] text-muted">
                  <tr>
                    <th className="px-3.5 py-2.5 font-medium">{t.table.date}</th>
                    <th className="px-3.5 py-2.5 font-medium">{t.table.sets}</th>
                    <th className="px-3.5 py-2.5 font-medium">{t.table.result}</th>
                    <th className="px-3.5 py-2.5 font-medium">{t.table.details}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline bg-canvas">
                  {[...progress.selectedSeries].reverse().map((row) => (
                    <tr key={row.sessionId}>
                      <td className="px-3.5 py-2.5 font-mono text-ink">
                        {row.localDate}
                      </td>
                      <td className="px-3.5 py-2.5 text-muted">
                        {row.setCount}
                      </td>
                      <td className="px-3.5 py-2.5 font-mono font-semibold text-ink">
                        {selectedSetType === "STRENGTH"
                          ? row.bestE1Rm != null
                            ? `e1RM ${row.bestE1Rm} ${t.exercises.units.kg}`
                            : "—"
                          : selectedSetType === "CARDIO"
                            ? `${row.totalDistanceMeters} ${t.exercises.units.m}`
                            : selectedSetType === "TIMED"
                              ? formatDuration(row.totalDurationSec, t)
                              : `${row.totalReps} ${t.exercises.units.reps}`}
                      </td>
                      <td className="px-3.5 py-2.5 text-muted">
                        {selectedSetType === "STRENGTH"
                          ? t.table.strengthDetails(
                              row.maxWeightKg ?? 0,
                              row.totalVolumeKg
                            )
                          : selectedSetType === "CARDIO"
                            ? formatDuration(row.totalDurationSec, t)
                            : row.sessionTitlePl}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      </EditorialSurface>

      {/* SECTION 2: Body Metrics & 7-Day Smoothed Trend (Asymmetric 7/5 Desktop Split) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <EditorialSurface
          variant="slab"
          padding="lg"
          className="flex flex-col gap-4 lg:col-span-7"
        >
          <section
            aria-labelledby="progress-body-heading"
            className="flex flex-col gap-4"
          >
            <div className="flex items-center gap-2.5">
              <Scale className="h-5 w-5 text-terracotta" aria-hidden="true" />
              <div>
                <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-terracotta">
                  {t.body.eyebrow}
                </p>
                <h2
                  id="progress-body-heading"
                  className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
                >
                  {t.body.heading}
                </h2>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-muted">
              {t.body.lead}
            </p>

            <div
              role="group"
              aria-label={t.body.selectGroupAriaLabel}
              className="flex flex-wrap gap-2"
            >
              {BODY_FIELDS.map((field) => {
                const active = field === selectedBodyField;
                return (
                  <button
                    key={field}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedBodyField(field)}
                    className={`min-h-11 cursor-pointer rounded-[var(--ui-radius-sm)] border px-3.5 text-sm font-semibold transition-colors ${FOCUS_RING_CLASS} ${
                      active
                        ? "border-primary bg-primary text-primary-fg"
                        : "border-border-subtle bg-canvas text-ink hover:border-primary hover:bg-accent-soft"
                    }`}
                  >
                    {getBodyMetricLabel(field, locale).label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas p-3.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                  {t.body.latestLabel}
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                  {latestBodyPoint
                    ? `${latestBodyPoint.value} ${activeBodyMeta.unit}`
                    : "—"}
                </p>
              </div>
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                  {t.body.trend7dLabel}
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-primary tabular-nums">
                  {latestBodyPoint
                    ? `${latestBodyPoint.trendValue} ${activeBodyMeta.unit}`
                    : "—"}
                </p>
              </div>
            </div>

            <TrendSvgChart
              points={bodyChartPoints}
              unit={activeBodyMeta.unit}
              ariaLabel={bodyChartAriaLabel}
              primarySeriesLabelPl={t.body.trend7dLabel}
              secondarySeriesLabelPl={t.body.dailyReadingLabel}
              emptyMessagePl={t.body.emptyChart(activeBodyMeta.label)}
            />

            {/* Recent measurements list */}
            {metricsSummary.metrics.length > 0 ? (
              <div className="mt-2 flex flex-col gap-2.5 border-t border-hairline pt-4">
                <h3 className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
                  {t.body.historyHeading}
                </h3>
                <ul className="flex flex-col gap-2">
                  {[...metricsSummary.metrics].reverse().map((m) => {
                    const parts: string[] = [];
                    if (m.weightKg != null) parts.push(`${m.weightKg} kg`);
                    if (m.waistCm != null)
                      parts.push(`${t.body.summaryLabels.waist} ${m.waistCm} cm`);
                    if (m.chestCm != null)
                      parts.push(`${t.body.summaryLabels.chest} ${m.chestCm} cm`);
                    if (m.hipsCm != null)
                      parts.push(`${t.body.summaryLabels.hips} ${m.hipsCm} cm`);
                    if (m.armCm != null)
                      parts.push(`${t.body.summaryLabels.arm} ${m.armCm} cm`);
                    if (m.thighCm != null)
                      parts.push(`${t.body.summaryLabels.thigh} ${m.thighCm} cm`);
                    return (
                      <li
                        key={m.id}
                        className="flex items-center justify-between gap-3 rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-medium text-muted tabular-nums">
                            {m.recordedDate}
                          </p>
                          <p className="text-sm font-medium text-ink tabular-nums">
                            {parts.join(" · ")}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteMetric(m.id)}
                          disabled={deletingId === m.id}
                          aria-label={t.body.deleteAriaLabel(m.recordedDate)}
                          className={`inline-flex min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--ui-radius-sm)] border border-border-subtle bg-surface text-muted transition-colors hover:border-danger hover:bg-danger-bg hover:text-danger disabled:opacity-50 ${FOCUS_RING_CLASS}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </section>
        </EditorialSurface>

        {/* Add measurement form */}
        <EditorialSurface
          variant="slab"
          padding="lg"
          className="lg:col-span-5"
        >
          <form
            onSubmit={handleSaveBodyMetric}
            noValidate
            className="flex flex-col gap-4"
          >
            <SectionHeading
              eyebrow={t.form.eyebrow}
              title={t.form.heading}
              as="h3"
            />

            {metricError ? (
              <StatusBanner tone="danger">{metricError}</StatusBanner>
            ) : null}

            {metricSuccess ? (
              <StatusBanner tone="success">{metricSuccess}</StatusBanner>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="metric-date"
                className="text-xs font-medium text-muted"
              >
                {t.form.dateLabel}
              </label>
              <EditorialInput
                id="metric-date"
                type="date"
                value={recordedDate}
                onChange={(e) => setRecordedDate(e.target.value)}
                className="tabular-nums"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="metric-weight"
                  className="text-xs font-medium text-muted"
                >
                  {t.form.fields.weightKg.label}
                </label>
                <EditorialInput
                  id="metric-weight"
                  type="text"
                  inputMode="decimal"
                  placeholder={t.form.fields.weightKg.placeholder}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="metric-waist"
                  className="text-xs font-medium text-muted"
                >
                  {t.form.fields.waistCm.label}
                </label>
                <EditorialInput
                  id="metric-waist"
                  type="text"
                  inputMode="decimal"
                  placeholder={t.form.fields.waistCm.placeholder}
                  value={waistInput}
                  onChange={(e) => setWaistInput(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="metric-chest"
                  className="text-xs font-medium text-muted"
                >
                  {t.form.fields.chestCm.label}
                </label>
                <EditorialInput
                  id="metric-chest"
                  type="text"
                  inputMode="decimal"
                  placeholder={t.form.fields.chestCm.placeholder}
                  value={chestInput}
                  onChange={(e) => setChestInput(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="metric-hips"
                  className="text-xs font-medium text-muted"
                >
                  {t.form.fields.hipsCm.label}
                </label>
                <EditorialInput
                  id="metric-hips"
                  type="text"
                  inputMode="decimal"
                  placeholder={t.form.fields.hipsCm.placeholder}
                  value={hipsInput}
                  onChange={(e) => setHipsInput(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="metric-arm"
                  className="text-xs font-medium text-muted"
                >
                  {t.form.fields.armCm.label}
                </label>
                <EditorialInput
                  id="metric-arm"
                  type="text"
                  inputMode="decimal"
                  placeholder={t.form.fields.armCm.placeholder}
                  value={armInput}
                  onChange={(e) => setArmInput(e.target.value)}
                  className="tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="metric-thigh"
                  className="text-xs font-medium text-muted"
                >
                  {t.form.fields.thighCm.label}
                </label>
                <EditorialInput
                  id="metric-thigh"
                  type="text"
                  inputMode="decimal"
                  placeholder={t.form.fields.thighCm.placeholder}
                  value={thighInput}
                  onChange={(e) => setThighInput(e.target.value)}
                  className="tabular-nums"
                />
              </div>
            </div>

            <ActionButton
              type="submit"
              variant="primary"
              disabled={isSavingMetric}
              className="mt-1 w-full"
            >
              {isSavingMetric ? t.form.submitting : t.form.submit}
            </ActionButton>
          </form>
        </EditorialSurface>
      </div>
    </div>
  );
}
