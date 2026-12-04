import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { PreviousExerciseIdsQuerySchema } from "@/features/workouts/contracts";
import { getPreviousExercisePerformance } from "@/features/workouts/server/workouts-service";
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

    const rawValues = searchParams.getAll("exerciseIds");
    const exerciseIds = rawValues
      .flatMap((chunk) => chunk.split(","))
      .map((item) => item.trim())
      .filter(Boolean);

    const parsed = PreviousExerciseIdsQuerySchema.safeParse(exerciseIds);
    if (!parsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Podaj poprawną listę identyfikatorów ćwiczeń.",
        400,
        zodErrorToFieldErrors(parsed.error)
      );
    }

    const previousByExerciseId = await getPreviousExercisePerformance(
      db,
      user.id,
      parsed.data
    );
    return okResponse({ previousByExerciseId }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/workouts/previous" });
  }
}
