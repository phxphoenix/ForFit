import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { setTestDbOverride } from "@/db";
import { gamificationState, sessions, userSettings, users } from "@/db/schema";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as settingsGet, PATCH as settingsPatch } from "@/app/api/settings/route";
import { SESSION_COOKIE_NAME } from "@/features/auth/server/session";

function extractCookiePair(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
}

describe("Health & User Settings API (S2)", () => {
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
    await handle.db.delete(sessions);
    await handle.db.delete(gamificationState);
    await handle.db.delete(userSettings);
    await handle.db.delete(users);
  });

  it("GET /api/health verifies SELECT 1 and returns 200 connected", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      data: { status: string; db: string };
    };
    expect(body).toEqual({
      ok: true,
      data: { status: "ok", db: "connected" },
    });
  });

  it("returns 401 for unauthenticated GET and PATCH /api/settings", async () => {
    const getRes = await settingsGet(new Request("http://localhost/api/settings"));
    expect(getRes.status).toBe(401);

    const patchRes = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ theme: "dark" }),
      })
    );
    expect(patchRes.status).toBe(401);
  });

  it("reads, validates (rejecting 0 and 7), and persists user-isolated settings", async () => {
    const regA = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "ola@forfit.pl",
          password: "HasloTestowe123",
          displayName: "Ola",
        }),
      })
    );
    const cookieA = extractCookiePair(regA);
    expect(cookieA).toContain(`${SESSION_COOKIE_NAME}=`);

    const regB = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "jan@forfit.pl",
          password: "HasloTestowe123",
          displayName: "Jan",
        }),
      })
    );
    const cookieB = extractCookiePair(regB);

    const initialA = await settingsGet(
      new Request("http://localhost/api/settings", {
        headers: { cookie: cookieA },
      })
    );
    expect(initialA.status).toBe(200);
    const initialBody = (await initialA.json()) as {
      ok: true;
      data: { settings: { theme: string; targetSessionsPerWeek: number; timezone: string } };
    };
    expect(initialBody.data.settings.theme).toBe("light");
    expect(initialBody.data.settings.targetSessionsPerWeek).toBe(3);
    expect(initialBody.data.settings.timezone).toBe("Europe/Warsaw");

    // Reject targetSessionsPerWeek 0 and 7 with 400
    for (const invalidTarget of [0, 7]) {
      const badRes = await settingsPatch(
        new Request("http://localhost/api/settings", {
          method: "PATCH",
          headers: { "content-type": "application/json", cookie: cookieA },
          body: JSON.stringify({ targetSessionsPerWeek: invalidTarget }),
        })
      );
      expect(badRes.status).toBe(400);
    }

    // Valid update for User A
    const patchRes = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          theme: "dark",
          targetSessionsPerWeek: 5,
          nutritionEnabled: false,
          waterGoalMl: 2500,
          proteinGoalG: 140,
          quietHoursStart: "21:30",
          quietHoursEnd: "06:45",
          timezone: "Europe/Berlin",
          remindersEnabled: true,
        }),
      })
    );
    expect(patchRes.status).toBe(200);
    const updatedBody = (await patchRes.json()) as {
      ok: true;
      data: {
        settings: {
          theme: string;
          targetSessionsPerWeek: number;
          nutritionEnabled: boolean;
          waterGoalMl: number;
          proteinGoalG: number;
          quietHoursStart: string;
          quietHoursEnd: string;
          timezone: string;
          remindersEnabled: boolean;
        };
      };
    };
    expect(updatedBody.data.settings).toMatchObject({
      theme: "dark",
      targetSessionsPerWeek: 5,
      nutritionEnabled: false,
      waterGoalMl: 2500,
      proteinGoalG: 140,
      quietHoursStart: "21:30",
      quietHoursEnd: "06:45",
      timezone: "Europe/Berlin",
      remindersEnabled: true,
    });

    // Verify User B remains untouched (isolated)
    const getB = await settingsGet(
      new Request("http://localhost/api/settings", {
        headers: { cookie: cookieB },
      })
    );
    const bodyB = (await getB.json()) as {
      ok: true;
      data: { settings: { theme: string; targetSessionsPerWeek: number; nutritionEnabled: boolean } };
    };
    expect(bodyB.data.settings.theme).toBe("light");
    expect(bodyB.data.settings.targetSessionsPerWeek).toBe(3);
    expect(bodyB.data.settings.nutritionEnabled).toBe(true);
  });
});
