import { z } from "zod";
import {
  BodyMetricInputSchema,
  type BodyMetricInput,
  type EquipmentType,
  type MovementPattern,
  type PrimaryMuscle,
  type SetType,
} from "@/lib/contracts";

export { BodyMetricInputSchema, type BodyMetricInput };

export const ProgressQuerySchema = z.object({
  exerciseId: z.string().trim().min(1).optional(),
});

export type ProgressExerciseOptionDto = {
  id: string;
  slug: string;
  namePl: string;
  movementPattern: MovementPattern;
  primaryMuscle: PrimaryMuscle;
  equipment: EquipmentType;
  setType: SetType;
  sessionCount: number;
};

export type ExerciseSessionPointDto = {
  sessionId: string;
  localDate: string;
  completedAt: string;
  sessionTitlePl: string;
  setCount: number;
  totalReps: number;
  maxWeightKg: number | null;
  totalVolumeKg: number;
  bestE1Rm: number | null;
  totalDurationSec: number;
  totalDistanceMeters: number;
};

export type ExercisePrSummaryDto = {
  maxWeightKg: number | null;
  bestE1Rm: number | null;
  maxReps: number | null;
  bestVolumeKg: number | null;
  bestDurationSec: number | null;
  bestDistanceMeters: number | null;
};

export type ExerciseProgressDto = {
  exercises: ProgressExerciseOptionDto[];
  selectedExercise: ProgressExerciseOptionDto | null;
  selectedSeries: ExerciseSessionPointDto[];
  prs: ExercisePrSummaryDto;
};

export const BodyMetricFieldSchema = z.enum([
  "weightKg",
  "waistCm",
  "chestCm",
  "hipsCm",
  "armCm",
  "thighCm",
]);
export type BodyMetricField = z.infer<typeof BodyMetricFieldSchema>;

export type BodyMetricDto = {
  id: string;
  recordedDate: string;
  weightKg: number | null;
  waistCm: number | null;
  chestCm: number | null;
  hipsCm: number | null;
  armCm: number | null;
  thighCm: number | null;
  createdAt: string;
};

export type SmoothedBodyPointDto = {
  id: string;
  recordedDate: string;
  value: number;
  trendValue: number;
};

export type BodyMetricTrendsDto = Record<BodyMetricField, SmoothedBodyPointDto[]>;

export type BodyMetricsSummaryDto = {
  metrics: BodyMetricDto[];
  trends: BodyMetricTrendsDto;
};

export const BODY_METRIC_LABELS_PL: Record<
  BodyMetricField,
  { labelPl: string; unit: string }
> = {
  weightKg: { labelPl: "Masa ciała", unit: "kg" },
  waistCm: { labelPl: "Talia", unit: "cm" },
  chestCm: { labelPl: "Klatka piersiowa", unit: "cm" },
  hipsCm: { labelPl: "Biodra", unit: "cm" },
  armCm: { labelPl: "Ramię", unit: "cm" },
  thighCm: { labelPl: "Udo", unit: "cm" },
};
