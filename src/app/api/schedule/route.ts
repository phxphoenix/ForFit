import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { UpdateScheduleSchema } from "@/features/schedule/contracts";
import {
  getWeeklySchedule,
  upsertWeeklySchedule,
} from "@/features/schedule/server/schedule-service";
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
    const schedule = await getWeeklySchedule(db, user.id);
    return okResponse(schedule, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/schedule" });
  }
}

export async function PUT(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);

    let rawBody: unknown;
    try {
      rawBody = await req.json();
    } catch {
      return errorResponse(
        "VALIDATION_ERROR",
        "Nieprawidłowy format danych JSON.",
        400
      );
    }

    const parsed = UpdateScheduleSchema.safeParse(rawBody);
    if (!parsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Sprawdź poprawność wprowadzonych danych.",
        400,
        zodErrorToFieldErrors(parsed.error)
      );
    }

    const schedule = await upsertWeeklySchedule(db, user.id, parsed.data.entries);
    return okResponse(schedule, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/schedule" });
  }
}
