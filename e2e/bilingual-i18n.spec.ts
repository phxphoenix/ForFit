import { expect, type Page, test } from "@playwright/test";
import { assertMobileErgonomics, registerFreshUser } from "./helpers";

const APP_ROUTES = [
  "/",
  "/trening",
  "/ratunkowe",
  "/cwiczenia",
  "/plan",
  "/rytm",
  "/postepy",
  "/zywienie",
  "/ustawienia",
] as const;

const MOBILE_VIEWPORTS = [
  { name: "375x667", width: 375, height: 667 },
  { name: "390x844", width: 390, height: 844 },
] as const;

type RuntimeMonitors = {
  consoleErrors: string[];
  pageErrors: string[];
  externalFontRequests: string[];
  hydrationWarnings: string[];
};

function attachRuntimeMonitors(page: Page): RuntimeMonitors {
  const monitors: RuntimeMonitors = {
    consoleErrors: [],
    pageErrors: [],
    externalFontRequests: [],
    hydrationWarnings: [],
  };

  page.on("console", (msg) => {
    const text = msg.text();
    if (msg.type() === "error") {
      monitors.consoleErrors.push(text);
    }
    if (/hydrat|did not match|text content does not match/i.test(text)) {
      monitors.hydrationWarnings.push(text);
    }
  });

  page.on("pageerror", (err) => {
    monitors.pageErrors.push(err.message);
  });

  page.on("request", (req) => {
    const url = req.url();
    if (
      url.includes("fonts.googleapis.com") ||
      url.includes("fonts.gstatic.com")
    ) {
      monitors.externalFontRequests.push(url);
    }
  });

  return monitors;
}

function assertCleanMonitors(monitors: RuntimeMonitors): void {
  expect(monitors.externalFontRequests).toEqual([]);
  expect(monitors.hydrationWarnings).toEqual([]);
  expect(monitors.consoleErrors).toEqual([]);
  expect(monitors.pageErrors).toEqual([]);
}

async function assertQuickNavMobileLayout(
  page: Page,
  locale: "pl" | "en",
  viewportName: string
): Promise<void> {
  const quickNavAria = locale === "en" ? "Quick links" : "Szybkie skróty";
  const settingsName = locale === "en" ? "Settings" : "Ustawienia";

  const quickNav = page.getByRole("navigation", { name: quickNavAria });
  await expect(quickNav).toHaveCount(1);

  const navOverflow = await quickNav.evaluate((el) => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
  }));
  expect(
    navOverflow.scrollWidth,
    `Quick nav horizontal overflow on ${viewportName} (${locale}): scrollWidth=${navOverflow.scrollWidth}, clientWidth=${navOverflow.clientWidth}`
  ).toBeLessThanOrEqual(navOverflow.clientWidth);

  const settingsLink = quickNav.getByRole("link", { name: settingsName });
  await expect(settingsLink).toBeVisible();

  const metrics = await settingsLink.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const labelSpan = el.querySelector("span");
    const spanRect = labelSpan ? labelSpan.getBoundingClientRect() : null;
    const spanStyle = labelSpan ? getComputedStyle(labelSpan) : null;
    return {
      width: rect.width,
      height: rect.height,
      spanWidth: spanRect?.width ?? 0,
      spanHeight: spanRect?.height ?? 0,
      spanClip: spanStyle?.clip ?? "",
      spanPosition: spanStyle?.position ?? "",
    };
  });

  expect(
    metrics.width,
    `Settings icon width on ${viewportName} (${locale})`
  ).toBeGreaterThanOrEqual(43.5);
  expect(
    metrics.height,
    `Settings icon height on ${viewportName} (${locale})`
  ).toBeGreaterThanOrEqual(43.5);

  const isVisuallyHiddenLabel =
    metrics.spanPosition === "absolute" &&
    metrics.spanWidth <= 2 &&
    metrics.spanHeight <= 2;
  expect(
    isVisuallyHiddenLabel,
    `Expected Settings text label to be sr-only on mobile ${viewportName} (${locale})`
  ).toBe(true);
}

