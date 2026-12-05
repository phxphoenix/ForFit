import { and, eq, ne, or, type SQL } from "drizzle-orm";
import type { AppDb } from "@/db";
import { exercises } from "@/db/schema";
import { NotFoundError } from "@/lib/api";
import {
  isSafeVideoUrl,
  type ExerciseDto,
  type ExerciseFilters,
  type ExerciseSwapResultDto,
} from "@/features/exercises/contracts";

export { isSafeVideoUrl };

type ExerciseRow = typeof exercises.$inferSelect;

function toExerciseDto(row: ExerciseRow): ExerciseDto {
  return {
    id: row.id,
    slug: row.slug,
    namePl: row.namePl,
    movementPattern: row.movementPattern,
    primaryMuscle: row.primaryMuscle,
    equipment: row.equipment,
    setType: row.setType,
    cuesPl: Array.isArray(row.cuesPl) ? row.cuesPl : [],
    svgPoseKey: row.svgPoseKey,
    videoUrl: isSafeVideoUrl(row.videoUrl) ? row.videoUrl.trim() : null,
    isSystem: row.isSystem,
  };
}

function visibilityCondition(userId?: string): SQL {
  if (userId) {
    return or(eq(exercises.isSystem, true), eq(exercises.userId, userId))!;
  }
  return eq(exercises.isSystem, true);
}

/**
 * Lists system exercises (and optionally user-owned custom exercises),
 * filtered by primaryMuscle, equipment, and case-insensitive Polish `q` substring.
 */
export async function listExercises(
  db: AppDb,
  filters: ExerciseFilters = {},
  userId?: string
): Promise<ExerciseDto[]> {
  const conditions: SQL[] = [visibilityCondition(userId)];

  if (filters.primaryMuscle) {
    conditions.push(eq(exercises.primaryMuscle, filters.primaryMuscle));
  }
  if (filters.equipment) {
    conditions.push(eq(exercises.equipment, filters.equipment));
  }

  const rows = await db
    .select()
    .from(exercises)
    .where(and(...conditions));

  const queryNeedle = filters.q?.trim().toLocaleLowerCase("pl-PL") ?? "";
  const filtered = queryNeedle
    ? rows.filter((row) =>
        row.namePl.toLocaleLowerCase("pl-PL").includes(queryNeedle)
      )
    : rows;

  return filtered
    .map(toExerciseDto)
    .sort((a, b) => a.namePl.localeCompare(b.namePl, "pl-PL"));
}

/**
 * Finds biomechanical Quick Swap alternatives sharing exact movementPattern
 * and primaryMuscle with strictly different equipment.
 */
export async function findSwapAlternatives(
  db: AppDb,
  exerciseId: string,
  userId?: string
): Promise<ExerciseSwapResultDto> {
  const sourceRows = await db
    .select()
    .from(exercises)
    .where(and(eq(exercises.id, exerciseId), visibilityCondition(userId)))
    .limit(1);

  const sourceRow = sourceRows[0];
  if (!sourceRow) {
    throw new NotFoundError("Nie znaleziono wybranego ćwiczenia.");
  }

  const altRows = await db
    .select()
    .from(exercises)
    .where(
      and(
        visibilityCondition(userId),
        eq(exercises.movementPattern, sourceRow.movementPattern),
        eq(exercises.primaryMuscle, sourceRow.primaryMuscle),
        ne(exercises.equipment, sourceRow.equipment),
        ne(exercises.id, sourceRow.id)
      )
    );

  const sourceDto = toExerciseDto(sourceRow);
  const alternatives = altRows.map(toExerciseDto).sort((a, b) => {
    const aSameSetType = a.setType === sourceDto.setType ? 0 : 1;
    const bSameSetType = b.setType === sourceDto.setType ? 0 : 1;
    if (aSameSetType !== bSameSetType) {
      return aSameSetType - bSameSetType;
    }
    return a.namePl.localeCompare(b.namePl, "pl-PL");
  });

  return {
    sourceExercise: sourceDto,
    alternatives,
  };
}
