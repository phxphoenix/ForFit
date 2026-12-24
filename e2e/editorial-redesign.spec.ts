import { expect, type Page, test } from "@playwright/test";
import { assertMobileErgonomics, registerFreshUser } from "./helpers";

const AUTH_ROUTES = ["/login", "/register"] as const;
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

const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844 },
  { name: "desktop", width: 1440, height: 900 },
] as const;

const EXPECTED_FONTS = [
  "Bricolage Grotesque",
  "Plus Jakarta Sans",
  "IBM Plex Mono",
] as const;

const KEY_ASSETS = [
  "/assets/generated/forma-chamber-dzisiaj.jpg",
  "/assets/generated/scarpa-cistern-basin.jpg",
  "/assets/generated/monolith-strength.jpg",
  "/assets/generated/monolith-recovery.jpg",
  "/assets/generated/monolith-rest.jpg",
  "/assets/generated/monolith-done.jpg",
  "/assets/generated/protein-stone-channel.jpg",
] as const;

type RuntimeMonitors = {
  consoleErrors: string[];
  pageErrors: string[];
  externalFontRequests: string[];
};

function attachRuntimeMonitors(page: Page): RuntimeMonitors {
  const monitors: RuntimeMonitors = {
    consoleErrors: [],
    pageErrors: [],
    externalFontRequests: [],
  };

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      monitors.consoleErrors.push(msg.text());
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
  expect(monitors.consoleErrors).toEqual([]);
  expect(monitors.pageErrors).toEqual([]);
}

