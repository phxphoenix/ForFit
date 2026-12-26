import type { Locale } from "@/lib/i18n/config";
import { EXERCISE_CATALOG_EN } from "@/lib/i18n/catalog/exercises";

export {
  EXERCISE_CATALOG_EN,
  localizeExercise,
  localizeExerciseCues,
  localizeExerciseName,
  type ExerciseTranslation,
} from "@/lib/i18n/catalog/exercises";

export {
  RESCUE_CATALOG_EN,
  localizeRescueRoutine,
  localizeRescueSteps,
  localizeRescueTitle,
  type RescueRoutineTranslation,
  type RescueStepTranslation,
} from "@/lib/i18n/catalog/rescue";

export {
  BADGE_CATALOG_EN,
  CHALLENGE_CATALOG_EN,
  localizeBadge,
  localizeWeeklyChallenge,
  type BadgeTranslation,
  type ChallengeTranslation,
} from "@/lib/i18n/catalog/gamification";

export {
  BODY_METRIC_LABELS,
  DAY_NAMES,
  DAY_SHORT_LABELS,
  DAY_TYPE_LABELS,
  EQUIPMENT_LABELS,
  MOVEMENT_PATTERN_LABELS,
  PRIMARY_MUSCLE_LABELS,
  RESCUE_ENERGY_LABELS,
  SET_TYPE_LABELS,
  getBodyMetricLabel,
  getDayName,
  getDayShortLabel,
  getDayTypeLabel,
  getEquipmentLabel,
  getMovementPatternLabel,
  getPrimaryMuscleLabel,
  getRescueEnergyLabel,
  getSetTypeLabel,
  type BodyMetricLabelEntry,
} from "@/lib/i18n/catalog/labels";

/**
 * Localizes accessible alt text for HD exercise demonstration loops keyed by canonical exercise slug.
 */
export function localizeExerciseMediaAlt(
  slug: string | null | undefined,
  fallbackAlt: string,
  locale: Locale
): string {
  if (locale !== "en") {
    return fallbackAlt;
  }
  const normalizedSlug = slug?.trim().toLowerCase();
  if (!normalizedSlug) {
    return fallbackAlt;
  }
  const translated = EXERCISE_CATALOG_EN[normalizedSlug];
  if (!translated) {
    return fallbackAlt;
  }
  return `Technique animation: ${translated.name} in the Forma i Światło pavilion`;
}
