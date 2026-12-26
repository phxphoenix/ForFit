// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { BottomTabBar } from "@/components/nav/BottomTabBar";
import { IosInstallBanner } from "@/components/nav/IosInstallBanner";
import { SwAndThemeSync } from "@/components/nav/SwAndThemeSync";
import { TopQuickNav } from "@/components/nav/TopQuickNav";
import { SheetDialog } from "@/components/ui/editorial-primitives";
import { LocaleProvider, useLocale } from "@/lib/i18n";

let mockPathname = "/";

vi.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
}));

function stubMatchMedia(standalone: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(display-mode: standalone)" ? standalone : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function LocaleProbe() {
  const { locale } = useLocale();
  return <span data-testid="locale-probe">{locale}</span>;
}

describe("App shell navigation, compact mobile settings icon & shared primitives i18n (S4)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    stubMatchMedia(false);
    Object.defineProperty(window.navigator, "standalone", {
      writable: true,
      configurable: true,
      value: false,
    });
    document.documentElement.lang = "pl";
    delete document.documentElement.dataset.theme;
  });

  afterEach(() => {
    cleanup();
    mockPathname = "/";
    vi.restoreAllMocks();
  });

  it("renders TopQuickNav in Polish by default with compact icon-only mobile /ustawienia and desktop label classes", () => {
    mockPathname = "/ustawienia";
    const { container } = render(
      <TopQuickNav
        primarySlot={<BottomTabBar nutritionEnabled={true} />}
        userDisplayName="Kasia"
        theme="light"
      />
    );

    // Strictly 1 primary nav + 1 quick nav landmark in the DOM
    const navs = container.querySelectorAll("nav");
    expect(navs).toHaveLength(2);
    expect(
      screen.getByRole("navigation", { name: "Nawigacja główna" })
    ).toBeTruthy();
    const quickNav = screen.getByRole("navigation", { name: "Szybkie skróty" });

    const quickLinks = Array.from(quickNav.querySelectorAll("a"));
    expect(quickLinks).toHaveLength(4);
    expect(quickLinks.map((a) => a.getAttribute("href"))).toEqual([
      "/ratunkowe",
      "/cwiczenia",
      "/rytm",
      "/ustawienia",
    ]);

    for (const link of quickLinks) {
      expect(link.className).toContain("min-h-11");
      expect(link.className).toContain("focus-visible:outline");
    }

    const settingsLink = screen.getByRole("link", { name: "Ustawienia" });
    expect(settingsLink.getAttribute("aria-current")).toBe("page");
    expect(settingsLink.className).toContain("min-h-11");
    expect(settingsLink.className).toContain("min-w-11");
    expect(settingsLink.className).toContain("justify-center");
    expect(settingsLink.className).toContain("px-0");
    expect(settingsLink.className).toContain("lg:w-full");
    expect(settingsLink.className).toContain("lg:justify-start");
    expect(settingsLink.className).toContain("lg:px-3.5");

    const settingsLabelSpan = settingsLink.querySelector("span");
    expect(settingsLabelSpan?.textContent).toBe("Ustawienia");
    expect(settingsLabelSpan?.className).toContain("sr-only");
    expect(settingsLabelSpan?.className).toContain("lg:not-sr-only");

    // Non-settings quick links stay visible on mobile
    const rescueLink = screen.getByRole("link", { name: "Ratunkowe" });
    expect(rescueLink.querySelector("span")?.className ?? "").not.toContain(
      "sr-only"
    );

    expect(screen.getAllByText("Wapienny Dzień").length).toBeGreaterThanOrEqual(1);
  });

  it("renders TopQuickNav and BottomTabBar in English when wrapped in LocaleProvider('en')", () => {
    mockPathname = "/trening";
    const { container } = render(
      <LocaleProvider initialLocale="en">
        <TopQuickNav
          primarySlot={<BottomTabBar nutritionEnabled={true} />}
          userDisplayName="Kate"
          theme="dark"
        />
      </LocaleProvider>
    );

    expect(container.querySelectorAll("nav")).toHaveLength(2);
    expect(
      screen.getByRole("navigation", { name: "Primary navigation" })
    ).toBeTruthy();
    expect(
      screen.getByRole("navigation", { name: "Quick links" })
    ).toBeTruthy();

    // Primary tabs in English
    for (const label of ["Today", "Workout", "Plan", "Progress", "Nutrition"]) {
      expect(screen.getByRole("link", { name: label })).toBeTruthy();
    }
    expect(
      screen.getByRole("link", { name: "Workout" }).getAttribute("aria-current")
    ).toBe("page");

    // Quick links in English with icon-only mobile Settings control
    for (const label of ["Rescue", "Exercises", "Rhythm", "Settings"]) {
      expect(screen.getByRole("link", { name: label })).toBeTruthy();
    }
    const settingsLink = screen.getByRole("link", { name: "Settings" });
    expect(settingsLink.className).toContain("min-h-11");
    expect(settingsLink.className).toContain("min-w-11");
    expect(settingsLink.querySelector("span")?.className).toContain(
      "sr-only lg:not-sr-only"
    );

    expect(
      screen.getAllByText("Nocturnal Skyspace").length
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Form & Light")).toBeTruthy();
  });

  it("hides Nutrition tab in BottomTabBar when nutritionEnabled is false in English", () => {
    render(
      <LocaleProvider initialLocale="en">
        <BottomTabBar nutritionEnabled={false} />
      </LocaleProvider>
    );

    expect(screen.queryByRole("link", { name: "Nutrition" })).toBeNull();
    expect(screen.getAllByRole("link")).toHaveLength(4);
  });

  it("localizes IosInstallBanner copy in English while preserving Polish default", () => {
    const { rerender } = render(
      <LocaleProvider initialLocale="pl">
        <IosInstallBanner />
      </LocaleProvider>
    );

    expect(
      screen.getByText("Dodaj do ekranu początkowego na iPhone")
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Zamknij wskazówkę instalacji" })
    ).toBeTruthy();

    rerender(
      <LocaleProvider initialLocale="en">
        <IosInstallBanner />
      </LocaleProvider>
    );

    expect(screen.getByText("Add to your iPhone Home Screen")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Dismiss installation tip" })
    ).toBeTruthy();
  });

  it("syncs document theme, document.documentElement.lang, and LocaleProvider state via SwAndThemeSync", () => {
    render(
      <LocaleProvider initialLocale="pl">
        <SwAndThemeSync theme="dark" locale="en" />
        <LocaleProbe />
      </LocaleProvider>
    );

    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.lang).toBe("en");
    expect(screen.getByTestId("locale-probe").textContent).toBe("en");
  });

  it("localizes SheetDialog close button aria-label in Polish and English", () => {
    const { rerender } = render(
      <LocaleProvider initialLocale="pl">
        <SheetDialog open={true} onClose={() => {}} title="Panel">
          <p>Treść</p>
        </SheetDialog>
      </LocaleProvider>
    );

    expect(screen.getByRole("button", { name: "Zamknij panel" })).toBeTruthy();

    rerender(
      <LocaleProvider initialLocale="en">
        <SheetDialog open={true} onClose={() => {}} title="Panel">
          <p>Content</p>
        </SheetDialog>
      </LocaleProvider>
    );

    expect(screen.getByRole("button", { name: "Close panel" })).toBeTruthy();
  });
});
