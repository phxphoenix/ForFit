import { z } from "zod";
import {
  EquipmentTypeSchema,
  MovementPatternSchema,
  PrimaryMuscleSchema,
  SafeVideoUrlSchema,
  SetTypeSchema,
  type EquipmentType,
  type MovementPattern,
  type PrimaryMuscle,
  type SetType,
} from "@/lib/contracts";

export {
  EquipmentTypeSchema,
  MovementPatternSchema,
  PrimaryMuscleSchema,
  SafeVideoUrlSchema,
  SetTypeSchema,
  type EquipmentType,
  type MovementPattern,
  type PrimaryMuscle,
  type SetType,
};

export type ExerciseDto = {
  id: string;
  slug: string;
  namePl: string;
  movementPattern: MovementPattern;
  primaryMuscle: PrimaryMuscle;
  equipment: EquipmentType;
  setType: SetType;
  cuesPl: string[];
  svgPoseKey: string;
  videoUrl: string | null;
  isSystem: boolean;
};

export const ExerciseFiltersSchema = z.object({
  primaryMuscle: PrimaryMuscleSchema.optional(),
  equipment: EquipmentTypeSchema.optional(),
  q: z
    .string()
    .trim()
    .max(120, "Fraza wyszukiwania może mieć maksymalnie 120 znaków.")
    .optional(),
});
export type ExerciseFilters = z.infer<typeof ExerciseFiltersSchema>;

export const ExerciseSwapQuerySchema = z.object({
  exerciseId: z
    .string({ required_error: "Podaj identyfikator ćwiczenia." })
    .trim()
    .min(1, "Podaj identyfikator ćwiczenia."),
});
export type ExerciseSwapQuery = z.infer<typeof ExerciseSwapQuerySchema>;

export type ExerciseSwapResultDto = {
  sourceExercise: ExerciseDto;
  alternatives: ExerciseDto[];
};

/**
 * Validates that an optional video URL uses strictly http:// or https://
 * (rejecting javascript:, data:, vbscript:, relative URLs, and malformed strings).
 */
export function isSafeVideoUrl(url: string | null | undefined): url is string {
  if (typeof url !== "string") {
    return false;
  }
  const trimmed = url.trim();
  if (!trimmed) {
    return false;
  }
  const parsed = SafeVideoUrlSchema.safeParse(trimmed);
  if (!parsed.success) {
    return false;
  }
  try {
    const parsedUrl = new URL(parsed.data);
    return parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:";
  } catch {
    return false;
  }
}

export const PRIMARY_MUSCLE_LABELS_PL: Record<PrimaryMuscle, string> = {
  CHEST: "Klatka",
  BACK: "Plecy",
  SHOULDERS: "Barki",
  QUADS: "Uda (przód)",
  HAMSTRINGS_GLUTES: "Pośladki i tył ud",
  ARMS: "Ramiona",
  CORE: "Brzuch / Core",
  FULL_BODY: "Całe ciało",
};

export const EQUIPMENT_LABELS_PL: Record<EquipmentType, string> = {
  MACHINE: "Maszyny",
  FREE_WEIGHT: "Wolne ciężary",
  CABLE: "Wyciąg",
  BODYWEIGHT: "Masa ciała",
  MOBILITY: "Mobilność",
};

export const MOVEMENT_PATTERN_LABELS_PL: Record<MovementPattern, string> = {
  HORIZONTAL_PUSH: "Wypychanie poziome",
  VERTICAL_PUSH: "Wypychanie pionowe",
  HORIZONTAL_PULL: "Przyciąganie poziome",
  VERTICAL_PULL: "Przyciąganie pionowe",
  KNEE_DOMINANT: "Wzorzec przysiadu",
  HIP_HINGE: "Zawias biodrowy",
  CORE: "Stabilizacja",
  CARRY_CONDITIONING: "Kondycja i noszenie",
  MOBILITY: "Mobilność",
};

export const SET_TYPE_LABELS_PL: Record<SetType, string> = {
  STRENGTH: "Siłowe (kg × powt.)",
  BODYWEIGHT: "Masa ciała (powt.)",
  TIMED: "Na czas (sek.)",
  CARDIO: "Cardio (czas + dystans)",
};
