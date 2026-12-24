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
  BODY_METRIC_LABELS_PL,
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

const EXERCISE_METRIC_OPTIONS: Record<
  "STRENGTH" | "BODYWEIGHT" | "TIMED" | "CARDIO",
  Array<{ key: ExerciseChartMetricKey; labelPl: string; unit: string }>
> = {
  STRENGTH: [
    { key: "bestE1Rm", labelPl: "Szac. 1RM (e1RM)", unit: "kg" },
    { key: "maxWeightKg", labelPl: "Maks. ciężar", unit: "kg" },
    { key: "totalVolumeKg", labelPl: "Objętość", unit: "kg" },
  ],
  BODYWEIGHT: [
    { key: "totalReps", labelPl: "Suma powtórzeń", unit: "powt." },
    { key: "totalVolumeKg", labelPl: "Objętość (z obciążeniem)", unit: "kg" },
  ],
  TIMED: [{ key: "totalDurationSec", labelPl: "Łączny czas", unit: "s" }],
  CARDIO: [
    { key: "totalDistanceMeters", labelPl: "Dystans", unit: "m" },
    { key: "totalDurationSec", labelPl: "Czas", unit: "s" },
  ],
};

const BODY_FIELDS: BodyMetricField[] = [
  "weightKg",
  "waistCm",
  "chestCm",
  "hipsCm",
  "armCm",
  "thighCm",
];

