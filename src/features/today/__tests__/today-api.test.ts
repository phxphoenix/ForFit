import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setTestDbOverride } from "@/db";
import {
  badges,
  exercises,
  gamificationState,
  hydrationLogs,
  nutritionLogs,
  rescueRoutines,
  scheduleEntries,
  sessions,
  userBadges,
  userSettings,
  users,
  weeklyChallenges,
  workoutSessions,
  workoutSets,
  workoutTemplateItems,
  workoutTemplates,
} from "@/db/schema";
import { seedSystemCatalog } from "@/db/seed";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { PATCH as settingsPatch } from "@/app/api/settings/route";
import { POST as nutritionPost } from "@/app/api/nutrition/route";
import { GET as todayGet } from "@/app/api/today/route";
import type { TodayDashboardDto } from "@/features/today/contracts";

function extractCookiePair(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
}

describe("GET /api/today (S10)", () => {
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
    await handle.db.delete(hydrationLogs);
    await handle.db.delete(nutritionLogs);
    await handle.db.delete(userBadges);
    await handle.db.delete(weeklyChallenges);
    await handle.db.delete(gamificationState);
    await handle.db.delete(scheduleEntries);
    await handle.db.delete(workoutSets);
    await handle.db.delete(workoutSessions);
    await handle.db.delete(workoutTemplateItems);
    await handle.db.delete(workoutTemplates);
    await handle.db.delete(sessions);
    await handle.db.delete(userSettings);
    await handle.db.delete(users);
    await handle.db.delete(badges);
    await handle.db.delete(rescueRoutines);
    await handle.db.delete(exercises);
    await seedSystemCatalog(handle.db);
  });

  it("returns 401 when unauthenticated", async () => {
    const res = await todayGet(new Request("http://localhost/api/today"));
    expect(res.status).toBe(401);
  });

  it("composes Polish Today dashboard, enforces isolation, and sets nutritionSummary to null when disabled", async () => {
    const regA = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "ola@forfit.pl",
          password: "BezpieczneHaslo123",
          displayName: "Ola",
        }),
      })
    );
    expect(regA.status).toBe(201);
    const cookieA = extractCookiePair(regA);

    const regB = await registerPost(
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
    expect(regB.status).toBe(201);
    const cookieB = extractCookiePair(regB);

    // User A logs +500 ml hydration while nutritionEnabled is true
    const waterRes = await nutritionPost(
      new Request("http://localhost/api/nutrition", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ waterMl: 500 }),
      })
    );
    expect(waterRes.status).toBe(201);

    const todayEnabledRes = await todayGet(
      new Request("http://localhost/api/today", {
        headers: { cookie: cookieA },
      })
    );
    expect(todayEnabledRes.status).toBe(200);
    const enabledBody = (await todayEnabledRes.json()) as {
      ok: true;
      data: TodayDashboardDto;
    };

    expect(enabledBody.ok).toBe(true);
    expect(enabledBody.data.user.displayName).toBe("Ola");
    expect(enabledBody.data.greetingPl).toContain("Ola");
    expect(enabledBody.data.rescueRoutines.length).toBeGreaterThanOrEqual(3);
    expect(enabledBody.data.featuredRescue).not.toBeNull();
    expect(enabledBody.data.gamification.targetSessionsPerWeek).toBe(3);
    expect(enabledBody.data.nutritionEnabled).toBe(true);
    expect(enabledBody.data.nutritionSummary).not.toBeNull();
    expect(enabledBody.data.nutritionSummary?.totals.waterMl).toBe(500);

    // User B sees own profile and zero of User A's water
    const todayBRes = await todayGet(
      new Request("http://localhost/api/today", {
        headers: { cookie: cookieB },
      })
    );
    expect(todayBRes.status).toBe(200);
    const bodyB = (await todayBRes.json()) as {
      ok: true;
      data: TodayDashboardDto;
    };
    expect(bodyB.data.user.displayName).toBe("Marek");
    expect(bodyB.data.nutritionSummary?.totals.waterMl).toBe(0);

    // Disable nutrition module for User A -> nutritionSummary MUST be null
    const disableRes = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ nutritionEnabled: false }),
      })
    );
    expect(disableRes.status).toBe(200);

    const todayDisabledRes = await todayGet(
      new Request("http://localhost/api/today", {
        headers: { cookie: cookieA },
      })
    );
    expect(todayDisabledRes.status).toBe(200);
    const disabledBody = (await todayDisabledRes.json()) as {
      ok: true;
      data: TodayDashboardDto;
    };
    expect(disabledBody.data.nutritionEnabled).toBe(false);
    expect(disabledBody.data.nutritionSummary).toBeNull();

    // Re-enable nutrition module -> historical water is restored intact
    const reenableRes = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ nutritionEnabled: true }),
      })
    );
    expect(reenableRes.status).toBe(200);

    const todayRestoredRes = await todayGet(
      new Request("http://localhost/api/today", {
        headers: { cookie: cookieA },
      })
    );
    const restoredBody = (await todayRestoredRes.json()) as {
      ok: true;
      data: TodayDashboardDto;
    };
    expect(restoredBody.data.nutritionEnabled).toBe(true);
    expect(restoredBody.data.nutritionSummary?.totals.waterMl).toBe(500);
  });

  it("returns English greetings, day labels, rescue routines, and gamification catalog when user locale is en, and localizes 401 via cookie", async () => {
    const unauthEn = await todayGet(
      new Request("http://localhost/api/today", {
        headers: { cookie: "forfit_locale=en" },
      })
    );
    expect(unauthEn.status).toBe(401);
    const unauthBody = (await unauthEn.json()) as {
      ok: false;
      code: string;
      message: string;
    };
    expect(unauthBody.code).toBe("UNAUTHORIZED");
    expect(unauthBody.message).toBe("Authentication is required.");

    const reg = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "anna@forfit.pl",
          password: "BezpieczneHaslo123",
          displayName: "Anna",
        }),
      })
    );
    expect(reg.status).toBe(201);
    const cookie = extractCookiePair(reg);

    const localeRes = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify({ locale: "en" }),
      })
    );
    expect(localeRes.status).toBe(200);

    const todayEnRes = await todayGet(
      new Request("http://localhost/api/today", {
        headers: { cookie },
      })
    );
    expect(todayEnRes.status).toBe(200);
    const enBody = (await todayEnRes.json()) as {
      ok: true;
      data: TodayDashboardDto;
    };

    expect(enBody.data.greetingPl).toMatch(
      /^(Good morning|Hello|Good evening), Anna$/
    );
    expect(enBody.data.subtitlePl).not.toMatch(/[ąćęłńóśźż]/i);
    expect([
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ]).toContain(enBody.data.todaySchedule.dayLabelPl);
    expect(enBody.data.gamification.weekDays.map((d) => d.dayLabelPl)).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
    expect(
      enBody.data.rescueRoutines.some(
        (r) =>
          r.slug === "poranne-rozruszanie" &&
          r.titlePl === "Equipment-Free Morning Wake-Up"
      )
    ).toBe(true);
    expect(
      enBody.data.gamification.badges.some(
        (b) => b.slug === "pierwszy-krok" && b.titlePl === "First Calm Step"
      )
    ).toBe(true);
  });
});
