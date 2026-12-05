import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { RescheduleSchema } from "@/features/schedule/contracts";
import { rescheduleTrainingDay } from "@/features/schedule/server/schedule-service";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";

export async function POST(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const body = await readJsonBody(req, RescheduleSchema);
    if (!body.ok) {
      return body.response;
    }

    const result = await rescheduleTrainingDay(db, user.id, body.data);
    return okResponse(result, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/schedule/reschedule" });
  }
}