test.describe("Bilingual i18n (pl/en) & Compact Mobile Quick-Nav", () => {
  test("AC-1, AC-2, AC-3, AC-4, AC-10: switches Polski -> English -> Polski in /ustawienia, persists across reload, translates catalog & key routes, zero hydration warnings", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const monitors = attachRuntimeMonitors(page);

    await registerFreshUser(page, "bilingual");
    await page.setViewportSize({ width: 390, height: 844 });

    // Default SSR locale is Polish
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(
      page.getByRole("navigation", { name: "Nawigacja główna" })
    ).toHaveCount(1);

    // Navigate to /ustawienia and switch Polish -> English
    await page.goto("/ustawienia");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Ustawienia"
    );

    const patchPromiseEn = page.waitForResponse(
      (res) =>
        res.url().includes("/api/settings") &&
        res.request().method() === "PATCH"
    );
    await page.getByRole("button", { name: /English/i }).click();
    const patchResEn = await patchPromiseEn;
    expect(patchResEn.status()).toBe(200);

    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Settings"
    );
    await expect(page.getByRole("status")).toContainText("English");

    // Persistence across full reload
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Settings"
    );

    // Navigate key authenticated routes in English (AC-3 & AC-4)
    for (const route of APP_ROUTES) {
      await page.goto(route);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      await expect(
        page.getByRole("navigation", { name: "Primary navigation" })
      ).toHaveCount(1);
      await expect(
        page.getByRole("navigation", { name: "Quick links" })
      ).toHaveCount(1);
    }

    // Verify seeded exercises catalog in English (/cwiczenia)
    await page.goto("/cwiczenia");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Exercise library"
    );
    await expect(
      page.getByText("Seated Chest Press Machine")
    ).toBeVisible();

    // Verify seeded rescue routines in English (/ratunkowe)
    await page.goto("/ratunkowe");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Rescue routines"
    );
    await expect(
      page.getByText("Equipment-Free Morning Wake-Up").first()
    ).toBeVisible();

    // Verify seeded badges & weekly challenges in English (/rytm)
    await page.goto("/rytm");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Your rhythm & badges"
    );
    await expect(page.getByText("First Calm Step")).toBeVisible();
    await expect(page.getByText("Calm weekly rhythm")).toBeVisible();

    // Switch back English -> Polski (AC-2) and verify Polish diacritics
    await page.goto("/ustawienia");
    const patchPromisePl = page.waitForResponse(
      (res) =>
        res.url().includes("/api/settings") &&
        res.request().method() === "PATCH"
    );
    await page.getByRole("button", { name: /Polski/i }).click();
    const patchResPl = await patchPromisePl;
    expect(patchResPl.status()).toBe(200);

    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Ustawienia"
    );
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(
      page.getByRole("navigation", { name: "Nawigacja główna" })
    ).toContainText("Postępy");
    await expect(
      page.getByRole("navigation", { name: "Nawigacja główna" })
    ).toContainText("Żywienie");
    await expect(
      page.getByRole("navigation", { name: "Szybkie skróty" })
    ).toContainText("Ćwiczenia");

    assertCleanMonitors(monitors);
  });

  test("AC-5: preserves forfit_locale cookie across logout and switches /login & /register with discreet PL/EN toggle", async ({
    page,
  }) => {
    const monitors = attachRuntimeMonitors(page);

    await registerFreshUser(page, "authloc");
    await page.setViewportSize({ width: 390, height: 844 });

    // Switch to English in Settings
    await page.goto("/ustawienia");
    await page.getByRole("button", { name: /English/i }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // Log out -> /login should stay in English via forfit_locale cookie
    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL("/login");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Step into your rhythm"
    );

    const localeGroup = page.getByRole("group", { name: "Choose language" });
    await expect(localeGroup).toBeVisible();
    const enBtn = localeGroup.getByRole("button", { name: "EN" });
    await expect(enBtn).toHaveAttribute("aria-pressed", "true");
    await assertMobileErgonomics(page);

    // Navigate to /register — English cookie persists
    await page.goto("/register");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Begin your rhythm"
    );

    // Toggle back to Polish on /register via discreet PL/EN toggle
    const localeRespPl = page.waitForResponse(
      (res) =>
        res.url().includes("/api/locale") && res.request().method() === "POST"
    );
    await page
      .getByRole("group", { name: "Choose language" })
      .getByRole("button", { name: "PL" })
      .click();
    expect((await localeRespPl).status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Rozpocznij swój rytm"
    );

    // Reload preserves Polish
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "pl");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Rozpocznij swój rytm"
    );

    // Ensure login toggle switches back to English cleanly
    await page.goto("/login");
    const loginLocaleGroupPl = page.getByRole("group", {
      name: "Wybierz język",
    });
    await expect(
      loginLocaleGroupPl.getByRole("button", { name: "PL" })
    ).toHaveAttribute("aria-pressed", "true");
    const localeRespEn = page.waitForResponse(
      (res) =>
        res.url().includes("/api/locale") && res.request().method() === "POST"
    );
    await loginLocaleGroupPl.getByRole("button", { name: "EN" }).click();
    expect((await localeRespEn).status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Step into your rhythm"
    );

    assertCleanMonitors(monitors);
  });

  test("AC-6 & AC-7: mobile quick-nav renders icon-only Settings with zero overflow at 375x667 and 390x844 in pl/en; desktop 1440x900 keeps visible label and 1 primary + 1 quick nav landmark", async ({
    page,
  }) => {
    const monitors = attachRuntimeMonitors(page);

    await registerFreshUser(page, "navlayout");

    // Polish mobile checks
    for (const vp of MOBILE_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");
      await assertQuickNavMobileLayout(page, "pl", vp.name);
      await assertMobileErgonomics(page);
    }

    // Polish desktop check (1440x900)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(
      page.getByRole("navigation", { name: "Nawigacja główna" })
    ).toHaveCount(1);
    const plQuickNavDesktop = page.getByRole("navigation", {
      name: "Szybkie skróty",
    });
    await expect(plQuickNavDesktop).toHaveCount(1);
    const plSettingsDesktop = plQuickNavDesktop.getByRole("link", {
      name: "Ustawienia",
    });
    await expect(plSettingsDesktop).toBeVisible();
    const plLabelBox = await plSettingsDesktop
      .locator("span")
      .boundingBox();
    expect(plLabelBox?.width ?? 0).toBeGreaterThan(20);
    expect(plLabelBox?.height ?? 0).toBeGreaterThan(10);

    // Switch to English
    await page.goto("/ustawienia");
    await page.getByRole("button", { name: /English/i }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // English mobile checks
    for (const vp of MOBILE_VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");
      await assertQuickNavMobileLayout(page, "en", vp.name);
      await assertMobileErgonomics(page);
    }

    // English desktop check (1440x900)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(
      page.getByRole("navigation", { name: "Primary navigation" })
    ).toHaveCount(1);
    const enQuickNavDesktop = page.getByRole("navigation", {
      name: "Quick links",
    });
    await expect(enQuickNavDesktop).toHaveCount(1);
    const enSettingsDesktop = enQuickNavDesktop.getByRole("link", {
      name: "Settings",
    });
    await expect(enSettingsDesktop).toBeVisible();
    const enLabelBox = await enSettingsDesktop
      .locator("span")
      .boundingBox();
    expect(enLabelBox?.width ?? 0).toBeGreaterThan(20);
    expect(enLabelBox?.height ?? 0).toBeGreaterThan(10);

    assertCleanMonitors(monitors);
  });
});
