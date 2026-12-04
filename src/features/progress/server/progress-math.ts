import { isValidIsoDateString, shiftLocalDateDays } from "@/lib/dates";

/**
 * Computes Epley estimated 1-Rep Max: weightKg * (1 + reps / 30), rounded to 1 decimal place.
 * Returns 0 when inputs are missing or non-positive.
 */
export function computeEpleyE1Rm(
  weightKg: number | null | undefined,
  reps: number | null | undefined
): number {
  if (
    weightKg == null ||
    reps == null ||
    !Number.isFinite(weightKg) ||
    !Number.isFinite(reps) ||
    weightKg <= 0 ||
    reps <= 0
  ) {
    return 0;
  }

  if (reps === 1) {
    return Math.round(weightKg * 10) / 10;
  }

  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

/**
 * Sorts dated points chronologically (YYYY-MM-DD) and computes a 7-day rolling
 * calendar window average (`[recordedDate - 6 days, recordedDate]`) rounded to 2 decimals.
 */
export function computeSevenDaySmoothedTrend<
  T extends { recordedDate: string; value: number },
>(points: readonly T[]): Array<T & { trendValue: number }> {
  const validPoints = points.filter(
    (point) =>
      isValidIsoDateString(point.recordedDate) && Number.isFinite(point.value)
  );

  if (validPoints.length === 0) {
    return [];
  }

  const sorted = [...validPoints].sort((a, b) =>
    a.recordedDate.localeCompare(b.recordedDate)
  );

  return sorted.map((current) => {
    const windowStart = shiftLocalDateDays(current.recordedDate, -6);
    let sum = 0;
    let count = 0;

    for (const candidate of sorted) {
      if (
        candidate.recordedDate >= windowStart &&
        candidate.recordedDate <= current.recordedDate
      ) {
        sum += candidate.value;
        count += 1;
      }
    }

    const average = count > 0 ? sum / count : current.value;
    const trendValue = Math.round(average * 100) / 100;

    return {
      ...current,
      trendValue,
    };
  });
}
