import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { ProgressQuerySchema } from "@/features/progress/contracts";
import { getExerciseProgress } from "@/features/progress/server/progress-service";
import {
  errorResponse,
  handleApiError,
  okResponse,
  zodErrorToFieldErrors,
} from "@/lib/api";

export async function GET(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const { searchParams } = new URL(req.url);
    const rawExerciseId = (searchParams.get("exerciseId") ?? "").trim();

    const parsed = ProgressQuerySchema.safeParse({
      exerciseId: rawExerciseId || undefined,
    });
    if (!parsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Nieprawidłowy parametr identyfikatora ćwiczenia.",
        400,
        zodErrorToFieldErrors(parsed.error)
      );
    }

    const progress = await getExerciseProgress(
      db,
      user.id,
      parsed.data.exerciseId
    );
    return okResponse(progress, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/progress" });
  }
}
