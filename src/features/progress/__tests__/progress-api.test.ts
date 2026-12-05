import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { setTestDbOverride } from "@/db";
import {
  bodyMetrics,
  exercises,
  sessions,
  userSettings,
  users,
  workoutSessions,
  workoutSets,
} from "@/db/schema";
import { seedSystemCatalog } from "@/db/seed";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { GET as progressGet } from "@/app/api/progress/route";
import { GET as metricsGet, POST as metricsPost } from "@/app/api/metrics/route";
import { DELETE as metricsDelete } from "@/app/api/metrics/[id]/route";

function extractCookiePair(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
}

describe("Progress & Metrics API Route Handlers (S6)", () => {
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
    await handle.db.delete(workoutSets);
    await handle.db.delete(workoutSessions);
    await handle.db.delete(bodyMetrics);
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
    expect(res.status).toBe(201);
    return extractCookiePair(res);
  }

  it("enforces 401 on unauthenticated requests to /api/progress, /api/metrics, and /api/metrics/[id]", async () => {
    const pRes = await progressGet(new Request("http://localhost/api/progress"));
    expect(pRes.status).toBe(401);

    const mGet = await metricsGet(new Request("http://localhost/api/metrics"));
    expect(mGet.status).toBe(401);

    const mPost = await metricsPost(
      new Request("http://localhost/api/metrics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ recordedDate: "2026-12-01", weightKg: 75 }),
      })
    );
    expect(mPost.status).toBe(401);

    const mDel = await metricsDelete(
      new Request("http://localhost/api/metrics/some-id", { method: "DELETE" }),
      { params: Promise.resolve({ id: "some-id" }) }
    );
    expect(mDel.status).toBe(401);
  });

  it("returns exercise progress for authenticated user and 404 for unknown exerciseId", async () => {
    const cookie = await registerUser("marek@forfit.pl", "Marek");

    const okRes = await progressGet(
      new Request("http://localhost/api/progress", { headers: { cookie } })
    );
    expect(okRes.status).toBe(200);
    const body = (await okRes.json()) as {
      ok: boolean;
      data: { exercises: Array<{ id: string }>; selectedSeries: unknown[] };
    };
    expect(body.ok).toBe(true);
    expect(body.data.exercises.length).toBeGreaterThanOrEqual(36);

    const missingRes = await progressGet(
      new Request("http://localhost/api/progress?exerciseId=nie-ma-takiego", {
        headers: { cookie },
      })
    );
    expect(missingRes.status).toBe(404);
  });

  it("validates body metric bounds (400), creates metrics (201), lists trends (200), and enforces DELETE isolation (403/404)", async () => {
    const cookieA = await registerUser("ania@forfit.pl", "Ania");
    const cookieB = await registerUser("tomek@forfit.pl", "Tomek");

    // Invalid bounds -> 400
    const badRes = await metricsPost(
      new Request("http://localhost/api/metrics", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          recordedDate: "2026-13-45",
          weightKg: 450,
        }),
      })
    );
    expect(badRes.status).toBe(400);
    const badBody = (await badRes.json()) as { ok: false; code: string; message: string };
    expect(badBody.ok).toBe(false);
    expect(badBody.code).toBe("VALIDATION_ERROR");

    // Valid creation -> 201
    const createRes = await metricsPost(
      new Request("http://localhost/api/metrics", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          recordedDate: "2026-12-01",
          weightKg: 68.4,
          waistCm: 74.5,
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      ok: true;
      data: { metric: { id: string; weightKg: number } };
    };
    const metricIdA = created.data.metric.id;
    expect(created.data.metric.weightKg).toBe(68.4);

    // User B gets empty list & cannot delete User A's metric
    const listB = await metricsGet(
      new Request("http://localhost/api/metrics", { headers: { cookie: cookieB } })
    );
    expect(listB.status).toBe(200);
    const bodyB = (await listB.json()) as {
      ok: true;
      data: { metrics: unknown[] };
    };
    expect(bodyB.data.metrics).toHaveLength(0);

    const forbiddenDel = await metricsDelete(
      new Request(`http://localhost/api/metrics/${metricIdA}`, {
        method: "DELETE",
        headers: { cookie: cookieB },
      }),
      { params: Promise.resolve({ id: metricIdA }) }
    );
    expect(forbiddenDel.status).toBe(403);

    // User A deletes own metric -> 200
    const okDel = await metricsDelete(
      new Request(`http://localhost/api/metrics/${metricIdA}`, {
        method: "DELETE",
        headers: { cookie: cookieA },
      }),
      { params: Promise.resolve({ id: metricIdA }) }
    );
    expect(okDel.status).toBe(200);

    // Deleting again -> 404
    const notFoundDel = await metricsDelete(
      new Request(`http://localhost/api/metrics/${metricIdA}`, {
        method: "DELETE",
        headers: { cookie: cookieA },
      }),
      { params: Promise.resolve({ id: metricIdA }) }
    );
    expect(notFoundDel.status).toBe(404);
  });
});
