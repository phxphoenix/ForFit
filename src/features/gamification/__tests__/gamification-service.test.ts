import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  badges,
  gamificationState,
  scheduleEntries,
  userBadges,
  userSettings,
  users,
  weeklyChallenges,
  workoutSessions,
} from "@/db/schema";
import { seedSystemCatalog } from "@/db/seed";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import {
  evaluateGamificationForUser,
  getGamificationOverview,
  incrementQuickSwapCount,
} from "@/features/gamification/server/gamification-service";

describe("Gamification Service (S8 - Recovery-Aware Rhythm, Streaks, Badges & Challenges)", () => {
  let handle: TestDbHandle;

  beforeAll(async () => {
    handle = await createTestDb();
  });

  afterAll(async () => {
    await handle.cleanup();
  });

  beforeEach(async () => {
    await handle.db.delete(weeklyChallenges);
    await handle.db.delete(userBadges);
    await handle.db.delete(gamificationState);
    await handle.db.delete(workoutSessions);
    await handle.db.delete(scheduleEntries);
    await handle.db.delete(userSettings);
    await handle.db.delete(badges);
    await handle.db.delete(users);
    await seedSystemCatalog(handle.db);
  });

  async function seedUser(
    id: string,
    email: string,
    targetSessionsPerWeek = 3,
    timezone = "Europe/Warsaw"
  ) {
    const nowIso = "2026-12-01T10:00:00.000Z";
    await handle.db.insert(users).values({
      id,
      email,
      passwordHash: "scrypt$00$00",
      displayName: "Tester",
      isDemo: false,
      createdAt: nowIso,
    });
    await handle.db.insert(userSettings).values({
      userId: id,
      theme: "light",
      targetSessionsPerWeek,
      nutritionEnabled: true,
      waterGoalMl: 2000,
      proteinGoalG: 120,
      quietHoursStart: "22:00",
      quietHoursEnd: "07:30",
      timezone,
      remindersEnabled: false,
      updatedAt: nowIso,
    });
  }

  async function addSession(
    userId: string,
    localDate: string,
    sessionType: "STANDARD" | "RESCUE" = "STANDARD"
  ) {
    await handle.db.insert(workoutSessions).values({
      id: crypto.randomUUID(),
      userId,
      templateId: null,
      rescueRoutineId: null,
      sessionType,
      status: "COMPLETED",
      titlePl: sessionType === "RESCUE" ? "Sesja ratunkowa" : "Trening siłowy",
      localDate,
      startedAt: `${localDate}T17:00:00.000Z`,
      completedAt: `${localDate}T17:30:00.000Z`,
      durationSec: sessionType === "RESCUE" ? 720 : 2400,
      notesPl: "",
    });
  }

  it("preserves weekly streak across scheduled REST/RECOVERY days and single missed day recovered later in the same ISO week", async () => {
    await seedUser("u-1", "u1@forfit.pl", 3);

    // Schedule has REST and RECOVERY days
    await handle.db.insert(scheduleEntries).values([
      {
        id: crypto.randomUUID(),
        userId: "u-1",
        dayOfWeek: 0,
        dayType: "TRAINING",
        templateId: null,
        preferredTime: "18:00",
        updatedAt: "2026-12-01T10:00:00.000Z",
      },
      {
        id: crypto.randomUUID(),
        userId: "u-1",
        dayOfWeek: 1,
        dayType: "REST",
        templateId: null,
        preferredTime: "18:00",
        updatedAt: "2026-12-01T10:00:00.000Z",
      },
      {
        id: crypto.randomUUID(),
        userId: "u-1",
        dayOfWeek: 3,
        dayType: "RECOVERY",
        templateId: null,
        preferredTime: "18:00",
        updatedAt: "2026-12-01T10:00:00.000Z",
      },
    ]);

    // Week 2026-W48 (Nov 23 - Nov 29): 3 sessions (Mon, Thu, Sat - missed Wed, made up Thu/Sat)
    await addSession("u-1", "2026-11-23", "STANDARD");
    await addSession("u-1", "2026-11-26", "STANDARD");
    await addSession("u-1", "2026-11-28", "STANDARD");

    // Week 2026-W49 (Nov 30 - Dec 6): 2 STANDARD + 1 RESCUE (made up on Sunday Dec 6)
    await addSession("u-1", "2026-11-30", "STANDARD");
    await addSession("u-1", "2026-12-03", "RESCUE");
    await addSession("u-1", "2026-12-06", "STANDARD");

    // Evaluate on Sunday Dec 6, 2026 (2026-W49)
    const result = await evaluateGamificationForUser(
      handle.db,
      "u-1",
      new Date("2026-12-06T19:00:00.000Z")
    );

    expect(result.currentIsoWeek).toBe("2026-W49");
    expect(result.currentWeekSessions).toBe(3);
    expect(result.weeklyStreakCount).toBe(2);
    expect(result.longestWeeklyStreak).toBe(2);
    expect(result.totalSessionsCompleted).toBe(6);
    expect(result.totalRescueSessions).toBe(1);
  });

  it("does not punish streak mid-week before the current ISO week ends and increments once target is reached", async () => {
    await seedUser("u-mid", "mid@forfit.pl", 3);

    // 2026-W47 (Nov 16 - Nov 22): 3 sessions
    await addSession("u-mid", "2026-11-16", "STANDARD");
    await addSession("u-mid", "2026-11-18", "STANDARD");
    await addSession("u-mid", "2026-11-20", "STANDARD");

    // 2026-W48 (Nov 23 - Nov 29): 3 sessions
    await addSession("u-mid", "2026-11-23", "STANDARD");
    await addSession("u-mid", "2026-11-25", "RESCUE");
    await addSession("u-mid", "2026-11-27", "STANDARD");

    // 2026-W49 Tuesday Dec 1: only 1 session so far (< target 3)
    await addSession("u-mid", "2026-11-30", "STANDARD");

    const midWeekState = await evaluateGamificationForUser(
      handle.db,
      "u-mid",
      new Date("2026-12-01T12:00:00.000Z")
    );
    expect(midWeekState.currentIsoWeek).toBe("2026-W49");
    expect(midWeekState.currentWeekSessions).toBe(1);
    // Prior 2-week streak MUST be preserved mid-week!
    expect(midWeekState.weeklyStreakCount).toBe(2);

    // User completes 2 more sessions (including a RESCUE session) in W49
    await addSession("u-mid", "2026-12-03", "RESCUE");
    await addSession("u-mid", "2026-12-05", "STANDARD");

    const endWeekState = await evaluateGamificationForUser(
      handle.db,
      "u-mid",
      new Date("2026-12-05T18:00:00.000Z")
    );
    expect(endWeekState.currentWeekSessions).toBe(3);
    expect(endWeekState.weeklyStreakCount).toBe(3);
    expect(endWeekState.longestWeeklyStreak).toBe(3);
  });

  it("handles ISO week rollover including year-boundary 53-week rollover and streak reset after missed week", async () => {
    await seedUser("u-roll", "roll@forfit.pl", 2);

    // 2026-W52 (Dec 21 - Dec 27, 2026): 2 sessions
    await addSession("u-roll", "2026-12-21");
    await addSession("u-roll", "2026-12-24");

    // 2026-W53 (Dec 28, 2026 - Jan 3, 2027): 2 sessions
    await addSession("u-roll", "2026-12-28");
    await addSession("u-roll", "2027-01-02");

    // On Monday of 2027-W01 (Jan 4, 2027), 0 sessions so far -> streak 2 preserved!
    const w01Mid = await evaluateGamificationForUser(
      handle.db,
      "u-roll",
      new Date("2027-01-04T12:00:00.000Z")
    );
    expect(w01Mid.currentIsoWeek).toBe("2027-W01");
    expect(w01Mid.weeklyStreakCount).toBe(2);

    // If user skips 2027-W01 entirely, on Monday of 2027-W02 (Jan 11, 2027) streak resets to 0 while longestWeeklyStreak stays 2
    const w02Start = await evaluateGamificationForUser(
      handle.db,
      "u-roll",
      new Date("2027-01-11T12:00:00.000Z")
    );
    expect(w02Start.currentIsoWeek).toBe("2027-W02");
    expect(w02Start.weeklyStreakCount).toBe(0);
    expect(w02Start.longestWeeklyStreak).toBe(2);
  });

  it("awards calm Polish badges and weekly challenges idempotently without duplicating rows", async () => {
    await seedUser("u-idem", "idem@forfit.pl", 2);

    // 4 consecutive qualifying weeks -> earns pierwszy-krok, tydzien-w-rytmie, plan-awaryjny, konsekwencja-4
    await addSession("u-idem", "2026-11-09", "STANDARD"); // W46
    await addSession("u-idem", "2026-11-12", "STANDARD");
    await addSession("u-idem", "2026-11-16", "STANDARD"); // W47
    await addSession("u-idem", "2026-11-19", "RESCUE");
    await addSession("u-idem", "2026-11-23", "STANDARD"); // W48
    await addSession("u-idem", "2026-11-26", "STANDARD");
    await addSession("u-idem", "2026-11-30", "STANDARD"); // W49
    await addSession("u-idem", "2026-12-03", "STANDARD");

    const now = new Date("2026-12-04T12:00:00.000Z");
    await evaluateGamificationForUser(handle.db, "u-idem", now);
    const overview = await getGamificationOverview(handle.db, "u-idem", now);
    // Run a third time to verify strict idempotency
    await evaluateGamificationForUser(handle.db, "u-idem", now);

    const earnedRows = await handle.db
      .select()
      .from(userBadges)
      .where(eq(userBadges.userId, "u-idem"));
    expect(earnedRows).toHaveLength(4);

    const earnedSlugs = overview.badges
      .filter((b) => b.earned)
      .map((b) => b.slug)
      .sort();
    expect(earnedSlugs).toEqual([
      "konsekwencja-4",
      "pierwszy-krok",
      "plan-awaryjny",
      "tydzien-w-rytmie",
    ]);

    const challengeRows = await handle.db
      .select()
      .from(weeklyChallenges)
      .where(eq(weeklyChallenges.userId, "u-idem"));
    expect(challengeRows).toHaveLength(2);
    const rhythmChallenge = challengeRows.find(
      (c) => c.challengeSlug === "tygodniowy-rytm"
    );
    expect(rhythmChallenge?.currentCount).toBe(2);
    expect(rhythmChallenge?.targetCount).toBe(2);
    expect(rhythmChallenge?.completedAt).not.toBeNull();
  });

  it("works inside a Drizzle IMMEDIATE transaction (tx) and rolls back cleanly on error", async () => {
    await seedUser("u-tx", "tx@forfit.pl", 1);

    await expect(
      handle.db.transaction(
        async (tx) => {
          await tx.insert(workoutSessions).values({
            id: crypto.randomUUID(),
            userId: "u-tx",
            templateId: null,
            rescueRoutineId: null,
            sessionType: "STANDARD",
            status: "COMPLETED",
            titlePl: "Trening testowy",
            localDate: "2026-12-04",
            startedAt: "2026-12-04T10:00:00.000Z",
            completedAt: "2026-12-04T10:30:00.000Z",
            durationSec: 1800,
            notesPl: "",
          });
          await evaluateGamificationForUser(
            tx,
            "u-tx",
            new Date("2026-12-04T10:35:00.000Z")
          );
          throw new Error("Simulated failure after evaluateGamificationForUser");
        },
        { behavior: "immediate" }
      )
    ).rejects.toThrow("Simulated failure");

    const stateRows = await handle.db
      .select()
      .from(gamificationState)
      .where(eq(gamificationState.userId, "u-tx"));
    expect(stateRows).toHaveLength(0);

    const badgeRows = await handle.db
      .select()
      .from(userBadges)
      .where(eq(userBadges.userId, "u-tx"));
    expect(badgeRows).toHaveLength(0);
  });

  it("atomically increments quick swap count, awards odwaga-zmiany badge idempotently, and isolates users", async () => {
    await seedUser("u-a", "a@forfit.pl", 3);
    await seedUser("u-b", "b@forfit.pl", 3);

    await incrementQuickSwapCount(handle.db, "u-a");
    await incrementQuickSwapCount(handle.db, "u-a");
    await addSession("u-a", "2026-12-04", "STANDARD");

    const overviewA = await getGamificationOverview(
      handle.db,
      "u-a",
      new Date("2026-12-04T15:00:00.000Z")
    );
    const overviewB = await getGamificationOverview(
      handle.db,
      "u-b",
      new Date("2026-12-04T15:00:00.000Z")
    );

    expect(overviewA.state.totalQuickSwaps).toBe(2);
    expect(overviewA.state.totalSessionsCompleted).toBe(1);
    expect(
      overviewA.badges.find((b) => b.slug === "odwaga-zmiany")?.earned
    ).toBe(true);

    // User B must remain completely isolated
    expect(overviewB.state.totalQuickSwaps).toBe(0);
    expect(overviewB.state.totalSessionsCompleted).toBe(0);
    expect(overviewB.badges.every((b) => !b.earned)).toBe(true);
  });

  it("localizes badges, weekly challenges, and short weekday labels when user locale is en while preserving Polish default", async () => {
    await seedUser("u-en", "en@forfit.pl", 1);
    await handle.db
      .update(userSettings)
      .set({ locale: "en" })
      .where(eq(userSettings.userId, "u-en"));

    await addSession("u-en", "2026-12-04", "RESCUE");
    const now = new Date("2026-12-04T15:00:00.000Z");

    const enOverview = await getGamificationOverview(handle.db, "u-en", now);
    expect(enOverview.weekDays.map((d) => d.dayLabelPl)).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);

    const firstStepEn = enOverview.badges.find(
      (b) => b.slug === "pierwszy-krok"
    );
    expect(firstStepEn?.titlePl).toBe("First Calm Step");
    expect(firstStepEn?.descriptionPl).toBe(
      "Completed your first training or rescue session in ForFit."
    );

    const rhythmChallengeEn = enOverview.challenges.find(
      (c) => c.challengeSlug === "tygodniowy-rytm"
    );
    expect(rhythmChallengeEn?.titlePl).toBe("Calm weekly rhythm");
    expect(rhythmChallengeEn?.descriptionPl).toBe(
      "Complete 1 training or rescue session this week."
    );

    // Explicit localeOverride back to "pl" restores Polish without modifying DB
    const plOverview = await getGamificationOverview(
      handle.db,
      "u-en",
      now,
      "pl"
    );
    expect(plOverview.weekDays.map((d) => d.dayLabelPl)).toEqual([
      "Pn",
      "Wt",
      "Śr",
      "Cz",
      "Pt",
      "So",
      "Nd",
    ]);
    expect(
      plOverview.badges.find((b) => b.slug === "pierwszy-krok")?.titlePl
    ).toBe("Pierwszy spokojny krok");
    expect(
      plOverview.challenges.find((c) => c.challengeSlug === "tygodniowy-rytm")
        ?.titlePl
    ).toBe("Spokojny rytm tygodnia");
  });
});
