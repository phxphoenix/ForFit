import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { BodyMetricInputSchema } from "@/features/progress/contracts";
import {
  createBodyMetric,
  listBodyMetrics,
} from "@/features/progress/server/progress-service";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const summary = await listBodyMetrics(db, user.id);
    return okResponse(summary, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/metrics" });
  }
}

export async function POST(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const body = await readJsonBody(req, BodyMetricInputSchema);
    if (!body.ok) {
      return body.response;
    }

    const metric = await createBodyMetric(db, user.id, body.data);
    return okResponse({ metric }, 201);
  } catch (err) {
    return handleApiError(err, { route: "/api/metrics" });
  }
}
