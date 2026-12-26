import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { setTestDbOverride } from "@/db";
import { gamificationState, sessions, userSettings, users } from "@/db/schema";
import { POST as registerPost } from "@/app/api/auth/register/route";
import { GET as healthGet } from "@/app/api/health/route";
import { GET as settingsGet, PATCH as settingsPatch } from "@/app/api/settings/route";
import { SESSION_COOKIE_NAME } from "@/features/auth/server/session";
import { LOCALE_COOKIE_NAME } from "@/lib/i18n/config";

function extractCookiePair(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
}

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

describe("Health & User Settings API (S2)", () => {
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

  it("GET /api/health verifies SELECT 1 and returns 200 connected", async () => {
    const res = await healthGet();
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      data: { status: string; db: string };
    };
    expect(body).toEqual({
      ok: true,
      data: { status: "ok", db: "connected" },
    });
  });

  it("returns 401 for unauthenticated GET and PATCH /api/settings", async () => {
    const getRes = await settingsGet(new Request("http://localhost/api/settings"));
    expect(getRes.status).toBe(401);

    const patchRes = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ theme: "dark" }),
      })
    );
    expect(patchRes.status).toBe(401);
  });

  it("reads, validates (rejecting 0 and 7), and persists user-isolated settings", async () => {
    const regA = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "ola@forfit.pl",
          password: "HasloTestowe123",
          displayName: "Ola",
        }),
      })
    );
    const cookieA = extractCookiePair(regA);
    expect(cookieA).toContain(`${SESSION_COOKIE_NAME}=`);

    const regB = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "jan@forfit.pl",
          password: "HasloTestowe123",
          displayName: "Jan",
        }),
      })
    );
    const cookieB = extractCookiePair(regB);

    const initialA = await settingsGet(
      new Request("http://localhost/api/settings", {
        headers: { cookie: cookieA },
      })
    );
    expect(initialA.status).toBe(200);
    const initialBody = (await initialA.json()) as {
      ok: true;
      data: { settings: { theme: string; targetSessionsPerWeek: number; timezone: string } };
    };
    expect(initialBody.data.settings.theme).toBe("light");
    expect(initialBody.data.settings.targetSessionsPerWeek).toBe(3);
    expect(initialBody.data.settings.timezone).toBe("Europe/Warsaw");

    // Reject targetSessionsPerWeek 0 and 7 with 400
    for (const invalidTarget of [0, 7]) {
      const badRes = await settingsPatch(
        new Request("http://localhost/api/settings", {
          method: "PATCH",
          headers: { "content-type": "application/json", cookie: cookieA },
          body: JSON.stringify({ targetSessionsPerWeek: invalidTarget }),
        })
      );
      expect(badRes.status).toBe(400);
    }

    // Valid update for User A
    const patchRes = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({
          theme: "dark",
          targetSessionsPerWeek: 5,
          nutritionEnabled: false,
          waterGoalMl: 2500,
          proteinGoalG: 140,
          quietHoursStart: "21:30",
          quietHoursEnd: "06:45",
          timezone: "Europe/Berlin",
          remindersEnabled: true,
        }),
      })
    );
    expect(patchRes.status).toBe(200);
    const updatedBody = (await patchRes.json()) as {
      ok: true;
      data: {
        settings: {
          theme: string;
          targetSessionsPerWeek: number;
          nutritionEnabled: boolean;
          waterGoalMl: number;
          proteinGoalG: number;
          quietHoursStart: string;
          quietHoursEnd: string;
          timezone: string;
          remindersEnabled: boolean;
        };
      };
    };
    expect(updatedBody.data.settings).toMatchObject({
      theme: "dark",
      targetSessionsPerWeek: 5,
      nutritionEnabled: false,
      waterGoalMl: 2500,
      proteinGoalG: 140,
      quietHoursStart: "21:30",
      quietHoursEnd: "06:45",
      timezone: "Europe/Berlin",
      remindersEnabled: true,
    });

    // Verify User B remains untouched (isolated)
    const getB = await settingsGet(
      new Request("http://localhost/api/settings", {
        headers: { cookie: cookieB },
      })
    );
    const bodyB = (await getB.json()) as {
      ok: true;
      data: { settings: { theme: string; targetSessionsPerWeek: number; nutritionEnabled: boolean } };
    };
    expect(bodyB.data.settings.theme).toBe("light");
    expect(bodyB.data.settings.targetSessionsPerWeek).toBe(3);
    expect(bodyB.data.settings.nutritionEnabled).toBe(true);
  });

  it("persists locale per user, mirrors forfit_locale cookie, isolates users, and rejects invalid locales with localized errors", async () => {
    // Unauthenticated PATCH with en cookie returns localized 401 (AC-9, AC-11)
    const unauthEn = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
          cookie: `${LOCALE_COOKIE_NAME}=en`,
        },
        body: JSON.stringify({ locale: "en" }),
      })
    );
    expect(unauthEn.status).toBe(401);
    const unauthEnBody = (await unauthEn.json()) as {
      ok: false;
      code: string;
      message: string;
    };
    expect(unauthEnBody.code).toBe("UNAUTHORIZED");
    expect(unauthEnBody.message).toBe("Authentication is required.");

    const regA = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "locale-a@forfit.pl",
          password: "HasloTestowe123",
          displayName: "User A",
        }),
      })
    );
    const cookieA = extractCookiePair(regA);

    const regB = await registerPost(
      new Request("http://localhost/api/auth/register", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: "locale-b@forfit.pl",
          password: "HasloTestowe123",
          displayName: "User B",
        }),
      })
    );
    const cookieB = extractCookiePair(regB);

    // Invalid locale in default Polish mode returns 400 with Polish fieldErrors.locale (AC-8)
    const badPlRes = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ locale: "fr" }),
      })
    );
    expect(badPlRes.status).toBe(400);
    const badPlBody = (await badPlRes.json()) as {
      ok: false;
      code: string;
      message: string;
      fieldErrors?: Record<string, string[]>;
    };
    expect(badPlBody.code).toBe("VALIDATION_ERROR");
    expect(badPlBody.message).toBe("Sprawdź poprawność wprowadzonych danych.");
    expect(badPlBody.fieldErrors?.locale).toEqual([
      "Wybierz obsługiwany język (pl lub en).",
    ]);

    // Persist locale = "en" for User A and mirror forfit_locale=en cookie (AC-1)
    const patchEn = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ locale: "en" }),
      })
    );
    expect(patchEn.status).toBe(200);
    const patchEnBody = (await patchEn.json()) as {
      ok: true;
      data: { settings: { locale: string } };
    };
    expect(patchEnBody.data.settings.locale).toBe("en");
    const mirroredEn = findSetCookie(patchEn, LOCALE_COOKIE_NAME);
    expect(mirroredEn).toContain(`${LOCALE_COOKIE_NAME}=en`);
    expect(mirroredEn?.toLowerCase()).toContain("samesite=lax");
    expect(mirroredEn?.toLowerCase()).toContain("path=/");

    // Verify User B remains on "pl" (cross-user isolation, AC-9)
    const getB = await settingsGet(
      new Request("http://localhost/api/settings", {
        headers: { cookie: cookieB },
      })
    );
    expect(getB.status).toBe(200);
    const bodyB = (await getB.json()) as {
      ok: true;
      data: { settings: { locale: string } };
    };
    expect(bodyB.data.settings.locale).toBe("pl");

    // Invalid locale for User A (persisted locale = "en") returns English validation error (AC-8, AC-11)
    const badEnRes = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ locale: "de" }),
      })
    );
    expect(badEnRes.status).toBe(400);
    const badEnBody = (await badEnRes.json()) as {
      ok: false;
      code: string;
      message: string;
      fieldErrors?: Record<string, string[]>;
    };
    expect(badEnBody.code).toBe("VALIDATION_ERROR");
    expect(badEnBody.message).toBe("Please check the entered data.");
    expect(badEnBody.fieldErrors?.locale).toEqual([
      "Please choose a supported language (pl or en).",
    ]);

    // Verify User A's persisted locale remained "en" after invalid PATCH
    const getAAfterBad = await settingsGet(
      new Request("http://localhost/api/settings", {
        headers: { cookie: cookieA },
      })
    );
    const bodyAAfterBad = (await getAAfterBad.json()) as {
      ok: true;
      data: { settings: { locale: string } };
    };
    expect(bodyAAfterBad.data.settings.locale).toBe("en");

    // Switching back to "pl" persists and mirrors forfit_locale=pl
    const patchPl = await settingsPatch(
      new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json", cookie: cookieA },
        body: JSON.stringify({ locale: "pl" }),
      })
    );
    expect(patchPl.status).toBe(200);
    expect(findSetCookie(patchPl, LOCALE_COOKIE_NAME)).toContain(
      `${LOCALE_COOKIE_NAME}=pl`
    );
  });
});
