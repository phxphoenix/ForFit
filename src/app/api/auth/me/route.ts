import { requireSessionUser } from "@/features/auth/server/session";
import { handleApiError, okResponse } from "@/lib/api";

export async function GET(req: Request) {
  try {
    const user = await requireSessionUser(req);
    return okResponse({ user }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/auth/me" });
  }
}
