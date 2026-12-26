import { and, eq, ne, or, type SQL } from "drizzle-orm";
import type { AppDb } from "@/db";
import { exercises } from "@/db/schema";
import { NotFoundError } from "@/lib/api";
import {
  DEFAULT_LOCALE,
  compareLocalized,
  localizeErrorMessage,
  toLocalizedLowerCase,
  type Locale,
} from "@/lib/i18n";
import { localizeExercise } from "@/lib/i18n/catalog";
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
 * localized by canonical slug when `locale === "en"` (preserving custom
 * exercises verbatim), filtered by primaryMuscle, equipment, and
 * locale-aware case-insensitive `q` substring, and sorted in active locale.
 */
export async function listExercises(
  db: AppDb,
  filters: ExerciseFilters = {},
  userId?: string,
  locale: Locale = DEFAULT_LOCALE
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

  const localized = rows.map((row) =>
    localizeExercise(toExerciseDto(row), locale)
  );

  const queryNeedle = filters.q?.trim()
    ? toLocalizedLowerCase(filters.q.trim(), locale)
    : "";
  const filtered = queryNeedle
    ? localized.filter((ex) =>
        toLocalizedLowerCase(ex.namePl, locale).includes(queryNeedle)
      )
    : localized;

  return filtered.sort((a, b) => compareLocalized(a.namePl, b.namePl, locale));
}

/**
 * Finds biomechanical Quick Swap alternatives sharing exact movementPattern
 * and primaryMuscle with strictly different equipment.
 */
export async function findSwapAlternatives(
  db: AppDb,
  exerciseId: string,
  userId?: string,
  locale: Locale = DEFAULT_LOCALE
): Promise<ExerciseSwapResultDto> {
  const sourceRows = await db
    .select()
    .from(exercises)
    .where(and(eq(exercises.id, exerciseId), visibilityCondition(userId)))
    .limit(1);

  const sourceRow = sourceRows[0];
  if (!sourceRow) {
    throw new NotFoundError(
      localizeErrorMessage("Nie znaleziono wybranego ćwiczenia.", locale)
    );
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

  const sourceDto = localizeExercise(toExerciseDto(sourceRow), locale);
  const alternatives = altRows
    .map((row) => localizeExercise(toExerciseDto(row), locale))
    .sort((a, b) => {
      const aSameSetType = a.setType === sourceDto.setType ? 0 : 1;
      const bSameSetType = b.setType === sourceDto.setType ? 0 : 1;
      if (aSameSetType !== bSameSetType) {
        return aSameSetType - bSameSetType;
      }
      return compareLocalized(a.namePl, b.namePl, locale);
    });

  return {
    sourceExercise: sourceDto,
    alternatives,
  };
}
