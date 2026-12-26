// @vitest-environment jsdom
import { createElement } from "react";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { createTestDb, type TestDbHandle } from "@/db/test-helpers";
import { userSettings, users } from "@/db/schema";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_MAX_AGE_SEC,
  LOCALE_COOKIE_NAME,
  LocaleSchema,
  SUPPORTED_LOCALES,
  parseLocale,
  parseLocaleOrNull,
  toIntlLocale,
} from "@/lib/i18n/config";
import {
  compareLocalized,
  formatIsoDate,
  formatLocaleDate,
  formatNumber,
  pluralize,
  pluralizeEn,
  pluralizePl,
  toLocalizedLowerCase,
} from "@/lib/i18n/format";
import {
  attachLocaleCookie,
  readLocaleCookieFromHeader,
  readLocaleCookieFromRequest,
  resolveRequestLocale,
  resolveServerLocale,
} from "@/lib/i18n/server";
import {
  LocaleProvider,
  persistLocaleCookieClient,
  useLocale,
} from "@/lib/i18n/client";
import { getCommonMessages } from "@/lib/i18n/messages/common";
import {
  PL_TO_EN_ERRORS,
  localizeErrorMessage,
  localizeFieldErrors,
} from "@/lib/i18n/messages/errors";
import { UpdateSettingsSchema, UserSettingsValuesSchema } from "@/lib/contracts";
import {
  AppHttpError,
  errorResponse,
  handleApiError,
  readJsonBody,
} from "@/lib/api";
import {
  getUserSettings,
  updateUserSettings,
} from "@/features/settings/server/settings-service";

function collectKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

function LocaleConsumer() {
  const { locale, setLocale } = useLocale();
  return createElement(
    "div",
    null,
    createElement("span", { "data-testid": "current-locale" }, locale),
    createElement(
      "button",
      { type: "button", onClick: () => setLocale("en") },
      "Switch EN"
    ),
    createElement(
      "button",
      { type: "button", onClick: () => setLocale("pl") },
      "Switch PL"
    )
  );
}

