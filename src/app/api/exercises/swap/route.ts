import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { ExerciseSwapQuerySchema } from "@/features/exercises/contracts";
import { findSwapAlternatives } from "@/features/exercises/server/exercises-service";
import {
  errorResponse,
  handleApiError,
  okResponse,
  zodErrorToFieldErrors,
} from "@/lib/api";

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req);
    const { searchParams } = new URL(req.url);

    const parsed = ExerciseSwapQuerySchema.safeParse({
      exerciseId: searchParams.get("exerciseId") ?? "",
    });

    if (!parsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Podaj poprawne ID ćwiczenia do zamiany.",
        400,
        zodErrorToFieldErrors(parsed.error)
      );
    }

    const db = await ensureDbReady();
    const result = await findSwapAlternatives(db, parsed.data.exerciseId, user.id);
    return okResponse(result, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/exercises/swap" });
  }
}
