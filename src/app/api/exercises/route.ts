import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { ExerciseFiltersSchema } from "@/features/exercises/contracts";
import { listExercises } from "@/features/exercises/server/exercises-service";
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

    const rawMuscle = (
      searchParams.get("muscle") ??
      searchParams.get("primaryMuscle") ??
      ""
    ).trim();
    const rawEquipment = (searchParams.get("equipment") ?? "").trim();
    const rawQ = (searchParams.get("q") ?? "").trim();

    const parsed = ExerciseFiltersSchema.safeParse({
      primaryMuscle: rawMuscle || undefined,
      equipment: rawEquipment || undefined,
      q: rawQ || undefined,
    });

    if (!parsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Nieprawidłowe parametry filtrowania ćwiczeń.",
        400,
        zodErrorToFieldErrors(parsed.error)
      );
    }

    const db = await ensureDbReady();
    const exercises = await listExercises(db, parsed.data, user.id);
    return okResponse({ exercises }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/exercises" });
  }
}
