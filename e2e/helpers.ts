import { expect, type Page } from "@playwright/test";

export async function registerFreshUser(
  page: Page,
  prefix: string
): Promise<{ email: string; displayName: string; password: string }> {
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const email = `${prefix}-${uniqueSuffix}@forfit-e2e.pl`;
  const displayName = `Tester ${prefix}`;
  const password = "BezpieczneHaslo123";

  await page.goto("/register");
  await page.locator("#auth-display-name").fill(displayName);
  await page.locator("#auth-email").fill(email);
  await page.locator("#auth-password").fill(password);
  await page.getByRole("button", { name: "Utwórz konto" }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    displayName
  );

  return { email, displayName, password };
}

export async function assertMobileErgonomics(page: Page): Promise<void> {
  const layoutStats = await page.evaluate(() => {
    const doc = document.documentElement;
    const overflowPx = doc.scrollWidth - doc.clientWidth;

    const smallInputs: Array<{ tag: string; id: string; fontSize: number }> = [];
    for (const el of document.querySelectorAll("input, select, textarea")) {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      const fontSize = parseFloat(style.fontSize);
      if (fontSize < 15.9) {
        smallInputs.push({ tag: el.tagName, id: el.id, fontSize });
      }
    }

    const smallTargets: Array<{ tag: string; text: string; height: number }> = [];
    for (const el of document.querySelectorAll("button, a")) {
      const style = window.getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.height < 43.5) {
        smallTargets.push({
          tag: el.tagName,
          text: (el.textContent ?? "").trim().slice(0, 40),
          height: rect.height,
        });
      }
    }

    return {
      overflowPx,
      smallInputs,
      smallTargets,
    };
  });

  expect(layoutStats.overflowPx).toBeLessThanOrEqual(0);
  expect(layoutStats.smallInputs).toEqual([]);
  expect(layoutStats.smallTargets).toEqual([]);
}
