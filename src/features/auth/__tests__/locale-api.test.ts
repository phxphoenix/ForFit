import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { setTestDbOverride } from "@/db";
import { gamificationState, sessions, userSettings, users } from "@/db/schema";
import { POST as localePost } from "@/app/api/locale/route";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { POST as loginPost } from "@/app/api/auth/login/route";
import { POST as demoPost } from "@/app/api/auth/demo/route";
import { POST as logoutPost } from "@/app/api/auth/logout/route";
import { GET as meGet } from "@/app/api/auth/me/route";
import { PATCH as settingsPatch } from "@/app/api/settings/route";
import { SESSION_COOKIE_NAME } from "@/features/auth/server/session";
import { LOCALE_COOKIE_NAME } from "@/lib/i18n/config";

function getSetCookies(res: Response): string[] {
  if (typeof res.headers.getSetCookie === "function") {
    return res.headers.getSetCookie();
  }
  const combined = res.headers.get("set-cookie");
  return combined ? [combined] : [];
}

function findSetCookie(res: Response, name: string): string | undefined {
  return getSetCookies(res).find((entry) => entry.startsWith(`${name}=`));
}

function extractSessionCookiePair(res: Response): string {
  const entry = findSetCookie(res, SESSION_COOKIE_NAME) ?? "";
  return entry.split(";")[0] ?? "";
}

