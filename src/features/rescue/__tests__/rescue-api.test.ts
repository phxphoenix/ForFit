import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { setTestDbOverride } from "@/db";
import {
  badges,
  exercises,
  gamificationState,
  pushSubscriptions,
  rescueRoutines,
  scheduleEntries,
  sessions,
  userBadges,
  userSettings,
  users,
  weeklyChallenges,
  workoutSessions,
} from "@/db/schema";
import { seedSystemCatalog } from "@/db/seed";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { GET as rescueGet } from "@/app/api/rescue/route";
import { POST as rescueCompletePost } from "@/app/api/rescue/complete/route";
import { dispatchScheduledReminders } from "@/features/schedule/server/push-service";
import { getDayOfWeekMonZero } from "@/lib/dates";

function extractCookiePair(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
}

describe("Rescue API & Service Integration (S5)", () => {
  let handle: TestDbHandle;

  beforeAll(async () => {
    handle = await createTestDb();
    setTestDbOverride(handle.db);
  });

  afterAll(async () => {
    setTestDbOverride(null);
    await handle.cleanup();
  });

  beforeEach(async () => {
    await handle.db.delete(weeklyChallenges);
    await handle.db.delete(userBadges);
    await handle.db.delete(gamificationState);
    await handle.db.delete(pushSubscriptions);
    await handle.db.delete(scheduleEntries);
    await handle.db.delete(workoutSessions);
    await handle.db.delete(sessions);
    await handle.db.delete(userSettings);
    await handle.db.delete(rescueRoutines);
    await handle.db.delete(badges);
    await handle.db.delete(exercises);
    await handle.db.delete(users);
    await seedSystemCatalog(handle.db);
  });

  async function registerUser(email: string, displayName: string): Promise<{
    cookie: string;
    userId: string;
  }> {
    const res = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          password: "BezpieczneHaslo123",
          displayName,
        }),
      })
    );
    const json = (await res.json()) as { ok: true; data: { user: { id: string } } };
    return {
      cookie: extractCookiePair(res),
      userId: json.data.user.id,
    };
  }

  it("rejects unauthenticated GET /api/rescue and POST /api/rescue/complete with 401", async () => {
    const getRes = await rescueGet(new Request("http://localhost/api/rescue"));
    expect(getRes.status).toBe(401);

    const postRes = await rescueCompletePost(
      new Request("http://localhost/api/rescue/complete", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ routineId: "rescue-poranne-rozruszanie" }),
      })
    );
    expect(postRes.status).toBe(401);
  });

  it("lists all 4 curated 10-15 min Polish rescue routines ordered consistently", async () => {
    const { cookie } = await registerUser("anna@forfit.pl", "Anna");

    const res = await rescueGet(
      new Request("http://localhost/api/rescue", {
        headers: { cookie },
      })
    );

    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      data: {
        routines: Array<{
          id: string;
          slug: string;
          titlePl: string;
          durationMinutes: number;
          energyLevel: "LOW" | "MODERATE";
          steps: Array<{ titlePl: string; cuePl: string; durationSec: number }>;
        }>;
      };
    };

    expect(json.ok).toBe(true);
    expect(json.data.routines).toHaveLength(4);
    for (const routine of json.data.routines) {
      expect(routine.durationMinutes).toBeGreaterThanOrEqual(10);
      expect(routine.durationMinutes).toBeLessThanOrEqual(15);
      expect(routine.steps.length).toBeGreaterThanOrEqual(4);
    }
  });

  it("returns 400 on invalid payload and 404 on unknown routineId", async () => {
    const { cookie } = await registerUser("tomek@forfit.pl", "Tomek");

    const badRes = await rescueCompletePost(
      new Request("http://localhost/api/rescue/complete", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie,
        },
        body: JSON.stringify({ routineId: "", durationSec: -5 }),
      })
    );
    expect(badRes.status).toBe(400);

    const missingRes = await rescueCompletePost(
      new Request("http://localhost/api/rescue/complete", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie,
        },
        body: JSON.stringify({ routineId: "non-existent-routine" }),
      })
    );
    expect(missingRes.status).toBe(404);
    const missingJson = (await missingRes.json()) as {
      ok: boolean;
      code: string;
    };
    expect(missingJson.ok).toBe(false);
    expect(missingJson.code).toBe("NOT_FOUND");
  });

  it("persists RESCUE session, credits weekly rhythm & plan-awaryjny badge, and suppresses same-day push reminders", async () => {
    const { cookie: cookieA, userId: userA } = await registerUser(
      "kasia@forfit.pl",
      "Kasia"
    );
    const { userId: userB } = await registerUser("marek@forfit.pl", "Marek");

    const res = await rescueCompletePost(
      new Request("http://localhost/api/rescue/complete", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          cookie: cookieA,
        },
        body: JSON.stringify({
          routineId: "rescue-poranne-rozruszanie",
          durationSec: 600,
          notesPl: "Spokojny poranek, od razu lepiej.",
        }),
      })
    );

    expect(res.status).toBe(201);
    const json = (await res.json()) as {
      ok: true;
      data: {
        session: {
          id: string;
          userId: string;
          rescueRoutineId: string;
          sessionType: string;
          status: string;
          titlePl: string;
          localDate: string;
          durationSec: number;
        };
        gamification: {
          currentWeekSessions: number;
          totalSessionsCompleted: number;
          totalRescueSessions: number;
        };
      };
    };

    expect(json.ok).toBe(true);
    expect(json.data.session.userId).toBe(userA);
    expect(json.data.session.rescueRoutineId).toBe("rescue-poranne-rozruszanie");
    expect(json.data.session.sessionType).toBe("RESCUE");
    expect(json.data.session.status).toBe("COMPLETED");
    expect(json.data.session.durationSec).toBe(600);
    expect(json.data.gamification.currentWeekSessions).toBe(1);
    expect(json.data.gamification.totalSessionsCompleted).toBe(1);
    expect(json.data.gamification.totalRescueSessions).toBe(1);

    // Verify badge "plan-awaryjny" awarded for user A only
    const earnedA = await handle.db
      .select({ slug: badges.slug })
      .from(userBadges)
      .innerJoin(badges, eq(userBadges.badgeId, badges.id))
      .where(eq(userBadges.userId, userA));
    expect(earnedA.map((b) => b.slug)).toContain("plan-awaryjny");

    const earnedB = await handle.db
      .select()
      .from(userBadges)
      .where(eq(userBadges.userId, userB));
    expect(earnedB).toHaveLength(0);

    // Verify same-day push reminder suppression for User A while User B still receives
    const now = new Date();
    const dow = getDayOfWeekMonZero(now, "Europe/Warsaw");
    await handle.db
      .update(userSettings)
      .set({ remindersEnabled: true, quietHoursStart: "23:55", quietHoursEnd: "00:05" })
      .where(eq(userSettings.userId, userA));
    await handle.db
      .update(userSettings)
      .set({ remindersEnabled: true, quietHoursStart: "23:55", quietHoursEnd: "00:05" })
      .where(eq(userSettings.userId, userB));

    await handle.db.insert(scheduleEntries).values([
      {
        id: crypto.randomUUID(),
        userId: userA,
        dayOfWeek: dow,
        dayType: "TRAINING",
        templateId: null,
        preferredTime: "18:00",
        updatedAt: now.toISOString(),
      },
      {
        id: crypto.randomUUID(),
        userId: userB,
        dayOfWeek: dow,
        dayType: "TRAINING",
        templateId: null,
        preferredTime: "18:00",
        updatedAt: now.toISOString(),
      },
    ]);

    await handle.db.insert(pushSubscriptions).values([
      {
        id: crypto.randomUUID(),
        userId: userA,
        endpoint: "https://push.example.test/userA",
        p256dh: "keyA",
        auth: "authA",
        userAgent: "iPhone",
        lastNotifiedDate: null,
        createdAt: now.toISOString(),
      },
      {
        id: crypto.randomUUID(),
        userId: userB,
        endpoint: "https://push.example.test/userB",
        p256dh: "keyB",
        auth: "authB",
        userAgent: "iPhone",
        lastNotifiedDate: null,
        createdAt: now.toISOString(),
      },
    ]);

    const prevPub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const prevPriv = process.env.VAPID_PRIVATE_KEY;
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = "test-public-key";
    process.env.VAPID_PRIVATE_KEY = "test-private-key";

    try {
      const sentEndpoints: string[] = [];
      // Pick a time outside quiet hours 23:55-00:05 on the exact same local calendar day
      const sameDayNoonUtc = new Date(`${json.data.session.localDate}T11:00:00.000Z`);
      const dispatchSummary = await dispatchScheduledReminders(
        handle.db,
        sameDayNoonUtc,
        vi.fn(async (sub) => {
          sentEndpoints.push(sub.endpoint);
        })
      );

      expect(dispatchSummary.suppressed).toBe(1);
      expect(dispatchSummary.sent).toBe(1);
      expect(sentEndpoints).toEqual(["https://push.example.test/userB"]);
    } finally {
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY = prevPub;
      process.env.VAPID_PRIVATE_KEY = prevPriv;
    }
  });
});
