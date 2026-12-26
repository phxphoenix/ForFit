import crypto from "node:crypto";
import { and, asc, eq, or } from "drizzle-orm";
import type { AppDb } from "@/db";
import {
  bodyMetrics,
  exercises,
  workoutSessions,
  workoutSets,
} from "@/db/schema";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
  zodErrorToFieldErrors,
} from "@/lib/api";
import { BodyMetricInputSchema, type BodyMetricInput } from "@/lib/contracts";
import { localizeExerciseName } from "@/lib/i18n/catalog/exercises";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { compareLocalized } from "@/lib/i18n/format";
import type {
  BodyMetricDto,
  BodyMetricField,
  BodyMetricTrendsDto,
  BodyMetricsSummaryDto,
  ExercisePrSummaryDto,
  ExerciseProgressDto,
  ExerciseSessionPointDto,
  ProgressExerciseOptionDto,
} from "@/features/progress/contracts";
import {
  computeEpleyE1Rm,
  computeSevenDaySmoothedTrend,
} from "@/features/progress/server/progress-math";

const EMPTY_PRS: ExercisePrSummaryDto = {
  maxWeightKg: null,
  bestE1Rm: null,
  maxReps: null,
  bestVolumeKg: null,
  bestDurationSec: null,
  bestDistanceMeters: null,
};

function roundOne(val: number): number {
  return Math.round(val * 10) / 10;
}

