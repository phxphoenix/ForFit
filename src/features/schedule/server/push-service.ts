import crypto from "node:crypto";
import { and, eq, inArray } from "drizzle-orm";
import webPush from "web-push";
import type { AppDb } from "@/db";
import {
  pushSubscriptions,
  scheduleEntries,
  userSettings,
  workoutSessions,
  type DayType,
} from "@/db/schema";
import {
  PushSubscribeInputSchema,
  type PushSubscribeInput,
  type PushSubscriptionSafeDto,
} from "@/features/schedule/contracts";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from "@/lib/api";
import {
  getDayOfWeekMonZero,
  getLocalDateString,
  getLocalTimeString,
  isWithinQuietHours,
} from "@/lib/dates";
import { getCronSecret, getPushConfig } from "@/lib/env";
import { parseLocale, type Locale } from "@/lib/i18n/config";
import { getScheduleMessages } from "@/lib/i18n/messages/schedule";
import { logger } from "@/lib/logger";

export type PushEligibilityReason =
  | "ELIGIBLE"
  | "REMINDERS_DISABLED"
  | "QUIET_HOURS"
  | "NOT_TRAINING_DAY"
  | "SESSION_ALREADY_COMPLETED_TODAY"
  | "ALREADY_NOTIFIED_TODAY";

export type EvaluatePushEligibilityParams = {
  remindersEnabled: boolean;
  localTimeHHmm: string;
  quietHoursStart: string;
  quietHoursEnd: string;
  todayDayType: DayType | null;
  completedSessionsTodayCount: number;
  lastNotifiedDate: string | null;
  localDate: string;
};

export type EvaluatePushEligibilityResult = {
  eligible: boolean;
  reason: PushEligibilityReason;
};

export type PushNotificationPayload = {
  title: string;
  body: string;
  url: string;
  tag: string;
};

export type PushSubscriptionTarget = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
};

export type PushSender = (
  subscription: PushSubscriptionTarget,
  payloadJson: string
) => Promise<void>;

export type PushDispatchSummary = {
  configured: boolean;
  evaluated: number;
  sent: number;
  suppressed: number;
  removedStale: number;
  failed: number;
};

function toSafeSubscriptionDto(
  row: typeof pushSubscriptions.$inferSelect
): PushSubscriptionSafeDto {
  return {
    id: row.id,
    endpoint: row.endpoint,
    userAgent: row.userAgent,
    lastNotifiedDate: row.lastNotifiedDate,
    createdAt: row.createdAt,
  };
}

/**
 * Pure deterministic eligibility evaluator for calm workout reminders.
 */
export function evaluatePushEligibility(
  params: EvaluatePushEligibilityParams
): EvaluatePushEligibilityResult {
  if (!params.remindersEnabled) {
    return { eligible: false, reason: "REMINDERS_DISABLED" };
  }

  if (
    isWithinQuietHours(
      params.localTimeHHmm,
      params.quietHoursStart,
      params.quietHoursEnd
    )
  ) {
    return { eligible: false, reason: "QUIET_HOURS" };
  }

  if (params.todayDayType !== "TRAINING") {
    return { eligible: false, reason: "NOT_TRAINING_DAY" };
  }

  if (params.completedSessionsTodayCount > 0) {
    return { eligible: false, reason: "SESSION_ALREADY_COMPLETED_TODAY" };
  }

  if (params.lastNotifiedDate === params.localDate) {
    return { eligible: false, reason: "ALREADY_NOTIFIED_TODAY" };
  }

  return { eligible: true, reason: "ELIGIBLE" };
}

/**
 * Constant-time Bearer secret verification for scheduled push dispatch requests.
 */
