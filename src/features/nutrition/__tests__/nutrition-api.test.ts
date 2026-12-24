import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { setTestDbOverride } from "@/db";
import {
  gamificationState,
  hydrationLogs,
  nutritionLogs,
  sessions,
  userSettings,
  users,
} from "@/db/schema";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { PATCH as settingsPatch } from "@/app/api/settings/route";
import {
  DELETE as nutritionDelete,
  GET as nutritionGet,
  POST as nutritionPost,
} from "@/app/api/nutrition/route";
import type { DailyNutritionSummaryDto } from "@/features/nutrition/contracts";

function extractCookiePair(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
}

describe("Nutrition API Route Handler (S9)", () => {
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
    await handle.db.delete(sessions);
    await handle.db.delete(gamificationState);
    await handle.db.delete(userSettings);
    await handle.db.delete(users);
  });

  it("returns 401 for unauthenticated GET and POST /api/nutrition", async () => {
    const getRes = await nutritionGet(
      new Request("http://localhost/api/nutrition")
    );
    expect(getRes.status).toBe(401);

    const postRes = await nutritionPost(
      new Request("http://localhost/api/nutrition", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ waterMl: 250 }),
      })
    );
    expect(postRes.status).toBe(401);

    const deleteRes = await nutritionDelete(
      new Request("http://localhost/api/nutrition", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind: "hydration", id: "h-1" }),
      })
    );
    expect(deleteRes.status).toBe(401);
  });

  it("validates date query param (400) and bounds (400) while isolating users", async () => {
    const regA = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "kasia@forfit.pl",
          password: "BezpieczneHaslo123",
          displayName: "Kasia",
        }),
      })
    );
    const cookieA = extractCookiePair(regA);

    const regB = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "tomek@forfit.pl",
          password: "BezpieczneHaslo123",
          displayName: "Tomek",
        }),
      })
    );
    const cookieB = extractCookiePair(regB);

    const badDateRes = await nutritionGet(
      new Request("http://localhost/api/nutrition?date=2026-02-30", {
        headers: { cookie: cookieA },
      })
    );
    expect(badDateRes.status).toBe(400);

    const emptyDateRes = await nutritionGet(
      new Request("http://localhost/api/nutrition?date=", {
        headers: { cookie: cookieA },
      })
    );
    expect(emptyDateRes.status).toBe(400);

    for (const invalidPayload of [
      { waterMl: -50 },
      { waterMl: 5001 },
      { kcal: 15001 },
      { proteinG: -5 },
      { carbsG: -1 },
      { fatG: -1 },
      {},
    ]) {
      const badPost = await nutritionPost(
        new Request("http://localhost/api/nutrition", {
          method: "POST",
          headers: { "content-type": "application/json", cookie: cookieA },
          body: JSON.stringify(invalidPayload),
        })
      );
      expect(badPost.status).toBe(400);
    }

    // Valid quick-adds for User A
    const addWater = await nutritionPost(
      new Request("http://localhost/api/nutrition", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ logDate: "2026-12-04", waterMl: 250 }),
      })
    );
    expect(addWater.status).toBe(201);

    const addMacros = await nutritionPost(
      new Request("http://localhost/api/nutrition", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          logDate: "2026-12-04",
          waterMl: 500,
          kcal: 620,
          proteinG: 42,
          carbsG: 58,
          fatG: 20,
          notePl: "Posiłek potreningowy",
        }),
      })
    );
    expect(addMacros.status).toBe(201);
    const bodyA = (await addMacros.json()) as {
      ok: true;
      data: DailyNutritionSummaryDto;
    };
    expect(bodyA.data.totals).toEqual({
      waterMl: 750,
      kcal: 620,
      proteinG: 42,
      carbsG: 58,
      fatG: 20,
    });

    // User B sees zero of User A's data
    const getB = await nutritionGet(
      new Request("http://localhost/api/nutrition?date=2026-12-04", {
        headers: { cookie: cookieB },
      })
    );
    expect(getB.status).toBe(200);
    const bodyB = (await getB.json()) as {
      ok: true;
      data: DailyNutritionSummaryDto;
    };
    expect(bodyB.data.totals.waterMl).toBe(0);
    expect(bodyB.data.totals.kcal).toBe(0);
    expect(bodyB.data.hydrationEntries).toHaveLength(0);
    expect(bodyB.data.nutritionEntries).toHaveLength(0);

    // Toggle nutritionEnabled = false via settings: non-destructive preservation
    const disableRes = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ nutritionEnabled: false }),
      })
    );
    expect(disableRes.status).toBe(200);

    const getDisabledA = await nutritionGet(
      new Request("http://localhost/api/nutrition?date=2026-12-04", {
        headers: { cookie: cookieA },
      })
    );
    expect(getDisabledA.status).toBe(200);
    const disabledBody = (await getDisabledA.json()) as {
      ok: true;
      data: DailyNutritionSummaryDto;
    };
    expect(disabledBody.data.nutritionEnabled).toBe(false);
    expect(disabledBody.data.totals.waterMl).toBe(750);
    expect(disabledBody.data.totals.proteinG).toBe(42);
  });

  it("handles DELETE /api/nutrition for own entries, returns 400 on invalid payload, and returns 404 on cross-user or missing IDs (AC-12)", async () => {
    const regA = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "del-a@forfit.pl",
          password: "BezpieczneHaslo123",
          displayName: "Anna",
        }),
      })
    );
    const cookieA = extractCookiePair(regA);

    const regB = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "del-b@forfit.pl",
          password: "BezpieczneHaslo123",
          displayName: "Marek",
        }),
      })
    );
    const cookieB = extractCookiePair(regB);

    const createdRes = await nutritionPost(
      new Request("http://localhost/api/nutrition", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          logDate: "2026-12-04",
          waterMl: 500,
          kcal: 450,
          proteinG: 35,
          notePl: "Koktajl",
        }),
      })
    );
    expect(createdRes.status).toBe(201);
    const createdBody = (await createdRes.json()) as {
      ok: true;
      data: DailyNutritionSummaryDto;
    };
    const hydrationId = createdBody.data.hydrationEntries[0]!.id;
    const nutritionId = createdBody.data.nutritionEntries[0]!.id;

    // Invalid payload -> 400
    const invalidRes = await nutritionDelete(
      new Request("http://localhost/api/nutrition", {
        method: "DELETE",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ kind: "invalid", id: "" }),
      })
    );
    expect(invalidRes.status).toBe(400);

    // Overlong ID (> 128 chars) -> 400
    const overlongIdRes = await nutritionDelete(
      new Request("http://localhost/api/nutrition", {
        method: "DELETE",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ kind: "hydration", id: "x".repeat(129) }),
      })
    );
    expect(overlongIdRes.status).toBe(400);

    // Cross-user attempt -> 404
    const crossUserRes = await nutritionDelete(
      new Request("http://localhost/api/nutrition", {
        method: "DELETE",
        headers: { "content-type": "application/json", cookie: cookieB },
        body: JSON.stringify({ kind: "hydration", id: hydrationId }),
      })
    );
    expect(crossUserRes.status).toBe(404);

    // Missing ID -> 404
    const missingRes = await nutritionDelete(
      new Request("http://localhost/api/nutrition", {
        method: "DELETE",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ kind: "nutrition", id: "missing-id" }),
      })
    );
    expect(missingRes.status).toBe(404);

    // Own hydration deletion -> 200 with recomputed summary
    const delWaterRes = await nutritionDelete(
      new Request("http://localhost/api/nutrition", {
        method: "DELETE",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          kind: "hydration",
          id: hydrationId,
          logDate: "2026-12-04",
        }),
      })
    );
    expect(delWaterRes.status).toBe(200);
    const delWaterBody = (await delWaterRes.json()) as {
      ok: true;
      data: DailyNutritionSummaryDto;
    };
    expect(delWaterBody.data.totals.waterMl).toBe(0);
    expect(delWaterBody.data.hydrationEntries).toHaveLength(0);
    expect(delWaterBody.data.totals.proteinG).toBe(35);

    // Own nutrition deletion -> 200 with recomputed summary
    const delMacroRes = await nutritionDelete(
      new Request("http://localhost/api/nutrition", {
        method: "DELETE",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          kind: "nutrition",
          id: nutritionId,
          logDate: "2026-12-04",
        }),
      })
    );
    expect(delMacroRes.status).toBe(200);
    const delMacroBody = (await delMacroRes.json()) as {
      ok: true;
      data: DailyNutritionSummaryDto;
    };
    expect(delMacroBody.data.totals.proteinG).toBe(0);
    expect(delMacroBody.data.totals.kcal).toBe(0);
    expect(delMacroBody.data.nutritionEntries).toHaveLength(0);
  });
});