export async function getExerciseProgress(
  db: AppDb,
  userId: string,
  exerciseId?: string,
  locale: Locale = DEFAULT_LOCALE
): Promise<ExerciseProgressDto> {
  const [visibleExercises, completedSetRefs] = await Promise.all([
    db
      .select({
        id: exercises.id,
        slug: exercises.slug,
        namePl: exercises.namePl,
        isSystem: exercises.isSystem,
        movementPattern: exercises.movementPattern,
        primaryMuscle: exercises.primaryMuscle,
        equipment: exercises.equipment,
        setType: exercises.setType,
      })
      .from(exercises)
      .where(or(eq(exercises.isSystem, true), eq(exercises.userId, userId))),
    db
      .select({
        exerciseId: workoutSets.exerciseId,
        sessionId: workoutSets.sessionId,
      })
      .from(workoutSets)
      .where(
        and(eq(workoutSets.userId, userId), eq(workoutSets.completed, true))
      ),
  ]);

  const sessionsByExercise = new Map<string, Set<string>>();
  for (const row of completedSetRefs) {
    let setIds = sessionsByExercise.get(row.exerciseId);
    if (!setIds) {
      setIds = new Set<string>();
      sessionsByExercise.set(row.exerciseId, setIds);
    }
    setIds.add(row.sessionId);
  }

  const exerciseOptions: ProgressExerciseOptionDto[] = visibleExercises
    .map((ex) => ({
      id: ex.id,
      slug: ex.slug,
      namePl: localizeExerciseName(ex.slug, ex.namePl, ex.isSystem, locale),
      movementPattern: ex.movementPattern,
      primaryMuscle: ex.primaryMuscle,
      equipment: ex.equipment,
      setType: ex.setType,
      sessionCount: sessionsByExercise.get(ex.id)?.size ?? 0,
    }))
    .sort((a, b) => {
      if (a.sessionCount > 0 && b.sessionCount === 0) return -1;
      if (a.sessionCount === 0 && b.sessionCount > 0) return 1;
      if (a.sessionCount !== b.sessionCount) {
        return b.sessionCount - a.sessionCount;
      }
      return compareLocalized(a.namePl, b.namePl, locale);
    });

  let selectedExercise: ProgressExerciseOptionDto | null = null;
  if (exerciseId) {
    selectedExercise =
      exerciseOptions.find((ex) => ex.id === exerciseId) ?? null;
    if (!selectedExercise) {
      throw new NotFoundError("Nie znaleziono wybranego ćwiczenia.");
    }
  } else {
    selectedExercise = exerciseOptions[0] ?? null;
  }

  if (!selectedExercise) {
    return {
      exercises: [],
      selectedExercise: null,
      selectedSeries: [],
      prs: { ...EMPTY_PRS },
    };
  }

  const setRows = await db
    .select({
      sessionId: workoutSessions.id,
      localDate: workoutSessions.localDate,
      completedAt: workoutSessions.completedAt,
      sessionTitlePl: workoutSessions.titlePl,
      reps: workoutSets.reps,
      weightKg: workoutSets.weightKg,
      durationSec: workoutSets.durationSec,
      distanceMeters: workoutSets.distanceMeters,
    })
    .from(workoutSets)
    .innerJoin(workoutSessions, eq(workoutSets.sessionId, workoutSessions.id))
    .where(
      and(
        eq(workoutSets.userId, userId),
        eq(workoutSessions.userId, userId),
        eq(workoutSets.exerciseId, selectedExercise.id),
        eq(workoutSets.completed, true)
      )
    )
    .orderBy(
      asc(workoutSessions.localDate),
      asc(workoutSessions.completedAt),
      asc(workoutSets.setOrder)
    );

  const sessionMap = new Map<string, ExerciseSessionPointDto>();
  const prs: ExercisePrSummaryDto = { ...EMPTY_PRS };

  for (const row of setRows) {
    let point = sessionMap.get(row.sessionId);
    if (!point) {
      point = {
        sessionId: row.sessionId,
        localDate: row.localDate,
        completedAt: row.completedAt,
        sessionTitlePl: row.sessionTitlePl,
        setCount: 0,
        totalReps: 0,
        maxWeightKg: null,
        totalVolumeKg: 0,
        bestE1Rm: null,
        totalDurationSec: 0,
        totalDistanceMeters: 0,
      };
      sessionMap.set(row.sessionId, point);
    }

    point.setCount += 1;

    if (row.reps != null && row.reps > 0) {
      point.totalReps += row.reps;
      prs.maxReps =
        prs.maxReps === null ? row.reps : Math.max(prs.maxReps, row.reps);
    }

    if (row.weightKg != null && row.weightKg >= 0) {
      const roundedWeight = roundOne(row.weightKg);
      point.maxWeightKg =
        point.maxWeightKg === null
          ? roundedWeight
          : Math.max(point.maxWeightKg, roundedWeight);
      prs.maxWeightKg =
        prs.maxWeightKg === null
          ? roundedWeight
          : Math.max(prs.maxWeightKg, roundedWeight);
    }

    if (
      row.reps != null &&
      row.reps > 0 &&
      row.weightKg != null &&
      row.weightKg > 0
    ) {
      point.totalVolumeKg = roundOne(
        point.totalVolumeKg + row.reps * row.weightKg
      );
      const e1rm = computeEpleyE1Rm(row.weightKg, row.reps);
      if (e1rm > 0) {
        point.bestE1Rm =
          point.bestE1Rm === null ? e1rm : Math.max(point.bestE1Rm, e1rm);
        prs.bestE1Rm =
          prs.bestE1Rm === null ? e1rm : Math.max(prs.bestE1Rm, e1rm);
      }
    }

    if (row.durationSec != null && row.durationSec > 0) {
      point.totalDurationSec += row.durationSec;
      prs.bestDurationSec =
        prs.bestDurationSec === null
          ? row.durationSec
          : Math.max(prs.bestDurationSec, row.durationSec);
    }

    if (row.distanceMeters != null && row.distanceMeters > 0) {
      const roundedDist = roundOne(row.distanceMeters);
      point.totalDistanceMeters = roundOne(
        point.totalDistanceMeters + roundedDist
      );
      prs.bestDistanceMeters =
        prs.bestDistanceMeters === null
          ? roundedDist
          : Math.max(prs.bestDistanceMeters, roundedDist);
    }
  }

  const selectedSeries = Array.from(sessionMap.values());
  for (const point of selectedSeries) {
    if (point.totalVolumeKg > 0) {
      prs.bestVolumeKg =
        prs.bestVolumeKg === null
          ? point.totalVolumeKg
          : Math.max(prs.bestVolumeKg, point.totalVolumeKg);
    }
  }

  return {
    exercises: exerciseOptions,
    selectedExercise,
    selectedSeries,
    prs,
  };
}

