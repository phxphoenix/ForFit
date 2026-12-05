import { z } from "zod";
import {
  IsoDateSchema,
  SetTypeSchema,
  WorkoutSetInputSchema,
  validateWorkoutSetForType,
  type SetType,
  type WorkoutSetInput,
} from "@/lib/contracts";
import type { ExerciseDto } from "@/features/exercises/contracts";
import type { GamificationStateDto } from "@/features/gamification/contracts";

export {
  IsoDateSchema,
  SetTypeSchema,
  WorkoutSetInputSchema,
  validateWorkoutSetForType,
  type SetType,
  type WorkoutSetInput,
};

const IsoTimestampSchema = z
  .string({ required_error: "Podaj znacznik czasu." })
  .trim()
  .refine(
    (value) =>
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/.test(
        value
      ) && !Number.isNaN(Date.parse(value)),
    "Podaj poprawny znacznik czasu ISO-8601."
  );

export const TemplateItemInputSchema = z.object({
  exerciseId: z
    .string({ required_error: "Wybierz ćwiczenie." })
    .trim()
    .min(1, "Wybierz ćwiczenie."),
  sortOrder: z
    .number({ invalid_type_error: "Kolejność musi być liczbą całkowitą." })
    .int("Kolejność musi być liczbą całkowitą.")
    .min(1, "Kolejność musi wynosić co najmniej 1.")
    .optional(),
  targetSets: z
    .number({ invalid_type_error: "Podaj docelową liczbę serii." })
    .int("Liczba serii musi być liczbą całkowitą.")
    .min(1, "Minimalna liczba serii to 1.")
    .max(20, "Maksymalna liczba serii to 20.")
    .default(3),
  defaultRestSec: z
    .number({ invalid_type_error: "Podaj czas przerwy w sekundach." })
    .int("Czas przerwy musi być liczbą całkowitą.")
    .min(10, "Minimalna przerwa to 10 sekund.")
    .max(600, "Maksymalna przerwa to 600 sekund.")
    .default(90),
});
export type TemplateItemInput = z.infer<typeof TemplateItemInputSchema>;

export const CreateTemplateSchema = z.object({
  namePl: z
    .string({ required_error: "Podaj nazwę planu treningowego." })
    .trim()
    .min(2, "Nazwa planu musi mieć co najmniej 2 znaki.")
    .max(80, "Nazwa planu może mieć maksymalnie 80 znaków."),
  descriptionPl: z
    .string()
    .trim()
    .max(240, "Opis planu może mieć maksymalnie 240 znaków.")
    .optional()
    .default(""),
  estimatedMinutes: z
    .number({ invalid_type_error: "Podaj szacowany czas treningu." })
    .int("Szacowany czas musi być liczbą całkowitą.")
    .min(5, "Szacowany czas musi wynosić co najmniej 5 minut.")
    .max(240, "Szacowany czas może wynosić maksymalnie 240 minut.")
    .optional()
    .default(45),
  items: z
    .array(TemplateItemInputSchema, {
      required_error: "Dodaj ćwiczenia do planu.",
    })
    .min(1, "Dodaj co najmniej jedno ćwiczenie do planu.")
    .max(30, "Plan może zawierać maksymalnie 30 ćwiczeń."),
});
export type CreateTemplateInput = z.infer<typeof CreateTemplateSchema>;

export const UpdateTemplateSchema = CreateTemplateSchema.partial().refine(
  (obj) =>
    obj.namePl !== undefined ||
    obj.descriptionPl !== undefined ||
    obj.estimatedMinutes !== undefined ||
    obj.items !== undefined,
  { message: "Przekaż co najmniej jedno pole planu do aktualizacji." }
);
export type UpdateTemplateInput = z.infer<typeof UpdateTemplateSchema>;

