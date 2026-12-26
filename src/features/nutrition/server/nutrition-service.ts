import crypto from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import type { AppDb } from "@/db";
import { hydrationLogs, nutritionLogs } from "@/db/schema";
import { getUserSettings } from "@/features/settings/server/settings-service";
import { NotFoundError, ValidationError, zodErrorToFieldErrors } from "@/lib/api";
import { getLocalDateString } from "@/lib/dates";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import {
  localizeErrorMessage,
  localizeFieldErrors,
} from "@/lib/i18n/messages/errors";
import {
  IsoDateSchema,
  NutritionDeleteInputSchema,
  NutritionLogInputSchema,
  type DailyNutritionSummaryDto,
  type HydrationEntryDto,
  type NutritionDeleteInput,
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
  dateStr?: string,
  locale?: Locale
): Promise<DailyNutritionSummaryDto> {
  if (dateStr !== undefined) {
    const dateParsed = IsoDateSchema.safeParse(dateStr);
    if (!dateParsed.success) {
      const effectiveLocale = locale ?? DEFAULT_LOCALE;
      throw new ValidationError(
        localizeErrorMessage(
          "Podaj poprawną datę w formacie RRRR-MM-DD.",
          effectiveLocale
        ),
        localizeFieldErrors(
          zodErrorToFieldErrors(dateParsed.error),
          effectiveLocale
        )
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
  input: NutritionLogInput,
  locale?: Locale
): Promise<DailyNutritionSummaryDto> {
  const parsed = NutritionLogInputSchema.safeParse(input);
  if (!parsed.success) {
    const effectiveLocale = locale ?? DEFAULT_LOCALE;
    throw new ValidationError(
      localizeErrorMessage(
        "Sprawdź poprawność wprowadzonych danych.",
        effectiveLocale
      ),
      localizeFieldErrors(zodErrorToFieldErrors(parsed.error), effectiveLocale)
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

/**
 * Deletes a single user-owned hydration or nutrition entry and returns the
 * recomputed daily summary. Throws NotFoundError (404) if no matching row
 * exists for this userId (preventing cross-user IDOR).
 */
export async function deleteNutritionOrHydrationEntry(
  db: AppDb,
  userId: string,
  input: NutritionDeleteInput,
  locale?: Locale
): Promise<DailyNutritionSummaryDto> {
  const parsed = NutritionDeleteInputSchema.safeParse(input);
  if (!parsed.success) {
    const effectiveLocale = locale ?? DEFAULT_LOCALE;
    throw new ValidationError(
      localizeErrorMessage(
        "Sprawdź poprawność żądania usunięcia wpisu.",
        effectiveLocale
      ),
      localizeFieldErrors(zodErrorToFieldErrors(parsed.error), effectiveLocale)
    );
  }

  const { kind, id, logDate } = parsed.data;
  const table = kind === "hydration" ? hydrationLogs : nutritionLogs;

  const deletedRows = await db
    .delete(table)
    .where(and(eq(table.id, id), eq(table.userId, userId)))
    .returning({
      id: table.id,
      logDate: table.logDate,
    });

  if (deletedRows.length === 0) {
    const effectiveLocale = locale ?? DEFAULT_LOCALE;
    throw new NotFoundError(
      localizeErrorMessage("Nie znaleziono wpisu do usunięcia.", effectiveLocale)
    );
  }

  const targetDate = logDate ?? deletedRows[0]!.logDate;
  return getDailyNutritionSummary(db, userId, targetDate, locale);
}
