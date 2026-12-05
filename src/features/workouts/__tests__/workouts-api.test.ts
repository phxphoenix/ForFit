import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { setTestDbOverride } from "@/db";
import {
  exercises,
  gamificationState,
  sessions,
  userBadges,
  userSettings,
  users,
  weeklyChallenges,
  workoutSessions,
  workoutSets,
  workoutTemplates,
} from "@/db/schema";
import { seedSystemCatalog } from "@/db/seed";
import { POST as registerPost } from "@/app/api/auth/register/route";
import {
  GET as templatesGet,
  POST as templatesPost,
} from "@/app/api/workouts/templates/route";
import {
  DELETE as templateDelete,
  PATCH as templatePatch,
} from "@/app/api/workouts/templates/[id]/route";
import { GET as previousGet } from "@/app/api/workouts/previous/route";
import {
  GET as sessionsGet,
  POST as sessionsPost,
} from "@/app/api/workouts/sessions/route";
import { DELETE as sessionDelete } from "@/app/api/workouts/sessions/[id]/route";

function extractCookiePair(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
}

describe("Workouts API Route Handlers (S4)", () => {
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
    await handle.db.delete(workoutSets);
    await handle.db.delete(workoutSessions);
    await handle.db.delete(workoutTemplates);
    await handle.db.delete(sessions);
    await handle.db.delete(userSettings);
    await handle.db.delete(exercises);
    await handle.db.delete(users);
    await seedSystemCatalog(handle.db);
  });

  async function registerUser(email: string, displayName: string): Promise<string> {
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
    return extractCookiePair(res);
  }

  it("rejects unauthenticated requests across all /api/workouts endpoints with 401", async () => {
    expect((await templatesGet(new Request("http://localhost/api/workouts/templates"))).status).toBe(401);
    expect(
      (
        await templatesPost(
          new Request("http://localhost/api/workouts/templates", {
            method: "POST",
            body: "{}",
          })
        )
      ).status
    ).toBe(401);
    expect(
      (
        await templatePatch(
          new Request("http://localhost/api/workouts/templates/id-1", {
            method: "PATCH",
            body: "{}",
          }),
          { params: Promise.resolve({ id: "id-1" }) }
        )
      ).status
    ).toBe(401);
    expect(
      (
        await templateDelete(
          new Request("http://localhost/api/workouts/templates/id-1", {
            method: "DELETE",
          }),
          { params: Promise.resolve({ id: "id-1" }) }
        )
      ).status
    ).toBe(401);
    expect(
      (
        await previousGet(
          new Request(
            "http://localhost/api/workouts/previous?exerciseIds=ex-wyciskanie-maszyna-siedzac"
          )
        )
      ).status
    ).toBe(401);
    expect((await sessionsGet(new Request("http://localhost/api/workouts/sessions"))).status).toBe(401);
    expect(
      (
        await sessionsPost(
          new Request("http://localhost/api/workouts/sessions", {
            method: "POST",
            body: "{}",
          })
        )
      ).status
    ).toBe(401);
    expect(
      (
        await sessionDelete(
          new Request("http://localhost/api/workouts/sessions/s-1", {
            method: "DELETE",
          }),
          { params: Promise.resolve({ id: "s-1" }) }
        )
      ).status
    ).toBe(401);
  });

  it("handles template CRUD, multi-modality session creation, validation 400, previous performance, and cross-user 403/404", async () => {
    const cookieA = await registerUser("marek@forfit.pl", "Marek");
    const cookieB = await registerUser("ania@forfit.pl", "Ania");

    // 1. Create template as User A
    const createTplRes = await templatesPost(
      new Request("http://localhost/api/workouts/templates", {
        method: "POST",
        headers: {
          cookie: cookieA,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          namePl: "Góra i Core",
          estimatedMinutes: 35,
          items: [
            {
              exerciseId: "ex-wyciskanie-maszyna-siedzac",
              targetSets: 3,
              defaultRestSec: 90,
            },
          ],
        }),
      })
    );
    expect(createTplRes.status).toBe(201);
    const tplBody = (await createTplRes.json()) as {
      ok: boolean;
      data: { template: { id: string; namePl: string } };
    };
    const templateId = tplBody.data.template.id;

    // Cross-user template PATCH & DELETE return 403
    const crossPatch = await templatePatch(
      new Request(`http://localhost/api/workouts/templates/${templateId}`, {
        method: "PATCH",
        headers: {
          cookie: cookieB,
          "content-type": "application/json",
        },
        body: JSON.stringify({ namePl: "Obcy plan" }),
      }),
      { params: Promise.resolve({ id: templateId }) }
    );
    expect(crossPatch.status).toBe(403);

    const crossDelete = await templateDelete(
      new Request(`http://localhost/api/workouts/templates/${templateId}`, {
        method: "DELETE",
        headers: { cookie: cookieB },
      }),
      { params: Promise.resolve({ id: templateId }) }
    );
    expect(crossDelete.status).toBe(403);

    // 2. Invalid modality set returns 400
    const badSessionRes = await sessionsPost(
      new Request("http://localhost/api/workouts/sessions", {
        method: "POST",
        headers: {
          cookie: cookieA,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          templateId,
          titlePl: "Niepoprawny trening",
          sets: [
            {
              exerciseId: "ex-wyciskanie-maszyna-siedzac",
              setOrder: 1,
              reps: 10,
              weightKg: -5,
            },
          ],
        }),
      })
    );
    expect(badSessionRes.status).toBe(400);

    // 3. Valid multi-modality session creation returns 201 + updates gamification
    const okSessionRes = await sessionsPost(
      new Request("http://localhost/api/workouts/sessions", {
        method: "POST",
        headers: {
          cookie: cookieA,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          templateId,
          titlePl: "Góra i Core — sesja 1",
          durationSec: 2100,
          quickSwapsCount: 1,
          sets: [
            {
              exerciseId: "ex-wyciskanie-maszyna-siedzac",
              setOrder: 1,
              reps: 10,
              weightKg: 42.5,
            },
            {
              exerciseId: "ex-deska-plank",
              setOrder: 1,
              durationSec: 50,
            },
          ],
        }),
      })
    );
    expect(okSessionRes.status).toBe(201);
    const sessionBody = (await okSessionRes.json()) as {
      ok: boolean;
      data: {
        session: { id: string; sets: unknown[] };
        gamification: { totalSessionsCompleted: number; totalQuickSwaps: number };
      };
    };
    expect(sessionBody.data.session.sets).toHaveLength(2);
    expect(sessionBody.data.gamification.totalSessionsCompleted).toBe(1);
    expect(sessionBody.data.gamification.totalQuickSwaps).toBe(1);

    // 4. GET /api/workouts/previous returns User A's prior sets and empty for User B
    const prevARes = await previousGet(
      new Request(
        "http://localhost/api/workouts/previous?exerciseIds=ex-wyciskanie-maszyna-siedzac,ex-deska-plank",
        { headers: { cookie: cookieA } }
      )
    );
    expect(prevARes.status).toBe(200);
    const prevABody = (await prevARes.json()) as {
      ok: boolean;
      data: {
        previousByExerciseId: Record<
          string,
          { sets: Array<{ weightKg: number | null; durationSec: number | null }> }
        >;
      };
    };
    expect(
      prevABody.data.previousByExerciseId["ex-wyciskanie-maszyna-siedzac"]?.sets[0]
        ?.weightKg
    ).toBe(42.5);
    expect(
      prevABody.data.previousByExerciseId["ex-deska-plank"]?.sets[0]?.durationSec
    ).toBe(50);

    const prevBRes = await previousGet(
      new Request(
        "http://localhost/api/workouts/previous?exerciseIds=ex-wyciskanie-maszyna-siedzac",
        { headers: { cookie: cookieB } }
      )
    );
    expect(prevBRes.status).toBe(200);
    const prevBBody = (await prevBRes.json()) as {
      ok: boolean;
      data: { previousByExerciseId: Record<string, unknown> };
    };
    expect(Object.keys(prevBBody.data.previousByExerciseId)).toHaveLength(0);

    // 5. Cross-user session delete returns 403; owner delete returns 200; unknown returns 404
    const sessionId = sessionBody.data.session.id;
    const crossSessionDel = await sessionDelete(
      new Request(`http://localhost/api/workouts/sessions/${sessionId}`, {
        method: "DELETE",
        headers: { cookie: cookieB },
      }),
      { params: Promise.resolve({ id: sessionId }) }
    );
    expect(crossSessionDel.status).toBe(403);

    const ownerSessionDel = await sessionDelete(
      new Request(`http://localhost/api/workouts/sessions/${sessionId}`, {
        method: "DELETE",
        headers: { cookie: cookieA },
      }),
      { params: Promise.resolve({ id: sessionId }) }
    );
    expect(ownerSessionDel.status).toBe(200);

    const missingSessionDel = await sessionDelete(
      new Request(`http://localhost/api/workouts/sessions/${sessionId}`, {
        method: "DELETE",
        headers: { cookie: cookieA },
      }),
      { params: Promise.resolve({ id: sessionId }) }
    );
    expect(missingSessionDel.status).toBe(404);
  });
});
