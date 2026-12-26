import crypto from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { setTestDbOverride } from "@/db";
import {
  badges,
  pushSubscriptions,
  scheduleEntries,
  sessions,
  userBadges,
  userSettings,
  users,
  workoutSessions,
  workoutTemplates,
} from "@/db/schema";
import { seedSystemCatalog } from "@/db/seed";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { GET as scheduleGet, PUT as schedulePut } from "@/app/api/schedule/route";
import { POST as reschedulePost } from "@/app/api/schedule/reschedule/route";
import {
  DELETE as pushSubscribeDelete,
  GET as pushSubscribeGet,
  POST as pushSubscribePost,
} from "@/app/api/push/subscribe/route";
import { POST as pushTestPost } from "@/app/api/push/test/route";
import { POST as pushDispatchPost } from "@/app/api/push/dispatch/route";
import {
  dispatchScheduledReminders,
  sendTestPushNotification,
  type PushSender,
} from "@/features/schedule/server/push-service";
import { getDayOfWeekMonZero, getLocalDateString } from "@/lib/dates";

function extractCookiePair(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
}

function restoreEnvVar(key: string, origValue: string | undefined) {
  if (origValue === undefined) {
    delete process.env[key];
  } else {
    process.env[key] = origValue;
  }
}

describe("Schedule & Web Push API Route Handlers (S7)", () => {
  let handle: TestDbHandle;
  const origCronSecret = process.env.CRON_SECRET;
  const origVapidPublic = process.env.VAPID_PUBLIC_KEY;
  const origNextPublicVapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const origVapidPrivate = process.env.VAPID_PRIVATE_KEY;

  beforeAll(async () => {
    handle = await createTestDb();
    setTestDbOverride(handle.db);
  });

  afterAll(async () => {
    setTestDbOverride(null);
    await handle.cleanup();
  });

  afterEach(() => {
    restoreEnvVar("CRON_SECRET", origCronSecret);
    restoreEnvVar("VAPID_PUBLIC_KEY", origVapidPublic);
    restoreEnvVar("NEXT_PUBLIC_VAPID_PUBLIC_KEY", origNextPublicVapid);
    restoreEnvVar("VAPID_PRIVATE_KEY", origVapidPrivate);
    vi.restoreAllMocks();
  });

  beforeEach(async () => {
    await handle.db.delete(pushSubscriptions);
    await handle.db.delete(userBadges);
    await handle.db.delete(scheduleEntries);
    await handle.db.delete(workoutSessions);
    await handle.db.delete(workoutTemplates);
    await handle.db.delete(sessions);
    await handle.db.delete(userSettings);
    await handle.db.delete(badges);
    await handle.db.delete(users);
    await seedSystemCatalog(handle.db);
  });

  async function registerUser(
    email: string,
    displayName: string
  ): Promise<{ cookie: string; userId: string }> {
    const res = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          password: "BezpieczneHaslo123",
          displayName,
        }),
      })
    );
    expect(res.status).toBe(201);
    const body = (await res.json()) as {
      ok: true;
      data: { user: { id: string } };
    };
    return {
      cookie: extractCookiePair(res),
      userId: body.data.user.id,
    };
  }

  it("returns 401 on unauthenticated protected schedule and push endpoints", async () => {
    expect(
      (await scheduleGet(new Request("http://localhost/api/schedule"))).status
    ).toBe(401);
    expect(
      (
        await schedulePut(
          new Request("http://localhost/api/schedule", {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ entries: [] }),
          })
        )
      ).status
    ).toBe(401);
    expect(
      (
        await reschedulePost(
          new Request("http://localhost/api/schedule/reschedule", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ fromDay: 0, toDay: 1 }),
          })
        )
      ).status
    ).toBe(401);
    expect(
      (await pushSubscribeGet(new Request("http://localhost/api/push/subscribe")))
        .status
    ).toBe(401);
    expect(
      (
        await pushSubscribePost(
          new Request("http://localhost/api/push/subscribe", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              endpoint: "https://push.example.com/1",
              keys: { p256dh: "a", auth: "b" },
            }),
          })
        )
      ).status
    ).toBe(401);
    expect(
      (
        await pushSubscribeDelete(
          new Request("http://localhost/api/push/subscribe", {
            method: "DELETE",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ endpoint: "https://push.example.com/1" }),
          })
        )
      ).status
    ).toBe(401);
    expect(
      (
        await pushTestPost(
          new Request("http://localhost/api/push/test", { method: "POST" })
        )
      ).status
    ).toBe(401);
  });

  it("enforces CRON_SECRET with constant-time comparison on POST /api/push/dispatch", async () => {
    delete process.env.CRON_SECRET;
    const noEnvRes = await pushDispatchPost(
      new Request("http://localhost/api/push/dispatch", {
        method: "POST",
        headers: { authorization: "Bearer anything" },
      })
    );
    expect(noEnvRes.status).toBe(401);

    process.env.CRON_SECRET = "sekretny-klucz-cron-2026";

    const missingHeaderRes = await pushDispatchPost(
      new Request("http://localhost/api/push/dispatch", { method: "POST" })
    );
    expect(missingHeaderRes.status).toBe(401);

    const wrongSchemeRes = await pushDispatchPost(
      new Request("http://localhost/api/push/dispatch", {
        method: "POST",
        headers: { authorization: "Basic c2VrcmV0" },
      })
    );
    expect(wrongSchemeRes.status).toBe(401);

    const wrongLengthRes = await pushDispatchPost(
      new Request("http://localhost/api/push/dispatch", {
        method: "POST",
        headers: { authorization: "Bearer krotki" },
      })
    );
    expect(wrongLengthRes.status).toBe(401);

    const sameLengthWrongRes = await pushDispatchPost(
      new Request("http://localhost/api/push/dispatch", {
        method: "POST",
        headers: { authorization: "Bearer sekretny-klucz-cron-2025" },
      })
    );
    expect(sameLengthWrongRes.status).toBe(401);

    const validRes = await pushDispatchPost(
      new Request("http://localhost/api/push/dispatch", {
        method: "POST",
        headers: { authorization: "Bearer sekretny-klucz-cron-2026" },
      })
    );
    expect(validRes.status).toBe(200);
  });

  it("enforces HTTPS push endpoints, never exposes VAPID_PRIVATE_KEY or keys, and blocks cross-user DELETE", async () => {
    process.env.VAPID_PUBLIC_KEY = "test-public-vapid-key";
    process.env.VAPID_PRIVATE_KEY = "top-secret-private-vapid-key";

    const userA = await registerUser("ola@forfit.pl", "Ola");
    const userB = await registerUser("piotr@forfit.pl", "Piotr");

    const cfgRes = await pushSubscribeGet(
      new Request("http://localhost/api/push/subscribe", {
        headers: { cookie: userA.cookie },
      })
    );
    expect(cfgRes.status).toBe(200);
    const cfgRaw = await cfgRes.text();
    expect(cfgRaw).toContain("test-public-vapid-key");
    expect(cfgRaw).not.toContain("top-secret-private-vapid-key");

    const httpEndpointRes = await pushSubscribePost(
      new Request("http://localhost/api/push/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: userA.cookie },
        body: JSON.stringify({
          endpoint: "http://not-https.example.com/sub",
          keys: { p256dh: "p256-secret", auth: "auth-secret" },
        }),
      })
    );
    expect(httpEndpointRes.status).toBe(400);

    const subEndpoint = "https://fcm.googleapis.com/fcm/send/user-b-sub";
    const subBRes = await pushSubscribePost(
      new Request("http://localhost/api/push/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: userB.cookie },
        body: JSON.stringify({
          endpoint: subEndpoint,
          keys: { p256dh: "p256-secret-b", auth: "auth-secret-b" },
          userAgent: "iPhone Safari PWA",
        }),
      })
    );
    expect(subBRes.status).toBe(201);
    const subBRaw = await subBRes.text();
    expect(subBRaw).not.toContain("p256-secret-b");
    expect(subBRaw).not.toContain("auth-secret-b");

    // User A attempts to delete User B's subscription -> 403 and row intact
    const crossDeleteRes = await pushSubscribeDelete(
      new Request("http://localhost/api/push/subscribe", {
        method: "DELETE",
        headers: { "content-type": "application/json", cookie: userA.cookie },
        body: JSON.stringify({ endpoint: subEndpoint }),
      })
    );
    expect(crossDeleteRes.status).toBe(403);

    const stillExists = await handle.db
      .select()
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.endpoint, subEndpoint));
    expect(stillExists).toHaveLength(1);

    // Missing endpoint -> 404
    const missingDeleteRes = await pushSubscribeDelete(
      new Request("http://localhost/api/push/subscribe", {
        method: "DELETE",
        headers: { "content-type": "application/json", cookie: userB.cookie },
        body: JSON.stringify({ endpoint: "https://fcm.googleapis.com/fcm/send/missing" }),
      })
    );
    expect(missingDeleteRes.status).toBe(404);

    // Owner deletes own subscription -> 200
    const ownerDeleteRes = await pushSubscribeDelete(
      new Request("http://localhost/api/push/subscribe", {
        method: "DELETE",
        headers: { "content-type": "application/json", cookie: userB.cookie },
        body: JSON.stringify({ endpoint: subEndpoint }),
      })
    );
    expect(ownerDeleteRes.status).toBe(200);
  });

  it("handles GET/PUT /api/schedule and POST /api/schedule/reschedule end-to-end", async () => {
    const userA = await registerUser("kasia@forfit.pl", "Kasia");
    const tplId = crypto.randomUUID();
    const nowIso = new Date().toISOString();
    await handle.db.insert(workoutTemplates).values({
      id: tplId,
      userId: userA.userId,
      namePl: "Poranny rozruch",
      descriptionPl: "",
      estimatedMinutes: 35,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    const getRes = await scheduleGet(
      new Request("http://localhost/api/schedule", {
        headers: { cookie: userA.cookie },
      })
    );
    expect(getRes.status).toBe(200);
    const getBody = (await getRes.json()) as {
      ok: true;
      data: { entries: Array<{ dayOfWeek: number }>; templates: Array<{ id: string }> };
    };
    expect(getBody.data.entries).toHaveLength(7);
    expect(getBody.data.templates).toHaveLength(1);

    const putRes = await schedulePut(
      new Request("http://localhost/api/schedule", {
        method: "PUT",
        headers: { "content-type": "application/json", cookie: userA.cookie },
        body: JSON.stringify({
          entries: [
            { dayOfWeek: 0, dayType: "TRAINING", templateId: tplId, preferredTime: "18:00" },
            { dayOfWeek: 1, dayType: "REST", templateId: null, preferredTime: "18:00" },
          ],
        }),
      })
    );
    expect(putRes.status).toBe(200);

    const moveRes = await reschedulePost(
      new Request("http://localhost/api/schedule/reschedule", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: userA.cookie },
        body: JSON.stringify({ fromDay: 0, toDay: 1 }),
      })
    );
    expect(moveRes.status).toBe(200);
    const moveBody = (await moveRes.json()) as {
      ok: true;
      data: {
        badgeAwarded: string;
        schedule: {
          entries: Array<{
            dayOfWeek: number;
            dayType: string;
            templateId: string | null;
          }>;
        };
      };
    };
    expect(moveBody.data.badgeAwarded).toBe("elastycznosc");
    const day0 = moveBody.data.schedule.entries.find((e) => e.dayOfWeek === 0);
    const day1 = moveBody.data.schedule.entries.find((e) => e.dayOfWeek === 1);
    expect(day0?.dayType).toBe("REST");
    expect(day1?.dayType).toBe("TRAINING");
    expect(day1?.templateId).toBe(tplId);
  });

  it("dispatches reminders via web-push double, suppresses rest/completed/rescue days, and prunes 404/410 subscriptions", async () => {
    // 2026-12-04T17:00:00.000Z => 18:00 in Europe/Warsaw (Friday, dayOfWeek = 4)
    const now = new Date("2026-12-04T17:00:00.000Z");
    const localDate = getLocalDateString(now, "Europe/Warsaw");
    const dow = getDayOfWeekMonZero(now, "Europe/Warsaw");

    const eligibleUser = await registerUser("eligible@forfit.pl", "Ewa");
    const rescueCompletedUser = await registerUser("rescue@forfit.pl", "Radek");
    const restDayUser = await registerUser("rest@forfit.pl", "Romek");
    const staleUser = await registerUser("stale@forfit.pl", "Sylwia");

    for (const u of [eligibleUser, rescueCompletedUser, restDayUser, staleUser]) {
      await handle.db
        .update(userSettings)
        .set({
          remindersEnabled: true,
          quietHoursStart: "22:00",
          quietHoursEnd: "07:30",
          timezone: "Europe/Warsaw",
        })
        .where(eq(userSettings.userId, u.userId));
    }

    // Schedules: eligible, rescueCompleted, stale => TRAINING today; restDay => REST today
    for (const u of [eligibleUser, rescueCompletedUser, staleUser]) {
      await handle.db.insert(scheduleEntries).values({
        id: crypto.randomUUID(),
        userId: u.userId,
        dayOfWeek: dow,
        dayType: "TRAINING",
        templateId: null,
        preferredTime: "18:00",
        updatedAt: now.toISOString(),
      });
    }
    await handle.db.insert(scheduleEntries).values({
      id: crypto.randomUUID(),
      userId: restDayUser.userId,
      dayOfWeek: dow,
      dayType: "REST",
      templateId: null,
      preferredTime: "18:00",
      updatedAt: now.toISOString(),
    });

    // rescueCompletedUser already finished a RESCUE session today
    await handle.db.insert(workoutSessions).values({
      id: crypto.randomUUID(),
      userId: rescueCompletedUser.userId,
      templateId: null,
      rescueRoutineId: null,
      sessionType: "RESCUE",
      status: "COMPLETED",
      titlePl: "Wieczorne wyciszenie",
      localDate,
      startedAt: now.toISOString(),
      completedAt: now.toISOString(),
      durationSec: 600,
      notesPl: "",
    });

    const eligibleEndpoint = "https://push.example.com/eligible";
    const goneEndpoint = "https://push.example.com/gone-410";
    const notFoundEndpoint = "https://push.example.com/missing-404";

    await handle.db.insert(pushSubscriptions).values([
      {
        id: crypto.randomUUID(),
        userId: eligibleUser.userId,
        endpoint: eligibleEndpoint,
        p256dh: "k1",
        auth: "a1",
        userAgent: "iOS",
        lastNotifiedDate: null,
        createdAt: now.toISOString(),
      },
      {
        id: crypto.randomUUID(),
        userId: rescueCompletedUser.userId,
        endpoint: "https://push.example.com/rescue-suppressed",
        p256dh: "k2",
        auth: "a2",
        userAgent: "iOS",
        lastNotifiedDate: null,
        createdAt: now.toISOString(),
      },
      {
        id: crypto.randomUUID(),
        userId: restDayUser.userId,
        endpoint: "https://push.example.com/rest-suppressed",
        p256dh: "k3",
        auth: "a3",
        userAgent: "iOS",
        lastNotifiedDate: null,
        createdAt: now.toISOString(),
      },
      {
        id: crypto.randomUUID(),
        userId: staleUser.userId,
        endpoint: goneEndpoint,
        p256dh: "k4",
        auth: "a4",
        userAgent: "iOS",
        lastNotifiedDate: null,
        createdAt: now.toISOString(),
      },
      {
        id: crypto.randomUUID(),
        userId: staleUser.userId,
        endpoint: notFoundEndpoint,
        p256dh: "k5",
        auth: "a5",
        userAgent: "iOS",
        lastNotifiedDate: null,
        createdAt: now.toISOString(),
      },
    ]);

    const sentTargets: Array<{ endpoint: string; payload: { title: string; body: string; url: string } }> = [];
    const senderDouble: PushSender = async (sub, payloadJson) => {
      // Confirm no SQLite write lock is held during external push transport
      const countCheck = await handle.db.select().from(users);
      expect(countCheck.length).toBe(4);

      if (sub.endpoint === goneEndpoint) {
        const err = new Error("Gone") as Error & { statusCode: number };
        err.statusCode = 410;
        throw err;
      }
      if (sub.endpoint === notFoundEndpoint) {
        const err = new Error("Not Found") as Error & { statusCode: number };
        err.statusCode = 404;
        throw err;
      }
      sentTargets.push({
        endpoint: sub.endpoint,
        payload: JSON.parse(payloadJson) as { title: string; body: string; url: string },
      });
    };

    const result = await dispatchScheduledReminders(handle.db, now, senderDouble);
    expect(result.evaluated).toBe(5);
    expect(result.sent).toBe(1);
    expect(result.suppressed).toBe(2);
    expect(result.removedStale).toBe(2);
    expect(result.failed).toBe(0);

    expect(sentTargets).toHaveLength(1);
    expect(sentTargets[0]?.endpoint).toBe(eligibleEndpoint);
    expect(sentTargets[0]?.payload.title).toContain("ForFit");
    expect(sentTargets[0]?.payload.url).toBe("/trening");

    // Stale 404 & 410 subscriptions deleted from DB
    const remainingSubs = await handle.db.select().from(pushSubscriptions);
    const remainingEndpoints = remainingSubs.map((s) => s.endpoint);
    expect(remainingEndpoints).not.toContain(goneEndpoint);
    expect(remainingEndpoints).not.toContain(notFoundEndpoint);
    expect(remainingEndpoints).toContain(eligibleEndpoint);

    // Eligible subscription updated with lastNotifiedDate; second dispatch on same day suppresses it
    const [updatedEligible] = await handle.db
      .select()
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.endpoint, eligibleEndpoint));
    expect(updatedEligible?.lastNotifiedDate).toBe(localDate);

    const secondResult = await dispatchScheduledReminders(
      handle.db,
      now,
      senderDouble
    );
    expect(secondResult.sent).toBe(0);
    expect(secondResult.suppressed).toBe(3);

    // Test push notification helper works and cleans up 410 if encountered
    const testSent: string[] = [];
    const testResult = await sendTestPushNotification(
      handle.db,
      eligibleUser.userId,
      async (sub) => {
        testSent.push(sub.endpoint);
      }
    );
    expect(testResult.sent).toBe(1);
    expect(testSent).toEqual([eligibleEndpoint]);

    // Route handler POST /api/push/test returns 404 if user has no subscription
    const noSubRes = await pushTestPost(
      new Request("http://localhost/api/push/test", {
        method: "POST",
        headers: { cookie: staleUser.cookie },
      })
    );
    expect(noSubRes.status).toBe(404);

    // Route handler POST /api/push/test returns 400 if user has subscription but VAPID private key is unset
    delete process.env.VAPID_PRIVATE_KEY;
    const noVapidRes = await pushTestPost(
      new Request("http://localhost/api/push/test", {
        method: "POST",
        headers: { cookie: eligibleUser.cookie },
      })
    );
    expect(noVapidRes.status).toBe(400);
  });

  it("localizes Web Push notification payloads per user_settings.locale for dispatch and test sends (AC-11)", async () => {
    // 2026-12-04T17:00:00.000Z => 18:00 Europe/Warsaw (Friday, dayOfWeek = 4)
    const now = new Date("2026-12-04T17:00:00.000Z");
    const dow = getDayOfWeekMonZero(now, "Europe/Warsaw");

    const userEn = await registerUser("alice-en@forfit.pl", "Alice");
    const userPl = await registerUser("alicja-pl@forfit.pl", "Alicja");

    await handle.db
      .update(userSettings)
      .set({
        locale: "en",
        remindersEnabled: true,
        quietHoursStart: "22:00",
        quietHoursEnd: "07:30",
        timezone: "Europe/Warsaw",
      })
      .where(eq(userSettings.userId, userEn.userId));

    await handle.db
      .update(userSettings)
      .set({
        locale: "pl",
        remindersEnabled: true,
        quietHoursStart: "22:00",
        quietHoursEnd: "07:30",
        timezone: "Europe/Warsaw",
      })
      .where(eq(userSettings.userId, userPl.userId));

    for (const u of [userEn, userPl]) {
      await handle.db.insert(scheduleEntries).values({
        id: crypto.randomUUID(),
        userId: u.userId,
        dayOfWeek: dow,
        dayType: "TRAINING",
        templateId: null,
        preferredTime: "18:00",
        updatedAt: now.toISOString(),
      });
    }

    const endpointEn = "https://push.example.com/user-en";
    const endpointPl = "https://push.example.com/user-pl";

    await handle.db.insert(pushSubscriptions).values([
      {
        id: crypto.randomUUID(),
        userId: userEn.userId,
        endpoint: endpointEn,
        p256dh: "k-en",
        auth: "a-en",
        userAgent: "iOS",
        lastNotifiedDate: null,
        createdAt: now.toISOString(),
      },
      {
        id: crypto.randomUUID(),
        userId: userPl.userId,
        endpoint: endpointPl,
        p256dh: "k-pl",
        auth: "a-pl",
        userAgent: "iOS",
        lastNotifiedDate: null,
        createdAt: now.toISOString(),
      },
    ]);

    const dispatched = new Map<string, { title: string; body: string; url: string }>();
    const dispatchSender: PushSender = async (sub, payloadJson) => {
      // Ensure no SQLite write lock blocks reads during outbound HTTP send
      const rows = await handle.db.select().from(users);
      expect(rows.length).toBe(2);
      dispatched.set(
        sub.endpoint,
        JSON.parse(payloadJson) as { title: string; body: string; url: string }
      );
    };

    const dispatchSummary = await dispatchScheduledReminders(
      handle.db,
      now,
      dispatchSender
    );
    expect(dispatchSummary.sent).toBe(2);

    const enPayload = dispatched.get(endpointEn);
    const plPayload = dispatched.get(endpointPl);
    expect(enPayload?.title).toBe("ForFit — calm reminder");
    expect(enPayload?.body).toMatch(/workout scheduled today/i);
    expect(enPayload?.url).toBe("/trening");

    expect(plPayload?.title).toBe("ForFit — spokojny przypominacz");
    expect(plPayload?.body).toMatch(/zaplanowany trening/i);
    expect(plPayload?.url).toBe("/trening");

    const testPayloads = new Map<string, { title: string; body: string }>();
    await sendTestPushNotification(handle.db, userEn.userId, async (sub, json) => {
      testPayloads.set(sub.endpoint, JSON.parse(json) as { title: string; body: string });
    });
    await sendTestPushNotification(handle.db, userPl.userId, async (sub, json) => {
      testPayloads.set(sub.endpoint, JSON.parse(json) as { title: string; body: string });
    });

    expect(testPayloads.get(endpointEn)?.title).toBe("ForFit — calm reminder");
    expect(testPayloads.get(endpointEn)?.body).toMatch(/notifications are working/i);
    expect(testPayloads.get(endpointPl)?.title).toBe("ForFit — spokojny przypominacz");
    expect(testPayloads.get(endpointPl)?.body).toMatch(/działają prawidłowo/i);
  });

  it("localizes schedule and push API error envelopes and DTO day labels per locale (AC-11)", async () => {
    const userEn = await registerUser("bob-en@forfit.pl", "Bob");
    await handle.db
      .update(userSettings)
      .set({ locale: "en" })
      .where(eq(userSettings.userId, userEn.userId));

    // GET /api/schedule returns English day labels in DTO for locale = "en"
    const schedRes = await scheduleGet(
      new Request("http://localhost/api/schedule", {
        headers: { cookie: userEn.cookie },
      })
    );
    expect(schedRes.status).toBe(200);
    const schedBody = (await schedRes.json()) as {
      ok: true;
      data: { entries: Array<{ dayOfWeek: number; dayLabelPl: string; shortLabelPl: string }> };
    };
    expect(schedBody.data.entries[0]?.dayLabelPl).toBe("Monday");
    expect(schedBody.data.entries[0]?.shortLabelPl).toBe("Mon");
    expect(schedBody.data.entries[6]?.dayLabelPl).toBe("Sunday");

    // Validation error on PUT /api/schedule returns English message & fieldErrors
    const badPutRes = await schedulePut(
      new Request("http://localhost/api/schedule", {
        method: "PUT",
        headers: { "content-type": "application/json", cookie: userEn.cookie },
        body: JSON.stringify({ entries: [] }),
      })
    );
    expect(badPutRes.status).toBe(400);
    const badPutBody = (await badPutRes.json()) as {
      ok: false;
      code: string;
      message: string;
      fieldErrors?: Record<string, string[]>;
    };
    expect(badPutBody.message).toBe("Please check the entered data.");
    expect(badPutBody.fieldErrors?.entries?.[0]).toBe(
      "Provide at least one schedule day to save."
    );

    // Validation error on POST /api/schedule/reschedule
    const badReschedRes = await reschedulePost(
      new Request("http://localhost/api/schedule/reschedule", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: userEn.cookie },
        body: JSON.stringify({ fromDay: 0, toDay: 0 }),
      })
    );
    expect(badReschedRes.status).toBe(400);
    const badReschedBody = (await badReschedRes.json()) as {
      ok: false;
      fieldErrors?: Record<string, string[]>;
    };
    expect(badReschedBody.fieldErrors?.toDay?.[0]).toBe(
      "Choose a different target day this week."
    );

    // Validation error on POST /api/push/subscribe (non-HTTPS endpoint)
    const badSubRes = await pushSubscribePost(
      new Request("http://localhost/api/push/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: userEn.cookie },
        body: JSON.stringify({
          endpoint: "http://insecure.example.com/sub",
          keys: { p256dh: "k", auth: "a" },
        }),
      })
    );
    expect(badSubRes.status).toBe(400);
    const badSubBody = (await badSubRes.json()) as {
      ok: false;
      fieldErrors?: Record<string, string[]>;
    };
    expect(badSubBody.fieldErrors?.endpoint?.[0]).toBe(
      "Web Push endpoint must use HTTPS."
    );

    // POST /api/push/test with no subscription returns English 404
    const noSubRes = await pushTestPost(
      new Request("http://localhost/api/push/test", {
        method: "POST",
        headers: { cookie: userEn.cookie },
      })
    );
    expect(noSubRes.status).toBe(404);
    const noSubBody = (await noSubRes.json()) as { ok: false; message: string };
    expect(noSubBody.message).toBe(
      "Enable gentle reminders on this device first."
    );

    // Unauthenticated cron dispatch with forfit_locale=en cookie returns English 401
    process.env.CRON_SECRET = "cron-secret-test-value";
    const badCronRes = await pushDispatchPost(
      new Request("http://localhost/api/push/dispatch", {
        method: "POST",
        headers: {
          authorization: "Bearer wrong-secret-value-12",
          cookie: "forfit_locale=en",
        },
      })
    );
    expect(badCronRes.status).toBe(401);
    const badCronBody = (await badCronRes.json()) as { ok: false; message: string };
    expect(badCronBody.message).toBe(
      "Invalid notification dispatch authorization."
    );
  });
});
