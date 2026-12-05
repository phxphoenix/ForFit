import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { setTestDbOverride } from "@/db";
import { gamificationState, sessions, userSettings, users } from "@/db/schema";
import { hashPassword, verifyPassword } from "@/features/auth/server/password";
import {
  SESSION_COOKIE_NAME,
  createSession,
  getSessionUser,
  hashSessionToken,
} from "@/features/auth/server/session";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { POST as demoPost } from "@/app/api/auth/demo/route";
import { GET as meGet } from "@/app/api/auth/me/route";

describe("Auth & Session Foundation (S1)", () => {
  let handle: TestDbHandle;

  beforeAll(async () => {
    handle = await createTestDb();
    setTestDbOverride(handle.db);
  });

  afterAll(async () => {
    setTestDbOverride(null);
    await handle.cleanup();
  });

  beforeEach(async () => {
    await handle.db.delete(sessions);
    await handle.db.delete(gamificationState);
    await handle.db.delete(userSettings);
    await handle.db.delete(users);
  });

  describe("scrypt password hashing", () => {
    it("hashes with random 16-byte salt and verifies matching password", async () => {
      const hashA = await hashPassword("BezpieczneHaslo123!");
      const hashB = await hashPassword("BezpieczneHaslo123!");

      expect(hashA).toMatch(/^scrypt\$[0-9a-f]{32}\$[0-9a-f]{128}$/);
      expect(hashA).not.toBe(hashB);
      expect(await verifyPassword("BezpieczneHaslo123!", hashA)).toBe(true);
      expect(await verifyPassword("ZleHaslo123!", hashA)).toBe(false);
      expect(await verifyPassword("BezpieczneHaslo123!", "invalid-format")).toBe(false);
    });
  });

  describe("SHA-256 session tokens, 60-day rolling renewal & FK cascade", () => {
    it("stores SHA-256 token hash, excludes sensitive fields, and renews rolling expiry", async () => {
      const userId = crypto.randomUUID();
      const now = new Date("2026-01-01T12:00:00.000Z");

      await handle.db.insert(users).values({
        id: userId,
        email: "ania@example.com",
        passwordHash: await hashPassword("HasloTestowe123"),
        displayName: "Ania",
        isDemo: false,
        createdAt: now.toISOString(),
      });

      const { rawToken, expiresAt } = await createSession(handle.db, userId, now);
      expect(rawToken).toMatch(/^[0-9a-f]{64}$/);

      const expectedDaysMs = 60 * 24 * 60 * 60 * 1000;
      expect(expiresAt.getTime() - now.getTime()).toBe(expectedDaysMs);

      const storedRows = await handle.db
        .select()
        .from(sessions)
        .where(eq(sessions.userId, userId));
      expect(storedRows).toHaveLength(1);
      expect(storedRows[0]?.tokenHash).toBe(hashSessionToken(rawToken));
      expect(storedRows[0]?.tokenHash).not.toBe(rawToken);

      const req = new Request("http://localhost/api/auth/me", {
        headers: {
          cookie: `${SESSION_COOKIE_NAME}=${rawToken}`,
        },
      });

      const user = await getSessionUser(req, handle.db, now);
      expect(user).toEqual({
        id: userId,
        email: "ania@example.com",
        displayName: "Ania",
        isDemo: false,
        createdAt: now.toISOString(),
      });
      expect("passwordHash" in (user as Record<string, unknown>)).toBe(false);
      expect("tokenHash" in (user as Record<string, unknown>)).toBe(false);

      // Advance 40 days (< 30 days remaining) -> triggers rolling renewal to +60 days
      const fortyDaysLater = new Date(now.getTime() + 40 * 24 * 60 * 60 * 1000);
      const renewedUser = await getSessionUser(req, handle.db, fortyDaysLater);
      expect(renewedUser?.id).toBe(userId);

      const renewedRows = await handle.db
        .select()
        .from(sessions)
        .where(eq(sessions.userId, userId));
      const newExpiry = new Date(renewedRows[0]!.expiresAt).getTime();
      expect(newExpiry).toBe(fortyDaysLater.getTime() + expectedDaysMs);

      // Past expiry returns null
      const expiredMoment = new Date(fortyDaysLater.getTime() + expectedDaysMs + 1000);
      expect(await getSessionUser(req, handle.db, expiredMoment)).toBeNull();
    });

    it("cascades user deletion to sessions, user_settings, and gamification_state", async () => {
      const regRes = await registerPost(
        new Request("http://localhost/api/auth/register", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: "kasia@example.com",
            password: "HasloKasia123",
            displayName: "Kasia",
          }),
        })
      );
      expect(regRes.status).toBe(201);
      const regJson = (await regRes.json()) as { ok: true; data: { user: { id: string } } };
      const userId = regJson.data.user.id;

      await handle.db.delete(users).where(eq(users.id, userId));

      expect(await handle.db.select().from(sessions).where(eq(sessions.userId, userId))).toHaveLength(0);
      expect(await handle.db.select().from(userSettings).where(eq(userSettings.userId, userId))).toHaveLength(0);
      expect(await handle.db.select().from(gamificationState).where(eq(gamificationState.userId, userId))).toHaveLength(0);
    });
  });

  describe("Auth API Route Handlers", () => {
    it("registers a user (201), rejects invalid payloads (400) and duplicate emails (409)", async () => {
      const badRes = await registerPost(
        new Request("http://localhost/api/auth/register", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: "niepoprawny",
            password: "123",
            displayName: "A",
          }),
        })
      );
      expect(badRes.status).toBe(400);
      const badBody = (await badRes.json()) as { ok: false; code: string; message: string };
      expect(badBody.ok).toBe(false);
      expect(badBody.code).toBe("VALIDATION_ERROR");

      const okRes = await registerPost(
        new Request("http://localhost/api/auth/register", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: "Marek@Example.com",
            password: "SilneHaslo123",
            displayName: "Marek",
          }),
        })
      );
      expect(okRes.status).toBe(201);
      const setCookie = okRes.headers.get("set-cookie") ?? "";
      expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
      expect(setCookie.toLowerCase()).toContain("httponly");
      expect(setCookie.toLowerCase()).toContain("samesite=lax");

      const okJson = (await okRes.json()) as {
        ok: true;
        data: { user: { id: string; email: string; displayName: string } };
      };
      expect(okJson.ok).toBe(true);
      expect(okJson.data.user.email).toBe("marek@example.com");
      expect("passwordHash" in (okJson.data.user as Record<string, unknown>)).toBe(false);

      const dupRes = await registerPost(
        new Request("http://localhost/api/auth/register", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: "marek@example.com",
            password: "SilneHaslo123",
            displayName: "Marek 2",
          }),
        })
      );
      expect(dupRes.status).toBe(409);
      const dupJson = (await dupRes.json()) as { ok: false; code: string };
      expect(dupJson.code).toBe("CONFLICT");
    });

    it("logs in, authenticates /api/auth/me, and invalidates session on logout", async () => {
      await registerPost(
        new Request("http://localhost/api/auth/register", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: "ola@example.com",
            password: "TajneHaslo99",
            displayName: "Ola",
          }),
        })
      );

      const wrongLogin = await loginPost(
        new Request("http://localhost/api/auth/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: "ola@example.com", password: "ZleHaslo99" }),
        })
      );
      expect(wrongLogin.status).toBe(401);

      const loginRes = await loginPost(
        new Request("http://localhost/api/auth/login", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: "ola@example.com", password: "TajneHaslo99" }),
        })
      );
      expect(loginRes.status).toBe(200);
      const cookiePair = (loginRes.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
      expect(cookiePair).toContain(`${SESSION_COOKIE_NAME}=`);

      const meUnauth = await meGet(new Request("http://localhost/api/auth/me"));
      expect(meUnauth.status).toBe(401);

      const meAuth = await meGet(
        new Request("http://localhost/api/auth/me", {
          headers: { cookie: cookiePair },
        })
      );
      expect(meAuth.status).toBe(200);
      const meJson = (await meAuth.json()) as { ok: true; data: { user: { email: string } } };
      expect(meJson.data.user.email).toBe("ola@example.com");

      const logoutRes = await logoutPost(
        new Request("http://localhost/api/auth/logout", {
          method: "POST",
          headers: { cookie: cookiePair },
        })
      );
      expect(logoutRes.status).toBe(200);
      expect(logoutRes.headers.get("set-cookie") ?? "").toContain("Max-Age=0");

      const meAfterLogout = await meGet(
        new Request("http://localhost/api/auth/me", {
          headers: { cookie: cookiePair },
        })
      );
      expect(meAfterLogout.status).toBe(401);
    });

    it("supports 1-tap idempotent demo login", async () => {
      const firstDemo = await demoPost();
      expect(firstDemo.status).toBe(200);
      const firstJson = (await firstDemo.json()) as {
        ok: true;
        data: { user: { id: string; email: string; isDemo: boolean } };
      };
      expect(firstJson.data.user.email).toBe("demo@forfit.app");
      expect(firstJson.data.user.isDemo).toBe(true);
      expect(firstDemo.headers.get("set-cookie") ?? "").toContain(`${SESSION_COOKIE_NAME}=`);

      const secondDemo = await demoPost();
      expect(secondDemo.status).toBe(200);
      const secondJson = (await secondDemo.json()) as {
        ok: true;
        data: { user: { id: string } };
      };
      expect(secondJson.data.user.id).toBe(firstJson.data.user.id);
    });
  });
});
