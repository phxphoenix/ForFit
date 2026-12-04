import crypto from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import {
  badges,
  scheduleEntries,
  userBadges,
  userSettings,
  users,
  workoutTemplates,
} from "@/db/schema";
import { seedSystemCatalog } from "@/db/seed";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import {
  PushSubscribeInputSchema,
  PushUnsubscribeSchema,
  RescheduleSchema,
  UpdateScheduleSchema,
} from "@/features/schedule/contracts";
import {
  getWeeklySchedule,
  rescheduleTrainingDay,
  upsertWeeklySchedule,
} from "@/features/schedule/server/schedule-service";
import { evaluatePushEligibility } from "@/features/schedule/server/push-service";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/api";

describe("Schedule contracts & service (S7)", () => {
  let handle: TestDbHandle;

  beforeAll(async () => {
    handle = await createTestDb();
  });

  afterAll(async () => {
    await handle.cleanup();
  });

  beforeEach(async () => {
    await handle.db.delete(userBadges);
    await handle.db.delete(scheduleEntries);
    await handle.db.delete(workoutTemplates);
    await handle.db.delete(userSettings);
    await handle.db.delete(badges);
    await handle.db.delete(users);
    await seedSystemCatalog(handle.db);
  });

  async function createUser(email: string, displayName: string): Promise<string> {
    const id = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    await handle.db.insert(users).values({
      id,
      email,
      passwordHash: "scrypt$00$00",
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

  it("validates UpdateScheduleSchema, RescheduleSchema, and PushSubscribe/Unsubscribe schemas", () => {
    const validUpdate = UpdateScheduleSchema.safeParse({
      entries: [
        { dayOfWeek: 0, dayType: "TRAINING", templateId: null, preferredTime: "18:00" },
        { dayOfWeek: 1, dayType: "REST", preferredTime: "18:00" },
      ],
    });
    expect(validUpdate.success).toBe(true);

    const validArrayUpdate = UpdateScheduleSchema.safeParse([
      { dayOfWeek: 0, dayType: "TRAINING", preferredTime: "17:30" },
    ]);
    expect(validArrayUpdate.success).toBe(true);

    const dupDays = UpdateScheduleSchema.safeParse({
      entries: [
        { dayOfWeek: 2, dayType: "TRAINING", preferredTime: "18:00" },
        { dayOfWeek: 2, dayType: "REST", preferredTime: "18:00" },
      ],
    });
    expect(dupDays.success).toBe(false);

    expect(RescheduleSchema.safeParse({ fromDay: 0, toDay: 0 }).success).toBe(false);
    expect(RescheduleSchema.safeParse({ fromDay: 0, toDay: 7 }).success).toBe(false);
    expect(RescheduleSchema.safeParse({ fromDay: 0, toDay: 1 }).success).toBe(true);

    expect(
      PushSubscribeInputSchema.safeParse({
        endpoint: "http://insecure.example.com/push",
        keys: { p256dh: "abc", auth: "def" },
      }).success
    ).toBe(false);
    expect(
      PushSubscribeInputSchema.safeParse({
        endpoint: "https://fcm.googleapis.com/fcm/send/abc",
        keys: { p256dh: "abc", auth: "def" },
      }).success
    ).toBe(true);

    expect(
      PushUnsubscribeSchema.safeParse({
        endpoint: "http://insecure.example.com/push",
      }).success
    ).toBe(false);
    expect(
      PushUnsubscribeSchema.safeParse({
        endpoint: "https://fcm.googleapis.com/fcm/send/abc",
      }).success
    ).toBe(true);
  });

  it("auto-initializes calm Mon-Sun schedule once and rejects cross-user templateId", async () => {
    const userA = await createUser("anna@forfit.pl", "Anna");
    const userB = await createUser("bartek@forfit.pl", "Bartek");

    const tplB = crypto.randomUUID();
    await handle.db.insert(workoutTemplates).values({
      id: tplB,
      userId: userB,
      namePl: "Plan Bartka",
      descriptionPl: "",
      estimatedMinutes: 40,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const initial = await getWeeklySchedule(handle.db, userA);
    expect(initial.entries).toHaveLength(7);
    expect(initial.entries.map((e) => e.dayOfWeek)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(initial.entries.some((e) => e.dayType === "TRAINING")).toBe(true);
    expect(
      initial.entries.some((e) => e.dayType === "REST" || e.dayType === "RECOVERY")
    ).toBe(true);

    await expect(
      upsertWeeklySchedule(handle.db, userA, [
        { dayOfWeek: 0, dayType: "TRAINING", templateId: tplB, preferredTime: "18:00" },
      ])
    ).rejects.toBeInstanceOf(ForbiddenError);

    await expect(
      upsertWeeklySchedule(handle.db, userA, [
        {
          dayOfWeek: 0,
          dayType: "TRAINING",
          templateId: "non-existent-tpl",
          preferredTime: "18:00",
        },
      ])
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("reschedules training day atomically, swaps template, and awards elastycznosc badge idempotently", async () => {
    const userA = await createUser("celina@forfit.pl", "Celina");
    const tplId = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    await handle.db.insert(workoutTemplates).values({
      id: tplId,
      userId: userA,
      namePl: "Siła całego ciała",
      descriptionPl: "",
      estimatedMinutes: 45,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    await upsertWeeklySchedule(handle.db, userA, [
      { dayOfWeek: 0, dayType: "TRAINING", templateId: tplId, preferredTime: "17:30" },
      { dayOfWeek: 1, dayType: "RECOVERY", templateId: null, preferredTime: "18:00" },
      { dayOfWeek: 2, dayType: "TRAINING", templateId: null, preferredTime: "18:00" },
      { dayOfWeek: 3, dayType: "REST", templateId: null, preferredTime: "18:00" },
      { dayOfWeek: 4, dayType: "TRAINING", templateId: null, preferredTime: "18:00" },
      { dayOfWeek: 5, dayType: "REST", templateId: null, preferredTime: "10:00" },
      { dayOfWeek: 6, dayType: "REST", templateId: null, preferredTime: "10:00" },
    ]);

    const firstMove = await rescheduleTrainingDay(handle.db, userA, {
      fromDay: 0,
      toDay: 1,
    });
    const day0 = firstMove.schedule.entries.find((e) => e.dayOfWeek === 0);
    const day1 = firstMove.schedule.entries.find((e) => e.dayOfWeek === 1);
    expect(day0?.dayType).toBe("RECOVERY");
    expect(day0?.templateId).toBeNull();
    expect(day1?.dayType).toBe("TRAINING");
    expect(day1?.templateId).toBe(tplId);

    const earnedAfterFirst = await handle.db
      .select()
      .from(userBadges)
      .where(eq(userBadges.userId, userA));
    expect(earnedAfterFirst).toHaveLength(1);

    // Move again: badge must remain single row (idempotent)
    await rescheduleTrainingDay(handle.db, userA, { fromDay: 1, toDay: 3 });
    const earnedAfterSecond = await handle.db
      .select()
      .from(userBadges)
      .where(eq(userBadges.userId, userA));
    expect(earnedAfterSecond).toHaveLength(1);

    // Reject moving from a REST day
    await expect(
      rescheduleTrainingDay(handle.db, userA, { fromDay: 0, toDay: 5 })
    ).rejects.toBeInstanceOf(ValidationError);

    // Reject moving onto an occupied TRAINING day
    await expect(
      rescheduleTrainingDay(handle.db, userA, { fromDay: 3, toDay: 2 })
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("rolls back reschedule transaction completely if a mid-transaction hook fails", async () => {
    const userA = await createUser("dorota@forfit.pl", "Dorota");
    const tplId = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    await handle.db.insert(workoutTemplates).values({
      id: tplId,
      userId: userA,
      namePl: "Spokojny dół ciała",
      descriptionPl: "",
      estimatedMinutes: 40,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    await upsertWeeklySchedule(handle.db, userA, [
      { dayOfWeek: 0, dayType: "TRAINING", templateId: tplId, preferredTime: "18:00" },
      { dayOfWeek: 1, dayType: "REST", templateId: null, preferredTime: "18:00" },
    ]);

    await expect(
      rescheduleTrainingDay(
        handle.db,
        userA,
        { fromDay: 0, toDay: 1 },
        {
          afterMoveHook: async () => {
            throw new Error("Simulated mid-tx failure");
          },
        }
      )
    ).rejects.toThrow("Simulated mid-tx failure");

    const rows = await handle.db
      .select()
      .from(scheduleEntries)
      .where(eq(scheduleEntries.userId, userA));
    const day0 = rows.find((r) => r.dayOfWeek === 0);
    const day1 = rows.find((r) => r.dayOfWeek === 1);
    expect(day0?.dayType).toBe("TRAINING");
    expect(day0?.templateId).toBe(tplId);
    expect(day1?.dayType).toBe("REST");
    expect(day1?.templateId).toBeNull();
  });

  describe("evaluatePushEligibility", () => {
    const baseParams = {
      remindersEnabled: true,
      localTimeHHmm: "18:00",
      quietHoursStart: "22:00",
      quietHoursEnd: "07:30",
      todayDayType: "TRAINING" as const,
      completedSessionsTodayCount: 0,
      lastNotifiedDate: null,
      localDate: "2026-12-04",
    };

    it("returns eligible on TRAINING day outside quiet hours with zero completed sessions", () => {
      expect(evaluatePushEligibility(baseParams)).toEqual({
        eligible: true,
        reason: "ELIGIBLE",
      });
      expect(
        evaluatePushEligibility({ ...baseParams, localTimeHHmm: "07:30" }).eligible
      ).toBe(true);
      expect(
        evaluatePushEligibility({ ...baseParams, localTimeHHmm: "21:59" }).eligible
      ).toBe(true);
    });

    it("suppresses during overnight 22:00-07:30 quiet hours", () => {
      for (const time of ["22:00", "23:45", "00:00", "03:15", "07:29"]) {
        const res = evaluatePushEligibility({ ...baseParams, localTimeHHmm: time });
        expect(res).toEqual({ eligible: false, reason: "QUIET_HOURS" });
      }
    });

    it("suppresses on REST and RECOVERY days", () => {
      expect(
        evaluatePushEligibility({ ...baseParams, todayDayType: "REST" })
      ).toEqual({ eligible: false, reason: "NOT_TRAINING_DAY" });

      expect(
        evaluatePushEligibility({ ...baseParams, todayDayType: "RECOVERY" })
      ).toEqual({ eligible: false, reason: "NOT_TRAINING_DAY" });
    });

    it("suppresses when reminders disabled, session already completed today, or already notified", () => {
      expect(
        evaluatePushEligibility({ ...baseParams, remindersEnabled: false })
      ).toEqual({ eligible: false, reason: "REMINDERS_DISABLED" });

      expect(
        evaluatePushEligibility({ ...baseParams, completedSessionsTodayCount: 1 })
      ).toEqual({ eligible: false, reason: "SESSION_ALREADY_COMPLETED_TODAY" });

      expect(
        evaluatePushEligibility({
          ...baseParams,
          lastNotifiedDate: "2026-12-04",
        })
      ).toEqual({ eligible: false, reason: "ALREADY_NOTIFIED_TODAY" });
    });
  });
});