async function assertRouteEditorialInvariants(
  page: Page,
  options: {
    route: string;
    expectedTheme: "light" | "dark";
    expectAppShell: boolean;
    observedAssetSrcs: Set<string>;
  }
): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready;
  });

  await expect(page.locator("html")).toHaveAttribute(
    "data-theme",
    options.expectedTheme
  );

  if (options.expectAppShell) {
    await expect(
      page.getByRole("navigation", { name: "Nawigacja główna" })
    ).toHaveCount(1);
    await expect(
      page.getByRole("navigation", { name: "Szybkie skróty" })
    ).toHaveCount(1);
  } else {
    await expect(
      page.getByRole("navigation", { name: "Nawigacja główna" })
    ).toHaveCount(0);
    await expect(
      page.getByRole("navigation", { name: "Szybkie skróty" })
    ).toHaveCount(0);
  }

  await assertMobileErgonomics(page);

  const inspection = await page.evaluate(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const tokens = {
      bg: rootStyle.getPropertyValue("--ui-bg").trim(),
      surface: rootStyle.getPropertyValue("--ui-surface").trim(),
      text: rootStyle.getPropertyValue("--ui-text").trim(),
      primary: rootStyle.getPropertyValue("--ui-primary").trim(),
      primaryFg: rootStyle.getPropertyValue("--ui-primary-fg").trim(),
      textMuted: rootStyle.getPropertyValue("--ui-text-muted").trim(),
      monolith: rootStyle.getPropertyValue("--ui-monolith").trim(),
      monolithFg: rootStyle.getPropertyValue("--ui-monolith-fg").trim(),
    };

    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext("2d");

    const toRgb = (cssColor: string): [number, number, number] => {
      if (!ctx || !cssColor) return [0, 0, 0];
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "#000000";
      ctx.fillStyle = cssColor;
      ctx.fillRect(0, 0, 1, 1);
      const data = ctx.getImageData(0, 0, 1, 1).data;
      return [data[0] ?? 0, data[1] ?? 0, data[2] ?? 0];
    };

    const relLuminance = ([r, g, b]: [number, number, number]): number => {
      const linearize = (channel: number): number => {
        const s = channel / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return (
        0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
      );
    };

    const contrastRatio = (fg: string, bg: string): number => {
      const l1 = relLuminance(toRgb(fg));
      const l2 = relLuminance(toRgb(bg));
      const lighter = Math.max(l1, l2);
      const darker = Math.min(l1, l2);
      return (lighter + 0.05) / (darker + 0.05);
    };

    const contrastPairs = {
      textOnBg: contrastRatio(tokens.text, tokens.bg),
      textOnSurface: contrastRatio(tokens.text, tokens.surface),
      mutedOnSurface: contrastRatio(tokens.textMuted, tokens.surface),
      primaryFgOnPrimary: contrastRatio(tokens.primaryFg, tokens.primary),
      monolithFgOnMonolith: contrastRatio(tokens.monolithFg, tokens.monolith),
    };

    const loadedFontFamilies = Array.from(document.fonts)
      .filter((face) => face.status === "loaded")
      .map((face) => face.family.replace(/["']/g, ""));

    const images: Array<{
      src: string;
      complete: boolean;
      naturalWidth: number;
    }> = [];
    for (const img of document.querySelectorAll("img")) {
      const style = getComputedStyle(img);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = img.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      images.push({
        src: img.getAttribute("src") ?? "",
        complete: img.complete,
        naturalWidth: img.naturalWidth,
      });
    }

    return {
      tokens,
      contrastPairs,
      loadedFontFamilies,
      images,
    };
  });

  expect(inspection.tokens.bg, `${options.route} --ui-bg`).not.toBe("");
  expect(inspection.tokens.surface, `${options.route} --ui-surface`).not.toBe(
    ""
  );
  expect(inspection.tokens.text, `${options.route} --ui-text`).not.toBe("");
  expect(inspection.tokens.primary, `${options.route} --ui-primary`).not.toBe(
    ""
  );

  expect(
    inspection.contrastPairs.textOnBg,
    `${options.route} (${options.expectedTheme}) textOnBg`
  ).toBeGreaterThanOrEqual(4.5);
  expect(
    inspection.contrastPairs.textOnSurface,
    `${options.route} (${options.expectedTheme}) textOnSurface`
  ).toBeGreaterThanOrEqual(4.5);
  expect(
    inspection.contrastPairs.mutedOnSurface,
    `${options.route} (${options.expectedTheme}) mutedOnSurface`
  ).toBeGreaterThanOrEqual(4.5);
  expect(
    inspection.contrastPairs.primaryFgOnPrimary,
    `${options.route} (${options.expectedTheme}) primaryFgOnPrimary`
  ).toBeGreaterThanOrEqual(4.5);
  expect(
    inspection.contrastPairs.monolithFgOnMonolith,
    `${options.route} (${options.expectedTheme}) monolithFgOnMonolith`
  ).toBeGreaterThanOrEqual(4.5);

  for (const family of EXPECTED_FONTS) {
    const matched = inspection.loadedFontFamilies.some((loaded) =>
      loaded.toLowerCase().includes(family.toLowerCase())
    );
    expect(
      matched,
      `${options.route} expected self-hosted font '${family}' to load`
    ).toBe(true);
  }

  for (const img of inspection.images) {
    expect(
      img.complete && img.naturalWidth > 0,
      `${options.route} image failed to load: ${img.src}`
    ).toBe(true);
    expect(img.src).not.toContain("stitch.google");
    options.observedAssetSrcs.add(img.src);
  }
}

test.describe("Calm Editorial Redesign — Multi-Viewport, Theme Parity, WCAG AA & AC-12", () => {
  test("verifies /login and /register across 390x844 and 1440x900 in Light & Dark themes with self-hosted fonts and reduced-motion", async ({
    page,
  }) => {
    const monitors = attachRuntimeMonitors(page);
    const observedAssetSrcs = new Set<string>();

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      for (const route of AUTH_ROUTES) {
        await page.goto(route);
        await assertRouteEditorialInvariants(page, {
          route: `${route} [${viewport.name}]`,
          expectedTheme: "light",
          expectAppShell: false,
          observedAssetSrcs,
        });

        await page.evaluate(() => {
          document.documentElement.dataset.theme = "dark";
        });
        await assertRouteEditorialInvariants(page, {
          route: `${route} [${viewport.name}]`,
          expectedTheme: "dark",
          expectAppShell: false,
          observedAssetSrcs,
        });
      }
    }

    // Verify prefers-reduced-motion disables transition/animation duration
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/login");
    const reducedTransitionMs = await page.evaluate(() => {
      const btn = document.querySelector("button");
      if (!btn) return 999;
      return parseFloat(getComputedStyle(btn).transitionDuration) * 1000;
    });
    expect(reducedTransitionMs).toBeLessThanOrEqual(1);

    expect(observedAssetSrcs.has("/assets/generated/forma-scarpa-artifacts.jpg")).toBe(
      true
    );
    assertCleanMonitors(monitors);
  });

  test("verifies all 9 authenticated routes across 390x844, 768x1024, and 1440x900 in Light & Dark themes (via /ustawienia) plus key generated assets", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const monitors = attachRuntimeMonitors(page);
    const observedAssetSrcs = new Set<string>();

    await registerFreshUser(page, "editorial");

    // 1. Light theme pass across mobile (390x844) and desktop (1440x900)
    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      for (const route of APP_ROUTES) {
        await page.goto(route);
        await assertRouteEditorialInvariants(page, {
          route: `${route} [${viewport.name}]`,
          expectedTheme: "light",
          expectAppShell: true,
          observedAssetSrcs,
        });
      }
    }

    // Tablet (768x1024) check on key multi-column routes
    await page.setViewportSize({ width: 768, height: 1024 });
    for (const route of ["/", "/plan", "/postepy", "/zywienie"] as const) {
      await page.goto(route);
      await assertRouteEditorialInvariants(page, {
        route: `${route} [tablet]`,
        expectedTheme: "light",
        expectAppShell: true,
        observedAssetSrcs,
      });
    }

    // 2. Switch to Dark theme via /ustawienia and verify SSR persistence across all 9 routes
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/ustawienia");
    await page
      .getByRole("button", { name: /Ciemny · Nocny Skyspace/i })
      .click();
    await expect(page.getByRole("status")).toContainText("Nocny Skyspace");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    for (const viewport of VIEWPORTS) {
      await page.setViewportSize({
        width: viewport.width,
        height: viewport.height,
      });

      for (const route of APP_ROUTES) {
        await page.goto(route);
        await assertRouteEditorialInvariants(page, {
          route: `${route} [${viewport.name}]`,
          expectedTheme: "dark",
          expectAppShell: true,
          observedAssetSrcs,
        });
      }
    }

    // Complete a quick Rescue Session so Today renders monolith-done.jpg cleanly as well
    await page.goto("/ratunkowe");
    await page
      .getByRole("button", { name: "Rozpocznij sesję ratunkową" })
      .first()
      .click();
    await page
      .getByRole("button", { name: "Zakończ i zalicz rytm" })
      .click();
    await expect(
      page.getByRole("heading", { name: "Brawo! Sesja ratunkowa zaliczona" })
    ).toBeVisible();

    await page.goto("/");
    await assertRouteEditorialInvariants(page, {
      route: "/ [done-state]",
      expectedTheme: "dark",
      expectAppShell: true,
      observedAssetSrcs,
    });

    for (const requiredAsset of KEY_ASSETS) {
      expect(
        observedAssetSrcs.has(requiredAsset),
        `Expected key asset '${requiredAsset}' to render with naturalWidth > 0`
      ).toBe(true);
    }

    assertCleanMonitors(monitors);
  });

  test("AC-12: adds +250 ml water on /zywienie and undoes via Cofnij and Usuń calling DELETE /api/nutrition", async ({
    page,
  }) => {
    const monitors = attachRuntimeMonitors(page);
    await registerFreshUser(page, "ac12");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/zywienie");
    await assertMobileErgonomics(page);

    const undoWaterButton = page.getByRole("button", {
      name: "Cofnij ostatni wpis wody",
    });
    await expect(page.getByText("0 / 2000 ml")).toBeVisible();
    await expect(undoWaterButton).toBeDisabled();

    // 1. Add +250 ml water
    await page.getByRole("button", { name: "+250 ml" }).click();
    await expect(page.getByText("250 / 2000 ml")).toBeVisible();
    await expect(undoWaterButton).toBeEnabled();

    // 2. Undo via "Cofnij" -> calls DELETE /api/nutrition and restores 0 / 2000 ml
    const undoDeleteResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/nutrition") &&
        res.request().method() === "DELETE"
    );
    await undoWaterButton.click();
    const undoDeleteRes = await undoDeleteResponsePromise;
    expect(undoDeleteRes.status()).toBe(200);
    const undoJson = (await undoDeleteRes.json()) as {
      ok: boolean;
      data: { totals: { waterMl: number } };
    };
    expect(undoJson.ok).toBe(true);
    expect(undoJson.data.totals.waterMl).toBe(0);

    await expect(page.getByText("0 / 2000 ml")).toBeVisible();
    await expect(undoWaterButton).toBeDisabled();
    await expect(page.getByRole("status")).toContainText(
      "Cofnięto ostatni wpis wody (+250 ml)."
    );

    // 3. Add +250 ml again and remove via per-entry "Usuń" -> calls DELETE /api/nutrition
    await page.getByRole("button", { name: "+250 ml" }).click();
    await expect(page.getByText("250 / 2000 ml")).toBeVisible();

    const rowDeleteResponsePromise = page.waitForResponse(
      (res) =>
        res.url().includes("/api/nutrition") &&
        res.request().method() === "DELETE"
    );
    await page
      .getByRole("button", { name: "Usuń wpis wody +250 ml" })
      .click();
    const rowDeleteRes = await rowDeleteResponsePromise;
    expect(rowDeleteRes.status()).toBe(200);

    await expect(page.getByText("0 / 2000 ml")).toBeVisible();
    await expect(page.getByRole("status")).toContainText(
      "Usunięto wpis wody (+250 ml)."
    );

    // Verify persistence across full page reload
    await page.reload();
    await expect(page.getByText("0 / 2000 ml")).toBeVisible();
    await expect(undoWaterButton).toBeDisabled();

    assertCleanMonitors(monitors);
  });
});
