import crypto from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import {
  badges,
  bodyMetrics,
  exercises,
  gamificationState,
  hydrationLogs,
  nutritionLogs,
  rescueRoutines,
  scheduleEntries,
  userBadges,
  userSettings,
  users,
  weeklyChallenges,
  workoutSessions,
  workoutSets,
  workoutTemplates,
} from "@/db/schema";
import { ensureDemoSeeded, seedSystemCatalog } from "@/db/seed";
import { loginDemoUser } from "@/features/auth/server/auth-service";

describe("Polish Seed Catalog & Demo Seeding (S2)", () => {
  let handle: TestDbHandle;

  beforeAll(async () => {
    handle = await createTestDb();
  });

  afterAll(async () => {
    await handle.cleanup();
  });

  beforeEach(async () => {
    await handle.db.delete(workoutSets);
    await handle.db.delete(workoutSessions);
    await handle.db.delete(scheduleEntries);
    await handle.db.delete(workoutTemplates);
    await handle.db.delete(bodyMetrics);
    await handle.db.delete(userBadges);
    await handle.db.delete(weeklyChallenges);
    await handle.db.delete(nutritionLogs);
    await handle.db.delete(hydrationLogs);
    await handle.db.delete(gamificationState);
    await handle.db.delete(userSettings);
    await handle.db.delete(users);
    await handle.db.delete(exercises);
    await handle.db.delete(rescueRoutines);
    await handle.db.delete(badges);
  });

  it("seeds >= 36 Polish exercises across all 5 equipment types and ensures swap coverage for MACHINE & FREE_WEIGHT", async () => {
    await seedSystemCatalog(handle.db);
    // Run a second time to verify strict idempotency
    await seedSystemCatalog(handle.db);

    const allExercises = await handle.db.select().from(exercises);
    expect(allExercises.length).toBeGreaterThanOrEqual(36);

    const equipmentSet = new Set(allExercises.map((e) => e.equipment));
    expect(equipmentSet).toEqual(
      new Set(["MACHINE", "FREE_WEIGHT", "CABLE", "BODYWEIGHT", "MOBILITY"])
    );

    const patternSet = new Set(allExercises.map((e) => e.movementPattern));
    expect(patternSet.size).toBe(9);

    for (const ex of allExercises) {
      expect(ex.isSystem).toBe(true);
      expect(ex.namePl.length).toBeGreaterThan(2);
      expect(Array.isArray(ex.cuesPl)).toBe(true);
      expect(ex.cuesPl.length).toBeGreaterThanOrEqual(2);
      expect(ex.svgPoseKey.length).toBeGreaterThan(0);

      if (ex.equipment === "MACHINE" || ex.equipment === "FREE_WEIGHT") {
        const swapAlternatives = allExercises.filter(
          (candidate) =>
            candidate.id !== ex.id &&
            candidate.movementPattern === ex.movementPattern &&
            candidate.primaryMuscle === ex.primaryMuscle &&
            candidate.equipment !== ex.equipment
        );
        expect(
          swapAlternatives.length,
          `Exercise "${ex.namePl}" (${ex.slug}) must have at least 1 swap alternative with matching movementPattern=${ex.movementPattern} & primaryMuscle=${ex.primaryMuscle} on different equipment`
        ).toBeGreaterThanOrEqual(1);
      }
    }

    const allRoutines = await handle.db.select().from(rescueRoutines);
    expect(allRoutines).toHaveLength(4);
    for (const routine of allRoutines) {
      expect(routine.durationMinutes).toBeGreaterThanOrEqual(10);
      expect(routine.durationMinutes).toBeLessThanOrEqual(15);
      expect(routine.stepsJson.length).toBeGreaterThanOrEqual(4);
    }

    const allBadges = await handle.db.select().from(badges);
    expect(allBadges.length).toBeGreaterThanOrEqual(6);
  });

  it("idempotently seeds realistic Polish demo data for demo user", async () => {
    const demoUserId = crypto.randomUUID();
    const nowIso = new Date().toISOString();

    await handle.db.insert(users).values({
      id: demoUserId,
      email: "demo@forfit.app",
      passwordHash: "scrypt$00$00",
      displayName: "Konto Demo",
      isDemo: true,
      createdAt: nowIso,
    });

    await handle.db.insert(userSettings).values({
      userId: demoUserId,
      theme: "light",
      targetSessionsPerWeek: 3,
      nutritionEnabled: true,
      waterGoalMl: 2000,
      proteinGoalG: 120,
      quietHoursStart: "22:00",
      quietHoursEnd: "07:30",
      timezone: "Europe/Warsaw",
      remindersEnabled: false,
      updatedAt: nowIso,
    });

    await ensureDemoSeeded(handle.db, demoUserId);
    // Call twice to verify zero duplicates
    await ensureDemoSeeded(handle.db, demoUserId);

    const tplRows = await handle.db
      .select()
      .from(workoutTemplates)
      .where(eq(workoutTemplates.userId, demoUserId));
    expect(tplRows.length).toBeGreaterThanOrEqual(2);

    const sessionRows = await handle.db
      .select()
      .from(workoutSessions)
      .where(eq(workoutSessions.userId, demoUserId));
    expect(sessionRows.length).toBeGreaterThanOrEqual(4);

    const setRows = await handle.db
      .select()
      .from(workoutSets)
      .where(eq(workoutSets.userId, demoUserId));
    expect(setRows.length).toBeGreaterThanOrEqual(6);

    const metricRows = await handle.db
      .select()
      .from(bodyMetrics)
      .where(eq(bodyMetrics.userId, demoUserId));
    expect(metricRows.length).toBeGreaterThanOrEqual(6);

    const scheduleRows = await handle.db
      .select()
      .from(scheduleEntries)
      .where(eq(scheduleEntries.userId, demoUserId));
    expect(scheduleRows).toHaveLength(7);

    const badgeRows = await handle.db
      .select()
      .from(userBadges)
      .where(eq(userBadges.userId, demoUserId));
    expect(badgeRows.length).toBeGreaterThanOrEqual(1);

    const challengeRows = await handle.db
      .select()
      .from(weeklyChallenges)
      .where(eq(weeklyChallenges.userId, demoUserId));
    expect(challengeRows.length).toBeGreaterThanOrEqual(1);

    const hydrationRows = await handle.db
      .select()
      .from(hydrationLogs)
      .where(eq(hydrationLogs.userId, demoUserId));
    expect(hydrationRows.length).toBeGreaterThanOrEqual(1);

    const nutritionRows = await handle.db
      .select()
      .from(nutritionLogs)
      .where(eq(nutritionLogs.userId, demoUserId));
    expect(nutritionRows.length).toBeGreaterThanOrEqual(1);
  });

  it("loginDemoUser triggers ensureDemoSeeded and populates catalog + demo data idempotently", async () => {
    const first = await loginDemoUser(handle.db);
    expect(first.user.email).toBe("demo@forfit.app");

    const catalogEx = await handle.db.select().from(exercises);
    expect(catalogEx.length).toBeGreaterThanOrEqual(36);

    const demoSessions = await handle.db
      .select()
      .from(workoutSessions)
      .where(eq(workoutSessions.userId, first.user.id));
    expect(demoSessions.length).toBeGreaterThanOrEqual(4);

    // Calling loginDemoUser a second time remains idempotent
    const second = await loginDemoUser(handle.db);
    expect(second.user.id).toBe(first.user.id);
    const demoSessionsAfter = await handle.db
      .select()
      .from(workoutSessions)
      .where(eq(workoutSessions.userId, first.user.id));
    expect(demoSessionsAfter).toHaveLength(demoSessions.length);
  });
});
