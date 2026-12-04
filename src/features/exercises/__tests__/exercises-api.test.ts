import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { setTestDbOverride } from "@/db";
import { exercises, sessions, userSettings, users } from "@/db/schema";
import { seedSystemCatalog } from "@/db/seed";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { GET as exercisesGet } from "@/app/api/exercises/route";
import { GET as swapGet } from "@/app/api/exercises/swap/route";
import type { ExerciseDto } from "@/features/exercises/contracts";

function extractCookiePair(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
}

describe("Exercises API Route Handlers (S3)", () => {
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
    await handle.db.delete(userSettings);
    await handle.db.delete(exercises);
    await handle.db.delete(users);
    await seedSystemCatalog(handle.db);
  });

  async function registerAndGetCookie(): Promise<string> {
    const res = await registerPost(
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
    return extractCookiePair(res);
  }

  it("returns 401 for unauthenticated requests to /api/exercises and /api/exercises/swap", async () => {
    const resList = await exercisesGet(new Request("http://localhost/api/exercises"));
    expect(resList.status).toBe(401);

    const resSwap = await swapGet(
      new Request(
        "http://localhost/api/exercises/swap?exerciseId=ex-wyciskanie-maszyna-siedzac"
      )
    );
    expect(resSwap.status).toBe(401);
  });

  it("returns filtered Polish exercises for authenticated user and validates query params", async () => {
    const cookie = await registerAndGetCookie();

    const invalidRes = await exercisesGet(
      new Request("http://localhost/api/exercises?muscle=INVALID_GROUP", {
        headers: { cookie },
      })
    );
    expect(invalidRes.status).toBe(400);

    const res = await exercisesGet(
      new Request(
        "http://localhost/api/exercises?muscle=BACK&equipment=CABLE&q=wyci%C4%85g",
        {
          headers: { cookie },
        }
      )
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      data: { exercises: ExerciseDto[] };
    };
    expect(body.ok).toBe(true);
    expect(body.data.exercises.length).toBeGreaterThanOrEqual(2);
    expect(
      body.data.exercises.every(
        (ex) => ex.primaryMuscle === "BACK" && ex.equipment === "CABLE"
      )
    ).toBe(true);
  });

  it("returns Quick Swap alternatives and handles missing/unknown exerciseId cleanly", async () => {
    const cookie = await registerAndGetCookie();

    const missingParamRes = await swapGet(
      new Request("http://localhost/api/exercises/swap", {
        headers: { cookie },
      })
    );
    expect(missingParamRes.status).toBe(400);

    const notFoundRes = await swapGet(
      new Request("http://localhost/api/exercises/swap?exerciseId=nieznane-id", {
        headers: { cookie },
      })
    );
    expect(notFoundRes.status).toBe(404);

    const okRes = await swapGet(
      new Request(
        "http://localhost/api/exercises/swap?exerciseId=ex-wypychanie-nog-suwnica",
        {
          headers: { cookie },
        }
      )
    );
    expect(okRes.status).toBe(200);
    const body = (await okRes.json()) as {
      ok: boolean;
      data: {
        sourceExercise: ExerciseDto;
        alternatives: ExerciseDto[];
      };
    };
    expect(body.ok).toBe(true);
    expect(body.data.sourceExercise.id).toBe("ex-wypychanie-nog-suwnica");
    expect(body.data.alternatives.length).toBeGreaterThanOrEqual(2);
    expect(
      body.data.alternatives.every(
        (alt) =>
          alt.movementPattern === "KNEE_DOMINANT" &&
          alt.primaryMuscle === "QUADS" &&
          alt.equipment !== "MACHINE"
      )
    ).toBe(true);
  });
});
