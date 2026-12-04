import { ensureDbReady } from "@/db";
import { loginDemoUser } from "@/features/auth/server/auth-service";
import { attachSessionCookie } from "@/features/auth/server/session";
import { handleApiError, okResponse } from "@/lib/api";

export async function POST() {
  try {
    const db = await ensureDbReady();
    const { user, rawToken, expiresAt } = await loginDemoUser(db);
    const res = okResponse({ user }, 200);
    attachSessionCookie(res, rawToken, expiresAt);
    return res;
  } catch (err) {
    return handleApiError(err, { route: "/api/auth/demo" });
  }
}
