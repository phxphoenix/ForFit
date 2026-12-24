import crypto from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { hydrationLogs, nutritionLogs, userSettings, users } from "@/db/schema";
import { NotFoundError, ValidationError } from "@/lib/api";
import {
  deleteNutritionOrHydrationEntry,
  getDailyNutritionSummary,
  logNutritionOrHydration,
} from "@/features/nutrition/server/nutrition-service";

async function createUser(
  db: TestDbHandle["db"],
  email: string,
  options?: {
    nutritionEnabled?: boolean;
    waterGoalMl?: number;
    proteinGoalG?: number;
    timezone?: string;
  }
): Promise<string> {
  const userId = crypto.randomUUID();
  const nowIso = new Date().toISOString();
  await db.insert(users).values({
    id: userId,
    email,
    passwordHash: "scrypt$test$test",
    displayName: email.split("@")[0] ?? "User",
    isDemo: false,
    createdAt: nowIso,
  });
  await db.insert(userSettings).values({
    userId,
    theme: "light",
    targetSessionsPerWeek: 3,
    nutritionEnabled: options?.nutritionEnabled ?? true,
    waterGoalMl: options?.waterGoalMl ?? 2000,
    proteinGoalG: options?.proteinGoalG ?? 120,
    quietHoursStart: "22:00",
    quietHoursEnd: "07:30",
    timezone: options?.timezone ?? "Europe/Warsaw",
    remindersEnabled: false,
    updatedAt: nowIso,
  });
  return userId;
}

