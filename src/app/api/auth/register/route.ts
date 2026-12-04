import { ensureDbReady } from "@/db";
import { RegisterInputSchema } from "@/features/auth/contracts";
import { registerUser } from "@/features/auth/server/auth-service";
import { attachSessionCookie } from "@/features/auth/server/session";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";

export async function POST(req: Request) {
  const parsed = await readJsonBody(req, RegisterInputSchema);
  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const db = await ensureDbReady();
    const { user, rawToken, expiresAt } = await registerUser(db, parsed.data);
    const res = okResponse({ user }, 201);
    attachSessionCookie(res, rawToken, expiresAt);
    return res;
  } catch (err) {
    return handleApiError(err, { route: "/api/auth/register" });
  }
}
