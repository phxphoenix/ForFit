import { expect, test } from "@playwright/test";
import { assertMobileErgonomics } from "./helpers";

test.describe("Auth, PWA Manifest, Service Worker & iOS Ergonomics", () => {
  test("serves healthy DB, standalone Polish manifest, valid PNG icons, no-cache sw.js, and security headers", async ({
    request,
  }) => {
    const healthRes = await request.get("/api/health");
    expect(healthRes.status()).toBe(200);
    const healthJson = await healthRes.json();
    expect(healthJson).toEqual({
      ok: true,
      data: { status: "ok", db: "connected" },
    });

    const unauthTodayRes = await request.get("/api/today");
    expect(unauthTodayRes.status()).toBe(401);

    const manifestRes = await request.get("/manifest.webmanifest");
    expect(manifestRes.status()).toBe(200);
    const manifestJson = await manifestRes.json();
    expect(manifestJson.display).toBe("standalone");
    expect(manifestJson.lang).toBe("pl");
    expect(manifestJson.name).toBe("ForFit — Spokojny rytm ruchu");
    expect(manifestJson.background_color).toBe("#F7F6F2");
    expect(manifestJson.theme_color).toBe("#4A7C6F");
    expect(Array.isArray(manifestJson.icons)).toBe(true);
    expect(manifestJson.icons.length).toBeGreaterThanOrEqual(3);

    for (const icon of manifestJson.icons as Array<{ src: string }>) {
      const iconRes = await request.get(icon.src);
      expect(iconRes.status()).toBe(200);
      expect(iconRes.headers()["content-type"]).toContain("image/png");
    }

    const swRes = await request.get("/sw.js");
    expect(swRes.status()).toBe(200);
    expect(swRes.headers()["content-type"]).toContain("javascript");
    const swCacheControl = swRes.headers()["cache-control"] ?? "";
    expect(swCacheControl).toContain("no-cache");
    expect(swCacheControl).toContain("no-store");
    expect(swCacheControl).toContain("must-revalidate");

    const swBody = await swRes.text();
    expect(swBody).not.toContain("caches.open");
    expect(swBody).toContain("self.location.origin");

    const loginRes = await request.get("/login");
    expect(loginRes.status()).toBe(200);
    expect(loginRes.headers()["x-content-type-options"]).toBe("nosniff");
    expect(loginRes.headers()["x-frame-options"]).toBe("DENY");
    expect(loginRes.headers()["referrer-policy"]).toBe(
      "strict-origin-when-cross-origin"
    );
    expect(loginRes.headers()["permissions-policy"]).toContain("camera=()");
  });

  test("redirects unauthenticated SSR / to /login, supports 1-tap Demo login, and persists iOS install banner dismissal", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveURL("/login");
    await assertMobileErgonomics(page);

    await page.getByRole("button", { name: "Wypróbuj konto Demo" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await assertMobileErgonomics(page);

    // Bottom navigation shows all 5 Polish tabs by default
    const bottomNav = page.getByRole("navigation", { name: "Nawigacja główna" });
    await expect(bottomNav.getByRole("link", { name: "Dziś" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Trening" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Plan" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Postępy" })).toBeVisible();
    await expect(bottomNav.getByRole("link", { name: "Żywienie" })).toBeVisible();

    // Non-standalone iPhone viewport renders dismissible iOS install banner
    const bannerHeading = page.getByRole("heading", {
      name: "Dodaj do ekranu początkowego na iPhone",
    });
    await expect(bannerHeading).toBeVisible();

    await page
      .getByRole("button", { name: "Zamknij wskazówkę instalacji" })
      .click();
    await expect(bannerHeading).toBeHidden();

    // Persists dismissal across full reload
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(bannerHeading).toBeHidden();
    const dismissedFlag = await page.evaluate(() =>
      window.localStorage.getItem("forfit.iosInstallDismissed")
    );
    expect(dismissedFlag).toBe("1");

    // Verify Exercise Library (/cwiczenia) & Progress SVG charts (/postepy) on 390x844 mobile viewport
    await page
      .getByRole("navigation", { name: "Szybkie skróty" })
      .getByRole("link", { name: "Ćwiczenia" })
      .click();
    await expect(page).toHaveURL("/cwiczenia");
    await assertMobileErgonomics(page);
    await expect(
      page.getByRole("heading", { name: "Baza ćwiczeń" })
    ).toBeVisible();

    await bottomNav.getByRole("link", { name: "Postępy" }).click();
    await expect(page).toHaveURL("/postepy");
    await assertMobileErgonomics(page);
    await expect(page.locator("svg[role='img']").first()).toBeVisible();
  });
});