describe("Nutrition & Hydration Service (S9)", () => {
  let handle: TestDbHandle;

  beforeAll(async () => {
    handle = await createTestDb();
  });

  afterAll(async () => {
    await handle.cleanup();
  });

  beforeEach(async () => {
    await handle.db.delete(hydrationLogs);
    await handle.db.delete(nutritionLogs);
    await handle.db.delete(userSettings);
    await handle.db.delete(users);
  });

  it("rejects out-of-bounds and empty payloads with ValidationError (400) without writing rows", async () => {
    const userId = await createUser(handle.db, "bounds@forfit.pl");

    const invalidInputs = [
      { waterMl: -1 },
      { waterMl: 5001 },
      { kcal: -10 },
      { kcal: 15001 },
      { proteinG: -0.5 },
      { carbsG: 1001 },
      { fatG: -2 },
      { waterMl: 0, kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
      {},
    ];

    for (const payload of invalidInputs) {
      await expect(
        logNutritionOrHydration(handle.db, userId, payload as never)
      ).rejects.toBeInstanceOf(ValidationError);
    }

    const hRows = await handle.db.select().from(hydrationLogs);
    const nRows = await handle.db.select().from(nutritionLogs);
    expect(hRows).toHaveLength(0);
    expect(nRows).toHaveLength(0);
  });

  it("aggregates cumulative hydration quick-adds and macro logs strictly by userId and logDate", async () => {
    const userA = await createUser(handle.db, "ola@forfit.pl", {
      waterGoalMl: 2500,
      proteinGoalG: 130,
    });
    const userB = await createUser(handle.db, "jan@forfit.pl");

    const targetDate = "2026-12-04";
    const otherDate = "2026-12-03";

    await logNutritionOrHydration(handle.db, userA, {
      logDate: targetDate,
      waterMl: 250,
    });
    await logNutritionOrHydration(handle.db, userA, {
      logDate: targetDate,
      waterMl: 500,
    });
    await logNutritionOrHydration(handle.db, userA, {
      logDate: targetDate,
      kcal: 540,
      proteinG: 34.5,
      carbsG: 52,
      fatG: 18,
      notePl: "Owsianka z jogurtem",
    });
    await logNutritionOrHydration(handle.db, userA, {
      logDate: targetDate,
      waterMl: 250,
      kcal: 680,
      proteinG: 45.5,
      carbsG: 65,
      fatG: 22,
      notePl: "Obiad",
    });

    // Entry on another date for User A
    await logNutritionOrHydration(handle.db, userA, {
      logDate: otherDate,
      waterMl: 1000,
      kcal: 900,
      proteinG: 60,
    });

    // Entry on same date for User B
    await logNutritionOrHydration(handle.db, userB, {
      logDate: targetDate,
      waterMl: 750,
      kcal: 1200,
      proteinG: 90,
    });

    const summaryA = await getDailyNutritionSummary(
      handle.db,
      userA,
      targetDate
    );
    expect(summaryA.logDate).toBe(targetDate);
    expect(summaryA.nutritionEnabled).toBe(true);
    expect(summaryA.waterGoalMl).toBe(2500);
    expect(summaryA.proteinGoalG).toBe(130);
    expect(summaryA.totals).toEqual({
      waterMl: 1000,
      kcal: 1220,
      proteinG: 80,
      carbsG: 117,
      fatG: 40,
    });
    expect(summaryA.hydrationEntries).toHaveLength(3);
    expect(summaryA.nutritionEntries).toHaveLength(2);

    const summaryB = await getDailyNutritionSummary(
      handle.db,
      userB,
      targetDate
    );
    expect(summaryB.totals).toEqual({
      waterMl: 750,
      kcal: 1200,
      proteinG: 90,
      carbsG: 0,
      fatG: 0,
    });
    expect(summaryB.hydrationEntries).toHaveLength(1);
    expect(summaryB.nutritionEntries).toHaveLength(1);
  });

  it("preserves logs non-destructively when nutritionEnabled is toggled false", async () => {
    const userId = await createUser(handle.db, "toggle@forfit.pl");
    const targetDate = "2026-12-04";

    await logNutritionOrHydration(handle.db, userId, {
      logDate: targetDate,
      waterMl: 500,
      kcal: 450,
      proteinG: 32,
      notePl: "Koktajl",
    });

    await handle.db
      .update(userSettings)
      .set({ nutritionEnabled: false })
      .where(eq(userSettings.userId, userId));

    const disabledSummary = await getDailyNutritionSummary(
      handle.db,
      userId,
      targetDate
    );
    expect(disabledSummary.nutritionEnabled).toBe(false);
    expect(disabledSummary.totals.waterMl).toBe(500);
    expect(disabledSummary.totals.proteinG).toBe(32);
    expect(disabledSummary.hydrationEntries).toHaveLength(1);
    expect(disabledSummary.nutritionEntries).toHaveLength(1);

    await handle.db
      .update(userSettings)
      .set({ nutritionEnabled: true })
      .where(eq(userSettings.userId, userId));

    const reenabledSummary = await getDailyNutritionSummary(
      handle.db,
      userId,
      targetDate
    );
    expect(reenabledSummary.nutritionEnabled).toBe(true);
    expect(reenabledSummary.totals.waterMl).toBe(500);
    expect(reenabledSummary.totals.kcal).toBe(450);
  });

  it("deletes a single user-owned hydration or nutrition entry, recomputes totals, and rejects cross-user/missing IDs with NotFoundError (AC-12)", async () => {
    const userA = await createUser(handle.db, "undo-a@forfit.pl");
    const userB = await createUser(handle.db, "undo-b@forfit.pl");
    const targetDate = "2026-12-04";

    await logNutritionOrHydration(handle.db, userA, {
      logDate: targetDate,
      waterMl: 250,
    });
    const afterWater = await logNutritionOrHydration(handle.db, userA, {
      logDate: targetDate,
      waterMl: 500,
    });
    const afterMacros = await logNutritionOrHydration(handle.db, userA, {
      logDate: targetDate,
      kcal: 420,
      proteinG: 30,
      carbsG: 40,
      fatG: 12,
      notePl: "Skyr",
    });

    const hydrationToDelete = afterWater.hydrationEntries.find(
      (e) => e.waterMl === 500
    )!;
    const nutritionToDelete = afterMacros.nutritionEntries[0]!;

    // Cross-user IDOR attempt must throw NotFoundError and leave rows intact
    await expect(
      deleteNutritionOrHydrationEntry(handle.db, userB, {
        kind: "hydration",
        id: hydrationToDelete.id,
        logDate: targetDate,
      })
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      deleteNutritionOrHydrationEntry(handle.db, userB, {
        kind: "nutrition",
        id: nutritionToDelete.id,
        logDate: targetDate,
      })
    ).rejects.toBeInstanceOf(NotFoundError);

    // Unknown ID must throw NotFoundError
    await expect(
      deleteNutritionOrHydrationEntry(handle.db, userA, {
        kind: "hydration",
        id: "non-existent-id",
      })
    ).rejects.toBeInstanceOf(NotFoundError);

    // Own hydration deletion recomputes totals cleanly
    const afterDeleteHydration = await deleteNutritionOrHydrationEntry(
      handle.db,
      userA,
      {
        kind: "hydration",
        id: hydrationToDelete.id,
      }
    );
    expect(afterDeleteHydration.totals.waterMl).toBe(250);
    expect(afterDeleteHydration.hydrationEntries).toHaveLength(1);
    expect(afterDeleteHydration.nutritionEntries).toHaveLength(1);

    // Own nutrition deletion recomputes totals cleanly
    const afterDeleteNutrition = await deleteNutritionOrHydrationEntry(
      handle.db,
      userA,
      {
        kind: "nutrition",
        id: nutritionToDelete.id,
        logDate: targetDate,
      }
    );
    expect(afterDeleteNutrition.totals.kcal).toBe(0);
    expect(afterDeleteNutrition.totals.proteinG).toBe(0);
    expect(afterDeleteNutrition.nutritionEntries).toHaveLength(0);
    expect(afterDeleteNutrition.totals.waterMl).toBe(250);
  });
});
