import { z } from "zod";
import type { GamificationStateDto } from "@/features/gamification/contracts";

export const RescueEnergyLevelSchema = z.enum(["LOW", "MODERATE"]);
export type RescueEnergyLevel = z.infer<typeof RescueEnergyLevelSchema>;

export const RESCUE_ENERGY_LABELS_PL: Record<RescueEnergyLevel, string> = {
  LOW: "Niska energia",
  MODERATE: "Umiarkowana energia",
};

export const RescueStepSchema = z.object({
  titlePl: z.string().min(1),
  cuePl: z.string().min(1),
  durationSec: z.number().int().min(1).max(3600),
  svgPoseKey: z.string().min(1),
  kind: z.enum(["WORK", "REST"]).optional(),
});

export type RescueStepDto = z.infer<typeof RescueStepSchema>;

export const RescueRoutineDtoSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  titlePl: z.string().min(1),
  subtitlePl: z.string().min(1),
  durationMinutes: z.number().int().min(1).max(60),
  energyLevel: RescueEnergyLevelSchema,
  steps: z.array(RescueStepSchema).min(1),
});

export type RescueRoutineDto = z.infer<typeof RescueRoutineDtoSchema>;

export const CompleteRescueInputSchema = z.object({
  routineId: z
    .string({ required_error: "Wybierz sesję ratunkową." })
    .trim()
    .min(1, "Wybierz sesję ratunkową.")
    .max(128, "Identyfikator sesji jest zbyt długi."),
  durationSec: z
    .number({ invalid_type_error: "Czas trwania musi być liczbą całkowitą." })
    .int("Czas trwania musi być liczbą całkowitą.")
    .min(1, "Czas trwania musi wynosić co najmniej 1 sekundę.")
    .max(7200, "Czas trwania nie może przekraczać 2 godzin.")
    .optional(),
  notesPl: z
    .string()
    .trim()
    .max(500, "Notatka może mieć maksymalnie 500 znaków.")
    .optional(),
});

export type CompleteRescueInput = z.infer<typeof CompleteRescueInputSchema>;

export type CompletedRescueSessionDto = {
  id: string;
  userId: string;
  rescueRoutineId: string;
  sessionType: "RESCUE";
  status: "COMPLETED";
  titlePl: string;
  localDate: string;
  startedAt: string;
  completedAt: string;
  durationSec: number;
  notesPl: string;
};

export type CompleteRescueResultDto = {
  session: CompletedRescueSessionDto;
  gamification: GamificationStateDto;
};

export function getRescuePlayerStorageKey(userId: string): string {
  return `forfit.rescuePlayer.${userId}`;
}
