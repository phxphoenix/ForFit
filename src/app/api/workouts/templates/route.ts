import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { CreateTemplateSchema } from "@/features/workouts/contracts";
import {
  createWorkoutTemplate,
  listWorkoutTemplates,
} from "@/features/workouts/server/workouts-service";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const templates = await listWorkoutTemplates(db, user.id);
    return okResponse({ templates }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/workouts/templates" });
  }
}

export async function POST(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const body = await readJsonBody(req, CreateTemplateSchema);
    if (!body.ok) {
      return body.response;
    }

    const template = await createWorkoutTemplate(db, user.id, body.data);
    return okResponse({ template }, 201);
  } catch (err) {
    return handleApiError(err, { route: "/api/workouts/templates" });
  }
}
