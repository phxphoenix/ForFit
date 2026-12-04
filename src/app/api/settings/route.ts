import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { UpdateSettingsSchema } from "@/features/settings/contracts";
import {
  getUserSettings,
  updateUserSettings,
} from "@/features/settings/server/settings-service";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req);
    const db = await ensureDbReady();
    const settings = await getUserSettings(db, user.id);
    return okResponse({ settings }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/settings" });
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireSessionUser(req);
    const body = await readJsonBody(req, UpdateSettingsSchema);
    if (!body.ok) {
      return body.response;
    }

    const db = await ensureDbReady();
    const settings = await updateUserSettings(db, user.id, body.data);
    return okResponse({ settings }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/settings" });
  }
}