export function verifyCronBearerAuth(req: Request): boolean {
  const secret = getCronSecret();
  if (!secret) {
    return false;
  }

  const authHeader = req.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }

  const provided = authHeader.slice("Bearer ".length).trim();
  if (!provided) {
    return false;
  }

  const expectedBuf = Buffer.from(secret, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Registers or refreshes an HTTPS Web Push subscription bound strictly to `userId`.
 */
export async function subscribePush(
  db: AppDb,
  userId: string,
  rawInput: PushSubscribeInput
): Promise<PushSubscriptionSafeDto> {
  const parsed = PushSubscribeInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new ValidationError(
      parsed.error.issues[0]?.message ??
        "Nieprawidłowe dane subskrypcji powiadomień."
    );
  }

  const input = parsed.data;
  const nowIso = new Date().toISOString();

  const saved = await db.transaction(
    async (tx) => {
      const [existing] = await tx
        .select()
        .from(pushSubscriptions)
        .where(eq(pushSubscriptions.endpoint, input.endpoint))
        .limit(1);

      if (existing) {
        if (existing.userId !== userId) {
          throw new ConflictError(
            "Ten punkt końcowy powiadomień jest przypisany do innego konta."
          );
        }

        await tx
          .update(pushSubscriptions)
          .set({
            p256dh: input.keys.p256dh,
            auth: input.keys.auth,
            userAgent: input.userAgent ?? existing.userAgent,
          })
          .where(
            and(
              eq(pushSubscriptions.id, existing.id),
              eq(pushSubscriptions.userId, userId)
            )
          );

        const [updated] = await tx
          .select()
          .from(pushSubscriptions)
          .where(
            and(
              eq(pushSubscriptions.id, existing.id),
              eq(pushSubscriptions.userId, userId)
            )
          )
          .limit(1);

        return updated!;
      }

      const id = crypto.randomUUID();
      await tx.insert(pushSubscriptions).values({
        id,
        userId,
        endpoint: input.endpoint,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        userAgent: input.userAgent ?? "",
        lastNotifiedDate: null,
        createdAt: nowIso,
      });

      const [created] = await tx
        .select()
        .from(pushSubscriptions)
        .where(
          and(eq(pushSubscriptions.id, id), eq(pushSubscriptions.userId, userId))
        )
        .limit(1);

      return created!;
    },
    { behavior: "immediate" }
  );

  return toSafeSubscriptionDto(saved);
}

/**
 * Deletes a Web Push subscription owned by `userId`.
 * Throws NotFoundError if missing, or ForbiddenError if owned by another user.
 */
export async function unsubscribePush(
  db: AppDb,
  userId: string,
  endpoint: string
): Promise<void> {
  const [existing] = await db
    .select({
      id: pushSubscriptions.id,
      userId: pushSubscriptions.userId,
    })
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.endpoint, endpoint))
    .limit(1);

  if (!existing) {
    throw new NotFoundError("Nie znaleziono wskazanej subskrypcji powiadomień.");
  }

  if (existing.userId !== userId) {
    throw new ForbiddenError(
      "Nie masz uprawnień do usunięcia tej subskrypcji powiadomień."
    );
  }

  await db
    .delete(pushSubscriptions)
    .where(
      and(
        eq(pushSubscriptions.id, existing.id),
        eq(pushSubscriptions.userId, userId)
      )
    );
}

function createDefaultWebPushSender(): PushSender | null {
  const pushConfig = getPushConfig();
  if (!pushConfig) {
    return null;
  }

  return async (subscription, payloadJson) => {
    await webPush.sendNotification(subscription, payloadJson, {
      vapidDetails: {
        subject: pushConfig.subject,
        publicKey: pushConfig.publicKey,
        privateKey: pushConfig.privateKey,
      },
      TTL: 3600,
    });
  };
}

function extractPushErrorStatus(err: unknown): number | null {
  if (typeof err !== "object" || err === null) {
    return null;
  }
  const maybe = err as { statusCode?: unknown; status?: unknown };
  if (typeof maybe.statusCode === "number") {
    return maybe.statusCode;
  }
  if (typeof maybe.status === "number") {
    return maybe.status;
  }
  return null;
}

