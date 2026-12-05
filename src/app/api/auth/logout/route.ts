import { ensureDbReady } from "@/db";
import { logoutByRequest } from "@/features/auth/server/auth-service";
import { clearSessionCookie } from "@/features/auth/server/session";
import { handleApiError, okResponse } from "@/lib/api";

export async function POST(req: Request) {
  try {
    const db = await ensureDbReady();
    await logoutByRequest(db, req);
    const res = okResponse({ loggedOut: true }, 200);
    clearSessionCookie(res);
    return res;
  } catch (err) {
    return handleApiError(err, { route: "/api/auth/logout" });
  }
}
