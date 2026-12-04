import { expect, test } from "@playwright/test";
import { assertMobileErgonomics, registerFreshUser } from "./helpers";

test.describe("Toggleable Nutrition Module & Multi-User Data Isolation", () => {
  test("hides Żywienie non-destructively when nutritionEnabled is false and restores totals when re-enabled", async ({
    page,
  }) => {
    await registerFreshUser(page, "nutri");

    const bottomNav = page.getByRole("navigation", { name: "Nawigacja główna" });
    await expect(bottomNav.getByRole("link", { name: "Żywienie" })).toBeVisible();

    // Quick-add +250 ml directly on Today
    await page.getByRole("button", { name: "+250 ml" }).click();
    await expect(page.getByText("250 / 2000 ml")).toBeVisible();

    // Add +500 ml & protein on /zywienie
    await bottomNav.getByRole("link", { name: "Żywienie" }).click();
    await expect(page).toHaveURL("/zywienie");
    await assertMobileErgonomics(page);

    await page.getByRole("button", { name: "+500 ml" }).click();
    await expect(page.getByText("750 / 2000 ml")).toBeVisible();

    await page.getByLabel("Kalorie (kcal)").fill("420");
    await page.getByLabel("Białko (g)").fill("35");
    await page.getByLabel("Notatka (opcjonalnie)").fill("Koktajl E2E");
    await page.getByRole("button", { name: /Zapisz wpis/i }).click();
    await expect(page.getByText("35 / 120 g")).toBeVisible();
    await expect(page.getByText("Koktajl E2E")).toBeVisible();

    // Disable nutrition in /ustawienia
    await page
      .getByRole("navigation", { name: "Szybkie skróty" })
      .getByRole("link", { name: "Ustawienia" })
      .click();
    await expect(page).toHaveURL("/ustawienia");
    await assertMobileErgonomics(page);

    const nutritionSwitch = page.getByRole("switch", {
      name: "Moduł żywienia i nawodnienia",
    });
    await expect(nutritionSwitch).toHaveAttribute("aria-checked", "true");
    await nutritionSwitch.click();
    await expect(nutritionSwitch).toHaveAttribute("aria-checked", "false");
    await page.getByRole("button", { name: "Zapisz ustawienia" }).click();
    await expect(page.getByRole("status")).toContainText(
      "Ustawienia zostały zapisane."
    );

    // Return to Today -> Żywienie nav link and hydration card are completely hidden
    await bottomNav.getByRole("link", { name: "Dziś" }).click();
    await expect(page).toHaveURL("/");
    await expect(bottomNav.getByRole("link", { name: "Żywienie" })).toBeHidden();
    await expect(page.getByRole("button", { name: "+250 ml" })).toBeHidden();
    await expect(page.getByText("Nawodnienie i białko")).toBeHidden();

    // Re-enable nutrition -> historical totals return intact
    await page
      .getByRole("navigation", { name: "Szybkie skróty" })
      .getByRole("link", { name: "Ustawienia" })
      .click();
    await page
      .getByRole("switch", { name: "Moduł żywienia i nawodnienia" })
      .click();
    await page.getByRole("button", { name: "Zapisz ustawienia" }).click();
    await expect(page.getByRole("status")).toContainText(
      "Ustawienia zostały zapisane."
    );

    await bottomNav.getByRole("link", { name: "Dziś" }).click();
    await expect(bottomNav.getByRole("link", { name: "Żywienie" })).toBeVisible();
    await expect(page.getByText("750 / 2000 ml")).toBeVisible();
    await expect(page.getByText("35 / 120 g")).toBeVisible();
  });

  test("enforces strict multi-user isolation across sessions and body metrics", async ({
    page,
    browser,
  }, testInfo) => {
    await registerFreshUser(page, "usera");

    // User A creates a body metric and a workout session via authenticated API
    const metricRes = await page.request.post("/api/metrics", {
      data: { recordedDate: "2026-12-04", weightKg: 71.2 },
    });
    expect(metricRes.status()).toBe(201);
    const metricJson = await metricRes.json();
    const metricAId = metricJson.data.metric.id as string;

    const exRes = await page.request.get("/api/exercises");
    expect(exRes.status()).toBe(200);
    const exJson = await exRes.json();
    const firstStrength = (
      exJson.data.exercises as Array<{ id: string; setType: string }>
    ).find((e) => e.setType === "STRENGTH");
    expect(firstStrength).toBeDefined();

    const sessionRes = await page.request.post("/api/workouts/sessions", {
      data: {
        titlePl: "Prywatny trening A",
        sets: [
          {
            exerciseId: firstStrength!.id,
            setOrder: 1,
            reps: 8,
            weightKg: 50,
            completed: true,
          },
        ],
      },
    });
    expect(sessionRes.status()).toBe(201);
    const sessionJson = await sessionRes.json();
    const sessionAId = sessionJson.data.session.id as string;

    // Spin up isolated User B browser context
    const contextB = await browser.newContext({
      baseURL: testInfo.project.use.baseURL,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    const pageB = await contextB.newPage();
    try {
      await registerFreshUser(pageB, "userb");

      const todayB = await pageB.request.get("/api/today");
      expect(todayB.status()).toBe(200);
      const todayBJson = await todayB.json();
      expect(todayBJson.data.user.displayName).toContain("userb");
      expect(todayBJson.data.gamification.state.totalSessionsCompleted).toBe(0);

      const metricsB = await pageB.request.get("/api/metrics");
      expect(metricsB.status()).toBe(200);
      const metricsBJson = await metricsB.json();
      expect(metricsBJson.data.metrics).toHaveLength(0);

      const delMetricRes = await pageB.request.delete(
        `/api/metrics/${encodeURIComponent(metricAId)}`
      );
      expect([403, 404]).toContain(delMetricRes.status());

      const delSessionRes = await pageB.request.delete(
        `/api/workouts/sessions/${encodeURIComponent(sessionAId)}`
      );
      expect([403, 404]).toContain(delSessionRes.status());
    } finally {
      await contextB.close();
    }

    // User A's records remain completely untouched
    const metricsAAfter = await page.request.get("/api/metrics");
    expect(metricsAAfter.status()).toBe(200);
    const metricsAJson = await metricsAAfter.json();
    expect(
      (metricsAJson.data.metrics as Array<{ id: string }>).some(
        (m) => m.id === metricAId
      )
    ).toBe(true);
  });
});
