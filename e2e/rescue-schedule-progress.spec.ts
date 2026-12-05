import { expect, test } from "@playwright/test";
import { assertMobileErgonomics, registerFreshUser } from "./helpers";

test.describe("Rescue Sessions, Weekly Rescheduling & Progress Charts", () => {
  test("completes 10-15 min Rescue Session, verifies rhythm increment, reschedules training day, and logs body metric", async ({
    page,
  }) => {
    await registerFreshUser(page, "rhythm");

    // 1. Launch prominent 1-tap Rescue Session directly from Today dashboard
    await expect(
      page.getByText("Brak czasu lub energii? Sesja ratunkowa (10–15 min)")
    ).toBeVisible();
    await page.getByRole("link", { name: "Uruchom sesję ratunkową" }).click();
    await expect(page).toHaveURL(/\/ratunkowe\?slug=/);
    await assertMobileErgonomics(page);

    await page
      .getByRole("button", { name: "Rozpocznij sesję ratunkową" })
      .first()
      .click();
    await expect(page.getByText(/Krok 1 z/i)).toBeVisible();

    await page
      .getByRole("button", { name: "Zakończ i zalicz rytm" })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Brawo! Sesja ratunkowa zaliczona",
      })
    ).toBeVisible();

    // 2. Verify weekly rhythm increment on /rytm
    await page.getByRole("link", { name: "Zobacz Twój rytm" }).click();
    await expect(page).toHaveURL("/rytm");
    const rhythmSection = page.getByRole("region", {
      name: "Rytm tego tygodnia",
    });
    await expect(rhythmSection.getByText("1 / 3")).toBeVisible();
    const badgesSection = page.getByRole("region", {
      name: "Spokojne odznaki",
    });
    await expect(
      badgesSection.getByText("Mistrz planu awaryjnego")
    ).toBeVisible();
    await expect(
      badgesSection.getByText("Pierwszy spokojny krok")
    ).toBeVisible();
    await assertMobileErgonomics(page);

    // 3. Guilt-free "Przesuń trening" on /plan
    await page
      .getByRole("navigation", { name: "Nawigacja główna" })
      .getByRole("link", { name: "Plan" })
      .click();
    await expect(page).toHaveURL("/plan");
    await assertMobileErgonomics(page);

    await page
      .getByRole("button", { name: "Przesuń trening" })
      .first()
      .click();
    await page
      .getByRole("button", { name: /Wtorek \(Odpoczynek\)/i })
      .click();
    await expect(page.getByRole("status")).toContainText(
      "Przeniesiono trening na dzień Wtorek"
    );

    // 4. Body metrics logging & SVG chart on /postepy
    await page
      .getByRole("navigation", { name: "Nawigacja główna" })
      .getByRole("link", { name: "Postępy" })
      .click();
    await expect(page).toHaveURL("/postepy");
    await assertMobileErgonomics(page);

    await page.locator("#metric-weight").fill("73.5");
    await page.locator("#metric-waist").fill("80.5");
    await page.getByRole("button", { name: "Zapisz pomiar" }).click();

    await expect(page.getByRole("status")).toContainText(
      "Zapisano nowy pomiar ciała."
    );
    await expect(page.getByText("73.5 kg · talia 80.5 cm")).toBeVisible();
    await expect(page.locator("svg[role='img']").first()).toBeVisible();
  });
});
