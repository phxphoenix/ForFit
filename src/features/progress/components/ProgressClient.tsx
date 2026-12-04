"use client";

import { useState, type FormEvent } from "react";
import { Award, Scale, Trash2, TrendingUp } from "lucide-react";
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
            : "Nie udało się zapisać pomiaru."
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
      setMetricError("Brak połączenia z serwerem. Spróbuj ponownie.");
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
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Postępy i pomiary
        </h1>
        <p className="text-sm text-muted">
          Spokojny podgląd rekordów osobistych, szacowanego 1RM oraz 7-dniowego
          trendu ciała.
        </p>
      </header>

      {/* SECTION 1: Exercise Progression & PRs */}
      <section
        aria-labelledby="progress-exercises-heading"
        className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-sage" aria-hidden="true" />
          <h2
            id="progress-exercises-heading"
            className="text-base font-semibold text-ink"
          >
            Progres w ćwiczeniach
          </h2>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="exercise-select"
              className="text-sm font-medium text-ink"
            >
              Wybierz ćwiczenie
            </label>
            <select
              id="exercise-select"
              value={progress.selectedExercise?.id ?? ""}
              onChange={(e) => void handleExerciseChange(e.target.value)}
              disabled={isLoadingExercise || progress.exercises.length === 0}
              className="min-h-11 w-full rounded-2xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-base text-ink focus:border-sage focus:outline-none"
            >
              {progress.exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.sessionCount > 0
                    ? `${ex.namePl} (${ex.sessionCount} ses.)`
                    : ex.namePl}
                </option>
              ))}
            </select>
          </div>

          {exerciseError ? (
            <div
              role="alert"
              className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger"
            >
              {exerciseError}
            </div>
          ) : null}

          {availableMetricTabs.length > 1 ? (
            <div
              role="group"
              aria-label="Metryka wykresu ćwiczenia"
              className="flex flex-wrap gap-2"
            >
              {availableMetricTabs.map((tab) => {
                const active = tab.key === activeMetricOption.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setExerciseMetricKey(tab.key)}
                    className={`min-h-11 rounded-2xl border px-3.5 text-sm font-medium transition-colors ${
                      active
                        ? "border-sage bg-sage text-white"
                        : "border-border-subtle bg-canvas text-ink hover:bg-subtle"
                    }`}
                  >
                    {tab.labelPl}
                  </button>
                );
              })}
            </div>
          ) : null}

          <TrendSvgChart
            points={exerciseChartPoints}
            unit={activeMetricOption.unit}
            ariaLabel={exerciseChartAriaLabel}
            primarySeriesLabelPl={activeMetricOption.labelPl}
            emptyMessagePl="Brak ukończonych sesji dla tego ćwiczenia. Zapisz pierwszy trening, aby zobaczyć wykres."
          />

          {/* PR Summary Grid */}
          <div className="mt-1">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
              <Award className="h-4 w-4 text-clay" aria-hidden="true" />
              <span>Rekordy osobiste (PR)</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {selectedSetType === "STRENGTH" ? (
                <>
                  <div className="rounded-2xl border border-border-subtle bg-canvas p-3">
                    <p className="text-xs text-muted">Szac. 1RM (Epley)</p>
                    <p className="mt-1 text-lg font-semibold text-ink tabular-nums">
                      {progress.prs.bestE1Rm != null
                        ? `${progress.prs.bestE1Rm} kg`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border-subtle bg-canvas p-3">
                    <p className="text-xs text-muted">Maks. ciężar</p>
                    <p className="mt-1 text-lg font-semibold text-ink tabular-nums">
                      {progress.prs.maxWeightKg != null
                        ? `${progress.prs.maxWeightKg} kg`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border-subtle bg-canvas p-3">
                    <p className="text-xs text-muted">Najlepsza objętość</p>
                    <p className="mt-1 text-lg font-semibold text-ink tabular-nums">
                      {progress.prs.bestVolumeKg != null
                        ? `${progress.prs.bestVolumeKg} kg`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border-subtle bg-canvas p-3">
                    <p className="text-xs text-muted">Maks. powtórzeń</p>
                    <p className="mt-1 text-lg font-semibold text-ink tabular-nums">
                      {progress.prs.maxReps != null
                        ? `${progress.prs.maxReps} powt.`
                        : "—"}
                    </p>
                  </div>
                </>
              ) : selectedSetType === "BODYWEIGHT" ? (
                <>
                  <div className="rounded-2xl border border-border-subtle bg-canvas p-3">
                    <p className="text-xs text-muted">Maks. powtórzeń</p>
                    <p className="mt-1 text-lg font-semibold text-ink tabular-nums">
                      {progress.prs.maxReps != null
                        ? `${progress.prs.maxReps} powt.`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border-subtle bg-canvas p-3">
                    <p className="text-xs text-muted">Maks. ciężar dod.</p>
                    <p className="mt-1 text-lg font-semibold text-ink tabular-nums">
                      {progress.prs.maxWeightKg != null
                        ? `${progress.prs.maxWeightKg} kg`
                        : "—"}
                    </p>
                  </div>
                </>
              ) : selectedSetType === "TIMED" ? (
                <div className="col-span-2 rounded-2xl border border-border-subtle bg-canvas p-3">
                  <p className="text-xs text-muted">Najdłuższa seria</p>
                  <p className="mt-1 text-lg font-semibold text-ink tabular-nums">
                    {progress.prs.bestDurationSec != null
                      ? formatDurationPl(progress.prs.bestDurationSec)
                      : "—"}
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-2xl border border-border-subtle bg-canvas p-3">
                    <p className="text-xs text-muted">Najlepszy dystans</p>
                    <p className="mt-1 text-lg font-semibold text-ink tabular-nums">
                      {progress.prs.bestDistanceMeters != null
                        ? `${progress.prs.bestDistanceMeters} m`
                        : "—"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-border-subtle bg-canvas p-3">
                    <p className="text-xs text-muted">Najdłuższy czas</p>
                    <p className="mt-1 text-lg font-semibold text-ink tabular-nums">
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
            <div className="mt-2 overflow-x-auto rounded-2xl border border-border-subtle">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="bg-subtle text-muted">
                  <tr>
                    <th className="px-3 py-2 font-medium">Data</th>
                    <th className="px-3 py-2 font-medium">Serie</th>
                    <th className="px-3 py-2 font-medium">Wynik</th>
                    <th className="px-3 py-2 font-medium">Szczegóły</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle bg-canvas">
                  {[...progress.selectedSeries].reverse().map((row) => (
                    <tr key={row.sessionId}>
                      <td className="px-3 py-2 text-ink">{row.localDate}</td>
                      <td className="px-3 py-2 text-muted">{row.setCount}</td>
                      <td className="px-3 py-2 font-medium text-ink">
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
                      <td className="px-3 py-2 text-muted">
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
        </div>
      </section>

      {/* SECTION 2: Body Metrics & 7-Day Smoothed Trend */}
      <section
        aria-labelledby="progress-body-heading"
        className="rounded-3xl border border-border-subtle bg-surface p-5 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-clay" aria-hidden="true" />
          <h2
            id="progress-body-heading"
            className="text-base font-semibold text-ink"
          >
            Masa ciała i obwody
          </h2>
        </div>
        <p className="mt-1 text-xs text-muted">
          Średnia krocząca z 7 dni spokojnie wygładza codzienne wahania
          nawodnienia.
        </p>

        <div
          role="group"
          aria-label="Wybierz pomiar ciała do wykresu"
          className="mt-3 flex flex-wrap gap-2"
        >
          {BODY_FIELDS.map((field) => {
            const active = field === selectedBodyField;
            return (
              <button
                key={field}
                type="button"
                onClick={() => setSelectedBodyField(field)}
                className={`min-h-11 rounded-2xl border px-3 text-sm font-medium transition-colors ${
                  active
                    ? "border-sage bg-sage text-white"
                    : "border-border-subtle bg-canvas text-ink hover:bg-subtle"
                }`}
              >
                {BODY_METRIC_LABELS_PL[field].labelPl}
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-border-subtle bg-canvas p-3">
            <p className="text-xs text-muted">Ostatni pomiar</p>
            <p className="mt-1 text-lg font-semibold text-ink tabular-nums">
              {latestBodyPoint
                ? `${latestBodyPoint.value} ${activeBodyMeta.unit}`
                : "—"}
            </p>
          </div>
          <div className="rounded-2xl border border-border-subtle bg-canvas p-3">
            <p className="text-xs text-muted">Trend 7-dniowy</p>
            <p className="mt-1 text-lg font-semibold text-sage tabular-nums">
              {latestBodyPoint
                ? `${latestBodyPoint.trendValue} ${activeBodyMeta.unit}`
                : "—"}
            </p>
          </div>
        </div>

        <div className="mt-3">
          <TrendSvgChart
            points={bodyChartPoints}
            unit={activeBodyMeta.unit}
            ariaLabel={bodyChartAriaLabel}
            primarySeriesLabelPl="Trend 7-dniowy"
            secondarySeriesLabelPl="Pomiar dnia"
            emptyMessagePl={`Brak zapisanych pomiarów dla kategorii „${activeBodyMeta.labelPl}”. Dodaj pierwszy wpis poniżej.`}
          />
        </div>

        {/* Add measurement form */}
        <form
          onSubmit={handleSaveBodyMetric}
          noValidate
          className="mt-5 flex flex-col gap-3 rounded-2xl border border-border-subtle bg-canvas p-4"
        >
          <h3 className="text-sm font-semibold text-ink">Dodaj nowy pomiar</h3>

          {metricError ? (
            <div
              role="alert"
              className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger"
            >
              {metricError}
            </div>
          ) : null}

          {metricSuccess ? (
            <div
              role="status"
              className="rounded-xl border border-sage/40 bg-sage/10 px-3 py-2 text-sm text-sage"
            >
              {metricSuccess}
            </div>
          ) : null}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="metric-date"
              className="text-xs font-medium text-muted"
            >
              Data pomiaru
            </label>
            <input
              id="metric-date"
              type="date"
              value={recordedDate}
              onChange={(e) => setRecordedDate(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-base text-ink tabular-nums focus:border-sage focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="metric-weight"
                className="text-xs font-medium text-muted"
              >
                Masa ciała (kg)
              </label>
              <input
                id="metric-weight"
                type="text"
                inputMode="decimal"
                placeholder="np. 74.5"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-base text-ink tabular-nums focus:border-sage focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="metric-waist"
                className="text-xs font-medium text-muted"
              >
                Talia (cm)
              </label>
              <input
                id="metric-waist"
                type="text"
                inputMode="decimal"
                placeholder="np. 80.0"
                value={waistInput}
                onChange={(e) => setWaistInput(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-base text-ink tabular-nums focus:border-sage focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="metric-chest"
                className="text-xs font-medium text-muted"
              >
                Klatka (cm)
              </label>
              <input
                id="metric-chest"
                type="text"
                inputMode="decimal"
                placeholder="np. 98.0"
                value={chestInput}
                onChange={(e) => setChestInput(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-base text-ink tabular-nums focus:border-sage focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="metric-hips"
                className="text-xs font-medium text-muted"
              >
                Biodra (cm)
              </label>
              <input
                id="metric-hips"
                type="text"
                inputMode="decimal"
                placeholder="np. 96.0"
                value={hipsInput}
                onChange={(e) => setHipsInput(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-base text-ink tabular-nums focus:border-sage focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="metric-arm"
                className="text-xs font-medium text-muted"
              >
                Ramię (cm)
              </label>
              <input
                id="metric-arm"
                type="text"
                inputMode="decimal"
                placeholder="np. 34.0"
                value={armInput}
                onChange={(e) => setArmInput(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-base text-ink tabular-nums focus:border-sage focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="metric-thigh"
                className="text-xs font-medium text-muted"
              >
                Udo (cm)
              </label>
              <input
                id="metric-thigh"
                type="text"
                inputMode="decimal"
                placeholder="np. 56.0"
                value={thighInput}
                onChange={(e) => setThighInput(e.target.value)}
                className="min-h-11 w-full rounded-xl border border-border-subtle bg-surface px-3 py-2 text-base text-ink tabular-nums focus:border-sage focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSavingMetric}
            className="mt-1 inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-sage px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            {isSavingMetric ? "Zapisywanie..." : "Zapisz pomiar"}
          </button>
        </form>

        {/* Recent measurements table */}
        {metricsSummary.metrics.length > 0 ? (
          <div className="mt-4 flex flex-col gap-2">
            <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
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
                    className="flex items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-canvas px-3.5 py-2.5"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-muted tabular-nums">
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
                      className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface text-muted transition-colors hover:border-danger/40 hover:text-danger disabled:opacity-50"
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
    </div>
  );
}
