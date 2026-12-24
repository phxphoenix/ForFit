import { z } from "zod";
import {
  IsoDateSchema,
  NutritionLogInputSchema,
  type NutritionLogInput,
} from "@/lib/contracts";

export { IsoDateSchema, NutritionLogInputSchema };
export type { NutritionLogInput };

export const NutritionDateQuerySchema = z.object({
  date: IsoDateSchema.optional(),
});
export type NutritionDateQuery = z.infer<typeof NutritionDateQuerySchema>;

export const NutritionDeleteInputSchema = z.object({
  kind: z.enum(["hydration", "nutrition"]),
  id: z
    .string()
    .trim()
    .min(1, "Podaj identyfikator wpisu do usunięcia.")
    .max(128, "Nieprawidłowy identyfikator wpisu."),
  logDate: IsoDateSchema.optional(),
});
export type NutritionDeleteInput = z.infer<typeof NutritionDeleteInputSchema>;

export type HydrationEntryDto = {
  id: string;
  logDate: string;
  waterMl: number;
  createdAt: string;
};

export type NutritionEntryDto = {
  id: string;
  logDate: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  notePl: string;
  createdAt: string;
};

export type DailyNutritionTotalsDto = {
  waterMl: number;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

export type DailyNutritionSummaryDto = {
  logDate: string;
  nutritionEnabled: boolean;
  waterGoalMl: number;
  proteinGoalG: number;
  totals: DailyNutritionTotalsDto;
  hydrationEntries: HydrationEntryDto[];
  nutritionEntries: NutritionEntryDto[];
};
