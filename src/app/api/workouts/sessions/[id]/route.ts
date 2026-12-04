import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { deleteWorkoutSession } from "@/features/workouts/server/workouts-service";
import { errorResponse, handleApiError, okResponse } from "@/lib/api";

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
        "Podaj identyfikator sesji treningowej.",
        400
      );
    }

    const result = await deleteWorkoutSession(db, user.id, trimmedId);
    return okResponse(result, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/workouts/sessions/[id]" });
  }
}
