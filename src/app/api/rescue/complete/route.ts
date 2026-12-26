import crypto from "node:crypto";
import { ensureDbReady } from "@/db";
import { requireSessionUser } from "@/features/auth/server/session";
import { CompleteRescueInputSchema } from "@/features/rescue/contracts";
import { completeRescueSession } from "@/features/rescue/server/rescue-service";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n";
import {
  readLocaleCookieFromRequest,
  resolveRequestLocale,
} from "@/lib/i18n/server";
import { logger } from "@/lib/logger";

export async function POST(req: Request) {
  const startedMs = Date.now();
  const requestId = crypto.randomUUID();
  let userId: string | null = null;
  let locale: Locale = readLocaleCookieFromRequest(req) ?? DEFAULT_LOCALE;

  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    userId = user.id;
    locale = await resolveRequestLocale(req, db, user.id);

    const body = await readJsonBody(req, CompleteRescueInputSchema, locale);
    if (!body.ok) {
      return body.response;
    }

    const result = await completeRescueSession(
      db,
      user.id,
      body.data,
      undefined,
      locale
    );
    logger.info("rescue_session_completed", {
      requestId,
      route: "/api/rescue/complete",
      userId: user.id,
      status: 201,
      durationMs: Date.now() - startedMs,
    });
    return okResponse(result, 201);
  } catch (err) {
    return handleApiError(err, {
      route: "/api/rescue/complete",
      requestId,
      userId,
      locale,
    });
  }
}
