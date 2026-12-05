import crypto from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import {
  bodyMetrics,
  exercises,
  users,
  workoutSessions,
  workoutSets,
} from "@/db/schema";
import { seedSystemCatalog } from "@/db/seed";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/api";
import {
  createBodyMetric,
  deleteBodyMetric,
  getExerciseProgress,
  listBodyMetrics,
} from "@/features/progress/server/progress-service";

describe("progress-service (S6)", () => {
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
    await handle.db.delete(bodyMetrics);
    await handle.db.delete(exercises);
    await handle.db.delete(users);
    await seedSystemCatalog(handle.db);
  });

  async function createUser(id: string, email: string) {
    await handle.db.insert(users).values({
      id,
      email,
      passwordHash: "scrypt$00$00",
      displayName: email.split("@")[0] ?? "User",
      isDemo: false,
      createdAt: "2026-11-01T10:00:00.000Z",
    });
  }

  async function seedSessionWithSets(params: {
    userId: string;
    sessionId: string;
    localDate: string;
    completedAt: string;
    titlePl: string;
    sets: Array<{
      exerciseId: string;
      setOrder: number;
      reps?: number | null;
      weightKg?: number | null;
      durationSec?: number | null;
      distanceMeters?: number | null;
      completed?: boolean;
    }>;
  }) {
    await handle.db.insert(workoutSessions).values({
      id: params.sessionId,
      userId: params.userId,
      templateId: null,
      rescueRoutineId: null,
      sessionType: "STANDARD",
      status: "COMPLETED",
      titlePl: params.titlePl,
      localDate: params.localDate,
      startedAt: params.completedAt,
      completedAt: params.completedAt,
      durationSec: 2400,
      notesPl: "",
    });

    await handle.db.insert(workoutSets).values(
      params.sets.map((s) => ({
        id: crypto.randomUUID(),
        sessionId: params.sessionId,
        userId: params.userId,
        exerciseId: s.exerciseId,
        setOrder: s.setOrder,
        reps: s.reps ?? null,
        weightKg: s.weightKg ?? null,
        durationSec: s.durationSec ?? null,
        distanceMeters: s.distanceMeters ?? null,
        completed: s.completed ?? true,
      }))
    );
  }

  it("prioritizes performed exercises and computes chronological series, volume, e1RM, and PRs strictly per user", async () => {
    await createUser("user-a", "ania@forfit.pl");
    await createUser("user-b", "bartek@forfit.pl");

    // Strength exercise: ex-wyciskanie-hantli-lawka
    // Cardio exercise: ex-marsz-bieznia (or whatever exists; let's look up from DB)
    const allEx = await handle.db.select().from(exercises);
    const strengthEx = allEx.find((e) => e.setType === "STRENGTH");
    const cardioEx = allEx.find((e) => e.setType === "CARDIO");
    const timedEx = allEx.find((e) => e.setType === "TIMED");
    expect(strengthEx).toBeDefined();
    expect(cardioEx).toBeDefined();
    expect(timedEx).toBeDefined();

    // User A performs 2 sessions of strengthEx + 1 session of cardioEx + 1 session of timedEx
    await seedSessionWithSets({
      userId: "user-a",
      sessionId: "sess-a-1",
      localDate: "2026-11-10",
      completedAt: "2026-11-10T18:00:00.000Z",
      titlePl: "Trening A1",
      sets: [
        { exerciseId: strengthEx!.id, setOrder: 1, reps: 8, weightKg: 40 },
        { exerciseId: strengthEx!.id, setOrder: 2, reps: 8, weightKg: 40 },
        // Incomplete set should be excluded from PRs & series
        {
          exerciseId: strengthEx!.id,
          setOrder: 3,
          reps: 15,
          weightKg: 200,
          completed: false,
        },
      ],
    });

    await seedSessionWithSets({
      userId: "user-a",
      sessionId: "sess-a-2",
      localDate: "2026-11-15",
      completedAt: "2026-11-15T18:00:00.000Z",
      titlePl: "Trening A2",
      sets: [
        { exerciseId: strengthEx!.id, setOrder: 1, reps: 5, weightKg: 50 },
        { exerciseId: cardioEx!.id, setOrder: 1, durationSec: 900, distanceMeters: 2200 },
        { exerciseId: timedEx!.id, setOrder: 1, durationSec: 65 },
      ],
    });

    // User B logs heavier weight on the same exercise -> MUST NOT leak into User A!
    await seedSessionWithSets({
      userId: "user-b",
      sessionId: "sess-b-1",
      localDate: "2026-11-16",
      completedAt: "2026-11-16T18:00:00.000Z",
      titlePl: "Trening B1",
      sets: [{ exerciseId: strengthEx!.id, setOrder: 1, reps: 5, weightKg: 140 }],
    });

    const defaultProgress = await getExerciseProgress(handle.db, "user-a");
    // Performed exercises come first
    const performedIds = new Set([strengthEx!.id, cardioEx!.id, timedEx!.id]);
    expect(performedIds.has(defaultProgress.exercises[0]!.id)).toBe(true);
    expect(defaultProgress.exercises[0]!.sessionCount).toBeGreaterThanOrEqual(1);

    const strengthProgress = await getExerciseProgress(
      handle.db,
      "user-a",
      strengthEx!.id
    );
    expect(strengthProgress.selectedExercise?.id).toBe(strengthEx!.id);
    expect(strengthProgress.selectedSeries).toHaveLength(2);
    expect(strengthProgress.selectedSeries[0]).toMatchObject({
      sessionId: "sess-a-1",
      localDate: "2026-11-10",
      maxWeightKg: 40,
      totalVolumeKg: 640, // 8*40 + 8*40
      bestE1Rm: 50.7, // 40 * (1 + 8/30) = 50.666...
      setCount: 2,
    });
    expect(strengthProgress.selectedSeries[1]).toMatchObject({
      sessionId: "sess-a-2",
      localDate: "2026-11-15",
      maxWeightKg: 50,
      totalVolumeKg: 250,
      bestE1Rm: 58.3, // 50 * (1 + 5/30)
      setCount: 1,
    });
    expect(strengthProgress.prs).toEqual({
      maxWeightKg: 50,
      bestE1Rm: 58.3,
      maxReps: 8,
      bestVolumeKg: 640,
      bestDurationSec: null,
      bestDistanceMeters: null,
    });

    const cardioProgress = await getExerciseProgress(
      handle.db,
      "user-a",
      cardioEx!.id
    );
    expect(cardioProgress.prs.bestDurationSec).toBe(900);
    expect(cardioProgress.prs.bestDistanceMeters).toBe(2200);
    expect(cardioProgress.selectedSeries[0]?.totalDistanceMeters).toBe(2200);
  });

  it("throws NotFoundError when requesting progress for a nonexistent exerciseId", async () => {
    await createUser("user-a", "ania@forfit.pl");
    await expect(
      getExerciseProgress(handle.db, "user-a", "nieistniejace-cwiczenie")
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("validates body metrics bounds, computes 7-day smoothed trends, and enforces delete ownership", async () => {
    await createUser("user-a", "ania@forfit.pl");
    await createUser("user-b", "bartek@forfit.pl");

    // Validation errors
    await expect(
      createBodyMetric(handle.db, "user-a", {
        recordedDate: "2026-11-10",
        weightKg: 0,
      })
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      createBodyMetric(handle.db, "user-a", {
        recordedDate: "2026-11-10",
        waistCm: 350,
      })
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      createBodyMetric(handle.db, "user-a", {
        recordedDate: "2026-11-10",
      })
    ).rejects.toBeInstanceOf(ValidationError);

    // Valid inserts for User A (out of chronological order to test sorting)
    const m2 = await createBodyMetric(handle.db, "user-a", {
      recordedDate: "2026-11-05",
      weightKg: 70.0,
      waistCm: 78.0,
    });
    const m1 = await createBodyMetric(handle.db, "user-a", {
      recordedDate: "2026-11-01",
      weightKg: 72.0,
      waistCm: 80.0,
    });

    // User B inserts their own metric
    const mb = await createBodyMetric(handle.db, "user-b", {
      recordedDate: "2026-11-03",
      weightKg: 95.0,
    });

    const summaryA = await listBodyMetrics(handle.db, "user-a");
    expect(summaryA.metrics.map((m) => m.id)).toEqual([m1.id, m2.id]);
    expect(summaryA.trends.weightKg).toEqual([
      { id: m1.id, recordedDate: "2026-11-01", value: 72.0, trendValue: 72 },
      { id: m2.id, recordedDate: "2026-11-05", value: 70.0, trendValue: 71 },
    ]);
    expect(summaryA.trends.waistCm).toEqual([
      { id: m1.id, recordedDate: "2026-11-01", value: 80.0, trendValue: 80 },
      { id: m2.id, recordedDate: "2026-11-05", value: 78.0, trendValue: 79 },
    ]);
    expect(summaryA.trends.chestCm).toEqual([]);

    // Ownership checks on delete
    await expect(
      deleteBodyMetric(handle.db, "user-a", "missing-id")
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      deleteBodyMetric(handle.db, "user-a", mb.id)
    ).rejects.toBeInstanceOf(ForbiddenError);

    // Confirm User B metric still exists
    const summaryB = await listBodyMetrics(handle.db, "user-b");
    expect(summaryB.metrics).toHaveLength(1);

    // User A deletes own metric
    await deleteBodyMetric(handle.db, "user-a", m1.id);
    const afterDeleteA = await listBodyMetrics(handle.db, "user-a");
    expect(afterDeleteA.metrics.map((m) => m.id)).toEqual([m2.id]);
  });
});