describe("Locale Cookie Endpoint & Auth Locale Sync API (S2)", () => {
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

  describe("POST /api/locale", () => {
    it("accepts pl and en, ignores unknown fields, and sets SameSite=Lax forfit_locale cookie", async () => {
      for (const locale of ["en", "pl"] as const) {
        const res = await localePost(
          new Request("http://localhost/api/locale", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ locale, ignoredField: "should-be-stripped" }),
          })
        );

        expect(res.status).toBe(200);
        const body = (await res.json()) as {
          ok: true;
          data: Record<string, unknown>;
        };
        expect(body).toEqual({ ok: true, data: { locale } });

        const localeCookie = findSetCookie(res, LOCALE_COOKIE_NAME);
        expect(localeCookie).toBeDefined();
        expect(localeCookie).toContain(`${LOCALE_COOKIE_NAME}=${locale}`);
        expect(localeCookie?.toLowerCase()).toContain("path=/");
        expect(localeCookie?.toLowerCase()).toContain("samesite=lax");
        expect(localeCookie?.toLowerCase()).toContain("max-age=31536000");
        expect(localeCookie?.toLowerCase()).not.toContain("httponly");
      }
    });

    it("rejects invalid locales with 400 VALIDATION_ERROR and localized error messages", async () => {
      const invalidPl = await localePost(
        new Request("http://localhost/api/locale", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ locale: "fr" }),
        })
      );
      expect(invalidPl.status).toBe(400);
      expect(findSetCookie(invalidPl, LOCALE_COOKIE_NAME)).toBeUndefined();
      const bodyPl = (await invalidPl.json()) as {
        ok: false;
        code: string;
        message: string;
        fieldErrors?: Record<string, string[]>;
      };
      expect(bodyPl.code).toBe("VALIDATION_ERROR");
      expect(bodyPl.message).toBe("Sprawdź poprawność wprowadzonych danych.");
      expect(bodyPl.fieldErrors?.locale).toEqual([
        "Wybierz obsługiwany język (pl lub en).",
      ]);

      const invalidEn = await localePost(
        new Request("http://localhost/api/locale", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${LOCALE_COOKIE_NAME}=en`,
          },
          body: JSON.stringify({ locale: "de\r\nSet-Cookie: evil=1" }),
        })
      );
      expect(invalidEn.status).toBe(400);
      expect(findSetCookie(invalidEn, LOCALE_COOKIE_NAME)).toBeUndefined();
      const bodyEn = (await invalidEn.json()) as {
        ok: false;
        code: string;
        message: string;
        fieldErrors?: Record<string, string[]>;
      };
      expect(bodyEn.code).toBe("VALIDATION_ERROR");
      expect(bodyEn.message).toBe("Please check the entered data.");
      expect(bodyEn.fieldErrors?.locale).toEqual([
        "Please choose a supported language (pl or en).",
      ]);
    });

    it("rejects malformed JSON with 400 VALIDATION_ERROR", async () => {
      const res = await localePost(
        new Request("http://localhost/api/locale", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${LOCALE_COOKIE_NAME}=en`,
          },
          body: "{not-json",
        })
      );
      expect(res.status).toBe(400);
      const body = (await res.json()) as {
        ok: false;
        code: string;
        message: string;
      };
      expect(body.code).toBe("VALIDATION_ERROR");
      expect(body.message).toBe("Invalid JSON payload format.");
    });
  });

  describe("Auth register/login/demo/logout/me cookie & locale sync", () => {
    it("initializes registered user locale from validated cookie or defaults to pl and localizes auth errors", async () => {
      // Register with valid en cookie -> persists locale = "en" and mirrors cookie
      const regEn = await registerPost(
        new Request("http://localhost/api/auth/register", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${LOCALE_COOKIE_NAME}=en`,
          },
          body: JSON.stringify({
            email: "anna.en@forfit.pl",
            password: "StrongPassword123",
            displayName: "Anna",
          }),
        })
      );
      expect(regEn.status).toBe(201);
      const regEnBody = (await regEn.json()) as {
        ok: true;
        data: { user: { id: string } };
      };
      const enRow = await handle.db
        .select({ locale: userSettings.locale })
        .from(userSettings)
        .where(eq(userSettings.userId, regEnBody.data.user.id))
        .limit(1);
      expect(enRow[0]?.locale).toBe("en");
      expect(findSetCookie(regEn, SESSION_COOKIE_NAME)).toBeDefined();
      expect(findSetCookie(regEn, LOCALE_COOKIE_NAME)).toContain(
        `${LOCALE_COOKIE_NAME}=en`
      );

      // Duplicate registration with en cookie returns localized English 409
      const dupEn = await registerPost(
        new Request("http://localhost/api/auth/register", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${LOCALE_COOKIE_NAME}=en`,
          },
          body: JSON.stringify({
            email: "anna.en@forfit.pl",
            password: "StrongPassword123",
            displayName: "Anna",
          }),
        })
      );
      expect(dupEn.status).toBe(409);
      const dupEnBody = (await dupEn.json()) as {
        ok: false;
        code: string;
        message: string;
      };
      expect(dupEnBody.code).toBe("CONFLICT");
      expect(dupEnBody.message).toBe(
        "An account with this email address already exists."
      );

      // Register with invalid cookie -> safely falls back to "pl"
      const regInvalidCookie = await registerPost(
        new Request("http://localhost/api/auth/register", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${LOCALE_COOKIE_NAME}=fr`,
          },
          body: JSON.stringify({
            email: "piotr.pl@forfit.pl",
            password: "StrongPassword123",
            displayName: "Piotr",
          }),
        })
      );
      expect(regInvalidCookie.status).toBe(201);
      const regPlBody = (await regInvalidCookie.json()) as {
        ok: true;
        data: { user: { id: string } };
      };
      const plRow = await handle.db
        .select({ locale: userSettings.locale })
        .from(userSettings)
        .where(eq(userSettings.userId, regPlBody.data.user.id))
        .limit(1);
      expect(plRow[0]?.locale).toBe("pl");
      expect(findSetCookie(regInvalidCookie, LOCALE_COOKIE_NAME)).toContain(
        `${LOCALE_COOKIE_NAME}=pl`
      );
    });

    it("preserves forfit_locale across logout and syncs cookie from DB on login", async () => {
      const regRes = await registerPost(
        new Request("http://localhost/api/auth/register", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: "kasia@forfit.pl",
            password: "StrongPassword123",
            displayName: "Kasia",
          }),
        })
      );
      const sessionCookie = extractSessionCookiePair(regRes);

      // Switch user locale to en via PATCH /api/settings
      const patchRes = await settingsPatch(
        new Request("http://localhost/api/settings", {
          method: "PATCH",
          headers: {
            "content-type": "application/json",
            cookie: sessionCookie,
          },
          body: JSON.stringify({ locale: "en" }),
        })
      );
      expect(patchRes.status).toBe(200);
      expect(findSetCookie(patchRes, LOCALE_COOKIE_NAME)).toContain(
        `${LOCALE_COOKIE_NAME}=en`
      );

      // Logout clears forfit_session ONLY and preserves forfit_locale (AC-5)
      const logoutRes = await logoutPost(
        new Request("http://localhost/api/auth/logout", {
          method: "POST",
          headers: {
            cookie: `${sessionCookie}; ${LOCALE_COOKIE_NAME}=en`,
          },
        })
      );
      expect(logoutRes.status).toBe(200);
      expect(findSetCookie(logoutRes, SESSION_COOKIE_NAME)).toContain("Max-Age=0");
      expect(findSetCookie(logoutRes, LOCALE_COOKIE_NAME)).toBeUndefined();

      // Wrong password login while guest cookie is en returns English 401
      const wrongLoginEn = await loginPost(
        new Request("http://localhost/api/auth/login", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${LOCALE_COOKIE_NAME}=en`,
          },
          body: JSON.stringify({
            email: "kasia@forfit.pl",
            password: "WrongPassword999",
          }),
        })
      );
      expect(wrongLoginEn.status).toBe(401);
      const wrongBody = (await wrongLoginEn.json()) as {
        ok: false;
        message: string;
      };
      expect(wrongBody.message).toBe("Invalid email address or password.");

      // Guest toggles back to pl, then logs in -> cookie syncs to DB user_settings.locale ("en")
      const loginRes = await loginPost(
        new Request("http://localhost/api/auth/login", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            cookie: `${LOCALE_COOKIE_NAME}=pl`,
          },
          body: JSON.stringify({
            email: "kasia@forfit.pl",
            password: "StrongPassword123",
          }),
        })
      );
      expect(loginRes.status).toBe(200);
      expect(findSetCookie(loginRes, SESSION_COOKIE_NAME)).toBeDefined();
      expect(findSetCookie(loginRes, LOCALE_COOKIE_NAME)).toContain(
        `${LOCALE_COOKIE_NAME}=en`
      );
    });

    it("syncs forfit_locale from persisted demo user_settings.locale on POST /api/auth/demo", async () => {
      const firstDemo = await demoPost(
        new Request("http://localhost/api/auth/demo", { method: "POST" })
      );
      expect(firstDemo.status).toBe(200);
      expect(findSetCookie(firstDemo, LOCALE_COOKIE_NAME)).toContain(
        `${LOCALE_COOKIE_NAME}=pl`
      );
      const demoSession = extractSessionCookiePair(firstDemo);

      // Update demo user locale to en
      const patchDemo = await settingsPatch(
        new Request("http://localhost/api/settings", {
          method: "PATCH",
          headers: {
            "content-type": "application/json",
            cookie: demoSession,
          },
          body: JSON.stringify({ locale: "en" }),
        })
      );
      expect(patchDemo.status).toBe(200);

      // Subsequent demo login (even with pl cookie) syncs cookie to persisted DB locale ("en")
      const secondDemo = await demoPost(
        new Request("http://localhost/api/auth/demo", {
          method: "POST",
          headers: { cookie: `${LOCALE_COOKIE_NAME}=pl` },
        })
      );
      expect(secondDemo.status).toBe(200);
      expect(findSetCookie(secondDemo, LOCALE_COOKIE_NAME)).toContain(
        `${LOCALE_COOKIE_NAME}=en`
      );
    });

    it("localizes 401 error on GET /api/auth/me based on forfit_locale cookie", async () => {
      const unauthPl = await meGet(new Request("http://localhost/api/auth/me"));
      expect(unauthPl.status).toBe(401);
      const bodyPl = (await unauthPl.json()) as {
        ok: false;
        code: string;
        message: string;
      };
      expect(bodyPl.code).toBe("UNAUTHORIZED");
      expect(bodyPl.message).toBe("Wymagane jest zalogowanie się.");

      const unauthEn = await meGet(
        new Request("http://localhost/api/auth/me", {
          headers: { cookie: `${LOCALE_COOKIE_NAME}=en` },
        })
      );
      expect(unauthEn.status).toBe(401);
      const bodyEn = (await unauthEn.json()) as {
        ok: false;
        code: string;
        message: string;
      };
      expect(bodyEn.code).toBe("UNAUTHORIZED");
      expect(bodyEn.message).toBe("Authentication is required.");
    });
  });
});