function mapMetricRow(row: typeof bodyMetrics.$inferSelect): BodyMetricDto {
  return {
    id: row.id,
    recordedDate: row.recordedDate,
    weightKg: row.weightKg ?? null,
    waistCm: row.waistCm ?? null,
    chestCm: row.chestCm ?? null,
    hipsCm: row.hipsCm ?? null,
    armCm: row.armCm ?? null,
    thighCm: row.thighCm ?? null,
    createdAt: row.createdAt,
  };
}

function buildTrendForField(
  metrics: readonly BodyMetricDto[],
  field: BodyMetricField
) {
  const rawPoints: Array<{ id: string; recordedDate: string; value: number }> =
    [];
  for (const metric of metrics) {
    const val = metric[field];
    if (val != null && Number.isFinite(val)) {
      rawPoints.push({
        id: metric.id,
        recordedDate: metric.recordedDate,
        value: val,
      });
    }
  }
  return computeSevenDaySmoothedTrend(rawPoints);
}

export async function listBodyMetrics(
  db: AppDb,
  userId: string
): Promise<BodyMetricsSummaryDto> {
  const rows = await db
    .select()
    .from(bodyMetrics)
    .where(eq(bodyMetrics.userId, userId))
    .orderBy(asc(bodyMetrics.recordedDate), asc(bodyMetrics.createdAt));

  const metrics = rows.map(mapMetricRow);
  const trends: BodyMetricTrendsDto = {
    weightKg: buildTrendForField(metrics, "weightKg"),
    waistCm: buildTrendForField(metrics, "waistCm"),
    chestCm: buildTrendForField(metrics, "chestCm"),
    hipsCm: buildTrendForField(metrics, "hipsCm"),
    armCm: buildTrendForField(metrics, "armCm"),
    thighCm: buildTrendForField(metrics, "thighCm"),
  };

  return { metrics, trends };
}

export async function createBodyMetric(
  db: AppDb,
  userId: string,
  rawInput: BodyMetricInput | unknown
): Promise<BodyMetricDto> {
  const parsed = BodyMetricInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      "Sprawdź poprawność wprowadzonych pomiarów ciała.",
      zodErrorToFieldErrors(parsed.error)
    );
  }

  const input = parsed.data;
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  await db.insert(bodyMetrics).values({
    id,
    userId,
    recordedDate: input.recordedDate,
    weightKg: input.weightKg ?? null,
    waistCm: input.waistCm ?? null,
    chestCm: input.chestCm ?? null,
    hipsCm: input.hipsCm ?? null,
    armCm: input.armCm ?? null,
    thighCm: input.thighCm ?? null,
    createdAt,
  });

  return {
    id,
    recordedDate: input.recordedDate,
    weightKg: input.weightKg ?? null,
    waistCm: input.waistCm ?? null,
    chestCm: input.chestCm ?? null,
    hipsCm: input.hipsCm ?? null,
    armCm: input.armCm ?? null,
    thighCm: input.thighCm ?? null,
    createdAt,
  };
}

export async function deleteBodyMetric(
  db: AppDb,
  userId: string,
  metricId: string
): Promise<{ deletedId: string }> {
  const rows = await db
    .select({ id: bodyMetrics.id, userId: bodyMetrics.userId })
    .from(bodyMetrics)
    .where(eq(bodyMetrics.id, metricId))
    .limit(1);

  const existing = rows[0];
  if (!existing) {
    throw new NotFoundError("Nie znaleziono wpisu pomiaru ciała.");
  }

  if (existing.userId !== userId) {
    throw new ForbiddenError("Brak uprawnień do usunięcia tego pomiaru.");
  }

  await db
    .delete(bodyMetrics)
    .where(and(eq(bodyMetrics.id, metricId), eq(bodyMetrics.userId, userId)));

  return { deletedId: metricId };
}