export const CreateWorkoutSessionSchema = z
  .object({
    templateId: z.string().trim().min(1).nullable().optional(),
    titlePl: z
      .string({ required_error: "Podaj nazwę treningu." })
      .trim()
      .min(2, "Nazwa treningu musi mieć co najmniej 2 znaki.")
      .max(100, "Nazwa treningu może mieć maksymalnie 100 znaków."),
    startedAt: IsoTimestampSchema.optional(),
    completedAt: IsoTimestampSchema.optional(),
    durationSec: z
      .number({ invalid_type_error: "Czas trwania musi być liczbą." })
      .int("Czas trwania musi być liczbą całkowitą.")
      .min(0, "Czas trwania nie może być ujemny.")
      .max(86400, "Czas trwania nie może przekraczać 24 godzin.")
      .optional(),
    localDate: IsoDateSchema.optional(),
    notesPl: z
      .string()
      .trim()
      .max(500, "Notatka może mieć maksymalnie 500 znaków.")
      .optional()
      .default(""),
    quickSwapsCount: z
      .number({ invalid_type_error: "Liczba zamian musi być liczbą całkowitą." })
      .int("Liczba zamian musi być liczbą całkowitą.")
      .min(0, "Liczba zamian nie może być ujemna.")
      .max(100, "Maksymalna liczba zamian w jednej sesji to 100.")
      .optional()
      .default(0),
    sets: z
      .array(WorkoutSetInputSchema, {
        required_error: "Dodaj co najmniej jedną serię.",
      })
      .min(1, "Dodaj co najmniej jedną serię przed zapisaniem treningu.")
      .max(300, "Maksymalna liczba serii w jednej sesji to 300."),
  })
  .refine((val) => val.sets.some((set) => set.completed !== false), {
    message: "Ukończ co najmniej jedną serię przed zapisaniem treningu.",
    path: ["sets"],
  });
export type CreateWorkoutSessionInput = z.infer<
  typeof CreateWorkoutSessionSchema
>;

export const PreviousExerciseIdsQuerySchema = z
  .array(z.string().trim().min(1, "Nieprawidłowy identyfikator ćwiczenia."))
  .min(1, "Podaj co najmniej jeden identyfikator ćwiczenia.")
  .max(50, "Jednorazowo można pobrać historię maksymalnie 50 ćwiczeń.");

export type WorkoutTemplateItemDto = {
  id: string;
  exerciseId: string;
  sortOrder: number;
  targetSets: number;
  defaultRestSec: number;
  exercise: ExerciseDto;
};

export type WorkoutTemplateDto = {
  id: string;
  namePl: string;
  descriptionPl: string;
  estimatedMinutes: number;
  createdAt: string;
  updatedAt: string;
  items: WorkoutTemplateItemDto[];
};

export type PreviousExerciseSetDto = {
  setOrder: number;
  reps: number | null;
  weightKg: number | null;
  durationSec: number | null;
  distanceMeters: number | null;
};

export type PreviousExercisePerformanceDto = {
  exerciseId: string;
  lastSessionDate: string;
  sets: PreviousExerciseSetDto[];
};

export type WorkoutSetDto = {
  id: string;
  exerciseId: string;
  exerciseNamePl: string;
  setType: SetType;
  setOrder: number;
  reps: number | null;
  weightKg: number | null;
  durationSec: number | null;
  distanceMeters: number | null;
  completed: boolean;
};

export type WorkoutSessionDto = {
  id: string;
  templateId: string | null;
  rescueRoutineId: string | null;
  sessionType: "STANDARD" | "RESCUE";
  status: "COMPLETED";
  titlePl: string;
  localDate: string;
  startedAt: string;
  completedAt: string;
  durationSec: number;
  notesPl: string;
  sets: WorkoutSetDto[];
};

export type CreateWorkoutSessionResultDto = {
  session: WorkoutSessionDto;
  gamification: GamificationStateDto;
};

export type WorkoutDraftSet = {
  id: string;
  reps: string;
  weightKg: string;
  durationSec: string;
  distanceMeters: string;
  completed: boolean;
};

export type WorkoutDraftExercise = {
  slotId: string;
  exercise: ExerciseDto;
  defaultRestSec: number;
  sets: WorkoutDraftSet[];
};

export type WorkoutDraft = {
  version: 1;
  userId: string;
  templateId: string | null;
  titlePl: string;
  notesPl: string;
  startedAt: string;
  quickSwapsCount: number;
  exercises: WorkoutDraftExercise[];
  updatedAt: string;
};

export function getWorkoutDraftStorageKey(userId: string): string {
  return `forfit.workoutDraft.${userId}`;
}

export function getRestTimerStorageKey(userId: string): string {
  return `forfit.restTimer.${userId}`;
}