describe("Core i18n engine (S1)", () => {
  describe("config & strict enum parsing", () => {
    it("exports canonical supported locales, cookie metadata, and default 'pl'", () => {
      expect(SUPPORTED_LOCALES).toEqual(["pl", "en"]);
      expect(DEFAULT_LOCALE).toBe("pl");
      expect(LOCALE_COOKIE_NAME).toBe("forfit_locale");
      expect(LOCALE_COOKIE_MAX_AGE_SEC).toBe(60 * 60 * 24 * 365);
    });

    it("validates strictly against 'pl' | 'en' and falls back to 'pl' on invalid values", () => {
      expect(LocaleSchema.safeParse("pl").success).toBe(true);
      expect(LocaleSchema.safeParse("en").success).toBe(true);

      const invalid = [
        "fr",
        "de",
        "en-US",
        "pl-PL",
        " en ",
        "",
        "en; Path=/",
        "en\r\nSet-Cookie: evil=1",
        null,
        undefined,
        42,
        {},
      ];
      for (const value of invalid) {
        expect(LocaleSchema.safeParse(value).success).toBe(false);
        expect(parseLocale(value)).toBe("pl");
        expect(parseLocaleOrNull(value)).toBeNull();
      }
      expect(parseLocale("en")).toBe("en");
      expect(parseLocaleOrNull("en")).toBe("en");
      expect(parseLocaleOrNull("pl")).toBe("pl");
    });

    it("emits a Polish validation error message on invalid LocaleSchema input", () => {
      const parsed = LocaleSchema.safeParse("fr");
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        const msg = parsed.error.issues[0]?.message ?? "";
        expect(msg.length).toBeGreaterThan(0);
        expect(localizeErrorMessage(msg, "en")).not.toBe(msg);
      }
    });

    it("maps locale codes to 'pl-PL' and 'en-GB' Intl tags", () => {
      expect(toIntlLocale("pl")).toBe("pl-PL");
      expect(toIntlLocale("en")).toBe("en-GB");
    });
  });

  describe("formatters & pluralization", () => {
    it("formats dates, ISO dates, numbers, comparisons, and lowercase per locale", () => {
      const date = new Date("2026-05-04T15:30:00Z");
      const plDate = formatLocaleDate(date, "pl", {
        day: "numeric",
        month: "long",
        timeZone: "UTC",
      });
      const enDate = formatLocaleDate(date, "en", {
        day: "numeric",
        month: "long",
        timeZone: "UTC",
      });
      expect(plDate.toLowerCase()).toContain("maj");
      expect(enDate.toLowerCase()).toContain("may");

      const isoPl = formatIsoDate("2026-05-04", "pl", {
        day: "numeric",
        month: "short",
      });
      const isoEn = formatIsoDate("2026-05-04", "en", {
        day: "numeric",
        month: "short",
      });
      expect(isoPl).toContain("4");
      expect(isoEn).toContain("4");
      expect(isoEn.toLowerCase()).toContain("may");

      expect(formatNumber(1234.5, "pl")).toMatch(/1[\s\u00a0]234,5|1234,5/);
      expect(formatNumber(1234.5, "en")).toBe("1,234.5");

      expect(compareLocalized("Ćwiczenie", "Czarny", "pl")).toBeGreaterThan(0);
      expect(compareLocalized("alpha", "beta", "en")).toBeLessThan(0);
      expect(toLocalizedLowerCase("ĆWICZENIE", "pl")).toBe("ćwiczenie");
      expect(toLocalizedLowerCase("RESCUE", "en")).toBe("rescue");
    });

    it("handles Polish and English pluralization rules accurately", () => {
      expect(pluralizePl(0, "sesja", "sesje", "sesji")).toBe("sesji");
      expect(pluralizePl(1, "sesja", "sesje", "sesji")).toBe("sesja");
      expect(pluralizePl(2, "sesja", "sesje", "sesji")).toBe("sesje");
      expect(pluralizePl(3, "sesja", "sesje", "sesji")).toBe("sesje");
      expect(pluralizePl(4, "sesja", "sesje", "sesji")).toBe("sesje");
      expect(pluralizePl(5, "sesja", "sesje", "sesji")).toBe("sesji");
      expect(pluralizePl(11, "sesja", "sesje", "sesji")).toBe("sesji");
      expect(pluralizePl(12, "sesja", "sesje", "sesji")).toBe("sesji");
      expect(pluralizePl(14, "sesja", "sesje", "sesji")).toBe("sesji");
      expect(pluralizePl(21, "sesja", "sesje", "sesji")).toBe("sesji");
      expect(pluralizePl(22, "sesja", "sesje", "sesji")).toBe("sesje");
      expect(pluralizePl(24, "sesja", "sesje", "sesji")).toBe("sesje");
      expect(pluralizePl(25, "sesja", "sesje", "sesji")).toBe("sesji");
      expect(pluralizePl(102, "sesja", "sesje", "sesji")).toBe("sesje");
      expect(pluralizePl(112, "sesja", "sesje", "sesji")).toBe("sesji");

      expect(pluralizeEn(0, "session", "sessions")).toBe("sessions");
      expect(pluralizeEn(1, "session", "sessions")).toBe("session");
      expect(pluralizeEn(2, "session", "sessions")).toBe("sessions");
      expect(pluralizeEn(12, "session", "sessions")).toBe("sessions");

      expect(
        pluralize("pl", 3, {
          pl: ["dzień", "dni", "dni"],
          en: ["day", "days"],
        })
      ).toBe("dni");
      expect(
        pluralize("en", 1, {
          pl: ["dzień", "dni", "dni"],
          en: ["day", "days"],
        })
      ).toBe("day");
    });
  });

  describe("common messages parity", () => {
    it("has identical keys and non-empty strings across pl and en", () => {
      const pl = getCommonMessages("pl");
      const en = getCommonMessages("en");
      const plKeys = collectKeys(pl as unknown as Record<string, unknown>);
      const enKeys = collectKeys(en as unknown as Record<string, unknown>);
      expect(enKeys).toEqual(plKeys);

      for (const [k, v] of Object.entries(PL_TO_EN_ERRORS)) {
        expect(k.trim().length).toBeGreaterThan(0);
        expect(v.trim().length).toBeGreaterThan(0);
      }
    });
  });

  describe("errors localization & API helpers", () => {
    it("translates exact Polish messages in 'en' while preserving 'pl' and fieldErrors keys", () => {
      const msg = "Wymagane jest zalogowanie się.";
      expect(localizeErrorMessage(msg, "pl")).toBe(msg);
      expect(localizeErrorMessage(msg, "en")).toBe("Authentication is required.");
      expect(localizeErrorMessage("Unmapped custom string", "en")).toBe(
        "Unmapped custom string"
      );

      const fieldErrors = {
        locale: ["Wybierz obsługiwany język (pl lub en)."],
        targetSessionsPerWeek: ["Wybierz co najmniej 1 dzień treningowy w tygodniu."],
      };
      expect(localizeFieldErrors(fieldErrors, "pl")).toEqual(fieldErrors);
      const enFieldErrors = localizeFieldErrors(fieldErrors, "en");
      expect(Object.keys(enFieldErrors ?? {})).toEqual([
        "locale",
        "targetSessionsPerWeek",
      ]);
      expect(enFieldErrors?.locale?.[0]).toBe(
        "Please choose a supported language (pl or en)."
      );
      expect(enFieldErrors?.targetSessionsPerWeek?.[0]).toBe(
        "Choose at least 1 training day per week."
      );
      expect(localizeFieldErrors(undefined, "en")).toBeUndefined();
    });

    it("supports backward-compatible Polish default and English locale in api.ts", async () => {
      const plRes = errorResponse("UNAUTHORIZED", "Wymagane jest zalogowanie się.", 401);
      const plBody = (await plRes.json()) as { ok: false; message: string; code: string };
      expect(plBody.code).toBe("UNAUTHORIZED");
      expect(plBody.message).toBe("Wymagane jest zalogowanie się.");

      const enRes = errorResponse(
        "VALIDATION_ERROR",
        "Sprawdź poprawność wprowadzonych danych.",
        400,
        { email: ["Podaj poprawny adres e-mail."] },
        "en"
      );
      const enBody = (await enRes.json()) as {
        ok: false;
        code: string;
        message: string;
        fieldErrors?: Record<string, string[]>;
      };
      expect(enBody.code).toBe("VALIDATION_ERROR");
      expect(enBody.message).toBe("Please check the entered data.");
      expect(enBody.fieldErrors?.email?.[0]).toBe("Enter a valid email address.");

      const badJsonReq = new Request("http://localhost/api/settings", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{bad json",
      });
      const parsedBadJson = await readJsonBody(badJsonReq, UpdateSettingsSchema, "en");
      expect(parsedBadJson.ok).toBe(false);
      if (!parsedBadJson.ok) {
        const json = (await parsedBadJson.response.json()) as { message: string };
        expect(json.message).toBe("Invalid JSON payload format.");
      }

      const invalidLocaleReq = new Request("http://localhost/api/settings", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ locale: "fr" }),
      });
      const parsedInvalidLocale = await readJsonBody(
        invalidLocaleReq,
        UpdateSettingsSchema,
        "en"
      );
      expect(parsedInvalidLocale.ok).toBe(false);
      if (!parsedInvalidLocale.ok) {
        const json = (await parsedInvalidLocale.response.json()) as {
          code: string;
          message: string;
          fieldErrors?: Record<string, string[]>;
        };
        expect(json.code).toBe("VALIDATION_ERROR");
        expect(json.message).toBe("Please check the entered data.");
        expect(json.fieldErrors?.locale?.[0]).toBe(
          "Please choose a supported language (pl or en)."
        );
      }

      const handledAppErr = handleApiError(
        new AppHttpError("NOT_FOUND", "Nie znaleziono żądanego zasobu.", 404),
        { route: "/api/test", locale: "en" }
      );
      const handledBody = (await handledAppErr.json()) as { message: string };
      expect(handledBody.message).toBe("The requested resource was not found.");

      const handledUnknownErr = handleApiError(new Error("boom"), {
        route: "/api/test",
        locale: "en",
      });
      const unknownBody = (await handledUnknownErr.json()) as { message: string };
      expect(unknownBody.message).toBe(
        "An unexpected server error occurred. Please try again in a moment."
      );
    });

    it("includes locale in UserSettingsValuesSchema and UpdateSettingsSchema", () => {
      expect(
        UserSettingsValuesSchema.safeParse({
          theme: "light",
          locale: "en",
          targetSessionsPerWeek: 3,
          nutritionEnabled: true,
          waterGoalMl: 2000,
          proteinGoalG: 120,
          quietHoursStart: "22:00",
          quietHoursEnd: "07:30",
          timezone: "Europe/Warsaw",
          remindersEnabled: false,
        }).success
      ).toBe(true);

      expect(UpdateSettingsSchema.safeParse({ locale: "en" }).success).toBe(true);
      expect(UpdateSettingsSchema.safeParse({ locale: "de" }).success).toBe(false);
    });
  });

  describe("server cookie helpers", () => {
    it("reads and validates locale cookies safely from headers and requests", () => {
      expect(readLocaleCookieFromHeader(null)).toBeNull();
      expect(readLocaleCookieFromHeader("forfit_session=abc; other=1")).toBeNull();
      expect(readLocaleCookieFromHeader("forfit_locale=fr")).toBeNull();
      expect(readLocaleCookieFromHeader("forfit_locale=%E0%A4%A")).toBeNull();
      expect(readLocaleCookieFromHeader("forfit_locale=en")).toBe("en");
      expect(
        readLocaleCookieFromHeader("foo=bar; forfit_locale=pl; baz=qux")
      ).toBe("pl");

      const req = new Request("http://localhost/login", {
        headers: { cookie: "forfit_locale=en" },
      });
      expect(readLocaleCookieFromRequest(req)).toBe("en");
    });

    it("attaches forfit_locale cookie with SameSite=Lax, Path=/, and 1-year Max-Age", () => {
      const res = NextResponse.json({ ok: true });
      attachLocaleCookie(res, "en");
      const setCookie = res.headers.get("set-cookie") ?? "";
      expect(setCookie).toContain(`${LOCALE_COOKIE_NAME}=en`);
      expect(setCookie).toContain("Path=/");
      expect(setCookie).toMatch(/SameSite=lax/i);
      expect(setCookie).toContain(`Max-Age=${LOCALE_COOKIE_MAX_AGE_SEC}`);
    });

    it("resolves server locale preferring explicit userLocale over fallback 'pl'", async () => {
      expect(await resolveServerLocale("en")).toBe("en");
      expect(await resolveServerLocale("pl")).toBe("pl");
      expect(await resolveServerLocale(null)).toBe("pl");
      expect(await resolveServerLocale(undefined)).toBe("pl");
    });
  });

  describe("client LocaleProvider & useLocale", () => {
    afterAll(() => {
      cleanup();
    });

    beforeEach(() => {
      cleanup();
      document.documentElement.lang = "pl";
      document.cookie = `${LOCALE_COOKIE_NAME}=; Path=/; Max-Age=0`;
    });

    it("returns default 'pl' safely when rendered outside LocaleProvider", () => {
      render(createElement(LocaleConsumer));
      expect(screen.getByTestId("current-locale")).toHaveTextContent("pl");
    });

    it("provides initialLocale, updates state and document.documentElement.lang on setLocale", async () => {
      const user = userEvent.setup();
      render(
        createElement(
          LocaleProvider,
          { initialLocale: "pl" },
          createElement(LocaleConsumer)
        )
      );
      expect(screen.getByTestId("current-locale")).toHaveTextContent("pl");
      expect(document.documentElement.lang).toBe("pl");

      await user.click(screen.getByRole("button", { name: "Switch EN" }));
      expect(screen.getByTestId("current-locale")).toHaveTextContent("en");
      expect(document.documentElement.lang).toBe("en");

      await user.click(screen.getByRole("button", { name: "Switch PL" }));
      expect(screen.getByTestId("current-locale")).toHaveTextContent("pl");
      expect(document.documentElement.lang).toBe("pl");
    });

    it("persists client preference cookie safely with strict enum check", () => {
      persistLocaleCookieClient("en");
      expect(document.cookie).toContain(`${LOCALE_COOKIE_NAME}=en`);
    });
  });

  describe("DB migration & settings-service locale persistence", () => {
    let handle: TestDbHandle;

    beforeAll(async () => {
      handle = await createTestDb();
    });

    afterAll(async () => {
      await handle.cleanup();
    });

    beforeEach(async () => {
      await handle.db.delete(userSettings);
      await handle.db.delete(users);
    });

    it("defaults user_settings.locale to 'pl', persists updates, and resolves DB > cookie > 'pl'", async () => {
      const nowIso = new Date().toISOString();
      await handle.db.insert(users).values([
        {
          id: "u1",
          email: "u1@forfit.pl",
          passwordHash: "hash1",
          displayName: "Ola",
          isDemo: false,
          createdAt: nowIso,
        },
        {
          id: "u2",
          email: "u2@forfit.pl",
          passwordHash: "hash2",
          displayName: "Jan",
          isDemo: false,
          createdAt: nowIso,
        },
      ]);

      const defaultSettings = await getUserSettings(handle.db, "u1");
      expect(defaultSettings.locale).toBe("pl");

      const updated = await updateUserSettings(handle.db, "u1", { locale: "en" });
      expect(updated.locale).toBe("en");

      const [rowU1] = await handle.db
        .select({ locale: userSettings.locale })
        .from(userSettings)
        .where(eq(userSettings.userId, "u1"));
      expect(rowU1?.locale).toBe("en");

      // u2 remains isolated at default 'pl'
      const u2Settings = await getUserSettings(handle.db, "u2");
      expect(u2Settings.locale).toBe("pl");

      // resolveRequestLocale precedence: DB ('en') beats cookie ('pl')
      const reqWithPlCookie = new Request("http://localhost/api/settings", {
        headers: { cookie: "forfit_locale=pl" },
      });
      expect(await resolveRequestLocale(reqWithPlCookie, handle.db, "u1")).toBe("en");
      expect(await resolveRequestLocale(reqWithPlCookie, handle.db, "u2")).toBe("pl");

      // Unauthenticated falls back to valid cookie, else 'pl'
      const reqWithEnCookie = new Request("http://localhost/login", {
        headers: { cookie: "forfit_locale=en" },
      });
      expect(await resolveRequestLocale(reqWithEnCookie, handle.db, null)).toBe("en");
      expect(
        await resolveRequestLocale(new Request("http://localhost/login"), handle.db, null)
      ).toBe("pl");
    });
  });
});