/**
 * Evaluates all stored push subscriptions against user timezones, quiet hours,
 * scheduled training days, and same-day workout/rescue completions, then dispatches
 * calm localized reminders outside any SQLite transaction and removes 404/410 stale rows.
 */
export async function dispatchScheduledReminders(
  db: AppDb,
  now: Date = new Date(),
  sender?: PushSender
): Promise<PushDispatchSummary> {
  const activeSender = sender ?? createDefaultWebPushSender();
  if (!activeSender) {
    return {
      configured: false,
      evaluated: 0,
      sent: 0,
      suppressed: 0,
      removedStale: 0,
      failed: 0,
    };
  }

  const allSubscriptions = await db.select().from(pushSubscriptions);
  if (allSubscriptions.length === 0) {
    return {
      configured: true,
      evaluated: 0,
      sent: 0,
      suppressed: 0,
      removedStale: 0,
      failed: 0,
    };
  }

  const userIds = Array.from(new Set(allSubscriptions.map((s) => s.userId)));

  const [settingsRows, scheduleRows, completedSessionsRows] = await Promise.all([
    db
      .select()
      .from(userSettings)
      .where(inArray(userSettings.userId, userIds)),
    db
      .select()
      .from(scheduleEntries)
      .where(inArray(scheduleEntries.userId, userIds)),
    db
      .select({
        userId: workoutSessions.userId,
        localDate: workoutSessions.localDate,
      })
      .from(workoutSessions)
      .where(
        and(
          inArray(workoutSessions.userId, userIds),
          eq(workoutSessions.status, "COMPLETED")
        )
      ),
  ]);

  const settingsByUser = new Map(settingsRows.map((s) => [s.userId, s]));
  const scheduleByUserDay = new Map<string, DayType>();
  for (const row of scheduleRows) {
    scheduleByUserDay.set(`${row.userId}:${row.dayOfWeek}`, row.dayType);
  }

  const completedDateKeys = new Set(
    completedSessionsRows.map((s) => `${s.userId}:${s.localDate}`)
  );

  type PendingDelivery = {
    sub: typeof pushSubscriptions.$inferSelect;
    localDate: string;
    locale: Locale;
    payloadJson: string;
  };

  const pending: PendingDelivery[] = [];
  let suppressed = 0;

  for (const sub of allSubscriptions) {
    const settings = settingsByUser.get(sub.userId);
    const userLocale = parseLocale(settings?.locale);
    const timezone = settings?.timezone ?? "Europe/Warsaw";
    const localDate = getLocalDateString(now, timezone);
    const localTimeHHmm = getLocalTimeString(now, timezone);
    const dow = getDayOfWeekMonZero(now, timezone);
    const todayDayType = scheduleByUserDay.get(`${sub.userId}:${dow}`) ?? null;
    const completedSessionsTodayCount = completedDateKeys.has(
      `${sub.userId}:${localDate}`
    )
      ? 1
      : 0;

    const decision = evaluatePushEligibility({
      remindersEnabled: settings?.remindersEnabled ?? false,
      localTimeHHmm,
      quietHoursStart: settings?.quietHoursStart ?? "22:00",
      quietHoursEnd: settings?.quietHoursEnd ?? "07:30",
      todayDayType,
      completedSessionsTodayCount,
      lastNotifiedDate: sub.lastNotifiedDate,
      localDate,
    });

    if (!decision.eligible) {
      suppressed += 1;
      continue;
    }

    const reminderCopy = getScheduleMessages(userLocale).notifications.reminder;
    const payload: PushNotificationPayload = {
      title: reminderCopy.title,
      body: reminderCopy.body,
      url: "/trening",
      tag: `forfit-reminder-${localDate}`,
    };

    pending.push({
      sub,
      localDate,
      locale: userLocale,
      payloadJson: JSON.stringify(payload),
    });
  }

  // External HTTP transport executes strictly outside SQLite transactions
  const delivered: Array<{ id: string; userId: string; localDate: string }> = [];
  const stale: Array<{ id: string; userId: string }> = [];
  let failed = 0;

  for (const item of pending) {
    try {
      await activeSender(
        {
          endpoint: item.sub.endpoint,
          keys: { p256dh: item.sub.p256dh, auth: item.sub.auth },
        },
        item.payloadJson
      );
      delivered.push({
        id: item.sub.id,
        userId: item.sub.userId,
        localDate: item.localDate,
      });
    } catch (err) {
      const status = extractPushErrorStatus(err);
      if (status === 404 || status === 410) {
        stale.push({ id: item.sub.id, userId: item.sub.userId });
      } else {
        failed += 1;
        logger.warn("web_push_delivery_failed", {
          route: "/api/push/dispatch",
          userId: item.sub.userId,
          locale: item.locale,
          status: status ?? 500,
          message: err instanceof Error ? err.message : "Push delivery error",
        });
      }
    }
  }

  if (delivered.length > 0 || stale.length > 0) {
    await db.transaction(
      async (tx) => {
        for (const item of delivered) {
          await tx
            .update(pushSubscriptions)
            .set({ lastNotifiedDate: item.localDate })
            .where(
              and(
                eq(pushSubscriptions.id, item.id),
                eq(pushSubscriptions.userId, item.userId)
              )
            );
        }
        for (const item of stale) {
          await tx
            .delete(pushSubscriptions)
            .where(
              and(
                eq(pushSubscriptions.id, item.id),
                eq(pushSubscriptions.userId, item.userId)
              )
            );
        }
      },
      { behavior: "immediate" }
    );
  }

  return {
    configured: true,
    evaluated: allSubscriptions.length,
    sent: delivered.length,
    suppressed,
    removedStale: stale.length,
    failed,
  };
}

