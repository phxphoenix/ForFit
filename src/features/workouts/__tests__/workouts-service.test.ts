import crypto from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import {
  exercises,
  gamificationState,
  userBadges,
  userSettings,
  users,
  workoutSessions,
  workoutSets,
  workoutTemplates,
} from "@/db/schema";
import { seedSystemCatalog } from "@/db/seed";
import {
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/api";
import {
  createWorkoutSession,
  createWorkoutTemplate,
  deleteWorkoutSession,
  deleteWorkoutTemplate,
  getPreviousExercisePerformance,
  listWorkoutSessions,
  listWorkoutTemplates,
  updateWorkoutTemplate,
} from "@/features/workouts/server/workouts-service";

describe("Workouts Service (S4)", () => {
  let handle: TestDbHandle;

  beforeAll(async () => {
    handle = await createTestDb();
  });

  afterAll(async () => {
    await handle.cleanup();
  });

  beforeEach(async () => {
    await handle.db.delete(userBadges);
    await handle.db.delete(gamificationState);
    await handle.db.delete(workoutSets);
    await handle.db.delete(workoutSessions);
    await handle.db.delete(workoutTemplates);
    await handle.db.delete(userSettings);
    await handle.db.delete(exercises);
    await handle.db.delete(users);
    await seedSystemCatalog(handle.db);
  });

  async function createUser(email: string, displayName: string): Promise<string> {
    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    await handle.db.insert(users).values({
      id,
      email,
      passwordHash: "scrypt$test$test",
      displayName,
      isDemo: false,
      createdAt: nowIso,
    });
    await handle.db.insert(userSettings).values({
      userId: id,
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
    return id;
  }

  it("validates set modality rules and rejects out-of-bounds values with ValidationError", async () => {
    const userId = await createUser("ola@forfit.pl", "Ola");

    // STRENGTH with missing weightKg -> 400
    await expect(
      createWorkoutSession(handle.db, userId, {
        titlePl: "Siła",
        sets: [
          {
            exerciseId: "ex-wyciskanie-maszyna-siedzac",
            setOrder: 1,
            reps: 10,
            weightKg: null,
            completed: true,
          },
        ],
      })
    ).rejects.toBeInstanceOf(ValidationError);

    // TIMED with reps instead of durationSec -> 400
    await expect(
      createWorkoutSession(handle.db, userId, {
        titlePl: "Core",
        sets: [
          {
            exerciseId: "ex-deska-plank",
            setOrder: 1,
            reps: 10,
            durationSec: null,
            completed: true,
          },
        ],
      })
    ).rejects.toBeInstanceOf(ValidationError);

    // CARDIO with negative distance -> 400
    await expect(
      createWorkoutSession(handle.db, userId, {
        titlePl: "Cardio",
        sets: [
          {
            exerciseId: "ex-ergometr-wioslarski",
            setOrder: 1,
            durationSec: 300,
            distanceMeters: -50,
            completed: true,
          },
        ],
      })
    ).rejects.toBeInstanceOf(ValidationError);

    // STRENGTH with weightKg > 1000 -> 400
    await expect(
      createWorkoutSession(handle.db, userId, {
        titlePl: "Za ciężko",
        sets: [
          {
            exerciseId: "ex-wyciskanie-maszyna-siedzac",
            setOrder: 1,
            reps: 5,
            weightKg: 1200,
            completed: true,
          },
        ],
      })
    ).rejects.toBeInstanceOf(ValidationError);

    const rows = await handle.db
      .select()
      .from(workoutSessions)
      .where(eq(workoutSessions.userId, userId));
    expect(rows).toHaveLength(0);
  });

  it("rolls back workout session, sets, and gamification writes atomically on mid-transaction error", async () => {
    const userId = await createUser("janek@forfit.pl", "Janek");

    await expect(
      createWorkoutSession(
        handle.db,
        userId,
        {
          titlePl: "Pełny trening",
          quickSwapsCount: 1,
          sets: [
            {
              exerciseId: "ex-wyciskanie-maszyna-siedzac",
              setOrder: 1,
              reps: 10,
              weightKg: 45,
              completed: true,
            },
          ],
        },
        {
          beforeCommitHook: async () => {
            throw new Error("Simulated SQLite mid-transaction failure");
          },
        }
      )
    ).rejects.toThrow("Simulated SQLite mid-transaction failure");

    const [sessionsRows, setsRows, gamifRows, badgeRows] = await Promise.all([
      handle.db.select().from(workoutSessions).where(eq(workoutSessions.userId, userId)),
      handle.db.select().from(workoutSets).where(eq(workoutSets.userId, userId)),
      handle.db
        .select()
        .from(gamificationState)
        .where(eq(gamificationState.userId, userId)),
      handle.db.select().from(userBadges).where(eq(userBadges.userId, userId)),
    ]);

    expect(sessionsRows).toHaveLength(0);
    expect(setsRows).toHaveLength(0);
    expect(gamifRows).toHaveLength(0);
    expect(badgeRows).toHaveLength(0);
  });

  it("persists multi-modality workout session, updates gamification + quick swaps, and serves previous performance isolated per user", async () => {
    const userA = await createUser("usera@forfit.pl", "User A");
    const userB = await createUser("userb@forfit.pl", "User B");

    const t1 = new Date("2026-12-01T18:00:00.000Z");
    const t2 = new Date("2026-12-03T18:00:00.000Z");

    // User A older session
    await createWorkoutSession(
      handle.db,
      userA,
      {
        titlePl: "Trening 1",
        startedAt: "2026-12-01T17:15:00.000Z",
        completedAt: t1.toISOString(),
        sets: [
          {
            exerciseId: "ex-wyciskanie-maszyna-siedzac",
            setOrder: 1,
            reps: 10,
            weightKg: 40,
            completed: true,
          },
        ],
      },
      { now: t1 }
    );

    // User A newer multi-modality session with quickSwapsCount = 2
    const result2 = await createWorkoutSession(
      handle.db,
      userA,
      {
        titlePl: "Trening 2",
        startedAt: "2026-12-03T17:10:00.000Z",
        completedAt: t2.toISOString(),
        quickSwapsCount: 2,
        sets: [
          {
            exerciseId: "ex-wyciskanie-maszyna-siedzac",
            setOrder: 1,
            reps: 10,
            weightKg: 47.5,
            completed: true,
          },
          {
            exerciseId: "ex-wyciskanie-maszyna-siedzac",
            setOrder: 2,
            reps: 8,
            weightKg: 50,
            completed: true,
          },
          {
            exerciseId: "ex-pompki-klasyczne",
            setOrder: 1,
            reps: 14,
            completed: true,
          },
          {
            exerciseId: "ex-deska-plank",
            setOrder: 1,
            durationSec: 45,
            completed: true,
          },
          {
            exerciseId: "ex-ergometr-wioslarski",
            setOrder: 1,
            durationSec: 420,
            distanceMeters: 1500,
            completed: true,
          },
        ],
      },
      { now: t2 }
    );

    expect(result2.session.sessionType).toBe("STANDARD");
    expect(result2.session.status).toBe("COMPLETED");
    expect(result2.session.durationSec).toBe(3000);
    expect(result2.session.sets).toHaveLength(5);
    expect(result2.gamification.totalSessionsCompleted).toBe(2);
    expect(result2.gamification.currentWeekSessions).toBe(2);
    expect(result2.gamification.totalQuickSwaps).toBe(2);

    // Badges "pierwszy-krok" and "odwaga-zmiany" awarded idempotently
    const earnedBadges = await handle.db
      .select()
      .from(userBadges)
      .where(eq(userBadges.userId, userA));
    expect(earnedBadges.length).toBeGreaterThanOrEqual(2);

    // Cross-user template reference in createWorkoutSession -> ForbiddenError
    const tplB = await createWorkoutTemplate(handle.db, userB, {
      namePl: "Plan B",
      items: [{ exerciseId: "ex-pompki-klasyczne", targetSets: 2, defaultRestSec: 60 }],
    });
    await expect(
      createWorkoutSession(handle.db, userA, {
        templateId: tplB.id,
        titlePl: "Próba użycia obcego planu",
        sets: [{ exerciseId: "ex-pompki-klasyczne", setOrder: 1, reps: 10 }],
      })
    ).rejects.toBeInstanceOf(ForbiddenError);

    // User B logs a much heavier weight that must NEVER leak into User A's previous performance
    await createWorkoutSession(
      handle.db,
      userB,
      {
        titlePl: "Trening B",
        sets: [
          {
            exerciseId: "ex-wyciskanie-maszyna-siedzac",
            setOrder: 1,
            reps: 5,
            weightKg: 120,
            completed: true,
          },
        ],
      },
      { now: new Date("2026-12-04T10:00:00.000Z") }
    );

    const prevA = await getPreviousExercisePerformance(handle.db, userA, [
      "ex-wyciskanie-maszyna-siedzac",
      "ex-deska-plank",
    ]);

    expect(prevA["ex-wyciskanie-maszyna-siedzac"]?.sets).toHaveLength(2);
    expect(prevA["ex-wyciskanie-maszyna-siedzac"]?.sets[0]?.weightKg).toBe(47.5);
    expect(prevA["ex-wyciskanie-maszyna-siedzac"]?.sets[1]?.weightKg).toBe(50);
    expect(prevA["ex-deska-plank"]?.sets[0]?.durationSec).toBe(45);

    const sessionsA = await listWorkoutSessions(handle.db, userA);
    expect(sessionsA).toHaveLength(2);

    // Cross-user delete must throw ForbiddenError
    await expect(
      deleteWorkoutSession(handle.db, userB, result2.session.id)
    ).rejects.toBeInstanceOf(ForbiddenError);

    // Owner delete removes session and updates gamification
    const delRes = await deleteWorkoutSession(handle.db, userA, result2.session.id);
    expect(delRes.deletedId).toBe(result2.session.id);
    expect(delRes.gamification.totalSessionsCompleted).toBe(1);
  });

  it("manages workout templates with ownership isolation and exercise validation", async () => {
    const userA = await createUser("tpla@forfit.pl", "A");
    const userB = await createUser("tplb@forfit.pl", "B");

    const tpl = await createWorkoutTemplate(handle.db, userA, {
      namePl: "FBW Start",
      descriptionPl: "Spokojny plan",
      estimatedMinutes: 40,
      items: [
        {
          exerciseId: "ex-wyciskanie-maszyna-siedzac",
          targetSets: 3,
          defaultRestSec: 90,
        },
        {
          exerciseId: "ex-deska-plank",
          targetSets: 2,
          defaultRestSec: 60,
        },
      ],
    });

    expect(tpl.items).toHaveLength(2);
    expect(tpl.items[0]?.exercise.namePl).toBe("Wyciskanie na maszynie siedząc");

    const listA = await listWorkoutTemplates(handle.db, userA);
    const listB = await listWorkoutTemplates(handle.db, userB);
    expect(listA).toHaveLength(1);
    expect(listB).toHaveLength(0);

    // Cross-user update & delete -> ForbiddenError; unknown ID -> NotFoundError
    await expect(
      updateWorkoutTemplate(handle.db, userB, tpl.id, { namePl: "Ukradziony" })
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      deleteWorkoutTemplate(handle.db, userB, tpl.id)
    ).rejects.toBeInstanceOf(ForbiddenError);
    await expect(
      deleteWorkoutTemplate(handle.db, userA, "non-existent-tpl")
    ).rejects.toBeInstanceOf(NotFoundError);

    const updated = await updateWorkoutTemplate(handle.db, userA, tpl.id, {
      namePl: "FBW Poziom 2",
      items: [
        {
          exerciseId: "ex-wypychanie-nog-suwnica",
          targetSets: 4,
          defaultRestSec: 120,
        },
      ],
    });
    expect(updated.namePl).toBe("FBW Poziom 2");
    expect(updated.items).toHaveLength(1);
    expect(updated.items[0]?.exerciseId).toBe("ex-wypychanie-nog-suwnica");

    const del = await deleteWorkoutTemplate(handle.db, userA, tpl.id);
    expect(del.deletedId).toBe(tpl.id);
    expect(await listWorkoutTemplates(handle.db, userA)).toHaveLength(0);
  });
});
