import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { UpdateTemplateSchema } from "@/features/workouts/contracts";
import {
  deleteWorkoutTemplate,
  updateWorkoutTemplate,
} from "@/features/workouts/server/workouts-service";
import {
  errorResponse,
  handleApiError,
  okResponse,
  readJsonBody,
} from "@/lib/api";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const { id } = await context.params;
    const trimmedId = id.trim();

    if (!trimmedId) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Podaj identyfikator planu treningowego.",
        400
      );
    }

    const body = await readJsonBody(req, UpdateTemplateSchema);
    if (!body.ok) {
      return body.response;
    }

    const template = await updateWorkoutTemplate(
      db,
      user.id,
      trimmedId,
      body.data
    );
    return okResponse({ template }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/workouts/templates/[id]" });
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const { id } = await context.params;
    const trimmedId = id.trim();

    if (!trimmedId) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Podaj identyfikator planu treningowego.",
        400
      );
    }

    const result = await deleteWorkoutTemplate(db, user.id, trimmedId);
    return okResponse(result, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/workouts/templates/[id]" });
  }
}