function formatShortDatePl(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}.${parts[1]}`;
}

function formatDurationPl(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return rem === 0 ? `${mins} min` : `${mins} min ${rem} s`;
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
  const [progress, setProgress] =
    useState<ExerciseProgressDto>(initialProgress);
  const [exerciseMetricKey, setExerciseMetricKey] =
    useState<ExerciseChartMetricKey>(() => {
      const setType = initialProgress.selectedExercise?.setType ?? "STRENGTH";
      return EXERCISE_METRIC_OPTIONS[setType][0]!.key;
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
  const availableMetricTabs = EXERCISE_METRIC_OPTIONS[selectedSetType];
  const activeMetricOption =
    availableMetricTabs.find((m) => m.key === exerciseMetricKey) ??
    availableMetricTabs[0]!;

  const exerciseChartPoints: TrendChartPoint[] = progress.selectedSeries
    .map((pt) => {
      const val = extractPointMetric(pt, activeMetricOption.key);
      if (val == null) return null;
      return {
        id: pt.sessionId,
        label: formatShortDatePl(pt.localDate),
        value: val,
      };
    })
    .filter((pt): pt is TrendChartPoint => pt !== null);

  const activeBodyTrends = metricsSummary.trends[selectedBodyField];
  const activeBodyMeta = BODY_METRIC_LABELS_PL[selectedBodyField];

  const bodyChartPoints: TrendChartPoint[] = activeBodyTrends.map((pt) => ({
    id: pt.id,
    label: formatShortDatePl(pt.recordedDate),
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
          !body.ok && body.message
            ? body.message
            : "Nie udało się pobrać danych ćwiczenia."
        );
        return;
      }
      setProgress(body.data);
      const nextSetType = body.data.selectedExercise?.setType ?? "STRENGTH";
      setExerciseMetricKey(EXERCISE_METRIC_OPTIONS[nextSetType][0]!.key);
    } catch {
      setExerciseError("Brak połączenia z serwerem. Spróbuj ponownie.");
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
      setMetricError(
        parsed.error.issues[0]?.message ??
          "Sprawdź poprawność wprowadzonych pomiarów ciała."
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
          !body.ok && body.message
            ? body.message
            : "Nie udało się zapisać pomiaru. Wpisane wartości pozostały w formularzu."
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
      setMetricSuccess("Zapisano nowy pomiar ciała.");
    } catch {
      setMetricError(
        "Brak połączenia z serwerem. Wpisane wartości pozostały w formularzu."
      );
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
          !body.ok && body.message
            ? body.message
            : "Nie udało się usunąć pomiaru."
        );
        return;
      }
      await refreshBodyMetrics();
      setMetricSuccess("Usunięto wybrany pomiar.");
    } catch {
      setMetricError("Brak połączenia z serwerem. Spróbuj ponownie.");
    } finally {
      setDeletingId(null);
    }
  }

  const exerciseChartAriaLabel = progress.selectedExercise
    ? `Wykres postępu dla ćwiczenia ${progress.selectedExercise.namePl}: ${activeMetricOption.labelPl}. Liczba punktów: ${exerciseChartPoints.length}.`
    : "Wykres postępu ćwiczenia";

  const bodyChartAriaLabel = `Wykres pomiarów (${activeBodyMeta.labelPl}) z 7-dniową średnią kroczącą. Liczba pomiarów: ${bodyChartPoints.length}.`;

  return (
    <div className="flex flex-col gap-6 pb-8">
      <EditorialHeader
        eyebrow="Horyzont Postępów"
        title="Postępy i pomiary"
        lead="Spokojny podgląd rekordów osobistych, szacowanego 1RM oraz 7-dniowego trendu ciała — bez codziennego szumu."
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
                  Elewacja siły · model Epleya
                </p>
                <h2
                  id="progress-exercises-heading"
                  className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
                >
                  Progres w ćwiczeniach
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
                Wybierz ćwiczenie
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
                      ? `${ex.namePl} (${ex.sessionCount} ses.)`
                      : ex.namePl}
                  </option>
                ))}
              </EditorialSelect>
            </div>

            {availableMetricTabs.length > 1 ? (
              <div
                role="group"
                aria-label="Metryka wykresu ćwiczenia"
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
                      {tab.labelPl}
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
            primarySeriesLabelPl={activeMetricOption.labelPl}
            emptyMessagePl="Komnata czeka na pierwszy ślad — zapisz pierwszy trening z tym ćwiczeniem, aby zobaczyć krzywą postępu."
          />

          {/* PR Summary Strip */}
          <div className="pt-1">
            <div className="mb-2.5 flex items-center gap-1.5 font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
              <Award className="h-4 w-4 text-brass" aria-hidden="true" />
              <span>Rekordy osobiste (PR)</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {selectedSetType === "STRENGTH" ? (
                <>
                  <div className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      Szac. 1RM (Epley)
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.bestE1Rm != null
                        ? `${progress.prs.bestE1Rm} kg`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      Maks. ciężar
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.maxWeightKg != null
                        ? `${progress.prs.maxWeightKg} kg`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      Najlepsza objętość
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.bestVolumeKg != null
                        ? `${progress.prs.bestVolumeKg} kg`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      Maks. powtórzeń
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.maxReps != null
                        ? `${progress.prs.maxReps} powt.`
                        : "—"}
                    </p>
                  </div>
                </>
              ) : selectedSetType === "BODYWEIGHT" ? (
                <>
                  <div className="col-span-1 sm:col-span-2 rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      Maks. powtórzeń
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.maxReps != null
                        ? `${progress.prs.maxReps} powt.`
                        : "—"}
                    </p>
                  </div>
                  <div className="col-span-1 sm:col-span-2 rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      Maks. ciężar dod.
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.maxWeightKg != null
                        ? `${progress.prs.maxWeightKg} kg`
                        : "—"}
                    </p>
                  </div>
                </>
              ) : selectedSetType === "TIMED" ? (
                <div className="col-span-2 sm:col-span-4 rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                    Najdłuższa seria
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                    {progress.prs.bestDurationSec != null
                      ? formatDurationPl(progress.prs.bestDurationSec)
                      : "—"}
                  </p>
                </div>
              ) : (
                <>
                  <div className="col-span-1 sm:col-span-2 rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      Najlepszy dystans
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.bestDistanceMeters != null
                        ? `${progress.prs.bestDistanceMeters} m`
                        : "—"}
                    </p>
                  </div>
                  <div className="col-span-1 sm:col-span-2 rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                      Najdłuższy czas
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                      {progress.prs.bestDurationSec != null
                        ? formatDurationPl(progress.prs.bestDurationSec)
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
                    <th className="px-3.5 py-2.5 font-medium">Data</th>
                    <th className="px-3.5 py-2.5 font-medium">Serie</th>
                    <th className="px-3.5 py-2.5 font-medium">Wynik</th>
                    <th className="px-3.5 py-2.5 font-medium">Szczegóły</th>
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
                            ? `e1RM ${row.bestE1Rm} kg`
                            : "—"
                          : selectedSetType === "CARDIO"
                            ? `${row.totalDistanceMeters} m`
                            : selectedSetType === "TIMED"
                              ? formatDurationPl(row.totalDurationSec)
                              : `${row.totalReps} powt.`}
                      </td>
                      <td className="px-3.5 py-2.5 text-muted">
                        {selectedSetType === "STRENGTH"
                          ? `maks. ${row.maxWeightKg ?? 0} kg · obj. ${row.totalVolumeKg} kg`
                          : selectedSetType === "CARDIO"
                            ? formatDurationPl(row.totalDurationSec)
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
                  Spokojny trend ciała
                </p>
                <h2
                  id="progress-body-heading"
                  className="font-display text-xl font-bold tracking-[-0.02em] text-ink"
                >
                  Masa ciała i obwody
                </h2>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-muted">
              Średnia krocząca z 7 dni spokojnie wygładza codzienne wahania
              nawodnienia.
            </p>

            <div
              role="group"
              aria-label="Wybierz pomiar ciała do wykresu"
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
                    {BODY_METRIC_LABELS_PL[field].labelPl}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline bg-canvas p-3.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                  Ostatni pomiar
                </p>
                <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                  {latestBodyPoint
                    ? `${latestBodyPoint.value} ${activeBodyMeta.unit}`
                    : "—"}
                </p>
              </div>
              <div className="rounded-[var(--ui-radius-sm)] border border-hairline border-t-2 border-t-brass bg-canvas p-3.5">
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
                  Trend 7-dniowy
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
              primarySeriesLabelPl="Trend 7-dniowy"
              secondarySeriesLabelPl="Pomiar dnia"
              emptyMessagePl={`Brak zapisanych pomiarów dla kategorii „${activeBodyMeta.labelPl}”. Dodaj pierwszy wpis obok.`}
            />

            {/* Recent measurements list */}
            {metricsSummary.metrics.length > 0 ? (
              <div className="mt-2 flex flex-col gap-2.5 border-t border-hairline pt-4">
                <h3 className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-muted">
                  Historia pomiarów
                </h3>
                <ul className="flex flex-col gap-2">
                  {[...metricsSummary.metrics].reverse().map((m) => {
                    const parts: string[] = [];
                    if (m.weightKg != null) parts.push(`${m.weightKg} kg`);
                    if (m.waistCm != null) parts.push(`talia ${m.waistCm} cm`);
                    if (m.chestCm != null) parts.push(`klatka ${m.chestCm} cm`);
                    if (m.hipsCm != null) parts.push(`biodra ${m.hipsCm} cm`);
                    if (m.armCm != null) parts.push(`ramię ${m.armCm} cm`);
                    if (m.thighCm != null) parts.push(`udo ${m.thighCm} cm`);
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
                          aria-label={`Usuń pomiar z dnia ${m.recordedDate}`}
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
              eyebrow="Nowy wpis"
              title="Dodaj nowy pomiar"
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
                Data pomiaru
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
                  Masa ciała (kg)
                </label>
                <EditorialInput
                  id="metric-weight"
                  type="text"
                  inputMode="decimal"
                  placeholder="np. 74.5"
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
                  Talia (cm)
                </label>
                <EditorialInput
                  id="metric-waist"
                  type="text"
                  inputMode="decimal"
                  placeholder="np. 80.0"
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
                  Klatka (cm)
                </label>
                <EditorialInput
                  id="metric-chest"
                  type="text"
                  inputMode="decimal"
                  placeholder="np. 98.0"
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
                  Biodra (cm)
                </label>
                <EditorialInput
                  id="metric-hips"
                  type="text"
                  inputMode="decimal"
                  placeholder="np. 96.0"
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
                  Ramię (cm)
                </label>
                <EditorialInput
                  id="metric-arm"
                  type="text"
                  inputMode="decimal"
                  placeholder="np. 34.0"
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
                  Udo (cm)
                </label>
                <EditorialInput
                  id="metric-thigh"
                  type="text"
                  inputMode="decimal"
                  placeholder="np. 56.0"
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
              {isSavingMetric ? "Zapisywanie..." : "Zapisz pomiar"}
            </ActionButton>
          </form>
        </EditorialSurface>
      </div>
    </div>
  );
}
