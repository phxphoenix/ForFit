import { expect, test } from "@playwright/test";
import { assertMobileErgonomics, registerFreshUser } from "./helpers";

test.describe("Workout Logger, 1-Tap Quick Swap, Rest Timer & Draft Recovery", () => {
  test("logs sets, swaps machine exercise in 1 tap preserving sets, recovers draft on reload, and completes session", async ({
    page,
  }) => {
    await registerFreshUser(page, "workout");

    await page
      .getByRole("navigation", { name: "Nawigacja główna" })
      .getByRole("link", { name: "Trening" })
      .click();
    await expect(page).toHaveURL("/trening");
    await assertMobileErgonomics(page);

    await page
      .getByRole("button", { name: "Rozpocznij pusty trening" })
      .click();
    await expect(page.locator("#active-workout-title")).toBeVisible();
    await assertMobileErgonomics(page);

    // Ensure "Wyciskanie na maszynie siedząc" is in the active workout
    const machineHeading = page.getByRole("heading", {
      name: "Wyciskanie na maszynie siedząc",
    });
    if ((await machineHeading.count()) === 0) {
      await page
        .getByRole("button", { name: "Dodaj ćwiczenie do treningu" })
        .click();
      await page
        .getByLabel("Szukaj ćwiczenia do dodania")
        .fill("Wyciskanie na maszynie siedząc");
      await page
        .getByRole("button", { name: /Wyciskanie na maszynie siedząc/i })
        .click();
      await expect(machineHeading).toBeVisible();
    }

    // Fill set #1 and mark completed -> starts Rest Timer
    const weightInput = page.getByLabel(
      "Ciężar w kg, seria 1, Wyciskanie na maszynie siedząc"
    );
    const repsInput = page.getByLabel(
      "Powtórzenia, seria 1, Wyciskanie na maszynie siedząc"
    );
    await weightInput.fill("52.5");
    await repsInput.fill("10");

    await page
      .getByLabel(
        "Oznacz serię 1 jako ukończoną, Wyciskanie na maszynie siedząc"
      )
      .click();

    await expect(page.getByText("Przerwa trwa")).toBeVisible();

    // 1-Tap Quick Swap ("Maszyna zajęta? Zamień")
    await page
      .getByLabel(
        "Maszyna zajęta? Zamień ćwiczenie Wyciskanie na maszynie siedząc"
      )
      .click();

    const swapDialog = page.getByRole("dialog", {
      name: /Maszyna zajęta\? Wybierz zamiennik/i,
    });
    await expect(swapDialog).toBeVisible();

    await swapDialog
      .getByRole("button", { name: /Wyciskanie hantli na ławce poziomej/i })
      .click();

    await expect(swapDialog).toBeHidden();
    await expect(
      page.getByRole("heading", {
        name: "Wyciskanie hantli na ławce poziomej",
      })
    ).toBeVisible();

    // Verify entered sets were preserved across Quick Swap
    await expect(
      page.getByLabel(
        "Ciężar w kg, seria 1, Wyciskanie hantli na ławce poziomej"
      )
    ).toHaveValue("52.5");
    await expect(
      page.getByLabel(
        "Powtórzenia, seria 1, Wyciskanie hantli na ławce poziomej"
      )
    ).toHaveValue("10");

    // Reload page -> localStorage draft + active rest timer recover cleanly
    await page.reload();
    await expect(
      page.getByRole("heading", {
        name: "Wyciskanie hantli na ławce poziomej",
      })
    ).toBeVisible();
    await expect(
      page.getByLabel(
        "Ciężar w kg, seria 1, Wyciskanie hantli na ławce poziomej"
      )
    ).toHaveValue("52.5");
    await expect(
      page.getByLabel(
        "Powtórzenia, seria 1, Wyciskanie hantli na ławce poziomej"
      )
    ).toHaveValue("10");
    await expect(
      page.getByLabel("Timer przerwy między seriami")
    ).toBeVisible();

    // Finish workout -> persists atomically and clears draft
    await page.getByRole("button", { name: "Zakończ trening" }).click();
    await expect(page.getByRole("status")).toContainText("Trening zapisany!");
    await expect(
      page.getByRole("heading", { name: "Ostatnie ukończone sesje" })
    ).toBeVisible();
    await expect(page.getByText("Trening własny").first()).toBeVisible();
  });
});
