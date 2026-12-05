import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { CreateWorkoutSessionSchema } from "@/features/workouts/contracts";
import {
  createWorkoutSession,
  listWorkoutSessions,
} from "@/features/workouts/server/workouts-service";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const sessions = await listWorkoutSessions(db, user.id);
    return okResponse({ sessions }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/workouts/sessions" });
  }
}

export async function POST(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const body = await readJsonBody(req, CreateWorkoutSessionSchema);
    if (!body.ok) {
      return body.response;
    }

    const result = await createWorkoutSession(db, user.id, body.data);
    return okResponse(result, 201);
  } catch (err) {
    return handleApiError(err, { route: "/api/workouts/sessions" });
  }
}
