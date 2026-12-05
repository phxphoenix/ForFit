import crypto from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import type { AppDb } from "@/db";
import { hydrationLogs, nutritionLogs } from "@/db/schema";
import { getUserSettings } from "@/features/settings/server/settings-service";
import { ValidationError, zodErrorToFieldErrors } from "@/lib/api";
import { getLocalDateString } from "@/lib/dates";
import {
  IsoDateSchema,
  NutritionLogInputSchema,
  type DailyNutritionSummaryDto,
  type HydrationEntryDto,
  type NutritionEntryDto,
  type NutritionLogInput,
} from "@/features/nutrition/contracts";

function roundMacro(value: number): number {
  return Math.round(value * 10) / 10;
}

/**
 * Fetches the user's daily hydration and nutrition summary for the given local date
 * (or today in the user's configured timezone). Non-destructive when nutritionEnabled is false.
 */
export async function getDailyNutritionSummary(
  db: AppDb,
  userId: string,
  dateStr?: string
): Promise<DailyNutritionSummaryDto> {
  if (dateStr !== undefined) {
    const dateParsed = IsoDateSchema.safeParse(dateStr);
    if (!dateParsed.success) {
      throw new ValidationError(
        "Podaj poprawną datę w formacie RRRR-MM-DD.",
        zodErrorToFieldErrors(dateParsed.error)
      );
    }
  }

  const settings = await getUserSettings(db, userId);
  const logDate =
    dateStr ?? getLocalDateString(new Date(), settings.timezone);

  const [hydrationRows, nutritionRows] = await Promise.all([
    db
      .select({
        id: hydrationLogs.id,
        logDate: hydrationLogs.logDate,
        waterMl: hydrationLogs.waterMl,
        createdAt: hydrationLogs.createdAt,
      })
      .from(hydrationLogs)
      .where(
        and(
          eq(hydrationLogs.userId, userId),
          eq(hydrationLogs.logDate, logDate)
        )
      )
      .orderBy(desc(hydrationLogs.createdAt)),
    db
      .select({
        id: nutritionLogs.id,
        logDate: nutritionLogs.logDate,
        kcal: nutritionLogs.kcal,
        proteinG: nutritionLogs.proteinG,
        carbsG: nutritionLogs.carbsG,
        fatG: nutritionLogs.fatG,
        notePl: nutritionLogs.notePl,
        createdAt: nutritionLogs.createdAt,
      })
      .from(nutritionLogs)
      .where(
        and(
          eq(nutritionLogs.userId, userId),
          eq(nutritionLogs.logDate, logDate)
        )
      )
      .orderBy(desc(nutritionLogs.createdAt)),
  ]);

  let waterMl = 0;
  const hydrationEntries: HydrationEntryDto[] = hydrationRows.map((row) => {
    waterMl += row.waterMl;
    return {
      id: row.id,
      logDate: row.logDate,
      waterMl: row.waterMl,
      createdAt: row.createdAt,
    };
  });

  let kcal = 0;
  let proteinG = 0;
  let carbsG = 0;
  let fatG = 0;
  const nutritionEntries: NutritionEntryDto[] = nutritionRows.map((row) => {
    kcal += row.kcal;
    proteinG += row.proteinG;
    carbsG += row.carbsG;
    fatG += row.fatG;
    return {
      id: row.id,
      logDate: row.logDate,
      kcal: row.kcal,
      proteinG: row.proteinG,
      carbsG: row.carbsG,
      fatG: row.fatG,
      notePl: row.notePl,
      createdAt: row.createdAt,
    };
  });

  return {
    logDate,
    nutritionEnabled: settings.nutritionEnabled,
    waterGoalMl: settings.waterGoalMl,
    proteinGoalG: settings.proteinGoalG,
    totals: {
      waterMl,
      kcal,
      proteinG: roundMacro(proteinG),
      carbsG: roundMacro(carbsG),
      fatG: roundMacro(fatG),
    },
    hydrationEntries,
    nutritionEntries,
  };
}

/**
 * Validates and atomically records a hydration quick-add and/or macro entry for the user,
 * returning the updated daily summary.
 */
export async function logNutritionOrHydration(
  db: AppDb,
  userId: string,
  input: NutritionLogInput
): Promise<DailyNutritionSummaryDto> {
  const parsed = NutritionLogInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(
      "Sprawdź poprawność wprowadzonych danych.",
      zodErrorToFieldErrors(parsed.error)
    );
  }

  const data = parsed.data;
  const settings = await getUserSettings(db, userId);
  const logDate =
    data.logDate ?? getLocalDateString(new Date(), settings.timezone);
  const nowIso = new Date().toISOString();

  const waterMl = data.waterMl ?? 0;
  const kcal = data.kcal ?? 0;
  const proteinG = data.proteinG ?? 0;
  const carbsG = data.carbsG ?? 0;
  const fatG = data.fatG ?? 0;
  const notePl = data.notePl ?? "";

  const hasWater = waterMl > 0;
  const hasMacros = kcal > 0 || proteinG > 0 || carbsG > 0 || fatG > 0;

  await db.transaction(
    async (tx) => {
      if (hasWater) {
        await tx.insert(hydrationLogs).values({
          id: crypto.randomUUID(),
          userId,
          logDate,
          waterMl,
          createdAt: nowIso,
        });
      }

      if (hasMacros) {
        await tx.insert(nutritionLogs).values({
          id: crypto.randomUUID(),
          userId,
          logDate,
          kcal,
          proteinG,
          carbsG,
          fatG,
          notePl,
          createdAt: nowIso,
        });
      }
    },
    { behavior: "immediate" }
  );

  return getDailyNutritionSummary(db, userId, logDate);
}
