import crypto from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setTestDbOverride } from "@/db";
import {
  badges,
  gamificationState,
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
import { GET as gamificationGet } from "@/app/api/gamification/route";
import type { GamificationOverviewDto } from "@/features/gamification/contracts";

function extractCookiePair(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
}

describe("Gamification API Route Handler (S8)", () => {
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
    await handle.db.delete(workoutSessions);
    await handle.db.delete(sessions);
    await handle.db.delete(userSettings);
    await handle.db.delete(badges);
    await handle.db.delete(users);
    await seedSystemCatalog(handle.db);
  });

  it("returns 401 for unauthenticated GET /api/gamification", async () => {
    const res = await gamificationGet(
      new Request("http://localhost/api/gamification")
    );
    expect(res.status).toBe(401);
  });

  it("returns 200 with calm Polish gamification overview for authenticated user", async () => {
    const regRes = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "marek@forfit.pl",
          password: "BezpieczneHaslo123",
          displayName: "Marek",
        }),
      })
    );
    expect(regRes.status).toBe(201);
    const cookie = extractCookiePair(regRes);
    const regBody = (await regRes.json()) as {
      ok: true;
      data: { user: { id: string } };
    };
    const userId = regBody.data.user.id;

    // Seed 1 rescue session for today
    const todayIso = new Date().toISOString().slice(0, 10);
    await handle.db.insert(workoutSessions).values({
      id: crypto.randomUUID(),
      userId,
      templateId: null,
      rescueRoutineId: null,
      sessionType: "RESCUE",
      status: "COMPLETED",
      titlePl: "Poranne rozruszanie",
      localDate: todayIso,
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      durationSec: 600,
      notesPl: "",
    });

    const res = await gamificationGet(
      new Request("http://localhost/api/gamification", {
        headers: { cookie },
      })
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      data: GamificationOverviewDto;
    };
    expect(body.ok).toBe(true);
    expect(body.data.targetSessionsPerWeek).toBe(3);
    expect(body.data.state.totalSessionsCompleted).toBe(1);
    expect(body.data.state.totalRescueSessions).toBe(1);
    expect(body.data.badges.length).toBeGreaterThanOrEqual(6);
    expect(
      body.data.badges.find((b) => b.slug === "plan-awaryjny")?.earned
    ).toBe(true);
    expect(body.data.challenges.length).toBeGreaterThanOrEqual(2);
  });
});