/**
 * Sends a calm localized test Web Push notification to all active subscriptions
 * belonging to `userId` outside any SQLite transaction.
 */
export async function sendTestPushNotification(
  db: AppDb,
  userId: string,
  sender?: PushSender
): Promise<{ sent: number; removedStale: number; failed: number }> {
  const [subs, settingsRows] = await Promise.all([
    db
      .select()
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.userId, userId)),
    db
      .select({ locale: userSettings.locale })
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1),
  ]);

  if (subs.length === 0) {
    throw new NotFoundError(
      "Najpierw włącz łagodne przypomnienia na tym urządzeniu."
    );
  }

  const activeSender = sender ?? createDefaultWebPushSender();
  if (!activeSender) {
    throw new ValidationError(
      "Powiadomienia Web Push nie są jeszcze skonfigurowane na serwerze (brak kluczy VAPID)."
    );
  }

  const userLocale = parseLocale(settingsRows[0]?.locale);
  const testCopy = getScheduleMessages(userLocale).notifications.test;
  const payloadJson = JSON.stringify({
    title: testCopy.title,
    body: testCopy.body,
    url: "/trening",
    tag: "forfit-test-reminder",
  } satisfies PushNotificationPayload);

  let sent = 0;
  let failed = 0;
  const staleIds: string[] = [];

  for (const sub of subs) {
    try {
      await activeSender(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        payloadJson
      );
      sent += 1;
    } catch (err) {
      const status = extractPushErrorStatus(err);
      if (status === 404 || status === 410) {
        staleIds.push(sub.id);
      } else {
        failed += 1;
        logger.warn("web_push_test_failed", {
          route: "/api/push/test",
          userId,
          locale: userLocale,
          status: status ?? 500,
          message: err instanceof Error ? err.message : "Test push error",
        });
      }
    }
  }

  if (staleIds.length > 0) {
    await db.transaction(
      async (tx) => {
        await tx
          .delete(pushSubscriptions)
          .where(
            and(
              inArray(pushSubscriptions.id, staleIds),
              eq(pushSubscriptions.userId, userId)
            )
          );
      },
      { behavior: "immediate" }
    );
  }

  return {
    sent,
    removedStale: staleIds.length,
    failed,
  };
}
