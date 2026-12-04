import { sql, eq } from "drizzle-orm";
import { ensureDbReady } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { requireSessionUser } from "@/features/auth/server/session";
import {
  PushSubscribeInputSchema,
  PushUnsubscribeSchema,
} from "@/features/schedule/contracts";
import {
  subscribePush,
  unsubscribePush,
} from "@/features/schedule/server/push-service";
import { getPublicVapidKey } from "@/features/schedule/server/schedule-service";
import { handleApiError, okResponse, readJsonBody } from "@/lib/api";
import { getPushConfig } from "@/lib/env";

export async function GET(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);

    const rows = await db
      .select({ count: sql<number>`count(*)` })
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.userId, user.id));

    return okResponse(
      {
        configured: getPushConfig() !== null,
        vapidPublicKey: getPublicVapidKey(),
        subscriptionCount: Number(rows[0]?.count ?? 0),
      },
      200
    );
  } catch (err) {
    return handleApiError(err, { route: "/api/push/subscribe" });
  }
}

export async function POST(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const body = await readJsonBody(req, PushSubscribeInputSchema);
    if (!body.ok) {
      return body.response;
    }

    const subscription = await subscribePush(db, user.id, body.data);
    return okResponse({ subscription }, 201);
  } catch (err) {
    return handleApiError(err, { route: "/api/push/subscribe" });
  }
}

export async function DELETE(req: Request) {
  try {
    const db = await ensureDbReady();
    const user = await requireSessionUser(req, db);
    const body = await readJsonBody(req, PushUnsubscribeSchema);
    if (!body.ok) {
      return body.response;
    }

    await unsubscribePush(db, user.id, body.data.endpoint);
    return okResponse({ removed: true, endpoint: body.data.endpoint }, 200);
  } catch (err) {
    return handleApiError(err, { route: "/api/push/subscribe" });
  }
}
